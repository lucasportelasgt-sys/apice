-- ============================================================================
-- Ápice: revisão de segurança da Fase 4. Roda só no Postgres local (`npm test`).
--   M = instrutor   N = aluno de M (sem conta)   V = conta solta (outra pessoa)   W = conta do convite
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.sg', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('c4000000-0000-4000-8000-0000000000e0', 'sg.m@teste.invalid', 'authenticated', 'authenticated'),
  ('c4100000-0000-4000-8000-0000000000e1', 'sg.v@teste.invalid', 'authenticated', 'authenticated'),
  ('c4200000-0000-4000-8000-0000000000e2', 'sg.w@teste.invalid', 'authenticated', 'authenticated');
insert into public.instrutores (id, nome) values ('c4000000-0000-4000-8000-0000000000e0', 'Sg M');
insert into public.alunos (id, instrutor_id, nome) values
  ('c4a00000-0000-4000-8000-0000000000a1', 'c4000000-0000-4000-8000-0000000000e0', 'Sg N');
insert into public.convites (instrutor_id, aluno_id, token)
  values ('c4000000-0000-4000-8000-0000000000e0', 'c4a00000-0000-4000-8000-0000000000a1', 'convite-sg-teste');

create function pg_temp.oksg(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.sg', (current_setting('teste.sg')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;
grant execute on function pg_temp.oksg(text, boolean, text) to authenticated;
create function pg_temp.recusasg(p_teste text, p_sql text, p_codigo text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    perform pg_temp.oksg(p_teste, sqlstate = p_codigo, sqlstate || ' ' || sqlerrm);
    return;
  end;
  perform pg_temp.oksg(p_teste, false, 'não deu erro');
end;
$$;
grant execute on function pg_temp.recusasg(text, text, text) to authenticated;

-- M tenta ligar o aluno à conta de outra pessoa, sem convite
select set_config('request.jwt.claims', '{"sub":"c4000000-0000-4000-8000-0000000000e0","role":"authenticated"}', false);
set role authenticated;
select pg_temp.recusasg('o instrutor não liga um aluno à conta de outra pessoa',
  $$update public.alunos set user_id = 'c4100000-0000-4000-8000-0000000000e1' where id = 'c4a00000-0000-4000-8000-0000000000a1'$$, '42501');
select pg_temp.recusasg('o instrutor não cria aluno já ligado a uma conta',
  $$insert into public.alunos (instrutor_id, user_id, nome) values ('c4000000-0000-4000-8000-0000000000e0', 'c4100000-0000-4000-8000-0000000000e1', 'Sg X')$$, '42501');
update public.alunos set nome = 'Sg N2' where id = 'c4a00000-0000-4000-8000-0000000000a1';
select pg_temp.oksg('o instrutor continua editando o aluno', (select nome = 'Sg N2' from public.alunos));

-- W aceita o convite: liga normalmente
select set_config('request.jwt.claims', '{"sub":"c4200000-0000-4000-8000-0000000000e2","role":"authenticated"}', false);
select public.aceitar_convite('convite-sg-teste');
select pg_temp.oksg('pelo convite a conta é ligada',
  (select user_id = 'c4200000-0000-4000-8000-0000000000e2' from public.alunos));

-- M ainda pode desligar a conta (deixar sem conta)
select set_config('request.jwt.claims', '{"sub":"c4000000-0000-4000-8000-0000000000e0","role":"authenticated"}', false);
update public.alunos set user_id = null where id = 'c4a00000-0000-4000-8000-0000000000a1';
select pg_temp.oksg('o instrutor pode desligar a conta do aluno', (select user_id is null from public.alunos));

reset role;
select set_config('request.jwt.claims', '', false);

-- Performance Advisor: nenhuma chave estrangeira do app fica sem índice
select pg_temp.oksg('toda chave estrangeira tem índice', not exists (
  select 1 from pg_constraint c
   where c.contype = 'f' and c.connamespace = 'public'::regnamespace
     and not exists (
       select 1 from pg_index i
        where i.indrelid = c.conrelid
          and (i.indkey::int2[])[0:array_length(c.conkey, 1) - 1] = c.conkey)));

select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.sg')::jsonb) with ordinality as e(v, i)
 order by n;
