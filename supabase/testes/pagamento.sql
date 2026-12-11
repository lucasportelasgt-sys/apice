-- ============================================================================
-- Ápice: teste das tabelas do Mercado Pago. Roda só no Postgres local (`npm test`).
--   E = instrutor com preços   D = outro instrutor   P = aluno de E
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.mp', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('c8000000-0000-4000-8000-0000000000c0', 'pg.e@teste.invalid', 'authenticated', 'authenticated'),
  ('c8100000-0000-4000-8000-0000000000c1', 'pg.d@teste.invalid', 'authenticated', 'authenticated'),
  ('c8200000-0000-4000-8000-0000000000c2', 'pg.p@teste.invalid', 'authenticated', 'authenticated');
insert into public.instrutores (id, nome) values
  ('c8000000-0000-4000-8000-0000000000c0', 'Pg E'), ('c8100000-0000-4000-8000-0000000000c1', 'Pg D');
insert into public.alunos (id, instrutor_id, user_id, nome) values
  ('c8aaaaaa-0000-4000-8000-000000000001', 'c8000000-0000-4000-8000-0000000000c0', 'c8200000-0000-4000-8000-0000000000c2', 'Pg P');
insert into public.assinaturas (aluno_id, instrutor_id, plano, valor, status) values
  ('c8aaaaaa-0000-4000-8000-000000000001', 'c8000000-0000-4000-8000-0000000000c0', 'Corrida', 100, 'ativa');
insert into public.cobrancas_pix (aluno_id, instrutor_id, plano, valor, referencia, expira_em) values
  ('c8aaaaaa-0000-4000-8000-000000000001', 'c8000000-0000-4000-8000-0000000000c0', 'Corrida', 100, '2026-12', now());

create function pg_temp.okmp(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.mp', (current_setting('teste.mp')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;
grant execute on function pg_temp.okmp(text, boolean, text) to anon, authenticated, service_role;
create function pg_temp.recusamp(p_teste text, p_sql text, p_erro text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    perform pg_temp.okmp(p_teste, sqlerrm like p_erro or sqlstate = p_erro, sqlstate || ' ' || sqlerrm);
    return;
  end;
  perform pg_temp.okmp(p_teste, false, 'não deu erro');
end;
$$;
grant execute on function pg_temp.recusamp(text, text, text) to anon, authenticated, service_role;

-- ---------------- Instrutor E ----------------
select set_config('request.jwt.claims', '{"sub":"c8000000-0000-4000-8000-0000000000c0","role":"authenticated"}', false);
set role authenticated;
insert into public.planos (instrutor_id, modalidade, valor, ativo) values
  ('c8000000-0000-4000-8000-0000000000c0', 'corrida', 100, true),
  ('c8000000-0000-4000-8000-0000000000c0', 'combo', 150, false);
select pg_temp.okmp('E cadastra e vê os seus preços', (select count(*) = 2 from public.planos));
select pg_temp.recusamp('E não cadastra preço de D',
  $$insert into public.planos values ('c8100000-0000-4000-8000-0000000000c1', 'combo', 10)$$, '42501');
select pg_temp.recusamp('preço zero é recusado', $$update public.planos set valor = 0$$, '23514');
select pg_temp.okmp('E vê a assinatura e o Pix do aluno',
  (select count(*) = 1 from public.assinaturas) and (select count(*) = 1 from public.cobrancas_pix));
select pg_temp.recusamp('E não mexe na assinatura (só a função mexe)', $$update public.assinaturas set status = 'cancelada'$$, '42501');
select pg_temp.recusamp('E não apaga aluno que ainda é cobrado', $$delete from public.alunos$$, '%Cancele a assinatura%');

-- ---------------- Instrutor D ----------------
select set_config('request.jwt.claims', '{"sub":"c8100000-0000-4000-8000-0000000000c1","role":"authenticated"}', false);
select pg_temp.okmp('D não vê preços, assinatura nem Pix de E',
  not exists (select 1 from public.planos) and not exists (select 1 from public.assinaturas)
  and not exists (select 1 from public.cobrancas_pix));

-- ---------------- Aluno P ----------------
select set_config('request.jwt.claims', '{"sub":"c8200000-0000-4000-8000-0000000000c2","role":"authenticated"}', false);
select pg_temp.okmp('P vê só o preço ligado', (select array_agg(modalidade) from public.planos) = array['corrida']);
select pg_temp.okmp('P vê a própria assinatura e o próprio Pix',
  (select count(*) = 1 from public.assinaturas) and (select count(*) = 1 from public.cobrancas_pix));
update public.planos set valor = 1;
select pg_temp.okmp('P não muda o preço', (select valor = 100 from public.planos));
select pg_temp.recusamp('P não marca o Pix como pago', $$update public.cobrancas_pix set status = 'paga'$$, '42501');
select pg_temp.recusamp('P não cria assinatura na mão',
  $$insert into public.assinaturas (aluno_id, instrutor_id, plano, valor) values ('c8aaaaaa-0000-4000-8000-000000000001', 'c8000000-0000-4000-8000-0000000000c0', 'x', 1)$$, '42501');
select pg_temp.recusamp('P não registra pagamento',
  $$insert into public.pagamentos (aluno_id, referencia, valor, pago_em) values ('c8aaaaaa-0000-4000-8000-000000000001', '2026-12', 1, '2026-12-11')$$, '42501');

-- ---------------- Função (chave secreta) ----------------
reset role;
select set_config('request.jwt.claims', '', false);
set role service_role;
select pg_temp.recusamp('uma assinatura valendo por aluno',
  $$insert into public.assinaturas (aluno_id, instrutor_id, plano, valor) values ('c8aaaaaa-0000-4000-8000-000000000001', 'c8000000-0000-4000-8000-0000000000c0', 'x', 1)$$, '23505');
insert into public.pagamentos (aluno_id, referencia, valor, pago_em, mp_id) values ('c8aaaaaa-0000-4000-8000-000000000001', '2026-12', 100, '2026-12-11', 'mp1')
  on conflict (mp_id) do nothing;
insert into public.pagamentos (aluno_id, referencia, valor, pago_em, mp_id) values ('c8aaaaaa-0000-4000-8000-000000000001', '2026-12', 100, '2026-12-11', 'mp1')
  on conflict (mp_id) do nothing;
select pg_temp.okmp('o mesmo pagamento não entra duas vezes', (select count(*) = 1 from public.pagamentos where mp_id = 'mp1'));
update public.assinaturas set status = 'cancelada';
reset role;
delete from public.alunos where id = 'c8aaaaaa-0000-4000-8000-000000000001';
select pg_temp.okmp('com a assinatura cancelada, o aluno pode ser apagado',
  not exists (select 1 from public.alunos where id = 'c8aaaaaa-0000-4000-8000-000000000001'));

-- ---------------- Resultado ----------------
select set_config('request.jwt.claims', '', false);
select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.mp')::jsonb) with ordinality as e(v, i)
 order by n;
