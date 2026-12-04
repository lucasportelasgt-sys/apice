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
drop schema if exists teste_rls cascade;

create schema teste_rls;
create table teste_rls.resultado (n serial, teste text, ok boolean, detalhe text);
grant usage on schema teste_rls to anon, authenticated;
grant insert, select on teste_rls.resultado to anon, authenticated;
grant usage on sequence teste_rls.resultado_n_seq to anon, authenticated;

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

-- ============================================================================
-- Visitante sem login (anon)
-- ============================================================================
select set_config('request.jwt.claims', '', false);
set role anon;
do $$ begin
  begin
    perform count(*) from public.alunos;
    insert into teste_rls.resultado (teste, ok) values ('anon: não lê alunos', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('anon: não lê alunos', sqlstate = '42501', sqlerrm);
  end;
  begin
    perform public.meu_perfil();
    insert into teste_rls.resultado (teste, ok) values ('anon: não chama funções', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('anon: não chama funções', sqlstate = '42501', sqlerrm);
  end;
end $$;

-- ============================================================================
-- Aluno a1
-- ============================================================================
reset role;
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-0000000000a1","role":"authenticated"}', false);
set role authenticated;

insert into teste_rls.resultado (teste, ok) select 'a1: perfil é aluno', public.meu_perfil() = 'aluno';
insert into teste_rls.resultado (teste, ok) select 'a1: vê só o próprio cadastro',
  (select count(*) from public.alunos) = 1 and (select nome from public.alunos) = 'Aluno a1';
insert into teste_rls.resultado (teste, ok) select 'a1: vê só a própria ficha',
  (select count(*) from public.fichas) = 1;
insert into teste_rls.resultado (teste, ok) select 'a1: vê o próprio instrutor e não o B',
  (select array_agg(nome) from public.instrutores) = array['Instrutor A'];
insert into teste_rls.resultado (teste, ok) select 'a1: vê só os vídeos do próprio instrutor',
  (select array_agg(url) from public.videos_exercicios) = array['https://youtu.be/a'];
insert into teste_rls.resultado (teste, ok) select 'a1: não vê avaliação, pagamento nem modelo de outros',
  (select count(*) from public.avaliacoes) = 0 and (select count(*) from public.pagamentos) = 0
  and (select count(*) from public.modelos) = 0;

-- a1 registra treino com dor 8/10 e PSE 9
insert into public.registros (id, ficha_id, aluno_id, data, tipo, letra, pse, dor, atualizado_em) values
  ('11111111-0000-4000-8000-000000000001', 'f1000000-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000001',
   '2027-01-05', 'forca', 'B', 9, '[{"regiao":"joelho","intensidade":8,"exercicio_id":"agach_goblet"}]', '2027-01-05 10:00:00+00');
insert into teste_rls.resultado (teste, ok) select 'a1: grava o próprio registro',
  (select count(*) from public.registros) = 1;
insert into teste_rls.resultado (teste, ok) select 'a1: não vê registros de a2 nem de b1',
  (select count(*) from public.registros where aluno_id <> 'a1a1a1a1-0000-4000-8000-000000000001') = 0;
insert into teste_rls.resultado (teste, ok) select 'a1: não vê alertas (são do instrutor)',
  (select count(*) from public.alertas) = 0;

-- Conflito offline: chega uma versão mais velha do mesmo registro (deve ser ignorada)
update public.registros set nota = 'versão velha', atualizado_em = '2027-01-05 09:00:00+00'
 where id = '11111111-0000-4000-8000-000000000001';
insert into teste_rls.resultado (teste, ok) select 'sincronização: versão velha não apaga a nova',
  (select nota from public.registros where id = '11111111-0000-4000-8000-000000000001') is null;
update public.registros set nota = 'versão nova', atualizado_em = '2027-01-05 11:00:00+00'
 where id = '11111111-0000-4000-8000-000000000001';
insert into teste_rls.resultado (teste, ok) select 'sincronização: versão nova substitui',
  (select nota from public.registros where id = '11111111-0000-4000-8000-000000000001') = 'versão nova';

do $$ begin
  begin
    insert into public.registros (ficha_id, aluno_id, data, tipo, letra)
    values ('f2000000-0000-4000-8000-000000000002', 'a2a2a2a2-0000-4000-8000-000000000002', '2027-01-06', 'forca', 'A');
    insert into teste_rls.resultado (teste, ok) values ('a1: não grava registro em nome de a2', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('a1: não grava registro em nome de a2', sqlstate = '42501', sqlerrm);
  end;
  begin
    insert into public.registros (ficha_id, aluno_id, data, tipo, letra)
    values ('f2000000-0000-4000-8000-000000000002', 'a1a1a1a1-0000-4000-8000-000000000001', '2027-01-06', 'forca', 'A');
    insert into teste_rls.resultado (teste, ok) values ('a1: não usa a ficha de outro aluno', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('a1: não usa a ficha de outro aluno', sqlstate = '23514', sqlerrm);
  end;
  begin
    insert into public.registros (ficha_id, aluno_id, data, tipo, letra, origem)
    values ('f1000000-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000001', '2027-01-07', 'forca', 'A', 'instrutor');
    insert into teste_rls.resultado (teste, ok) values ('a1: não finge ser o instrutor (origem)', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('a1: não finge ser o instrutor (origem)', sqlstate = '42501', sqlerrm);
  end;
  begin
    insert into public.anamneses (aluno_id, preenchida_por, dados, status)
    values ('a1a1a1a1-0000-4000-8000-000000000001', 'aluno', '{"peso":80}', 'rascunho');
    insert into teste_rls.resultado (teste, ok) values ('a1: sem aceitar o termo, não preenche anamnese', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('a1: sem aceitar o termo, não preenche anamnese', sqlstate = '42501', sqlerrm);
  end;
  begin
    update public.alunos set nome = 'hackeado' where id = 'a1a1a1a1-0000-4000-8000-000000000001';
    insert into teste_rls.resultado (teste, ok) values ('a1: não edita o próprio cadastro (só o instrutor)',
      (select nome from public.alunos where id = 'a1a1a1a1-0000-4000-8000-000000000001') = 'Aluno a1');
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('a1: não edita o próprio cadastro (só o instrutor)', false, sqlerrm);
  end;
end $$;

insert into public.consentimentos (aluno_id, termo_versao, aceito_por)
values ('a1a1a1a1-0000-4000-8000-000000000001', 'teste-rls', 'a1000000-0000-4000-8000-0000000000a1');
insert into public.anamneses (aluno_id, preenchida_por, dados, status)
values ('a1a1a1a1-0000-4000-8000-000000000001', 'aluno', '{"peso":80}', 'pendente');
insert into teste_rls.resultado (teste, ok) select 'a1: depois do termo, preenche a anamnese',
  (select count(*) from public.anamneses) = 1;
do $$ begin
  begin
    update public.anamneses set status = 'revisada' where aluno_id = 'a1a1a1a1-0000-4000-8000-000000000001';
    insert into teste_rls.resultado (teste, ok) values ('a1: não marca a própria anamnese como revisada',
      (select status from public.anamneses where aluno_id = 'a1a1a1a1-0000-4000-8000-000000000001') = 'pendente');
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('a1: não marca a própria anamnese como revisada', sqlstate = '42501', sqlerrm);
  end;
end $$;

-- ============================================================================
-- Instrutor A
-- ============================================================================
reset role;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', false);
set role authenticated;

insert into teste_rls.resultado (teste, ok) select 'A: perfil é instrutor', public.meu_perfil() = 'instrutor';
insert into teste_rls.resultado (teste, ok) select 'A: vê só os próprios alunos (a1 e a2)',
  (select array_agg(nome order by nome) from public.alunos) = array['Aluno a1', 'Aluno a2'];
insert into teste_rls.resultado (teste, ok) select 'A: não vê fichas, registros, avaliações nem pagamentos de B',
  (select count(*) from public.fichas where instrutor_id <> 'a0000000-0000-4000-8000-00000000000a') = 0
  and (select count(*) from public.registros where aluno_id = 'b1b1b1b1-0000-4000-8000-000000000003') = 0
  and (select count(*) from public.avaliacoes) = 0 and (select count(*) from public.pagamentos) = 0;
insert into teste_rls.resultado (teste, ok) select 'A: não vê modelos nem o perfil de B',
  (select count(*) from public.modelos) = 0 and (select count(*) from public.instrutores) = 1;
insert into teste_rls.resultado (teste, ok) select 'gatilho: dor 8/10 gerou alerta em destaque para A',
  exists (select 1 from public.alertas where tipo = 'dor' and destaque
          and registro_id = '11111111-0000-4000-8000-000000000001' and detalhe like '%joelho%8%');
insert into teste_rls.resultado (teste, ok) select 'gatilho: PSE 9 gerou alerta para A',
  exists (select 1 from public.alertas where tipo = 'pse_alto' and registro_id = '11111111-0000-4000-8000-000000000001');
insert into teste_rls.resultado (teste, ok) select 'gatilho: editar o registro não duplica alerta',
  (select count(*) from public.alertas where registro_id = '11111111-0000-4000-8000-000000000001') = 2;
insert into teste_rls.resultado (teste, ok) select 'A: não vê os alertas de B (PSE 9 do b1)',
  (select count(*) from public.alertas where aluno_id = 'b1b1b1b1-0000-4000-8000-000000000003') = 0;
insert into teste_rls.resultado (teste, ok) select 'A: vê a anamnese pendente do a1',
  (select status from public.anamneses) = 'pendente';

update public.alertas set resolvido_em = now() where tipo = 'pse_alto';
insert into teste_rls.resultado (teste, ok) select 'A: resolve o próprio alerta',
  (select count(*) from public.alertas where resolvido_em is not null) = 1;

update public.alunos set nome = 'hackeado' where id = 'b1b1b1b1-0000-4000-8000-000000000003';
delete from public.fichas where id = 'f3000000-0000-4000-8000-000000000003';

do $$ begin
  begin
    insert into public.alunos (instrutor_id, nome) values ('b0000000-0000-4000-8000-00000000000b', 'Aluno plantado');
    insert into teste_rls.resultado (teste, ok) values ('A: não cadastra aluno para B', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('A: não cadastra aluno para B', sqlstate = '42501', sqlerrm);
  end;
  begin
    insert into public.fichas (aluno_id, instrutor_id, inicio, semanas, plano)
    values ('b1b1b1b1-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-00000000000a', '2027-01-04', 8, '{}');
    insert into teste_rls.resultado (teste, ok) values ('A: não cria ficha para aluno de B', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('A: não cria ficha para aluno de B', sqlstate = '42501', sqlerrm);
  end;
  begin
    update public.alunos set instrutor_id = 'b0000000-0000-4000-8000-00000000000b' where id = 'a2a2a2a2-0000-4000-8000-000000000002';
    insert into teste_rls.resultado (teste, ok) values ('A: não empurra aluno para B', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('A: não empurra aluno para B', sqlstate = '42501', sqlerrm);
  end;
  begin
    insert into public.comentarios (registro_id, autor_id, texto)
    values ('33333333-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-00000000000a', 'intrometido');
    insert into teste_rls.resultado (teste, ok) values ('A: não comenta no registro de b1', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('A: não comenta no registro de b1', sqlstate = '42501', sqlerrm);
  end;
  begin
    insert into public.alertas (instrutor_id, aluno_id, tipo) values ('a0000000-0000-4000-8000-00000000000a', 'a1a1a1a1-0000-4000-8000-000000000001', 'faltas');
    insert into teste_rls.resultado (teste, ok) values ('A: alerta só nasce pelo gatilho', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('A: alerta só nasce pelo gatilho', sqlstate = '42501', sqlerrm);
  end;
end $$;

insert into public.comentarios (id, registro_id, autor_id, texto) values
  ('c0000000-0000-4000-8000-000000000001', '11111111-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000a', 'Pare o goblet e me chame.');

-- Nova ficha ativa para a1: a anterior deve sair de ativa
insert into public.fichas (id, aluno_id, instrutor_id, inicio, semanas, ativa, plano) values
  ('f4000000-0000-4000-8000-000000000004', 'a1a1a1a1-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000a', '2027-03-01', 8, true, '{}');
insert into teste_rls.resultado (teste, ok) select 'fichas: só uma ativa por aluno',
  (select array_agg(id::text) from public.fichas where aluno_id = 'a1a1a1a1-0000-4000-8000-000000000001' and ativa)
  = array['f4000000-0000-4000-8000-000000000004'];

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
insert into teste_rls.resultado (teste, ok) select 'a1: vê o comentário do instrutor e marca como lido',
  (select lido_em is not null from public.comentarios where id = 'c0000000-0000-4000-8000-000000000001');
update public.comentarios set texto = 'mudei' where id = 'c0000000-0000-4000-8000-000000000001';
insert into teste_rls.resultado (teste, ok) select 'a1: não muda o texto do comentário',
  (select texto from public.comentarios where id = 'c0000000-0000-4000-8000-000000000001') = 'Pare o goblet e me chame.';

-- ============================================================================
-- Instrutor B
-- ============================================================================
reset role;
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', false);
set role authenticated;
insert into teste_rls.resultado (teste, ok) select 'B: vê só o próprio aluno',
  (select array_agg(nome) from public.alunos) = array['Aluno b1'];
insert into teste_rls.resultado (teste, ok) select 'B: o aluno dele não foi alterado por A',
  (select nome from public.alunos where id = 'b1b1b1b1-0000-4000-8000-000000000003') = 'Aluno b1';
insert into teste_rls.resultado (teste, ok) select 'B: a ficha dele não foi apagada por A',
  (select count(*) from public.fichas) = 1;
insert into teste_rls.resultado (teste, ok) select 'B: vê o próprio alerta e não os de A',
  (select array_agg(tipo) from public.alertas) = array['pse_alto'];
insert into teste_rls.resultado (teste, ok) select 'B: não vê comentários, anamneses nem convites de A',
  (select count(*) from public.comentarios) = 0 and (select count(*) from public.anamneses) = 0
  and (select count(*) from public.convites) = 0;

-- ============================================================================
-- Usuário X (login sem cadastro) e convite
-- ============================================================================
reset role;
select set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-0000000000ff","role":"authenticated"}', false);
set role authenticated;
insert into teste_rls.resultado (teste, ok) select 'X: sem perfil e sem ver nada',
  public.meu_perfil() is null and (select count(*) from public.alunos) = 0
  and (select count(*) from public.registros) = 0 and (select count(*) from public.instrutores) = 0
  and (select count(*) from public.convites) = 0;
do $$ begin
  begin
    insert into public.instrutores (id, nome) values ('f0000000-0000-4000-8000-0000000000ff', 'Virei instrutor');
    insert into teste_rls.resultado (teste, ok) values ('X: não se cadastra como instrutor sozinho', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('X: não se cadastra como instrutor sozinho', sqlstate = '42501', sqlerrm);
  end;
  begin
    perform public.aceitar_convite('convite-teste-vencido');
    insert into teste_rls.resultado (teste, ok) values ('convite: vencido é recusado', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('convite: vencido é recusado', sqlerrm like '%expirou%', sqlerrm);
  end;
end $$;
select public.aceitar_convite('convite-teste-ok');
insert into teste_rls.resultado (teste, ok) select 'convite: X aceitou e virou o aluno a2',
  public.meu_perfil() = 'aluno' and (select array_agg(nome) from public.alunos) = array['Aluno a2'];
insert into teste_rls.resultado (teste, ok) select 'convite: X (agora a2) não vê os registros de a1',
  (select count(*) from public.registros where aluno_id <> 'a2a2a2a2-0000-4000-8000-000000000002') = 0;
do $$ begin
  begin
    perform public.aceitar_convite('convite-teste-ok');
    insert into teste_rls.resultado (teste, ok) values ('convite: não pode ser usado duas vezes', false);
  exception when others then
    insert into teste_rls.resultado (teste, ok, detalhe) values ('convite: não pode ser usado duas vezes', sqlerrm like '%já foi usado%', sqlerrm);
  end;
end $$;

-- ---------------- Resultado e limpeza ----------------
reset role;
select set_config('request.jwt.claims', '', false);
create temp table resultado_final on commit preserve rows as
  select n, teste, ok, detalhe from teste_rls.resultado order by n;
drop schema teste_rls cascade;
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
