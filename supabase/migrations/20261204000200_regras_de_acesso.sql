-- Ápice: regras de acesso por linha (RLS).
-- Resumo:
--   * o instrutor só acessa os próprios alunos e tudo o que é deles;
--   * o aluno só acessa os próprios dados;
--   * visitante sem login (anon) não acessa nada.
-- As funções auxiliares ficam no esquema "privado", que a API do Supabase não expõe.

create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;

-- ---------------- Funções auxiliares ----------------
-- "security definer" = rodam com permissão do dono, para não cair em laço de RLS.
-- "search_path = ''" = nomes sempre completos, contra truques de esquema.

create or replace function privado.sou_instrutor()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.instrutores where id = (select auth.uid()));
$$;

create or replace function privado.sou_instrutor_de(p_aluno uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.alunos
    where id = p_aluno and instrutor_id = (select auth.uid())
  );
$$;

create or replace function privado.sou_o_aluno(p_aluno uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.alunos
    where id = p_aluno and user_id = (select auth.uid())
  );
$$;

-- Instrutor do aluno logado (para o aluno ver nome, marca, WhatsApp e vídeos dele).
create or replace function privado.meu_instrutor()
returns uuid language sql stable security definer set search_path = '' as $$
  select instrutor_id from public.alunos where user_id = (select auth.uid()) limit 1;
$$;

create or replace function privado.dono_do_registro(p_registro uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select aluno_id from public.registros where id = p_registro;
$$;

-- O aluno aceitou a versão mais recente do termo?
create or replace function privado.tem_consentimento(p_aluno uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.consentimentos c
    where c.aluno_id = p_aluno
      and c.termo_versao = (select versao from public.termos order by publicado_em desc limit 1)
  );
$$;

grant execute on all functions in schema privado to authenticated;

-- ---------------- Funções que os apps chamam (RPC) ----------------

-- 'instrutor', 'aluno' ou null.
create or replace function public.meu_perfil()
returns text language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.instrutores where id = (select auth.uid())) then 'instrutor'
    when exists (select 1 from public.alunos where user_id = (select auth.uid())) then 'aluno'
    else null
  end;
$$;

-- O aluno logado aceita o convite: a conta fica ligada ao aluno e ao instrutor.
create or replace function public.aceitar_convite(p_token text)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_convite public.convites%rowtype;
begin
  if v_uid is null then
    raise exception 'É preciso entrar na conta para aceitar o convite.' using errcode = '28000';
  end if;
  select * into v_convite from public.convites where token = p_token for update;
  if not found then
    raise exception 'Convite não encontrado.' using errcode = 'P0002';
  end if;
  if v_convite.usado_em is not null then
    raise exception 'Este convite já foi usado.' using errcode = 'P0001';
  end if;
  if v_convite.expira_em < now() then
    raise exception 'Este convite expirou. Peça um novo ao seu professor.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.alunos where user_id = v_uid and id <> v_convite.aluno_id) then
    raise exception 'Esta conta já está ligada a outro cadastro de aluno.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.instrutores where id = v_uid) then
    raise exception 'Uma conta de instrutor não pode aceitar convite de aluno.' using errcode = 'P0001';
  end if;
  update public.alunos set user_id = v_uid where id = v_convite.aluno_id and user_id is null;
  if not found then
    raise exception 'Este cadastro de aluno já tem uma conta.' using errcode = 'P0001';
  end if;
  update public.convites set usado_em = now(), usado_por = v_uid where token = p_token;
  return v_convite.aluno_id;
end;
$$;

-- O aluno marca como lido um comentário do instrutor (só isso: não muda o texto).
create or replace function public.marcar_comentario_lido(p_comentario uuid)
returns void language sql volatile security definer set search_path = '' as $$
  update public.comentarios c set lido_em = coalesce(c.lido_em, now())
  where c.id = p_comentario
    and privado.sou_o_aluno(privado.dono_do_registro(c.registro_id));
$$;

