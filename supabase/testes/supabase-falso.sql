-- SÓ PARA OS TESTES LOCAIS (PGlite). NÃO rode no Supabase: lá isso já existe.
-- Imita o mínimo do Supabase: papéis anon/authenticated, esquema auth, auth.users e auth.uid().

create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
grant anon, authenticated, service_role to postgres;

create schema auth;
grant usage on schema auth to anon, authenticated, service_role;

create table auth.users (
  id uuid primary key,
  email text,
  instance_id uuid,
  aud text,
  role text,
  created_at timestamptz default now()
);

-- Igual ao auth.uid() do Supabase.
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;
grant execute on function auth.uid() to anon, authenticated, service_role;

grant usage on schema public to anon, authenticated, service_role;
