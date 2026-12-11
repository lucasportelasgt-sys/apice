-- ============================================================================
-- Ápice: teste dos avisos no celular. Roda só no Postgres local (`npm test`).
--   F, G = instrutores   Q = conta que não é de instrutor
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.av', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('c7000000-0000-4000-8000-0000000000d0', 'av.f@teste.invalid', 'authenticated', 'authenticated'),
  ('c7100000-0000-4000-8000-0000000000d1', 'av.g@teste.invalid', 'authenticated', 'authenticated'),
  ('c7200000-0000-4000-8000-0000000000d2', 'av.q@teste.invalid', 'authenticated', 'authenticated');
insert into public.instrutores (id, nome) values
  ('c7000000-0000-4000-8000-0000000000d0', 'Av F'), ('c7100000-0000-4000-8000-0000000000d1', 'Av G');
insert into public.avisos_chave (publica, privada) values ('x', '{}');

create function pg_temp.okav(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.av', (current_setting('teste.av')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;
grant execute on function pg_temp.okav(text, boolean, text) to authenticated;
create function pg_temp.recusaav(p_teste text, p_sql text, p_codigo text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    perform pg_temp.okav(p_teste, sqlstate = p_codigo, sqlstate || ' ' || sqlerrm);
    return;
  end;
  perform pg_temp.okav(p_teste, false, 'não deu erro');
end;
$$;
grant execute on function pg_temp.recusaav(text, text, text) to authenticated;

select set_config('request.jwt.claims', '{"sub":"c7000000-0000-4000-8000-0000000000d0","role":"authenticated"}', false);
set role authenticated;
insert into public.avisos_aparelhos (endereco) values ('https://fcm.googleapis.com/f');
select pg_temp.okav('F liga os avisos no seu aparelho',
  (select instrutor_id = 'c7000000-0000-4000-8000-0000000000d0' from public.avisos_aparelhos));
select pg_temp.recusaav('endereço sem https é recusado',
  $$insert into public.avisos_aparelhos (endereco) values ('http://x')$$, '23514');
select pg_temp.recusaav('ninguém lê a chave', $$select * from public.avisos_chave$$, '42501');

select set_config('request.jwt.claims', '{"sub":"c7100000-0000-4000-8000-0000000000d1","role":"authenticated"}', false);
select pg_temp.okav('G não vê o aparelho de F', not exists (select 1 from public.avisos_aparelhos));
delete from public.avisos_aparelhos;
select pg_temp.recusaav('G não liga avisos em nome de F',
  $$insert into public.avisos_aparelhos (endereco, instrutor_id) values ('https://fcm.googleapis.com/g', 'c7000000-0000-4000-8000-0000000000d0')$$, '42501');

select set_config('request.jwt.claims', '{"sub":"c7200000-0000-4000-8000-0000000000d2","role":"authenticated"}', false);
select pg_temp.recusaav('quem não é instrutor não liga avisos',
  $$insert into public.avisos_aparelhos (endereco) values ('https://fcm.googleapis.com/q')$$, '42501');

reset role;
select pg_temp.okav('o aparelho de F continua lá', (select count(*) = 1 from public.avisos_aparelhos));

select set_config('request.jwt.claims', '', false);
select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.av')::jsonb) with ordinality as e(v, i)
 order by n;
