-- ============================================================================
-- Ápice: teste do link público de cadastro. Roda só no Postgres local (`npm test`).
--   E  = instrutor dono do link   D = outro instrutor   P = pessoa nova   Q = outra pessoa
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.l', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('c9000000-0000-4000-8000-0000000000c0', 'link.e@teste.invalid', 'authenticated', 'authenticated'),
  ('c9110000-0000-4000-8000-0000000000c1', 'link.d@teste.invalid', 'authenticated', 'authenticated'),
  ('c9220000-0000-4000-8000-0000000000c2', 'link.p@teste.invalid', 'authenticated', 'authenticated'),
  ('c9330000-0000-4000-8000-0000000000c3', 'link.q@teste.invalid', 'authenticated', 'authenticated');
insert into public.instrutores (id, nome, nome_marca) values
  ('c9000000-0000-4000-8000-0000000000c0', 'Link E', 'Marca E'),
  ('c9110000-0000-4000-8000-0000000000c1', 'Link D', null);

create function pg_temp.okl(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.l', (current_setting('teste.l')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;
grant execute on function pg_temp.okl(text, boolean, text) to anon, authenticated;
-- Roda um comando que TEM de dar erro com este texto.
create function pg_temp.recusa(p_teste text, p_sql text, p_erro text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    perform pg_temp.okl(p_teste, sqlerrm like p_erro or sqlstate = p_erro, sqlstate || ' ' || sqlerrm);
    return;
  end;
  perform pg_temp.okl(p_teste, false, 'não deu erro');
end;
$$;
grant execute on function pg_temp.recusa(text, text, text) to anon, authenticated;

-- ---------------- E cria o link ----------------
select set_config('request.jwt.claims', '{"sub":"c9000000-0000-4000-8000-0000000000c0","role":"authenticated"}', false);
set role authenticated;
insert into public.links_publicos (instrutor_id, codigo) values ('c9000000-0000-4000-8000-0000000000c0', 'link-e');
select pg_temp.okl('E cria o seu link', (select count(*) = 1 from public.links_publicos));
select pg_temp.recusa('código com letra maiúscula ou espaço é recusado',
  $$update public.links_publicos set codigo = 'Link E'$$, '23514');
select pg_temp.recusa('E não cria link em nome de D',
  $$insert into public.links_publicos (instrutor_id, codigo) values ('c9110000-0000-4000-8000-0000000000c1', 'link-d')$$, '42501');
select pg_temp.recusa('instrutor não vira aluno pelo link',
  $$select public.entrar_pelo_link('link-e', 'Link E', null)$$, '%conta de instrutor%');

select set_config('request.jwt.claims', '{"sub":"c9110000-0000-4000-8000-0000000000c1","role":"authenticated"}', false);
select pg_temp.okl('D não vê o link de E', not exists (select 1 from public.links_publicos));
select pg_temp.recusa('D não usa o mesmo código de E',
  $$insert into public.links_publicos (instrutor_id, codigo) values ('c9110000-0000-4000-8000-0000000000c1', 'link-e')$$, '23505');

-- ---------------- Visitante sem login ----------------
reset role;
select set_config('request.jwt.claims', '', false);
set role anon;
select pg_temp.okl('visitante vê de quem é o link (só nome, marca e logo)',
  (select array_agg(nome || '/' || nome_marca) from public.ver_link_publico('LINK-E')) = array['Link E/Marca E']);
select pg_temp.okl('link que não existe não mostra nada',
  not exists (select 1 from public.ver_link_publico('nao-existe')));
select pg_temp.recusa('visitante não lê a tabela de links', $$select 1 from public.links_publicos$$, '42501');
select pg_temp.recusa('visitante não se cadastra sem conta',
  $$select public.entrar_pelo_link('link-e', 'Fulano', null)$$, '42501');

-- ---------------- P se cadastra ----------------
reset role;
select set_config('request.jwt.claims', '{"sub":"c9220000-0000-4000-8000-0000000000c2","role":"authenticated"}', false);
set role authenticated;
select pg_temp.recusa('link errado é recusado', $$select public.entrar_pelo_link('nao-existe', 'Pessoa P', null)$$, '%não está mais valendo%');
select pg_temp.recusa('nome vazio é recusado', $$select public.entrar_pelo_link('link-e', '  ', null)$$, '%seu nome%');
select pg_temp.recusa('P não lê a tabela como aluno de ninguém nem cria aluno na mão',
  $$insert into public.alunos (instrutor_id, user_id, nome) values ('c9000000-0000-4000-8000-0000000000c0', 'c9220000-0000-4000-8000-0000000000c2', 'P')$$, '42501');
select pg_temp.okl('P se cadastra pelo link',
  public.entrar_pelo_link('link-e', ' Pessoa   P ', '11 99999-0000') is not null);
select pg_temp.okl('P é aluno pendente de E, com nome, telefone e e-mail',
  public.meu_perfil() = 'aluno' and (select nome = 'Pessoa P' and status = 'pendente' and telefone = '11 99999-0000'
    and email = 'link.p@teste.invalid' and instrutor_id = 'c9000000-0000-4000-8000-0000000000c0' from public.alunos));
select pg_temp.okl('P recebe o pedido de anamnese, sem dado de saúde',
  (select status = 'rascunho' and preenchida_por = 'aluno' and parq is null
     and (select array_agg(k order by k) from jsonb_object_keys(dados) k) = array['nome', 'telefone'] from public.anamneses));
select pg_temp.recusa('P não se cadastra duas vezes', $$select public.entrar_pelo_link('link-e', 'Pessoa P', null)$$, '%já está ligada%');
-- O RLS não dá erro: só não muda nada.
update public.alunos set status = 'ativo';
select pg_temp.okl('P não se aceita sozinho', (select status = 'pendente' from public.alunos));

-- ---------------- E aceita, D não vê, e o link desliga ----------------
select set_config('request.jwt.claims', '{"sub":"c9110000-0000-4000-8000-0000000000c1","role":"authenticated"}', false);
select pg_temp.okl('D não vê o aluno de E', not exists (select 1 from public.alunos));
select set_config('request.jwt.claims', '{"sub":"c9000000-0000-4000-8000-0000000000c0","role":"authenticated"}', false);
update public.alunos set status = 'ativo' where nome = 'Pessoa P';
select pg_temp.okl('E aceita o aluno', (select status = 'ativo' from public.alunos where nome = 'Pessoa P'));
update public.links_publicos set ativo = false;

select set_config('request.jwt.claims', '{"sub":"c9330000-0000-4000-8000-0000000000c3","role":"authenticated"}', false);
select pg_temp.okl('link desligado não mostra o professor', not exists (select 1 from public.ver_link_publico('link-e')));
select pg_temp.recusa('link desligado não cadastra', $$select public.entrar_pelo_link('link-e', 'Pessoa Q', null)$$, '%não está mais valendo%');

-- ---------------- Limite de 50 pendentes ----------------
reset role;
update public.links_publicos set ativo = true where codigo = 'link-e';
insert into public.alunos (instrutor_id, nome, status)
  select 'c9000000-0000-4000-8000-0000000000c0', 'Falso ' || i, 'pendente' from generate_series(1, 50) i;
set role authenticated;
select pg_temp.recusa('com 50 pendentes, o link para de cadastrar',
  $$select public.entrar_pelo_link('link-e', 'Pessoa Q', null)$$, '%não está recebendo%');

-- ---------------- Resultado ----------------
reset role;
select set_config('request.jwt.claims', '', false);
select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.l')::jsonb) with ordinality as e(v, i)
 order by n;
