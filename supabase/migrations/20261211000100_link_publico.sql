-- Ápice: link público de cadastro (para a bio do Instagram).
-- Quem abre o link cria a conta e vira aluno "pendente" do instrutor, que aceita ou exclui.
-- Pode rodar mais de uma vez sem problema.

-- ---------------- Aluno pendente ----------------
alter table public.alunos drop constraint if exists alunos_status_check;
alter table public.alunos add constraint alunos_status_check
  check (status in ('pendente', 'ativo', 'pausado', 'inativo'));

-- ---------------- Link de cada instrutor ----------------
create table if not exists public.links_publicos (
  instrutor_id  uuid primary key references public.instrutores (id) on delete cascade,
  -- O final do endereço, ex.: "lucas-portela".
  codigo        text not null unique check (codigo ~ '^[a-z0-9]([a-z0-9-]{1,38})[a-z0-9]$'),
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now()
);
alter table public.links_publicos enable row level security;
revoke all on public.links_publicos from anon;
grant select, insert, update, delete on public.links_publicos to authenticated, service_role;

drop policy if exists "instrutor gerencia o seu link" on public.links_publicos;
create policy "instrutor gerencia o seu link" on public.links_publicos
  for all to authenticated
  using (instrutor_id = (select auth.uid()))
  with check (instrutor_id = (select auth.uid()) and (select privado.sou_instrutor()));

-- ---------------- Funções que o app do aluno chama ----------------

-- De quem é este link? A única função aberta a quem ainda não entrou.
-- Mostra só o nome, a marca e o logo, e só de links ligados.
create or replace function public.ver_link_publico(p_codigo text)
returns table (nome text, nome_marca text, logo_url text)
language sql stable security definer set search_path = '' as $$
  select i.nome, i.nome_marca, i.logo_url
  from public.links_publicos l
  join public.instrutores i on i.id = l.instrutor_id
  where l.codigo = lower(p_codigo) and l.ativo;
$$;

-- A pessoa logada se cadastra como aluno pendente e já recebe o pedido de anamnese.
create or replace function public.entrar_pelo_link(p_codigo text, p_nome text, p_telefone text)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_instrutor uuid;
  v_aluno uuid;
  v_nome text := trim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  v_tel text := nullif(trim(coalesce(p_telefone, '')), '');
begin
  if v_uid is null then
    raise exception 'É preciso entrar na conta para se cadastrar.' using errcode = '28000';
  end if;
  if exists (select 1 from public.instrutores where id = v_uid) then
    raise exception 'Uma conta de instrutor não pode se cadastrar como aluno.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.alunos where user_id = v_uid) then
    raise exception 'Esta conta já está ligada a um professor.' using errcode = 'P0001';
  end if;
  if char_length(v_nome) not between 2 and 120 then
    raise exception 'Escreva o seu nome.' using errcode = 'P0001';
  end if;
  if char_length(v_tel) > 30 then
    raise exception 'Confira o número do WhatsApp.' using errcode = 'P0001';
  end if;
  -- "for update" faz os cadastros no mesmo link esperarem a vez (para o limite abaixo valer).
  select instrutor_id into v_instrutor from public.links_publicos
   where codigo = lower(p_codigo) and ativo for update;
  if not found then
    raise exception 'Este link de cadastro não está mais valendo.' using errcode = 'P0002';
  end if;
  -- Trava contra cadastros falsos em massa.
  if (select count(*) from public.alunos where instrutor_id = v_instrutor and status = 'pendente') >= 50 then
    raise exception 'Este professor não está recebendo novos cadastros agora. Tente mais tarde.'
      using errcode = 'P0001';
  end if;

  insert into public.alunos (instrutor_id, user_id, nome, telefone, email, status)
  values (v_instrutor, v_uid, v_nome, v_tel,
          (select left(u.email, 200) from auth.users u where u.id = v_uid), 'pendente')
  returning id into v_aluno;

  -- Rascunho sem dado de saúde: o aluno só preenche depois de aceitar o termo.
  insert into public.anamneses (aluno_id, preenchida_por, dados, status)
  values (v_aluno, 'aluno', jsonb_build_object('nome', v_nome, 'telefone', coalesce(v_tel, '')), 'rascunho');
  return v_aluno;
exception when unique_violation then
  raise exception 'Esta conta já está ligada a um professor.' using errcode = 'P0001';
end;
$$;

revoke execute on function public.ver_link_publico(text) from public;
grant execute on function public.ver_link_publico(text) to anon, authenticated;
revoke execute on function public.entrar_pelo_link(text, text, text) from public, anon;
grant execute on function public.entrar_pelo_link(text, text, text) to authenticated;

-- Avisa a API do Supabase que há funções novas.
notify pgrst, 'reload schema';
