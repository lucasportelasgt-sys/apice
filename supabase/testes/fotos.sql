-- ============================================================================
-- Ápice: teste das fotos de evolução. Roda só no Postgres local (`npm test`),
-- depois de supabase/termos/publicar-termo-v0.1.sql, com o Storage imitado.
--   F = instrutor   G = outro instrutor   P = aluno de F (aceitou o termo)
--   Q = aluno de F (não aceitou)   Z = aluno de G
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.ft', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('cf000000-0000-4000-8000-0000000000f0', 'ft.f@teste.invalid', 'authenticated', 'authenticated'),
  ('cf000000-0000-4000-8000-0000000000f9', 'ft.g@teste.invalid', 'authenticated', 'authenticated'),
  ('cf100000-0000-4000-8000-0000000000f1', 'ft.p@teste.invalid', 'authenticated', 'authenticated'),
  ('cf200000-0000-4000-8000-0000000000f2', 'ft.q@teste.invalid', 'authenticated', 'authenticated'),
  ('cf300000-0000-4000-8000-0000000000f3', 'ft.z@teste.invalid', 'authenticated', 'authenticated');
insert into public.instrutores (id, nome) values
  ('cf000000-0000-4000-8000-0000000000f0', 'Ft F'),
  ('cf000000-0000-4000-8000-0000000000f9', 'Ft G');
insert into public.alunos (id, instrutor_id, user_id, nome) values
  ('cfa00000-0000-4000-8000-0000000000a1', 'cf000000-0000-4000-8000-0000000000f0', 'cf100000-0000-4000-8000-0000000000f1', 'Ft P'),
  ('cfa00000-0000-4000-8000-0000000000a2', 'cf000000-0000-4000-8000-0000000000f0', 'cf200000-0000-4000-8000-0000000000f2', 'Ft Q'),
  ('cfa00000-0000-4000-8000-0000000000a3', 'cf000000-0000-4000-8000-0000000000f9', 'cf300000-0000-4000-8000-0000000000f3', 'Ft Z');
insert into public.consentimentos (aluno_id, termo_versao)
  select id, (select versao from public.termos order by publicado_em desc limit 1)
    from public.alunos where id in ('cfa00000-0000-4000-8000-0000000000a1', 'cfa00000-0000-4000-8000-0000000000a3');