revoke execute on function public.meu_perfil() from public, anon;
revoke execute on function public.aceitar_convite(text) from public, anon;
revoke execute on function public.marcar_comentario_lido(uuid) from public, anon;
grant execute on function public.meu_perfil() to authenticated;
grant execute on function public.aceitar_convite(text) to authenticated;
grant execute on function public.marcar_comentario_lido(uuid) to authenticated;

-- ---------------- Permissões das tabelas ----------------
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

alter table public.instrutores       enable row level security;
alter table public.alunos            enable row level security;
alter table public.convites          enable row level security;
alter table public.termos            enable row level security;
alter table public.consentimentos    enable row level security;
alter table public.anamneses         enable row level security;
alter table public.avaliacoes        enable row level security;
alter table public.fichas            enable row level security;
alter table public.registros         enable row level security;
alter table public.comentarios       enable row level security;
alter table public.alertas           enable row level security;
alter table public.pagamentos        enable row level security;
alter table public.modelos           enable row level security;
alter table public.videos_exercicios enable row level security;

-- ---------------- instrutores ----------------
create policy "instrutor vê o próprio perfil" on public.instrutores
  for select to authenticated using (id = (select auth.uid()));
create policy "instrutor edita o próprio perfil" on public.instrutores
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "aluno vê o seu instrutor" on public.instrutores
  for select to authenticated using (id = (select privado.meu_instrutor()));

-- ---------------- alunos ----------------
create policy "instrutor gerencia os seus alunos" on public.alunos
  for all to authenticated
  using (instrutor_id = (select auth.uid()))
  with check (instrutor_id = (select auth.uid()) and (select privado.sou_instrutor()));
create policy "aluno vê o próprio cadastro" on public.alunos
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------------- convites ----------------
create policy "instrutor gerencia os seus convites" on public.convites
  for all to authenticated
  using (instrutor_id = (select auth.uid()))
  with check (instrutor_id = (select auth.uid()) and privado.sou_instrutor_de(aluno_id));

-- ---------------- termos ----------------
create policy "todos com login leem os termos" on public.termos
  for select to authenticated using (true);

-- ---------------- consentimentos ----------------
create policy "aluno aceita o termo" on public.consentimentos
  for insert to authenticated
  with check (privado.sou_o_aluno(aluno_id) and aceito_por = (select auth.uid()));
create policy "aluno vê os próprios consentimentos" on public.consentimentos
  for select to authenticated using (privado.sou_o_aluno(aluno_id));
create policy "instrutor vê os consentimentos dos seus alunos" on public.consentimentos
  for select to authenticated using (privado.sou_instrutor_de(aluno_id));

-- ---------------- anamneses ----------------
create policy "instrutor gerencia as anamneses dos seus alunos" on public.anamneses
  for all to authenticated
  using (privado.sou_instrutor_de(aluno_id))
  with check (privado.sou_instrutor_de(aluno_id));
create policy "aluno vê as próprias anamneses" on public.anamneses
  for select to authenticated using (privado.sou_o_aluno(aluno_id));
-- Dado de saúde: só depois de aceitar o termo, e o aluno não pode marcar como revisada.
create policy "aluno preenche a própria anamnese" on public.anamneses
  for insert to authenticated
  with check (
    privado.sou_o_aluno(aluno_id)
    and preenchida_por = 'aluno'
    and status in ('rascunho', 'pendente')
    and privado.tem_consentimento(aluno_id)
  );
create policy "aluno edita a anamnese antes da revisão" on public.anamneses
  for update to authenticated
  using (privado.sou_o_aluno(aluno_id) and preenchida_por = 'aluno' and status in ('rascunho', 'pendente'))
  with check (
    privado.sou_o_aluno(aluno_id)
    and preenchida_por = 'aluno'
    and status in ('rascunho', 'pendente')
    and privado.tem_consentimento(aluno_id)
  );

-- ---------------- avaliacoes ----------------
create policy "instrutor gerencia as avaliações dos seus alunos" on public.avaliacoes
  for all to authenticated
  using (privado.sou_instrutor_de(aluno_id))
  with check (privado.sou_instrutor_de(aluno_id));
create policy "aluno vê as próprias avaliações" on public.avaliacoes
  for select to authenticated using (privado.sou_o_aluno(aluno_id));

