-- ============================================================================
-- Ápice: teste do termo e da anamnese preenchida pelo aluno (etapa 1.15).
--
-- Roda só no Postgres local (`npm test`), depois de supabase/termos/publicar-termo-v0.1.sql.
-- Personagens próprios (ids começam com f0/f1/fa):
--   F  = instrutor que pede a anamnese ao aluno f1
--   G  = outro instrutor
--   U  = conta do aluno f1
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.t', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('f0000000-0000-4000-8000-00000000000f', 'instrutor.f@teste.invalid', 'authenticated', 'authenticated'),
  ('fa000000-0000-4000-8000-0000000000fa', 'instrutor.g@teste.invalid', 'authenticated', 'authenticated'),
  ('f1000000-0000-4000-8000-0000000000f1', 'aluno.f1@teste.invalid', 'authenticated', 'authenticated');
insert into public.instrutores (id, nome) values
  ('f0000000-0000-4000-8000-00000000000f', 'Instrutor F'),
  ('fa000000-0000-4000-8000-0000000000fa', 'Instrutor G');
insert into public.alunos (id, instrutor_id, nome, user_id) values
  ('f1f1f1f1-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-00000000000f', 'Aluno f1',
   'f1000000-0000-4000-8000-0000000000f1'),
  ('fafafafa-0000-4000-8000-000000000001', 'fa000000-0000-4000-8000-0000000000fa', 'Aluno de G', null);

create function pg_temp.okt(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.t', (current_setting('teste.t')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;
grant execute on function pg_temp.okt(text, boolean, text) to anon, authenticated;

-- ---------------- O termo publicado ----------------
select pg_temp.okt('termo 0.1 publicado uma vez só e é o mais recente',
  (select count(*) = 1 from public.termos where versao = '0.1')
  and (select versao from public.termos order by publicado_em desc limit 1) = '0.1');

-- ---------------- F pede a anamnese ao aluno (como o app faz) ----------------
select set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-00000000000f","role":"authenticated"}', false);
set role authenticated;
insert into public.anamneses (aluno_id, preenchida_por, status, dados)
  values ('f1f1f1f1-0000-4000-8000-000000000001', 'aluno', 'rascunho', '{"nome":"Aluno f1"}');
select pg_temp.okt('F cria o pedido de anamnese (rascunho do aluno)',
  (select count(*) = 1 from public.anamneses where status = 'rascunho'));
do $$ begin
  begin
    insert into public.anamneses (aluno_id, preenchida_por, status)
      values ('fafafafa-0000-4000-8000-000000000001', 'aluno', 'rascunho');
    perform pg_temp.okt('F não pede anamnese a aluno de outro instrutor', false);
  exception when others then
    perform pg_temp.okt('F não pede anamnese a aluno de outro instrutor', sqlstate = '42501', sqlerrm);
  end;
end $$;

-- ---------------- U (aluno f1) ----------------
select set_config('request.jwt.claims', '{"sub":"f1000000-0000-4000-8000-0000000000f1","role":"authenticated"}', false);
select pg_temp.okt('U lê o termo e vê o pedido', (select count(*) >= 1 from public.termos where versao = '0.1')
  and (select count(*) = 1 from public.anamneses));
do $$ begin
  begin
    update public.anamneses set dados = '{"nome":"Aluno f1","peso":70}';
    perform pg_temp.okt('U não grava dados de saúde antes de aceitar o termo', false);
  exception when others then
    perform pg_temp.okt('U não grava dados de saúde antes de aceitar o termo', sqlstate = '42501', sqlerrm);
  end;
  begin
    insert into public.consentimentos (aluno_id, termo_versao, aceito_por)
      values ('fafafafa-0000-4000-8000-000000000001', '0.1', 'f1000000-0000-4000-8000-0000000000f1');
    perform pg_temp.okt('U não aceita o termo por outro aluno', false);
  exception when others then
    perform pg_temp.okt('U não aceita o termo por outro aluno', sqlstate = '42501', sqlerrm);
  end;
  begin
    insert into public.consentimentos (aluno_id, termo_versao, aceito_por)
      values ('f1f1f1f1-0000-4000-8000-000000000001', '0.1', 'f0000000-0000-4000-8000-00000000000f');
    perform pg_temp.okt('U não registra o aceite em nome de outra pessoa', false);
  exception when others then
    perform pg_temp.okt('U não registra o aceite em nome de outra pessoa', sqlstate = '42501', sqlerrm);
  end;
end $$;

insert into public.consentimentos (aluno_id, termo_versao, aceito_por)
  values ('f1f1f1f1-0000-4000-8000-000000000001', '0.1', 'f1000000-0000-4000-8000-0000000000f1');
select pg_temp.okt('U aceita o termo 0.1', (select count(*) = 1 from public.consentimentos));

with t as (
  update public.anamneses set dados = '{"nome":"Aluno f1","peso":70}', parq = '[false,false]', status = 'pendente'
  returning 1)
select pg_temp.okt('U preenche e envia ao professor (pendente)', (select count(*) = 1 from t));

do $$ begin
  begin
    update public.anamneses set status = 'revisada';
    perform pg_temp.okt('U não marca a anamnese como revisada', false);
  exception when others then
    perform pg_temp.okt('U não marca a anamnese como revisada', sqlstate = '42501', sqlerrm);
  end;
end $$;

with t as (delete from public.consentimentos returning 1)
select pg_temp.okt('U não apaga o aceite pelo app (pede ao professor)', (select count(*) = 0 from t));

-- ---------------- G (outro instrutor) ----------------
select set_config('request.jwt.claims', '{"sub":"fa000000-0000-4000-8000-0000000000fa","role":"authenticated"}', false);
select pg_temp.okt('G não vê a anamnese nem o aceite do aluno de F',
  (select count(*) = 0 from public.anamneses) and (select count(*) = 0 from public.consentimentos));
with t as (update public.anamneses set status = 'revisada' returning 1)
select pg_temp.okt('G não revisa a anamnese do aluno de F', (select count(*) = 0 from t));

-- ---------------- F revisa ----------------
select set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-00000000000f","role":"authenticated"}', false);
select pg_temp.okt('F vê o aceite do termo e a anamnese pendente com os dados do aluno',
  (select termo_versao = '0.1' from public.consentimentos)
  and (select status = 'pendente' and (dados ->> 'peso')::int = 70 from public.anamneses));
with t as (update public.anamneses set status = 'revisada', revisada_em = now() returning 1)
select pg_temp.okt('F marca como revisada', (select count(*) = 1 from t));

-- ---------------- Depois da revisão, o aluno não muda mais ----------------
select set_config('request.jwt.claims', '{"sub":"f1000000-0000-4000-8000-0000000000f1","role":"authenticated"}', false);
with t as (update public.anamneses set dados = '{"peso":999}' returning 1)
select pg_temp.okt('U não altera a anamnese já revisada', (select count(*) = 0 from t));

-- ---------------- Resultado ----------------
reset role;
select set_config('request.jwt.claims', '', false);
select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.t')::jsonb) with ordinality as e(v, i)
 order by n;
