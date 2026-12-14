-- ============================================================================
-- Ápice: fotos de evolução do aluno (Fase 5, beta).
--
-- Fotos do corpo são dado pessoal sensível (LGPD). Por isso:
-- - o bucket "fotos" é PRIVADO: não existe link público, a foto só abre com login;
-- - cada foto fica em fotos/<id do aluno>/<arquivo>;
-- - só o próprio aluno e o professor dele veem, enviam e apagam;
-- - só entra foto de aluno que aceitou o termo mais recente;
-- - a tabela public.fotos guarda a data e o ângulo de cada foto.
-- Pode ser rodado mais de uma vez sem problema.
-- ============================================================================

-- Quem pode mexer nas fotos deste aluno: ele mesmo ou o professor dele.
create or replace function privado.pode_ver_fotos(p_aluno uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.alunos
    where id = p_aluno
      and (user_id = (select auth.uid()) or instrutor_id = (select auth.uid()))
  );
$$;

-- O mesmo, a partir do nome da pasta no Storage (texto que pode não ser um id).
create or replace function privado.pode_ver_pasta_de_fotos(p_pasta text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.alunos
    where id::text = p_pasta
      and (user_id = (select auth.uid()) or instrutor_id = (select auth.uid()))
  );
$$;
-- Enviar: além disso, o aluno precisa ter aceitado o termo mais recente.
create or replace function privado.pode_enviar_na_pasta_de_fotos(p_pasta text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.alunos a
    where a.id::text = p_pasta
      and (a.user_id = (select auth.uid()) or a.instrutor_id = (select auth.uid()))
      and privado.tem_consentimento(a.id)
  );
$$;
grant execute on function privado.pode_ver_fotos(uuid) to authenticated;
grant execute on function privado.pode_enviar_na_pasta_de_fotos(text) to authenticated;
grant execute on function privado.pode_ver_pasta_de_fotos(text) to authenticated;

create table if not exists public.fotos (
  id         uuid primary key default gen_random_uuid(),
  aluno_id   uuid not null references public.alunos (id) on delete cascade,
  caminho    text not null unique check (char_length(caminho) <= 200),
  data       date not null default current_date,
  angulo     text not null default 'frente' check (angulo in ('frente', 'lado', 'costas', 'outro')),
  criado_por uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em  timestamptz not null default now(),
  -- O arquivo fica sempre na pasta do próprio aluno.
  constraint fotos_na_pasta_do_aluno check (caminho like aluno_id::text || '/%')
);
create index if not exists fotos_aluno_idx on public.fotos (aluno_id, data desc);
create index if not exists fotos_criado_por_idx on public.fotos (criado_por);

alter table public.fotos enable row level security;
revoke all on public.fotos from anon, authenticated;
grant select, delete on public.fotos to authenticated;
grant insert (aluno_id, caminho, data, angulo) on public.fotos to authenticated;
grant select, insert, update, delete on public.fotos to service_role;

drop policy if exists "fotos: o aluno e o professor dele veem" on public.fotos;
create policy "fotos: o aluno e o professor dele veem" on public.fotos
  for select to authenticated
  using ((select privado.pode_ver_fotos(aluno_id)));

drop policy if exists "fotos: o aluno e o professor dele enviam, com o termo aceito" on public.fotos;
create policy "fotos: o aluno e o professor dele enviam, com o termo aceito" on public.fotos
  for insert to authenticated
  with check (
    (select privado.pode_ver_fotos(aluno_id))
    and (select privado.tem_consentimento(aluno_id))
  );

drop policy if exists "fotos: o aluno e o professor dele apagam" on public.fotos;
create policy "fotos: o aluno e o professor dele apagam" on public.fotos
  for delete to authenticated
  using ((select privado.pode_ver_fotos(aluno_id)));

-- ---------------- Storage ----------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 3145728, array['image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "fotos: aluno e professor veem a pasta do aluno" on storage.objects;
create policy "fotos: aluno e professor veem a pasta do aluno" on storage.objects
  for select to authenticated
  using (bucket_id = 'fotos' and (select privado.pode_ver_pasta_de_fotos((storage.foldername(name))[1])));

drop policy if exists "fotos: aluno e professor enviam na pasta do aluno" on storage.objects;
create policy "fotos: aluno e professor enviam na pasta do aluno" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'fotos'
    and (select privado.pode_enviar_na_pasta_de_fotos((storage.foldername(name))[1]))
  );

drop policy if exists "fotos: aluno e professor apagam na pasta do aluno" on storage.objects;
create policy "fotos: aluno e professor apagam na pasta do aluno" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos' and (select privado.pode_ver_pasta_de_fotos((storage.foldername(name))[1])));

notify pgrst, 'reload schema';