-- ---------------- fichas ----------------
create policy "instrutor gerencia as fichas dos seus alunos" on public.fichas
  for all to authenticated
  using (instrutor_id = (select auth.uid()) and privado.sou_instrutor_de(aluno_id))
  with check (instrutor_id = (select auth.uid()) and privado.sou_instrutor_de(aluno_id));
create policy "aluno vê as próprias fichas" on public.fichas
  for select to authenticated using (privado.sou_o_aluno(aluno_id));

-- ---------------- registros ----------------
create policy "instrutor gerencia os registros dos seus alunos" on public.registros
  for all to authenticated
  using (privado.sou_instrutor_de(aluno_id))
  with check (privado.sou_instrutor_de(aluno_id));
create policy "aluno vê os próprios registros" on public.registros
  for select to authenticated using (privado.sou_o_aluno(aluno_id));
create policy "aluno cria os próprios registros" on public.registros
  for insert to authenticated
  with check (privado.sou_o_aluno(aluno_id) and origem in ('aluno', 'strava'));
create policy "aluno edita os próprios registros" on public.registros
  for update to authenticated
  using (privado.sou_o_aluno(aluno_id))
  with check (privado.sou_o_aluno(aluno_id) and origem in ('aluno', 'strava'));
create policy "aluno apaga os próprios registros" on public.registros
  for delete to authenticated using (privado.sou_o_aluno(aluno_id));

-- ---------------- comentarios ----------------
create policy "instrutor comenta nos registros dos seus alunos" on public.comentarios
  for insert to authenticated
  with check (
    autor_id = (select auth.uid())
    and privado.sou_instrutor_de(privado.dono_do_registro(registro_id))
  );
create policy "instrutor vê os comentários dos seus alunos" on public.comentarios
  for select to authenticated
  using (privado.sou_instrutor_de(privado.dono_do_registro(registro_id)));
create policy "instrutor edita e apaga os próprios comentários" on public.comentarios
  for update to authenticated
  using (autor_id = (select auth.uid()))
  with check (autor_id = (select auth.uid()) and privado.sou_instrutor_de(privado.dono_do_registro(registro_id)));
create policy "instrutor apaga os próprios comentários" on public.comentarios
  for delete to authenticated using (autor_id = (select auth.uid()));
create policy "aluno vê os comentários dos próprios registros" on public.comentarios
  for select to authenticated
  using (privado.sou_o_aluno(privado.dono_do_registro(registro_id)));

-- ---------------- alertas ----------------
-- Criados só pelo gatilho do banco. O instrutor lê e marca como resolvido.
create policy "instrutor vê os seus alertas" on public.alertas
  for select to authenticated using (instrutor_id = (select auth.uid()));
create policy "instrutor resolve os seus alertas" on public.alertas
  for update to authenticated
  using (instrutor_id = (select auth.uid()))
  with check (instrutor_id = (select auth.uid()) and privado.sou_instrutor_de(aluno_id));

-- ---------------- pagamentos ----------------
create policy "instrutor gerencia os pagamentos dos seus alunos" on public.pagamentos
  for all to authenticated
  using (privado.sou_instrutor_de(aluno_id))
  with check (privado.sou_instrutor_de(aluno_id));
create policy "aluno vê os próprios pagamentos" on public.pagamentos
  for select to authenticated using (privado.sou_o_aluno(aluno_id));

-- ---------------- modelos ----------------
create policy "instrutor gerencia os seus modelos" on public.modelos
  for all to authenticated
  using (instrutor_id = (select auth.uid()))
  with check (instrutor_id = (select auth.uid()) and (select privado.sou_instrutor()));

-- ---------------- videos_exercicios ----------------
create policy "instrutor gerencia os seus vídeos" on public.videos_exercicios
  for all to authenticated
  using (instrutor_id = (select auth.uid()))
  with check (instrutor_id = (select auth.uid()) and (select privado.sou_instrutor()));
create policy "aluno vê os vídeos do seu instrutor" on public.videos_exercicios
  for select to authenticated using (instrutor_id = (select privado.meu_instrutor()));
