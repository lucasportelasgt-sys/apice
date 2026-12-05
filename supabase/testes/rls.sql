-- ============================================================================
-- Ápice: teste das regras de acesso (RLS)
--
-- Onde rodar:
--   * Automático: `npm test` (roda num Postgres local, o PGlite).
--   * No Supabase: SQL Editor → New query → cole este arquivo inteiro → Run.
--     O resultado é uma tabela com cada verificação; a coluna "ok" deve estar toda "true".
--     Os dados de teste são apagados no final (ids fixos, começam com a0/b0/a1/b1/f0).
--
-- Personagens:
--   A  = instrutor A, com os alunos a1 (tem conta) e a2 (sem conta)
--   B  = instrutor B, com o aluno b1 (tem conta)
--   X  = usuário com login, mas sem cadastro (ex.: alguém que abriu o app sem convite)
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);

-- Limpa sobras de uma rodada anterior que tenha parado no meio.
delete from public.instrutores where id in ('a0000000-0000-4000-8000-00000000000a', 'b0000000-0000-4000-8000-00000000000b');
delete from auth.users where id in (
  'a0000000-0000-4000-8000-00000000000a', 'b0000000-0000-4000-8000-00000000000b',
  'a1000000-0000-4000-8000-0000000000a1', 'b1000000-0000-4000-8000-0000000000b1',
  'f0000000-0000-4000-8000-0000000000ff');
delete from public.termos where versao = 'teste-rls';
-- Os resultados ficam guardados numa variável da conexão ("teste.r"), não numa tabela:
-- no Supabase, os papéis anon e authenticated não enxergam tabelas temporárias.
select set_config('teste.r', '[]', false);

-- ---------------- Dados de teste (como administrador) ----------------
insert into auth.users (id, email, aud, role) values
  ('a0000000-0000-4000-8000-00000000000a', 'instrutor.a@teste.invalid', 'authenticated', 'authenticated'),
  ('b0000000-0000-4000-8000-00000000000b', 'instrutor.b@teste.invalid', 'authenticated', 'authenticated'),
  ('a1000000-0000-4000-8000-0000000000a1', 'aluno.a1@teste.invalid', 'authenticated', 'authenticated'),
  ('b1000000-0000-4000-8000-0000000000b1', 'aluno.b1@teste.invalid', 'authenticated', 'authenticated'),
  ('f0000000-0000-4000-8000-0000000000ff', 'intruso@teste.invalid', 'authenticated', 'authenticated');

insert into public.instrutores (id, nome) values
  ('a0000000-0000-4000-8000-00000000000a', 'Instrutor A'),
  ('b0000000-0000-4000-8000-00000000000b', 'Instrutor B');

insert into public.alunos (id, instrutor_id, user_id, nome) values
  ('a1a1a1a1-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000a', 'a1000000-0000-4000-8000-0000000000a1', 'Aluno a1'),
  ('a2a2a2a2-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000a', null, 'Aluno a2'),
  ('b1b1b1b1-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-00000000000b', 'b1000000-0000-4000-8000-0000000000b1', 'Aluno b1');

insert into public.fichas (id, aluno_id, instrutor_id, inicio, semanas, ativa, plano) values
  ('f1000000-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000a', '2027-01-04', 8, true, '{}'),
  ('f2000000-0000-4000-8000-000000000002', 'a2a2a2a2-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000a', '2027-01-04', 8, true, '{}'),
  ('f3000000-0000-4000-8000-000000000003', 'b1b1b1b1-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-00000000000b', '2027-01-04', 8, true, '{}');

insert into public.registros (id, ficha_id, aluno_id, data, tipo, letra, pse) values
  ('22222222-0000-4000-8000-000000000002', 'f2000000-0000-4000-8000-000000000002', 'a2a2a2a2-0000-4000-8000-000000000002', '2027-01-04', 'forca', 'A', 6),
  ('33333333-0000-4000-8000-000000000003', 'f3000000-0000-4000-8000-000000000003', 'b1b1b1b1-0000-4000-8000-000000000003', '2027-01-04', 'forca', 'A', 9);

