-- ============================================================================
-- Ápice: teste do lembrete de treino. Roda só no Postgres local (`npm test`).
--   H = instrutor   R, S = alunos de H   T = instrutor H tentando ver lembrete de aluno
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.lb', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('c6000000-0000-4000-8000-0000000000e0', 'lb.h@teste.invalid', 'authenticated', 'authenticated'),
  ('c6100000-0000-4000-8000-0000000000e1', 'lb.r@teste.invalid', 'authenticated', 'authenticated'),
  ('c6200000-0000-4000-8000-0000000000e2', 'lb.s@teste.invalid', 'authenticated', 'authenticated');
insert into public.instrutores (id, nome) values ('c6000000-0000-4000-8000-0000000000e0', 'Lb H');
insert into public.alunos (id, instrutor_id, user_id, nome) values
  ('c6a00000-0000-4000-8000-0000000000a1', 'c6000000-0000-4000-8000-0000000000e0', 'c6100000-0000-4000-8000-0000000000e1', 'Lb R'),
  ('c6a00000-0000-4000-8000-0000000000a2', 'c6000000-0000-4000-8000-0000000000e0', 'c6200000-0000-4000-8000-0000000000e2', 'Lb S');

create function pg_temp.oklb(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.lb', (current_setting('teste.lb')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;
grant execute on function pg_temp.oklb(text, boolean, text) to authenticated;
create function pg_temp.recusalb(p_teste text, p_sql text, p_codigo text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    perform pg_temp.oklb(p_teste, sqlstate = p_codigo, sqlstate || ' ' || sqlerrm);
    return;
  end;
  perform pg_temp.oklb(p_teste, false, 'não deu erro');
end;
$$;
grant execute on function pg_temp.recusalb(text, text, text) to authenticated;

-- R liga o lembrete
select set_config('request.jwt.claims', '{"sub":"c6100000-0000-4000-8000-0000000000e1","role":"authenticated"}', false);
set role authenticated;
insert into public.lembretes_aparelhos (endereco, aluno_id, p256dh, auth, hora)
  values ('https://fcm.googleapis.com/r', 'c6a00000-0000-4000-8000-0000000000a1', 'k', 'a', '06:30');
select pg_temp.oklb('R liga o lembrete no seu aparelho',
  (select hora = '06:30' from public.lembretes_aparelhos));
update public.lembretes_aparelhos set hora = '18:00';
select pg_temp.oklb('R muda o horário', (select hora = '18:00' from public.lembretes_aparelhos));
select pg_temp.recusalb('R não mexe no controle de envio',
  $$update public.lembretes_aparelhos set ultimo_envio = '2030-01-01'$$, '42501');
select pg_temp.recusalb('R não liga lembrete em nome de S',
  $$insert into public.lembretes_aparelhos (endereco, aluno_id, p256dh, auth) values ('https://fcm.googleapis.com/x', 'c6a00000-0000-4000-8000-0000000000a2', 'k', 'a')$$, '42501');

-- S não vê o de R
select set_config('request.jwt.claims', '{"sub":"c6200000-0000-4000-8000-0000000000e2","role":"authenticated"}', false);
select pg_temp.oklb('S não vê o lembrete de R', not exists (select 1 from public.lembretes_aparelhos));
delete from public.lembretes_aparelhos;

-- Nem o professor vê
select set_config('request.jwt.claims', '{"sub":"c6000000-0000-4000-8000-0000000000e0","role":"authenticated"}', false);
select pg_temp.oklb('o professor não vê o aparelho do aluno', not exists (select 1 from public.lembretes_aparelhos));
-- O professor muda só o aviso de dor do seu aparelho
insert into public.avisos_aparelhos (endereco, p256dh, auth) values ('https://fcm.googleapis.com/h', 'k', 'a');
update public.avisos_aparelhos set dor = false;
select pg_temp.oklb('o professor desliga o aviso de dor', (select not dor from public.avisos_aparelhos));

reset role;
select pg_temp.oklb('o lembrete de R continua lá', (select count(*) = 1 from public.lembretes_aparelhos));

select set_config('request.jwt.claims', '', false);
select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.lb')::jsonb) with ordinality as e(v, i)
 order by n;
