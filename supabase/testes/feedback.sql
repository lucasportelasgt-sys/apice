-- ============================================================================
-- Ápice: teste do "Reportar problema". Roda só no Postgres local (`npm test`).
--   F = instrutor   G = outro instrutor   P, Q = alunos de F   Z = aluno de G
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.fb', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('c5000000-0000-4000-8000-0000000000e0', 'fb.f@teste.invalid', 'authenticated', 'authenticated'),
  ('c5000000-0000-4000-8000-0000000000e9', 'fb.g@teste.invalid', 'authenticated', 'authenticated'),
  ('c5100000-0000-4000-8000-0000000000e1', 'fb.p@teste.invalid', 'authenticated', 'authenticated'),
  ('c5200000-0000-4000-8000-0000000000e2', 'fb.q@teste.invalid', 'authenticated', 'authenticated'),
  ('c5300000-0000-4000-8000-0000000000e3', 'fb.z@teste.invalid', 'authenticated', 'authenticated');
insert into public.instrutores (id, nome) values
  ('c5000000-0000-4000-8000-0000000000e0', 'Fb F'),
  ('c5000000-0000-4000-8000-0000000000e9', 'Fb G');
insert into public.alunos (id, instrutor_id, user_id, nome) values
  ('c5a00000-0000-4000-8000-0000000000a1', 'c5000000-0000-4000-8000-0000000000e0', 'c5100000-0000-4000-8000-0000000000e1', 'Fb P'),
  ('c5a00000-0000-4000-8000-0000000000a2', 'c5000000-0000-4000-8000-0000000000e0', 'c5200000-0000-4000-8000-0000000000e2', 'Fb Q'),
  ('c5a00000-0000-4000-8000-0000000000a3', 'c5000000-0000-4000-8000-0000000000e9', 'c5300000-0000-4000-8000-0000000000e3', 'Fb Z');

create function pg_temp.okfb(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.fb', (current_setting('teste.fb')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;
grant execute on function pg_temp.okfb(text, boolean, text) to authenticated, anon;
create function pg_temp.recusafb(p_teste text, p_sql text, p_codigo text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    perform pg_temp.okfb(p_teste, sqlstate = p_codigo, sqlstate || ' ' || sqlerrm);
    return;
  end;
  perform pg_temp.okfb(p_teste, false, 'não deu erro');
end;
$$;
grant execute on function pg_temp.recusafb(text, text, text) to authenticated, anon;

-- P reporta (tentando se passar por outro e marcar como resolvido: o banco ignora)
select set_config('request.jwt.claims', '{"sub":"c5100000-0000-4000-8000-0000000000e1","role":"authenticated"}', false);
set role authenticated;
insert into public.feedback (texto, tela, versao, aparelho)
  values ('O botão de salvar sumiu', '/treino', '2026.12.13', 'Teste');
select pg_temp.okfb('P reporta e o banco põe quem enviou e o professor',
  (select user_id = 'c5100000-0000-4000-8000-0000000000e1'
      and instrutor_id = 'c5000000-0000-4000-8000-0000000000e0' and app = 'aluno'
     from public.feedback));
select pg_temp.recusafb('P não escolhe o professor que recebe',
  $$insert into public.feedback (texto, instrutor_id) values ('oi oi', 'c5000000-0000-4000-8000-0000000000e9')$$, '42501');
select pg_temp.recusafb('P não marca como resolvido',
  $$update public.feedback set texto = 'outro'$$, '42501');
select pg_temp.recusafb('P não apaga',
  $$delete from public.feedback$$, '42501');
select pg_temp.recusafb('texto vazio não vale',
  $$insert into public.feedback (texto) values ('  ')$$, '23514');

-- Q não vê o de P
select set_config('request.jwt.claims', '{"sub":"c5200000-0000-4000-8000-0000000000e2","role":"authenticated"}', false);
select pg_temp.okfb('Q não vê o relato de P', not exists (select 1 from public.feedback));

-- G (outro instrutor) e Z (aluno de G) não veem
select set_config('request.jwt.claims', '{"sub":"c5000000-0000-4000-8000-0000000000e9","role":"authenticated"}', false);
select pg_temp.okfb('outro instrutor não vê', not exists (select 1 from public.feedback));
update public.feedback set resolvido_em = now();
select set_config('request.jwt.claims', '{"sub":"c5300000-0000-4000-8000-0000000000e3","role":"authenticated"}', false);
select pg_temp.okfb('aluno de outro instrutor não vê', not exists (select 1 from public.feedback));

-- F vê e resolve; também reporta o dele
select set_config('request.jwt.claims', '{"sub":"c5000000-0000-4000-8000-0000000000e0","role":"authenticated"}', false);
select pg_temp.okfb('outro instrutor não conseguiu resolver',
  (select resolvido_em is null from public.feedback));
select pg_temp.okfb('F vê o relato do seu aluno', (select count(*) = 1 from public.feedback));
update public.feedback set resolvido_em = now();
select pg_temp.okfb('F marca como resolvido', (select resolvido_em is not null from public.feedback));
insert into public.feedback (texto) values ('O PDF demorou');
select pg_temp.okfb('F reporta o dele (app instrutor)',
  (select count(*) = 1 from public.feedback where app = 'instrutor' and user_id = instrutor_id));

-- Limite por dia
reset role;
select set_config('request.jwt.claims', '{"sub":"c5200000-0000-4000-8000-0000000000e2","role":"authenticated"}', false);
set role authenticated;
do $$ begin for i in 1..20 loop insert into public.feedback (texto) values ('relato ' || i); end loop; end $$;
select pg_temp.recusafb('o 21º relato do dia é recusado',
  $$insert into public.feedback (texto) values ('mais um')$$, 'P0001');

-- Sem login, nada
reset role;
select set_config('request.jwt.claims', '', false);
set role anon;
select pg_temp.recusafb('sem login não lê',
  $$select 1 from public.feedback$$, '42501');

reset role;
select set_config('request.jwt.claims', '', false);
select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.fb')::jsonb) with ordinality as e(v, i)
 order by n;