insert into public.termos (versao, texto, publicado_em) values ('teste-rls', 'Termo de teste', now() + interval '1 day');
insert into public.avaliacoes (aluno_id, data, peso) values ('b1b1b1b1-0000-4000-8000-000000000003', '2027-01-04', 80);
insert into public.pagamentos (aluno_id, referencia, valor, pago_em) values ('b1b1b1b1-0000-4000-8000-000000000003', '2027-01', 150, '2027-01-05');
insert into public.modelos (instrutor_id, nome, plano) values ('b0000000-0000-4000-8000-00000000000b', 'Modelo de B', '{}');
insert into public.videos_exercicios (instrutor_id, exercicio_id, url) values
  ('a0000000-0000-4000-8000-00000000000a', 'supino_barra', 'https://youtu.be/a'),
  ('b0000000-0000-4000-8000-00000000000b', 'supino_barra', 'https://youtu.be/b');

-- Chave secreta (importação e Edge Functions): precisa alcançar todas as tabelas.
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'service_role: alcança todas as tabelas (importação)', 'ok',
  (select bool_and(has_table_privilege('service_role', format('public.%I', tablename), 'select, insert, update, delete'))
     from pg_tables where schemaname = 'public')))::text, false);

-- ============================================================================
-- Visitante sem login (anon)
-- ============================================================================
select set_config('request.jwt.claims', '', false);
set role anon;
do $$ begin
  begin
    perform count(*) from public.alunos;
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'anon: não lê alunos', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'anon: não lê alunos', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
  begin
    perform public.meu_perfil();
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'anon: não chama funções', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'anon: não chama funções', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
end $$;

-- ============================================================================
-- Aluno a1
-- ============================================================================
reset role;
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-0000000000a1","role":"authenticated"}', false);
set role authenticated;

select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: perfil é aluno', 'ok', public.meu_perfil() = 'aluno'))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: vê só o próprio cadastro', 'ok',
  (select count(*) from public.alunos) = 1 and (select nome from public.alunos) = 'Aluno a1'))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: vê só a própria ficha', 'ok',
  (select count(*) from public.fichas) = 1))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: vê o próprio instrutor e não o B', 'ok',
  (select array_agg(nome) from public.instrutores) = array['Instrutor A']))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: vê só os vídeos do próprio instrutor', 'ok',
  (select array_agg(url) from public.videos_exercicios) = array['https://youtu.be/a']))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não vê avaliação, pagamento nem modelo de outros', 'ok',
  (select count(*) from public.avaliacoes) = 0 and (select count(*) from public.pagamentos) = 0
  and (select count(*) from public.modelos) = 0))::text, false);

-- a1 registra treino com dor 8/10 e PSE 9
insert into public.registros (id, ficha_id, aluno_id, data, tipo, letra, pse, dor, atualizado_em) values
  ('11111111-0000-4000-8000-000000000001', 'f1000000-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000001',
   '2027-01-05', 'forca', 'B', 9, '[{"regiao":"joelho","intensidade":8,"exercicio_id":"agach_goblet"}]', '2027-01-05 10:00:00+00');
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: grava o próprio registro', 'ok',
  (select count(*) from public.registros) = 1))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não vê registros de a2 nem de b1', 'ok',
  (select count(*) from public.registros where aluno_id <> 'a1a1a1a1-0000-4000-8000-000000000001') = 0))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não vê alertas (são do instrutor)', 'ok',
  (select count(*) from public.alertas) = 0))::text, false);

-- Conflito offline: chega uma versão mais velha do mesmo registro (deve ser ignorada)
update public.registros set nota = 'versão velha', atualizado_em = '2027-01-05 09:00:00+00'
 where id = '11111111-0000-4000-8000-000000000001';
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'sincronização: versão velha não apaga a nova', 'ok',
  (select nota from public.registros where id = '11111111-0000-4000-8000-000000000001') is null))::text, false);
update public.registros set nota = 'versão nova', atualizado_em = '2027-01-05 11:00:00+00'
 where id = '11111111-0000-4000-8000-000000000001';
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'sincronização: versão nova substitui', 'ok',
  (select nota from public.registros where id = '11111111-0000-4000-8000-000000000001') = 'versão nova'))::text, false);

