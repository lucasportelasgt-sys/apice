-- ============================================================================
-- Ápice: teste das regras do Storage (bucket "logos") e da edição do perfil.
--
-- Roda só no Postgres local (`npm test`), com o Storage imitado em supabase-falso.sql.
-- No Supabase de verdade, não rode: lá o próprio Storage impede apagar arquivos pelo SQL.
--
-- Personagens: C e D = instrutores; c1 = aluno de C, com conta.
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.s', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('c0000000-0000-4000-8000-00000000000c', 'instrutor.c@teste.invalid', 'authenticated', 'authenticated'),
  ('d0000000-0000-4000-8000-00000000000d', 'instrutor.d@teste.invalid', 'authenticated', 'authenticated'),
  ('c1000000-0000-4000-8000-0000000000c1', 'aluno.c1@teste.invalid', 'authenticated', 'authenticated');
insert into public.instrutores (id, nome) values
  ('c0000000-0000-4000-8000-00000000000c', 'Instrutor C'),
  ('d0000000-0000-4000-8000-00000000000d', 'Instrutor D');
insert into public.alunos (id, instrutor_id, user_id, nome) values
  ('c1c1c1c1-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-00000000000c', 'c1000000-0000-4000-8000-0000000000c1', 'Aluno c1');

-- Anota uma verificação.
create function pg_temp.ok(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.s', (current_setting('teste.s')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;
grant execute on function pg_temp.ok(text, boolean, text) to anon, authenticated;

select pg_temp.ok('bucket logos é público, até 512 KB, só imagens',
  (select public and file_size_limit = 524288 and allowed_mime_types @> array['image/png']
     from storage.buckets where id = 'logos'));

-- ---------------- Instrutor C ----------------
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', false);
set role authenticated;

insert into storage.objects (bucket_id, name) values ('logos', 'c0000000-0000-4000-8000-00000000000c/logo.png');
select pg_temp.ok('C envia o logo na própria pasta',
  (select count(*) = 1 from storage.objects where name = 'c0000000-0000-4000-8000-00000000000c/logo.png'));

do $$ begin
  begin
    insert into storage.objects (bucket_id, name) values ('logos', 'd0000000-0000-4000-8000-00000000000d/logo.png');
    perform pg_temp.ok('C não envia na pasta de D', false);
  exception when others then
    perform pg_temp.ok('C não envia na pasta de D', sqlstate = '42501', sqlerrm);
  end;
  begin
    insert into storage.objects (bucket_id, name) values ('logos', 'logo-solto.png');
    perform pg_temp.ok('C não envia fora de uma pasta', false);
  exception when others then
    perform pg_temp.ok('C não envia fora de uma pasta', sqlstate = '42501', sqlerrm);
  end;
end $$;

update public.instrutores set nome_marca = 'Marca C', whatsapp = '71999990000', cref = '000000-G/BA',
  logo_url = 'https://exemplo.supabase.co/storage/v1/object/public/logos/c0000000-0000-4000-8000-00000000000c/logo.png'
  where id = 'c0000000-0000-4000-8000-00000000000c';
select pg_temp.ok('C edita o próprio perfil (marca, WhatsApp, CREF, logo)',
  (select nome_marca = 'Marca C' and cref = '000000-G/BA' from public.instrutores
     where id = 'c0000000-0000-4000-8000-00000000000c'));

-- ---------------- Instrutor D ----------------
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-4000-8000-00000000000d","role":"authenticated"}', false);

with t as (update storage.objects set metadata = '{"x":1}' where bucket_id = 'logos' returning 1)
select pg_temp.ok('D não troca o logo de C', (select count(*) = 0 from t));
with t as (delete from storage.objects where bucket_id = 'logos' returning 1)
select pg_temp.ok('D não apaga o logo de C', (select count(*) = 0 from t));
select pg_temp.ok('D não lista a pasta de C pelo login', (select count(*) = 0 from storage.objects));
with t as (update public.instrutores set nome_marca = 'invadido' where id = 'c0000000-0000-4000-8000-00000000000c' returning 1)
select pg_temp.ok('D não edita o perfil de C', (select count(*) = 0 from t));

-- ---------------- Aluno c1 ----------------
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-4000-8000-0000000000c1","role":"authenticated"}', false);
do $$ begin
  begin
    insert into storage.objects (bucket_id, name) values ('logos', 'c1000000-0000-4000-8000-0000000000c1/logo.png');
    perform pg_temp.ok('aluno não envia logo', false);
  exception when others then
    perform pg_temp.ok('aluno não envia logo', sqlstate = '42501', sqlerrm);
  end;
end $$;
with t as (update public.instrutores set nome_marca = 'aluno mudou' returning 1)
select pg_temp.ok('aluno não edita o perfil do instrutor', (select count(*) = 0 from t));

-- ---------------- Visitante ----------------
reset role;
select set_config('request.jwt.claims', '', false);
set role anon;
do $$ begin
  begin
    insert into storage.objects (bucket_id, name) values ('logos', 'c0000000-0000-4000-8000-00000000000c/outro.png');
    perform pg_temp.ok('visitante não envia logo', false);
  exception when others then
    perform pg_temp.ok('visitante não envia logo', sqlstate = '42501', sqlerrm);
  end;
end $$;

-- ---------------- C apaga o próprio logo ----------------
reset role;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', false);
set role authenticated;
with t as (delete from storage.objects where bucket_id = 'logos' returning 1)
select pg_temp.ok('C apaga o próprio logo', (select count(*) = 1 from t));

-- ---------------- Resultado ----------------
reset role;
select set_config('request.jwt.claims', '', false);
select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.s')::jsonb) with ordinality as e(v, i)
 order by n;
