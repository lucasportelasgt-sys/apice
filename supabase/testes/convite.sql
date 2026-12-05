-- ============================================================================
-- Ápice: teste do convite do aluno, do jeito que os apps usam (etapa 1.14).
--
-- Roda só no Postgres local (`npm test`). Personagens próprios (ids começam com e0/e1/d0):
--   E  = instrutor que convida o aluno e1 (ainda sem conta)
--   D  = outro instrutor
--   N  = pessoa nova que cria a conta pelo convite
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.c', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('e0000000-0000-4000-8000-00000000000e', 'instrutor.e@teste.invalid', 'authenticated', 'authenticated'),
  ('d0000000-0000-4000-8000-0000000000dd', 'instrutor.d2@teste.invalid', 'authenticated', 'authenticated'),
  ('e1000000-0000-4000-8000-0000000000e1', 'novo.aluno@teste.invalid', 'authenticated', 'authenticated');
insert into public.instrutores (id, nome) values
  ('e0000000-0000-4000-8000-00000000000e', 'Instrutor E'),
  ('d0000000-0000-4000-8000-0000000000dd', 'Instrutor D2');
insert into public.alunos (id, instrutor_id, nome) values
  ('e1e1e1e1-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-00000000000e', 'Aluno e1'),
  ('dddddddd-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-0000000000dd', 'Aluno de D');

create function pg_temp.okc(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.c', (current_setting('teste.c')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;
grant execute on function pg_temp.okc(text, boolean, text) to anon, authenticated;

-- ---------------- Instrutor E gera o convite (como o app faz) ----------------
select set_config('request.jwt.claims', '{"sub":"e0000000-0000-4000-8000-00000000000e","role":"authenticated"}', false);
set role authenticated;

insert into public.convites (instrutor_id, aluno_id)
  values ('e0000000-0000-4000-8000-00000000000e', 'e1e1e1e1-0000-4000-8000-000000000001');
select pg_temp.okc('E gera convite: código longo e validade de 7 dias',
  (select length(token) = 64 and expira_em between now() + interval '6 days 23 hours' and now() + interval '7 days 1 minute'
     from public.convites));
select set_config('teste.token', (select token from public.convites), false);

do $$ begin
  begin
    insert into public.convites (instrutor_id, aluno_id)
      values ('e0000000-0000-4000-8000-00000000000e', 'dddddddd-0000-4000-8000-000000000001');
    perform pg_temp.okc('E não convida aluno de outro instrutor', false);
  exception when others then
    perform pg_temp.okc('E não convida aluno de outro instrutor', sqlstate = '42501', sqlerrm);
  end;
  begin
    perform public.aceitar_convite(current_setting('teste.token'));
    perform pg_temp.okc('E não aceita o próprio convite', false);
  exception when others then
    perform pg_temp.okc('E não aceita o próprio convite', sqlerrm like '%instrutor%', sqlerrm);
  end;
end $$;

-- ---------------- Instrutor D não vê nem usa o convite de E ----------------
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-4000-8000-0000000000dd","role":"authenticated"}', false);
select pg_temp.okc('D não vê o convite de E', (select count(*) = 0 from public.convites));
with t as (update public.convites set expira_em = now() + interval '1 year' returning 1)
select pg_temp.okc('D não estica a validade do convite de E', (select count(*) = 0 from t));

-- ---------------- Visitante sem login ----------------
reset role;
select set_config('request.jwt.claims', '', false);
set role anon;
do $$ begin
  begin
    perform public.aceitar_convite(current_setting('teste.token'));
    perform pg_temp.okc('visitante sem login não aceita convite', false);
  exception when others then
    perform pg_temp.okc('visitante sem login não aceita convite', sqlstate = '42501', sqlerrm);
  end;
end $$;

-- ---------------- N cria a conta e aceita ----------------
reset role;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-4000-8000-0000000000e1","role":"authenticated"}', false);
set role authenticated;
select pg_temp.okc('N antes do convite: sem perfil', public.meu_perfil() is null);
do $$ begin
  begin
    perform public.aceitar_convite('codigo-que-nao-existe');
    perform pg_temp.okc('código errado é recusado', false);
  exception when others then
    perform pg_temp.okc('código errado é recusado', sqlerrm like '%não encontrado%', sqlerrm);
  end;
end $$;
select pg_temp.okc('N aceita e recebe o id do aluno e1',
  public.aceitar_convite(current_setting('teste.token')) = 'e1e1e1e1-0000-4000-8000-000000000001');
select pg_temp.okc('N agora é o aluno e1', public.meu_perfil() = 'aluno'
  and (select array_agg(nome) from public.alunos) = array['Aluno e1']);
select pg_temp.okc('N vê o seu instrutor (E) e só ele',
  (select array_agg(nome) from public.instrutores) = array['Instrutor E']);

-- ---------------- Depois do aceite ----------------
reset role;
select set_config('request.jwt.claims', '{"sub":"e0000000-0000-4000-8000-00000000000e","role":"authenticated"}', false);
set role authenticated;
select pg_temp.okc('E vê o convite como aceito, por N',
  (select usado_em is not null and usado_por = 'e1000000-0000-4000-8000-0000000000e1' from public.convites));
select pg_temp.okc('E vê o aluno ligado à conta de N',
  (select user_id = 'e1000000-0000-4000-8000-0000000000e1' from public.alunos
     where id = 'e1e1e1e1-0000-4000-8000-000000000001'));

select set_config('request.jwt.claims', '{"sub":"d0000000-0000-4000-8000-0000000000dd","role":"authenticated"}', false);
select pg_temp.okc('D continua sem ver o aluno e1',
  (select array_agg(nome) from public.alunos) = array['Aluno de D']);

-- ---------------- Resultado ----------------
reset role;
select set_config('request.jwt.claims', '', false);
select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.c')::jsonb) with ordinality as e(v, i)
 order by n;