create function pg_temp.okft(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.ft', (current_setting('teste.ft')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;
grant execute on function pg_temp.okft(text, boolean, text) to authenticated, anon;
create function pg_temp.recusaft(p_teste text, p_sql text, p_codigo text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    perform pg_temp.okft(p_teste, sqlstate = p_codigo, sqlstate || ' ' || sqlerrm);
    return;
  end;
  perform pg_temp.okft(p_teste, false, 'não deu erro');
end;
$$;
grant execute on function pg_temp.recusaft(text, text, text) to authenticated, anon;

select pg_temp.okft('bucket fotos é privado, até 3 MB, só JPEG e WebP',
  (select not public and file_size_limit = 3145728 and allowed_mime_types = array['image/jpeg', 'image/webp']
     from storage.buckets where id = 'fotos'));

-- ---------------- Aluno P ----------------
select set_config('request.jwt.claims', '{"sub":"cf100000-0000-4000-8000-0000000000f1","role":"authenticated"}', false);
set role authenticated;
insert into storage.objects (bucket_id, name) values ('fotos', 'cfa00000-0000-4000-8000-0000000000a1/2026-12-14-frente.jpg');
insert into public.fotos (aluno_id, caminho, data, angulo)
  values ('cfa00000-0000-4000-8000-0000000000a1', 'cfa00000-0000-4000-8000-0000000000a1/2026-12-14-frente.jpg', '2026-12-14', 'frente');
select pg_temp.okft('P envia a própria foto (arquivo e registro)',
  (select count(*) = 1 from public.fotos) and (select count(*) = 1 from storage.objects where bucket_id = 'fotos'));
select pg_temp.okft('o banco anota quem enviou',
  (select criado_por = 'cf100000-0000-4000-8000-0000000000f1' from public.fotos));
select pg_temp.recusaft('P não envia na pasta de Q',
  $$insert into storage.objects (bucket_id, name) values ('fotos', 'cfa00000-0000-4000-8000-0000000000a2/x.jpg')$$, '42501');
select pg_temp.recusaft('P não envia fora de uma pasta de aluno',
  $$insert into storage.objects (bucket_id, name) values ('fotos', 'solta.jpg')$$, '42501');
select pg_temp.recusaft('P não registra foto de Q',
  $$insert into public.fotos (aluno_id, caminho) values ('cfa00000-0000-4000-8000-0000000000a2', 'cfa00000-0000-4000-8000-0000000000a2/x.jpg')$$, '42501');
select pg_temp.recusaft('o caminho fica na pasta do próprio aluno',
  $$insert into public.fotos (aluno_id, caminho) values ('cfa00000-0000-4000-8000-0000000000a1', 'cfa00000-0000-4000-8000-0000000000a2/x.jpg')$$, '23514');
select pg_temp.recusaft('P não escolhe quem enviou',
  $$insert into public.fotos (aluno_id, caminho, criado_por) values ('cfa00000-0000-4000-8000-0000000000a1', 'cfa00000-0000-4000-8000-0000000000a1/y.jpg', 'cf000000-0000-4000-8000-0000000000f0')$$, '42501');
select pg_temp.recusaft('P não muda a data de uma foto (só apaga e envia de novo)',
  $$update public.fotos set data = '2026-01-01'$$, '42501');

-- ---------------- Aluno Q (sem termo aceito) ----------------
select set_config('request.jwt.claims', '{"sub":"cf200000-0000-4000-8000-0000000000f2","role":"authenticated"}', false);
select pg_temp.okft('Q não vê as fotos de P', (select count(*) = 0 from public.fotos)
  and (select count(*) = 0 from storage.objects where bucket_id = 'fotos'));
select pg_temp.recusaft('Q, sem o termo aceito, não envia foto',
  $$insert into storage.objects (bucket_id, name) values ('fotos', 'cfa00000-0000-4000-8000-0000000000a2/q.jpg')$$, '42501');
select pg_temp.recusaft('Q, sem o termo aceito, não registra foto',
  $$insert into public.fotos (aluno_id, caminho) values ('cfa00000-0000-4000-8000-0000000000a2', 'cfa00000-0000-4000-8000-0000000000a2/q.jpg')$$, '42501');

-- ---------------- Instrutor F ----------------
select set_config('request.jwt.claims', '{"sub":"cf000000-0000-4000-8000-0000000000f0","role":"authenticated"}', false);
select pg_temp.okft('F vê a foto do aluno dele', (select count(*) = 1 from public.fotos)
  and (select count(*) = 1 from storage.objects where bucket_id = 'fotos'));
insert into storage.objects (bucket_id, name) values ('fotos', 'cfa00000-0000-4000-8000-0000000000a1/2026-12-14-lado.jpg');
insert into public.fotos (aluno_id, caminho, angulo)
  values ('cfa00000-0000-4000-8000-0000000000a1', 'cfa00000-0000-4000-8000-0000000000a1/2026-12-14-lado.jpg', 'lado');
select pg_temp.okft('F envia foto do aluno dele (na avaliação)', (select count(*) = 2 from public.fotos));
select pg_temp.recusaft('F não envia foto do aluno de G',
  $$insert into storage.objects (bucket_id, name) values ('fotos', 'cfa00000-0000-4000-8000-0000000000a3/f.jpg')$$, '42501');

-- ---------------- Instrutor G ----------------
select set_config('request.jwt.claims', '{"sub":"cf000000-0000-4000-8000-0000000000f9","role":"authenticated"}', false);
select pg_temp.okft('G não vê as fotos dos alunos de F', (select count(*) = 0 from public.fotos)
  and (select count(*) = 0 from storage.objects where bucket_id = 'fotos'));
delete from public.fotos;
delete from storage.objects where bucket_id = 'fotos';
reset role;
select pg_temp.okft('G não apaga as fotos dos alunos de F', (select count(*) = 2 from public.fotos)
  and (select count(*) = 2 from storage.objects where bucket_id = 'fotos'));

-- ---------------- Aluno P apaga ----------------
select set_config('request.jwt.claims', '{"sub":"cf100000-0000-4000-8000-0000000000f1","role":"authenticated"}', false);
set role authenticated;
delete from public.fotos where angulo = 'lado';
delete from storage.objects where name = 'cfa00000-0000-4000-8000-0000000000a1/2026-12-14-lado.jpg';
reset role;
select pg_temp.okft('P apaga uma foto dele (arquivo e registro)', (select count(*) = 1 from public.fotos)
  and (select count(*) = 1 from storage.objects where bucket_id = 'fotos'));

-- Sem login, nada
select set_config('request.jwt.claims', '', false);
set role anon;
select pg_temp.recusaft('sem login não lê as fotos', $$select 1 from public.fotos$$, '42501');
select pg_temp.okft('sem login não vê os arquivos', (select count(*) = 0 from storage.objects where bucket_id = 'fotos'));

reset role;
-- Apagar o aluno apaga os registros das fotos.
delete from public.alunos where id = 'cfa00000-0000-4000-8000-0000000000a1';
select pg_temp.okft('apagar o aluno apaga os registros das fotos', (select count(*) = 0 from public.fotos));

select set_config('request.jwt.claims', '', false);
select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.ft')::jsonb) with ordinality as e(v, i)
 order by n;