do $$ begin
  begin
    insert into public.registros (ficha_id, aluno_id, data, tipo, letra)
    values ('f2000000-0000-4000-8000-000000000002', 'a2a2a2a2-0000-4000-8000-000000000002', '2027-01-06', 'forca', 'A');
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não grava registro em nome de a2', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não grava registro em nome de a2', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
  begin
    insert into public.registros (ficha_id, aluno_id, data, tipo, letra)
    values ('f2000000-0000-4000-8000-000000000002', 'a1a1a1a1-0000-4000-8000-000000000001', '2027-01-06', 'forca', 'A');
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não usa a ficha de outro aluno', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não usa a ficha de outro aluno', 'ok', sqlstate = '23514', 'detalhe', sqlerrm))::text, false);
  end;
  begin
    insert into public.registros (ficha_id, aluno_id, data, tipo, letra, origem)
    values ('f1000000-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000001', '2027-01-07', 'forca', 'A', 'instrutor');
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não finge ser o instrutor (origem)', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não finge ser o instrutor (origem)', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
  begin
    insert into public.anamneses (aluno_id, preenchida_por, dados, status)
    values ('a1a1a1a1-0000-4000-8000-000000000001', 'aluno', '{"peso":80}', 'rascunho');
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: sem aceitar o termo, não preenche anamnese', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: sem aceitar o termo, não preenche anamnese', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
  begin
    update public.alunos set nome = 'hackeado' where id = 'a1a1a1a1-0000-4000-8000-000000000001';
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não edita o próprio cadastro (só o instrutor)', 'ok',
      (select nome from public.alunos where id = 'a1a1a1a1-0000-4000-8000-000000000001') = 'Aluno a1'))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não edita o próprio cadastro (só o instrutor)', 'ok', false, 'detalhe', sqlerrm))::text, false);
  end;
end $$;

insert into public.consentimentos (aluno_id, termo_versao, aceito_por)
values ('a1a1a1a1-0000-4000-8000-000000000001', 'teste-rls', 'a1000000-0000-4000-8000-0000000000a1');
insert into public.anamneses (aluno_id, preenchida_por, dados, status)
values ('a1a1a1a1-0000-4000-8000-000000000001', 'aluno', '{"peso":80}', 'pendente');
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: depois do termo, preenche a anamnese', 'ok',
  (select count(*) from public.anamneses) = 1))::text, false);
do $$ begin
  begin
    update public.anamneses set status = 'revisada' where aluno_id = 'a1a1a1a1-0000-4000-8000-000000000001';
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não marca a própria anamnese como revisada', 'ok',
      (select status from public.anamneses where aluno_id = 'a1a1a1a1-0000-4000-8000-000000000001') = 'pendente'))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não marca a própria anamnese como revisada', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
end $$;

-- ============================================================================
-- Instrutor A
-- ============================================================================
reset role;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', false);
set role authenticated;

select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: perfil é instrutor', 'ok', public.meu_perfil() = 'instrutor'))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: vê só os próprios alunos (a1 e a2)', 'ok',
  (select array_agg(nome order by nome) from public.alunos) = array['Aluno a1', 'Aluno a2']))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: não vê fichas, registros, avaliações nem pagamentos de B', 'ok',
  (select count(*) from public.fichas where instrutor_id <> 'a0000000-0000-4000-8000-00000000000a') = 0
  and (select count(*) from public.registros where aluno_id = 'b1b1b1b1-0000-4000-8000-000000000003') = 0
  and (select count(*) from public.avaliacoes) = 0 and (select count(*) from public.pagamentos) = 0))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: não vê modelos nem o perfil de B', 'ok',
  (select count(*) from public.modelos) = 0 and (select count(*) from public.instrutores) = 1))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'gatilho: dor 8/10 gerou alerta em destaque para A', 'ok',
  exists (select 1 from public.alertas where tipo = 'dor' and destaque
          and registro_id = '11111111-0000-4000-8000-000000000001' and detalhe like '%joelho%8%')))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'gatilho: PSE 9 gerou alerta para A', 'ok',
  exists (select 1 from public.alertas where tipo = 'pse_alto' and registro_id = '11111111-0000-4000-8000-000000000001')))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'gatilho: editar o registro não duplica alerta', 'ok',
  (select count(*) from public.alertas where registro_id = '11111111-0000-4000-8000-000000000001') = 2))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: não vê os alertas de B (PSE 9 do b1)', 'ok',
  (select count(*) from public.alertas where aluno_id = 'b1b1b1b1-0000-4000-8000-000000000003') = 0))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: vê a anamnese pendente do a1', 'ok',
  (select status from public.anamneses) = 'pendente'))::text, false);

