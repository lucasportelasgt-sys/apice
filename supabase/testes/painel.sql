-- ============================================================================
-- Ápice: teste do painel do dia e dos comentários, do jeito que o app usa (etapa 1.16).
--
-- Roda só no Postgres local (`npm test`). Personagens próprios (ids começam com 90 a 94):
--   H  = instrutor do aluno h1
--   I  = outro instrutor
--   V  = conta do aluno h1
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.p', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('90000000-0000-4000-8000-000000000090', 'instrutor.h@teste.invalid', 'authenticated', 'authenticated'),
  ('91000000-0000-4000-8000-000000000091', 'instrutor.i@teste.invalid', 'authenticated', 'authenticated'),
  ('92000000-0000-4000-8000-000000000092', 'aluno.h1@teste.invalid', 'authenticated', 'authenticated');
insert into public.instrutores (id, nome) values
  ('90000000-0000-4000-8000-000000000090', 'Instrutor H'),
  ('91000000-0000-4000-8000-000000000091', 'Instrutor I');
insert into public.alunos (id, instrutor_id, nome, user_id) values
  ('93939393-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000090', 'Aluno h1',
   '92000000-0000-4000-8000-000000000092');
insert into public.fichas (id, aluno_id, instrutor_id, inicio, semanas, ativa, plano) values
  ('94949494-0000-4000-8000-000000000001', '93939393-0000-4000-8000-000000000001',
   '90000000-0000-4000-8000-000000000090', current_date - 14, 8, true, '{}');

create function pg_temp.okp(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.p', (current_setting('teste.p')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;
grant execute on function pg_temp.okp(text, boolean, text) to anon, authenticated;

-- ---------------- V (aluno h1) registra dois treinos ----------------
select set_config('request.jwt.claims', '{"sub":"92000000-0000-4000-8000-000000000092","role":"authenticated"}', false);
set role authenticated;
insert into public.registros (id, ficha_id, aluno_id, data, tipo, letra, dor, origem) values
  ('95959595-0000-4000-8000-000000000001', '94949494-0000-4000-8000-000000000001',
   '93939393-0000-4000-8000-000000000001', current_date - 1, 'forca', 'A',
   '[{"regiao":"joelho","intensidade":8}]', 'aluno');
insert into public.registros (id, ficha_id, aluno_id, data, tipo, pse, km, origem) values
  ('95959595-0000-4000-8000-000000000002', '94949494-0000-4000-8000-000000000001',
   '93939393-0000-4000-8000-000000000001', current_date, 'corrida', 9, 5, 'aluno');

-- ---------------- H vê os alertas abertos (como a tela Hoje busca) ----------------
select set_config('request.jwt.claims', '{"sub":"90000000-0000-4000-8000-000000000090","role":"authenticated"}', false);
select pg_temp.okp('H vê 2 alertas abertos: dor forte e esforço alto',
  (select count(*) = 2 from public.alertas where resolvido_em is null)
  and (select destaque and detalhe like 'Dor (joelho) 8%/10 em %' from public.alertas where tipo = 'dor')
  and exists (select 1 from public.alertas where tipo = 'pse_alto' and detalhe like 'PSE 9%/10 em %'));
select set_config('teste.alerta', (select id::text from public.alertas where tipo = 'dor'), false);

-- ---------------- I não vê nem resolve ----------------
select set_config('request.jwt.claims', '{"sub":"91000000-0000-4000-8000-000000000091","role":"authenticated"}', false);
select pg_temp.okp('I não vê os alertas do aluno de H', (select count(*) = 0 from public.alertas));
with t as (update public.alertas set resolvido_em = now() returning 1)
select pg_temp.okp('I não resolve alerta de H', (select count(*) = 0 from t));
do $$ begin
  begin
    insert into public.comentarios (registro_id, autor_id, texto)
      values ('95959595-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000091', 'Oi');
    perform pg_temp.okp('I não comenta no treino do aluno de H', false);
  exception when others then
    perform pg_temp.okp('I não comenta no treino do aluno de H', sqlstate = '42501', sqlerrm);
  end;
end $$;

-- ---------------- H resolve e comenta ----------------
select set_config('request.jwt.claims', '{"sub":"90000000-0000-4000-8000-000000000090","role":"authenticated"}', false);
with t as (update public.alertas set resolvido_em = now() where id = current_setting('teste.alerta')::uuid returning 1)
select pg_temp.okp('H resolve o alerta de dor', (select count(*) = 1 from t));
select pg_temp.okp('sobra só o alerta de esforço alto aberto',
  (select array_agg(tipo) from public.alertas where resolvido_em is null) = array['pse_alto']);

do $$ begin
  begin
    insert into public.comentarios (registro_id, autor_id, texto)
      values ('95959595-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000091', 'Falso');
    perform pg_temp.okp('H não comenta em nome de outra pessoa', false);
  exception when others then
    perform pg_temp.okp('H não comenta em nome de outra pessoa', sqlstate = '42501', sqlerrm);
  end;
  begin
    insert into public.comentarios (registro_id, autor_id, texto)
      values ('95959595-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000090', '');
    perform pg_temp.okp('comentário vazio é recusado', false);
  exception when others then
    perform pg_temp.okp('comentário vazio é recusado', sqlstate = '23514', sqlerrm);
  end;
end $$;

insert into public.comentarios (registro_id, autor_id, texto)
  values ('95959595-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000090',
          'Joelho doeu? Na próxima, reduza a carga do agachamento.');
select pg_temp.okp('H comenta no treino com dor (ainda não lido)',
  (select count(*) = 1 and bool_and(lido_em is null) from public.comentarios
    where registro_id in ('95959595-0000-4000-8000-000000000001', '95959595-0000-4000-8000-000000000002')));
select set_config('teste.comentario', (select id::text from public.comentarios), false);

-- ---------------- V lê ----------------
select set_config('request.jwt.claims', '{"sub":"92000000-0000-4000-8000-000000000092","role":"authenticated"}', false);
select pg_temp.okp('V vê o comentário do professor', (select count(*) = 1 from public.comentarios));
select public.marcar_comentario_lido(current_setting('teste.comentario')::uuid);
with t as (delete from public.comentarios returning 1)
select pg_temp.okp('V não apaga o comentário', (select count(*) = 0 from t));

-- ---------------- H vê que foi lido e apaga ----------------
select set_config('request.jwt.claims', '{"sub":"90000000-0000-4000-8000-000000000090","role":"authenticated"}', false);
select pg_temp.okp('H vê que V leu o comentário', (select lido_em is not null from public.comentarios));
select set_config('request.jwt.claims', '{"sub":"91000000-0000-4000-8000-000000000091","role":"authenticated"}', false);
select pg_temp.okp('I não vê o comentário', (select count(*) = 0 from public.comentarios));
select set_config('request.jwt.claims', '{"sub":"90000000-0000-4000-8000-000000000090","role":"authenticated"}', false);
with t as (delete from public.comentarios where id = current_setting('teste.comentario')::uuid returning 1)
select pg_temp.okp('H apaga o próprio comentário', (select count(*) = 1 from t));

-- ---------------- Resultado ----------------
reset role;
select set_config('request.jwt.claims', '', false);
select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.p')::jsonb) with ordinality as e(v, i)
 order by n;
