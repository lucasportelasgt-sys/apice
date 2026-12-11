-- Ápice: pagamentos pelo Mercado Pago.
-- Os apps só leem as cobranças; quem grava é a função "mercado-pago" (supabase/functions).
-- Pode rodar mais de uma vez sem problema.

-- O instrutor liga e desliga no Perfil.
alter table public.instrutores add column if not exists mp_ativo boolean not null default false;

-- Número do pagamento no Mercado Pago (vazio nos que o instrutor registra à mão).
alter table public.pagamentos add column if not exists mp_id text;
create unique index if not exists pagamentos_mp_id on public.pagamentos (mp_id);

-- ---------------- Preços por modalidade ----------------
create table if not exists public.planos (
  instrutor_id  uuid not null references public.instrutores (id) on delete cascade,
  modalidade    text not null check (modalidade in ('musculacao', 'corrida', 'combo')),
  valor         numeric(10, 2) not null check (valor between 1 and 10000),
  ativo         boolean not null default true,
  primary key (instrutor_id, modalidade)
);

-- ---------------- Assinaturas no cartão ----------------
create table if not exists public.assinaturas (
  id                uuid primary key default gen_random_uuid(),
  aluno_id          uuid not null references public.alunos (id) on delete cascade,
  instrutor_id      uuid not null references public.instrutores (id) on delete cascade,
  plano             text not null,
  valor             numeric(10, 2) not null,
  status            text not null default 'pendente' check (status in ('pendente', 'ativa', 'pausada', 'cancelada')),
  mp_id             text unique,
  proxima_cobranca  date,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now()
);
-- Uma assinatura valendo por aluno: ninguém é cobrado duas vezes.
create unique index if not exists assinaturas_uma_por_aluno on public.assinaturas (aluno_id) where status <> 'cancelada';
create index if not exists assinaturas_instrutor_idx on public.assinaturas (instrutor_id);

-- ---------------- Cobranças por Pix ----------------
create table if not exists public.cobrancas_pix (
  id            uuid primary key default gen_random_uuid(),
  aluno_id      uuid not null references public.alunos (id) on delete cascade,
  instrutor_id  uuid not null references public.instrutores (id) on delete cascade,
  plano         text not null,
  valor         numeric(10, 2) not null,
  referencia    text not null check (referencia ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  status        text not null default 'pendente' check (status in ('pendente', 'paga', 'cancelada')),
  mp_id         text unique,
  codigo        text,
  link          text,
  expira_em     timestamptz not null,
  criado_em     timestamptz not null default now()
);
create index if not exists cobrancas_pix_aluno_idx on public.cobrancas_pix (aluno_id);
create index if not exists cobrancas_pix_instrutor_idx on public.cobrancas_pix (instrutor_id);

-- ---------------- Regras de acesso ----------------
alter table public.planos enable row level security;
alter table public.assinaturas enable row level security;
alter table public.cobrancas_pix enable row level security;

revoke all on public.planos, public.assinaturas, public.cobrancas_pix from anon, authenticated;
grant select, insert, update, delete on public.planos to authenticated;
grant select on public.assinaturas, public.cobrancas_pix to authenticated;
grant select, insert, update, delete on public.planos, public.assinaturas, public.cobrancas_pix to service_role;

drop policy if exists "instrutor gerencia os seus preços" on public.planos;
create policy "instrutor gerencia os seus preços" on public.planos
  for all to authenticated
  using (instrutor_id = (select auth.uid()))
  with check (instrutor_id = (select auth.uid()) and (select privado.sou_instrutor()));
drop policy if exists "aluno vê os preços do seu instrutor" on public.planos;
create policy "aluno vê os preços do seu instrutor" on public.planos
  for select to authenticated using (ativo and instrutor_id = (select privado.meu_instrutor()));

drop policy if exists "instrutor vê as assinaturas dos seus alunos" on public.assinaturas;
create policy "instrutor vê as assinaturas dos seus alunos" on public.assinaturas
  for select to authenticated using (privado.sou_instrutor_de(aluno_id));
drop policy if exists "aluno vê as próprias assinaturas" on public.assinaturas;
create policy "aluno vê as próprias assinaturas" on public.assinaturas
  for select to authenticated using (privado.sou_o_aluno(aluno_id));

drop policy if exists "instrutor vê os Pix dos seus alunos" on public.cobrancas_pix;
create policy "instrutor vê os Pix dos seus alunos" on public.cobrancas_pix
  for select to authenticated using (privado.sou_instrutor_de(aluno_id));
drop policy if exists "aluno vê os próprios Pix" on public.cobrancas_pix;
create policy "aluno vê os próprios Pix" on public.cobrancas_pix
  for select to authenticated using (privado.sou_o_aluno(aluno_id));

-- ---------------- Não apagar quem ainda é cobrado ----------------
-- Apagar o aluno apagaria a assinatura daqui, mas o Mercado Pago continuaria cobrando.
create or replace function privado.alunos_antes_de_apagar()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.assinaturas where aluno_id = old.id and status <> 'cancelada') then
    raise exception 'Cancele a assinatura deste aluno antes de excluir: o cartão dele continuaria sendo cobrado.'
      using errcode = 'P0001';
  end if;
  return old;
end;
$$;
revoke execute on function privado.alunos_antes_de_apagar() from public, authenticated;
create or replace trigger alunos_antes_de_apagar
  before delete on public.alunos
  for each row execute function privado.alunos_antes_de_apagar();

notify pgrst, 'reload schema';