update public.alertas set resolvido_em = now() where tipo = 'pse_alto';
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: resolve o próprio alerta', 'ok',
  (select count(*) from public.alertas where resolvido_em is not null) = 1))::text, false);

update public.alunos set nome = 'hackeado' where id = 'b1b1b1b1-0000-4000-8000-000000000003';
delete from public.fichas where id = 'f3000000-0000-4000-8000-000000000003';

do $$ begin
  begin
    insert into public.alunos (instrutor_id, nome) values ('b0000000-0000-4000-8000-00000000000b', 'Aluno plantado');
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: não cadastra aluno para B', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: não cadastra aluno para B', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
  begin
    insert into public.fichas (aluno_id, instrutor_id, inicio, semanas, plano)
    values ('b1b1b1b1-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-00000000000a', '2027-01-04', 8, '{}');
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: não cria ficha para aluno de B', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: não cria ficha para aluno de B', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
  begin
    update public.alunos set instrutor_id = 'b0000000-0000-4000-8000-00000000000b' where id = 'a2a2a2a2-0000-4000-8000-000000000002';
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: não empurra aluno para B', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: não empurra aluno para B', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
  begin
    insert into public.comentarios (registro_id, autor_id, texto)
    values ('33333333-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-00000000000a', 'intrometido');
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: não comenta no registro de b1', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: não comenta no registro de b1', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
  begin
    insert into public.alertas (instrutor_id, aluno_id, tipo) values ('a0000000-0000-4000-8000-00000000000a', 'a1a1a1a1-0000-4000-8000-000000000001', 'faltas');
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: alerta só nasce pelo gatilho', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'A: alerta só nasce pelo gatilho', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
end $$;

insert into public.comentarios (id, registro_id, autor_id, texto) values
  ('c0000000-0000-4000-8000-000000000001', '11111111-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000a', 'Pare o goblet e me chame.');

-- Nova ficha ativa para a1: a anterior deve sair de ativa
insert into public.fichas (id, aluno_id, instrutor_id, inicio, semanas, ativa, plano) values
  ('f4000000-0000-4000-8000-000000000004', 'a1a1a1a1-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000a', '2027-03-01', 8, true, '{}');
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'fichas: só uma ativa por aluno', 'ok',
  (select array_agg(id::text) from public.fichas where aluno_id = 'a1a1a1a1-0000-4000-8000-000000000001' and ativa)
  = array['f4000000-0000-4000-8000-000000000004']))::text, false);

insert into public.convites (token, instrutor_id, aluno_id) values
  ('convite-teste-ok', 'a0000000-0000-4000-8000-00000000000a', 'a2a2a2a2-0000-4000-8000-000000000002');
insert into public.convites (token, instrutor_id, aluno_id, expira_em) values
  ('convite-teste-vencido', 'a0000000-0000-4000-8000-00000000000a', 'a2a2a2a2-0000-4000-8000-000000000002', now() - interval '1 day');

-- ============================================================================
-- Aluno a1 de novo: vê o comentário e marca como lido
-- ============================================================================
reset role;
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-0000000000a1","role":"authenticated"}', false);
set role authenticated;
select public.marcar_comentario_lido('c0000000-0000-4000-8000-000000000001');
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: vê o comentário do instrutor e marca como lido', 'ok',
  (select lido_em is not null from public.comentarios where id = 'c0000000-0000-4000-8000-000000000001')))::text, false);
