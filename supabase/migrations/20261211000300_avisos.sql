-- Ápice: avisos no celular do instrutor (quando o aluno envia a anamnese).
-- Quem manda é a função "avisos" (supabase/functions). Pode rodar mais de uma vez sem problema.

-- Cada anamnese avisa uma vez só.
alter table public.anamneses add column if not exists aviso_em timestamptz;

-- Os aparelhos em que o instrutor ligou os avisos.
create table if not exists public.avisos_aparelhos (
  endereco      text primary key check (endereco ~ '^https://' and char_length(endereco) <= 1000),
  instrutor_id  uuid not null default auth.uid() references public.instrutores (id) on delete cascade,
  criado_em     timestamptz not null default now()
);
create index if not exists avisos_aparelhos_instrutor_idx on public.avisos_aparelhos (instrutor_id);

-- A chave que assina os avisos. A função cria sozinha; os apps nunca leem.
create table if not exists public.avisos_chave (
  id       integer primary key default 1 check (id = 1),
  publica  text not null,
  privada  jsonb not null
);

alter table public.avisos_aparelhos enable row level security;
alter table public.avisos_chave enable row level security;
revoke all on public.avisos_aparelhos, public.avisos_chave from anon, authenticated;
grant select, insert, delete on public.avisos_aparelhos to authenticated;
grant select, insert, update, delete on public.avisos_aparelhos, public.avisos_chave to service_role;

drop policy if exists "instrutor cuida dos seus aparelhos" on public.avisos_aparelhos;
create policy "instrutor cuida dos seus aparelhos" on public.avisos_aparelhos
  for all to authenticated
  using (instrutor_id = (select auth.uid()))
  with check (instrutor_id = (select auth.uid()) and (select privado.sou_instrutor()));

drop policy if exists "ninguém lê a chave dos avisos" on public.avisos_chave;
create policy "ninguém lê a chave dos avisos" on public.avisos_chave
  for all to authenticated using (false) with check (false);

notify pgrst, 'reload schema';
