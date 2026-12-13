-- Ápice: "Reportar problema" nos dois apps (Fase 4, teste com alunos reais).
-- Pode rodar mais de uma vez sem problema.

create table if not exists public.feedback (
  id            uuid primary key default gen_random_uuid(),
  -- Preenchidos pelo banco (gatilho abaixo), nunca pelo app.
  user_id       uuid not null references auth.users (id) on delete cascade,
  instrutor_id  uuid references public.instrutores (id) on delete cascade,
  app           text not null check (app in ('aluno', 'instrutor')),
  texto         text not null check (char_length(btrim(texto)) between 3 and 2000),
  tela          text check (char_length(tela) <= 200),
  versao        text check (char_length(versao) <= 60),
  aparelho      text check (char_length(aparelho) <= 300),
  resolvido_em  timestamptz,
  criado_em     timestamptz not null default now()
);
create index if not exists feedback_instrutor_idx on public.feedback (instrutor_id, criado_em desc);
create index if not exists feedback_user_idx on public.feedback (user_id, criado_em desc);

-- Quem enviou e para qual professor vai: o banco decide. Até 20 relatos por dia por pessoa.
create or replace function privado.feedback_antes_de_gravar()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_eu uuid := (select auth.uid());
begin
  if v_eu is null then
    raise exception 'Entre na sua conta para reportar.' using errcode = '42501';
  end if;
  new.user_id := v_eu;
  new.resolvido_em := null;
  new.criado_em := now();
  if exists (select 1 from public.instrutores where id = v_eu) then
    new.app := 'instrutor';
    new.instrutor_id := v_eu;
  else
    new.app := 'aluno';
    new.instrutor_id := (select instrutor_id from public.alunos where user_id = v_eu limit 1);
  end if;
  if (select count(*) from public.feedback
       where user_id = v_eu and criado_em > now() - interval '1 day') >= 20 then
    raise exception 'Você já mandou muitos relatos hoje. Tente amanhã.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists feedback_antes_de_gravar on public.feedback;
create trigger feedback_antes_de_gravar before insert on public.feedback
  for each row execute function privado.feedback_antes_de_gravar();
revoke execute on function privado.feedback_antes_de_gravar() from public, anon, authenticated;

alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select on public.feedback to authenticated;
grant insert (texto, tela, versao, aparelho) on public.feedback to authenticated;
grant update (resolvido_em) on public.feedback to authenticated;
grant select, insert, update, delete on public.feedback to service_role;

drop policy if exists "cada um vê o que mandou e o professor, o dos seus alunos" on public.feedback;
create policy "cada um vê o que mandou e o professor, o dos seus alunos" on public.feedback
  for select to authenticated
  using (user_id = (select auth.uid()) or instrutor_id = (select auth.uid()));

drop policy if exists "quem está logado reporta" on public.feedback;
create policy "quem está logado reporta" on public.feedback
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "o professor marca como resolvido" on public.feedback;
create policy "o professor marca como resolvido" on public.feedback
  for update to authenticated
  using (instrutor_id = (select auth.uid()))
  with check (instrutor_id = (select auth.uid()));

notify pgrst, 'reload schema';