update public.comentarios set texto = 'mudei' where id = 'c0000000-0000-4000-8000-000000000001';
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'a1: não muda o texto do comentário', 'ok',
  (select texto from public.comentarios where id = 'c0000000-0000-4000-8000-000000000001') = 'Pare o goblet e me chame.'))::text, false);

-- ============================================================================
-- Instrutor B
-- ============================================================================
reset role;
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', false);
set role authenticated;
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'B: vê só o próprio aluno', 'ok',
  (select array_agg(nome) from public.alunos) = array['Aluno b1']))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'B: o aluno dele não foi alterado por A', 'ok',
  (select nome from public.alunos where id = 'b1b1b1b1-0000-4000-8000-000000000003') = 'Aluno b1'))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'B: a ficha dele não foi apagada por A', 'ok',
  (select count(*) from public.fichas) = 1))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'B: vê o próprio alerta e não os de A', 'ok',
  (select array_agg(tipo) from public.alertas) = array['pse_alto']))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'B: não vê comentários, anamneses nem convites de A', 'ok',
  (select count(*) from public.comentarios) = 0 and (select count(*) from public.anamneses) = 0
  and (select count(*) from public.convites) = 0))::text, false);

-- ============================================================================
-- Usuário X (login sem cadastro) e convite
-- ============================================================================
reset role;
select set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-0000000000ff","role":"authenticated"}', false);
set role authenticated;
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'X: sem perfil e sem ver nada', 'ok',
  public.meu_perfil() is null and (select count(*) from public.alunos) = 0
  and (select count(*) from public.registros) = 0 and (select count(*) from public.instrutores) = 0
  and (select count(*) from public.convites) = 0))::text, false);
do $$ begin
  begin
    insert into public.instrutores (id, nome) values ('f0000000-0000-4000-8000-0000000000ff', 'Virei instrutor');
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'X: não se cadastra como instrutor sozinho', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'X: não se cadastra como instrutor sozinho', 'ok', sqlstate = '42501', 'detalhe', sqlerrm))::text, false);
  end;
  begin
    perform public.aceitar_convite('convite-teste-vencido');
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'convite: vencido é recusado', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'convite: vencido é recusado', 'ok', sqlerrm like '%expirou%', 'detalhe', sqlerrm))::text, false);
  end;
end $$;
select public.aceitar_convite('convite-teste-ok');
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'convite: X aceitou e virou o aluno a2', 'ok',
  public.meu_perfil() = 'aluno' and (select array_agg(nome) from public.alunos) = array['Aluno a2']))::text, false);
select set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'convite: X (agora a2) não vê os registros de a1', 'ok',
  (select count(*) from public.registros where aluno_id <> 'a2a2a2a2-0000-4000-8000-000000000002') = 0))::text, false);
do $$ begin
  begin
    perform public.aceitar_convite('convite-teste-ok');
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'convite: não pode ser usado duas vezes', 'ok', false))::text, false);
  exception when others then
    perform set_config('teste.r', (current_setting('teste.r')::jsonb || jsonb_build_object('teste', 'convite: não pode ser usado duas vezes', 'ok', sqlerrm like '%já foi usado%', 'detalhe', sqlerrm))::text, false);
  end;
end $$;

-- ---------------- Resultado e limpeza ----------------
reset role;
select set_config('request.jwt.claims', '', false);
create temp table resultado_final on commit preserve rows as
  select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.r')::jsonb) with ordinality as e(v, i);
select set_config('teste.r', '', false);
delete from public.instrutores where id in ('a0000000-0000-4000-8000-00000000000a', 'b0000000-0000-4000-8000-00000000000b');
delete from auth.users where id in (
  'a0000000-0000-4000-8000-00000000000a', 'b0000000-0000-4000-8000-00000000000b',
  'a1000000-0000-4000-8000-0000000000a1', 'b1000000-0000-4000-8000-0000000000b1',
  'f0000000-0000-4000-8000-0000000000ff');
delete from public.termos where versao = 'teste-rls';

select 0 as n,
       (count(*) filter (where ok)) || ' de ' || count(*) || ' verificações ok' as teste,
       bool_and(ok) as ok, null::text as detalhe
  from resultado_final
union all
select n, teste, ok, detalhe from resultado_final
order by n;
