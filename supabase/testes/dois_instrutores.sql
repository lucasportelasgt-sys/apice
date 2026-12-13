-- ============================================================================
-- Ápice: varredura com dois instrutores (etapa 1.18).
--
-- Roda só no Postgres local (`npm test`). Monta dois "lados" completos, J e K, cada um com
-- instrutor, aluno com conta, ficha, registro (com dor, que gera alerta), avaliação, pagamento,
-- modelo, vídeo, convite, termo aceito, anamnese, comentário e logo no Storage.
-- Depois confere, tabela por tabela, que ninguém de um lado vê, altera, apaga ou grava
-- nada do outro lado. Personagens (ids começam com b7 a ba):
--   J, K   = instrutores
--   UJ, UK = contas dos alunos de J e de K
-- ============================================================================

reset role;
select set_config('request.jwt.claims', '', false);
select set_config('teste.d', '[]', false);

insert into auth.users (id, email, aud, role) values
  ('b7000000-0000-4000-8000-0000000000b7', 'instrutor.j@teste.invalid', 'authenticated', 'authenticated'),
  ('b8000000-0000-4000-8000-0000000000b8', 'instrutor.k@teste.invalid', 'authenticated', 'authenticated'),
  ('b9000000-0000-4000-8000-0000000000b9', 'aluno.j@teste.invalid', 'authenticated', 'authenticated'),
  ('ba000000-0000-4000-8000-0000000000ba', 'aluno.k@teste.invalid', 'authenticated', 'authenticated');
insert into public.termos (versao, texto) values ('0.1', 'Termo de teste') on conflict (versao) do nothing;

-- Monta um lado completo (como superusuário; o gatilho cria o alerta de dor).
create function pg_temp.montar(p_i uuid, p_u uuid, p_a uuid, p_f uuid, p_r uuid, p_nome text) returns void
language plpgsql as $$
begin
  insert into public.instrutores (id, nome) values (p_i, 'Instrutor ' || p_nome);
  insert into public.alunos (id, instrutor_id, user_id, nome, financeiro)
    values (p_a, p_i, p_u, 'Aluno de ' || p_nome, '{"tipo":"pagante","valor":100,"dia_vencimento":10}');
  insert into public.fichas (id, aluno_id, instrutor_id, inicio, semanas, ativa, plano)
    values (p_f, p_a, p_i, current_date - 7, 8, true, '{}');
  insert into public.registros (id, ficha_id, aluno_id, data, tipo, letra, pse, dor, origem)
    values (p_r, p_f, p_a, current_date - 1, 'forca', 'A', 9, '[{"regiao":"ombro","intensidade":7}]', 'aluno');
  insert into public.avaliacoes (aluno_id, data, peso) values (p_a, current_date - 3, 70);
  insert into public.pagamentos (aluno_id, referencia, valor, pago_em)
    values (p_a, to_char(current_date, 'YYYY-MM'), 100, current_date);
  insert into public.modelos (instrutor_id, nome, plano) values (p_i, 'Modelo ' || p_nome, '{}');
  insert into public.videos_exercicios (instrutor_id, exercicio_id, url)
    values (p_i, 'agacho', 'https://youtu.be/' || p_nome);
  insert into public.convites (instrutor_id, aluno_id) values (p_i, p_a);
  insert into public.consentimentos (aluno_id, termo_versao, aceito_por) values (p_a, '0.1', p_u);
  insert into public.anamneses (aluno_id, preenchida_por, status, dados)
    values (p_a, 'aluno', 'pendente', '{"peso":70}');
  insert into public.comentarios (registro_id, autor_id, texto) values (p_r, p_i, 'Comentário de ' || p_nome);
  insert into storage.objects (bucket_id, name, owner) values ('logos', p_i::text || '/logo.png', p_i);
  -- Fase 2 a 4: link público, preços, assinatura, Pix, avisos, lembrete e relato.
  insert into public.links_publicos (instrutor_id, codigo) values (p_i, 'link-' || lower(p_nome));
  insert into public.planos (instrutor_id, modalidade, valor) values (p_i, 'musculacao', 100);
  insert into public.assinaturas (aluno_id, instrutor_id, plano, valor) values (p_a, p_i, 'musculacao', 100);
  insert into public.cobrancas_pix (aluno_id, instrutor_id, plano, valor, referencia, expira_em)
    values (p_a, p_i, 'musculacao', 100, to_char(current_date, 'YYYY-MM'), now() + interval '1 day');
  insert into public.avisos_aparelhos (endereco, instrutor_id)
    values ('https://fcm.googleapis.com/i-' || p_nome, p_i);
  insert into public.lembretes_aparelhos (endereco, aluno_id, p256dh, auth)
    values ('https://fcm.googleapis.com/a-' || p_nome, p_a, 'k', 'a');
  -- O relato pega quem enviou do login: entra como o aluno só para gravar.
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', p_u), false);
  insert into public.feedback (texto) values ('Relato de ' || p_nome);
  perform set_config('request.jwt.claims', '', false);
end;
$$;

select pg_temp.montar('b7000000-0000-4000-8000-0000000000b7', 'b9000000-0000-4000-8000-0000000000b9',
  'b7b7b7b7-0000-4000-8000-000000000001', 'b7f00000-0000-4000-8000-000000000001',
  'b7e00000-0000-4000-8000-000000000001', 'J');
select pg_temp.montar('b8000000-0000-4000-8000-0000000000b8', 'ba000000-0000-4000-8000-0000000000ba',
  'b8b8b8b8-0000-4000-8000-000000000001', 'b8f00000-0000-4000-8000-000000000001',
  'b8e00000-0000-4000-8000-000000000001', 'K');

create function pg_temp.okd(p_teste text, p_ok boolean, p_detalhe text default null) returns void
language sql as $$
  select set_config('teste.d', (current_setting('teste.d')::jsonb
    || jsonb_build_object('teste', p_teste, 'ok', coalesce(p_ok, false), 'detalhe', p_detalhe))::text, false);
$$;

-- Condição "a linha é do lado (instrutor i, aluno a, registro r)" para cada tabela.
create function pg_temp.do_lado(p_tabela text, p_i uuid, p_a uuid, p_r uuid) returns text
language sql immutable as $$
  select case p_tabela
    when 'public.instrutores' then format('id = %L', p_i)
    when 'public.alunos' then format('id = %L', p_a)
    when 'public.comentarios' then format('registro_id = %L', p_r)
    when 'storage.objects' then format('name like %L', p_i::text || '/%')
    when 'public.convites' then format('instrutor_id = %L', p_i)
    when 'public.modelos' then format('instrutor_id = %L', p_i)
    when 'public.videos_exercicios' then format('instrutor_id = %L', p_i)
    when 'public.alertas' then format('instrutor_id = %L', p_i)
    when 'public.links_publicos' then format('instrutor_id = %L', p_i)
    when 'public.planos' then format('instrutor_id = %L', p_i)
    when 'public.avisos_aparelhos' then format('instrutor_id = %L', p_i)
    when 'public.feedback' then format('instrutor_id = %L', p_i)
    else format('aluno_id = %L', p_a)
  end;
$$;

-- Tabelas com dados de um lado (termos é público para quem tem login, de propósito).
create function pg_temp.tabelas() returns text[] language sql immutable as $$
  select array['public.instrutores', 'public.alunos', 'public.convites', 'public.consentimentos',
    'public.anamneses', 'public.avaliacoes', 'public.fichas', 'public.registros', 'public.comentarios',
    'public.alertas', 'public.pagamentos', 'public.modelos', 'public.videos_exercicios',
    'public.links_publicos', 'public.planos', 'public.assinaturas', 'public.cobrancas_pix',
    'public.avisos_aparelhos', 'public.lembretes_aparelhos', 'public.feedback',
    'storage.objects'];
$$;

-- Quantas linhas de cada tabela, por lado (como superusuário), para conferir no fim.
create function pg_temp.contagem(p_i uuid, p_a uuid, p_r uuid) returns jsonb language plpgsql as $$
declare t text; n int; r jsonb := '{}';
begin
  foreach t in array pg_temp.tabelas() loop
    execute format('select count(*) from %s where %s', t, pg_temp.do_lado(t, p_i, p_a, p_r)) into n;
    r := r || jsonb_build_object(t, n);
  end loop;
  return r;
end;
$$;
select set_config('teste.antes_k', pg_temp.contagem('b8000000-0000-4000-8000-0000000000b8',
  'b8b8b8b8-0000-4000-8000-000000000001', 'b8e00000-0000-4000-8000-000000000001')::text, false);
select set_config('teste.antes_j', pg_temp.contagem('b7000000-0000-4000-8000-0000000000b7',
  'b7b7b7b7-0000-4000-8000-000000000001', 'b7e00000-0000-4000-8000-000000000001')::text, false);
select pg_temp.okd('cada lado tem dado em todas as tabelas da varredura',
  (select bool_and(v::int > 0) from jsonb_each_text(current_setting('teste.antes_k')::jsonb) as e(k, v))
  and (select bool_and(v::int > 0) from jsonb_each_text(current_setting('teste.antes_j')::jsonb) as e(k, v)),
  current_setting('teste.antes_k'));

-- Quem está logado (p_quem) tenta ver, alterar e apagar o lado do outro.
create function pg_temp.varrer(p_quem text, p_i uuid, p_a uuid, p_r uuid) returns void
language plpgsql as $$
declare
  t text; n int; col text;
  viu text[] := '{}'; mudou text[] := '{}'; apagou text[] := '{}';
begin
  foreach t in array pg_temp.tabelas() loop
    execute format('select count(*) from %s where %s', t, pg_temp.do_lado(t, p_i, p_a, p_r)) into n;
    if n > 0 then viu := viu || t; end if;

    select a.attname into col from pg_attribute a
     where a.attrelid = t::regclass and a.attnum > 0 and not a.attisdropped
     order by a.attnum limit 1;
    begin
      execute format('update %s set %I = %I where %s', t, col, col, pg_temp.do_lado(t, p_i, p_a, p_r));
      get diagnostics n = row_count;
      if n > 0 then mudou := mudou || t; end if;
    exception when others then null; -- recusado: ótimo
    end;

    begin
      execute format('delete from %s where %s', t, pg_temp.do_lado(t, p_i, p_a, p_r));
      get diagnostics n = row_count;
      if n > 0 then apagou := apagou || t; end if;
    exception when others then null;
    end;
  end loop;
  perform pg_temp.okd(p_quem || ': não vê nada do outro lado', cardinality(viu) = 0, array_to_string(viu, ', '));
  perform pg_temp.okd(p_quem || ': não altera nada do outro lado', cardinality(mudou) = 0, array_to_string(mudou, ', '));
  perform pg_temp.okd(p_quem || ': não apaga nada do outro lado', cardinality(apagou) = 0, array_to_string(apagou, ', '));
end;
$$;

-- Tenta gravar no lado do outro (instrutor p_i, aluno p_a, ficha p_f, registro p_r). Tudo deve ser recusado.
create function pg_temp.gravar(p_quem text, p_eu uuid, p_i uuid, p_a uuid, p_f uuid, p_r uuid) returns void
language plpgsql as $$
declare
  s text;
  passou text[] := '{}';
  comandos text[] := array[
    format('insert into public.alunos (instrutor_id, nome) values (%L, ''Intruso'')', p_i),
    format('insert into public.fichas (aluno_id, instrutor_id, inicio, semanas, plano) values (%L, %L, current_date, 4, ''{}'')', p_a, p_eu),
    format('insert into public.registros (ficha_id, aluno_id, data, tipo, letra, origem) values (%L, %L, current_date, ''forca'', ''Z'', ''aluno'')', p_f, p_a),
    format('insert into public.avaliacoes (aluno_id, data, peso) values (%L, current_date, 99)', p_a),
    format('insert into public.pagamentos (aluno_id, referencia, valor, pago_em) values (%L, ''2030-01'', 1, current_date)', p_a),
    format('insert into public.anamneses (aluno_id, preenchida_por, status) values (%L, ''aluno'', ''rascunho'')', p_a),
    format('insert into public.convites (instrutor_id, aluno_id) values (%L, %L)', p_eu, p_a),
    format('insert into public.consentimentos (aluno_id, termo_versao, aceito_por) values (%L, ''0.1'', %L)', p_a, p_eu),
    format('insert into public.comentarios (registro_id, autor_id, texto) values (%L, %L, ''Intruso'')', p_r, p_eu),
    format('insert into public.modelos (instrutor_id, nome, plano) values (%L, ''Intruso'', ''{}'')', p_i),
    format('insert into public.videos_exercicios (instrutor_id, exercicio_id, url) values (%L, ''x'', ''https://x.invalid'')', p_i),
    format('insert into public.alertas (instrutor_id, aluno_id, tipo) values (%L, %L, ''dor'')', p_i, p_a),
    format('insert into storage.objects (bucket_id, name) values (''logos'', %L)', p_i::text || '/intruso.png'),
    format('insert into public.links_publicos (instrutor_id, codigo) values (%L, ''intruso-x'')', p_i),
    format('insert into public.planos (instrutor_id, modalidade, valor) values (%L, ''corrida'', 1)', p_i),
    format('insert into public.assinaturas (aluno_id, instrutor_id, plano, valor) values (%L, %L, ''x'', 1)', p_a, p_i),
    format('insert into public.cobrancas_pix (aluno_id, instrutor_id, plano, valor, referencia, expira_em) values (%L, %L, ''x'', 1, ''2030-01'', now())', p_a, p_i),
    format('insert into public.avisos_aparelhos (endereco, instrutor_id) values (''https://intruso.invalid/i'', %L)', p_i),
    format('insert into public.lembretes_aparelhos (endereco, aluno_id, p256dh, auth) values (''https://intruso.invalid/a'', %L, ''k'', ''a'')', p_a)
  ];
begin
  foreach s in array comandos loop
    begin
      execute s;
      passou := passou || split_part(s, ' (', 1);
    exception when others then null;
    end;
  end loop;
  perform pg_temp.okd(p_quem || ': não grava nada no lado do outro', cardinality(passou) = 0, array_to_string(passou, '; '));
end;
$$;
grant execute on all functions in schema pg_temp to authenticated;

-- ---------------- J (instrutor) contra o lado de K ----------------
select set_config('request.jwt.claims', '{"sub":"b7000000-0000-4000-8000-0000000000b7","role":"authenticated"}', false);
set role authenticated;
select pg_temp.varrer('J', 'b8000000-0000-4000-8000-0000000000b8', 'b8b8b8b8-0000-4000-8000-000000000001',
  'b8e00000-0000-4000-8000-000000000001');
select pg_temp.gravar('J', 'b7000000-0000-4000-8000-0000000000b7', 'b8000000-0000-4000-8000-0000000000b8',
  'b8b8b8b8-0000-4000-8000-000000000001', 'b8f00000-0000-4000-8000-000000000001',
  'b8e00000-0000-4000-8000-000000000001');
select pg_temp.okd('J vê o próprio lado inteiro (aluno, ficha, registro, alerta, comentário, logo)',
  (select count(*) = 1 from public.alunos) and (select count(*) = 1 from public.fichas)
  and (select count(*) = 1 from public.registros) and (select count(*) >= 1 from public.alertas)
  and (select count(*) = 1 from public.comentarios) and (select count(*) = 1 from storage.objects));

-- ---------------- K (instrutor) contra o lado de J ----------------
select set_config('request.jwt.claims', '{"sub":"b8000000-0000-4000-8000-0000000000b8","role":"authenticated"}', false);
select pg_temp.varrer('K', 'b7000000-0000-4000-8000-0000000000b7', 'b7b7b7b7-0000-4000-8000-000000000001',
  'b7e00000-0000-4000-8000-000000000001');
select pg_temp.gravar('K', 'b8000000-0000-4000-8000-0000000000b8', 'b7000000-0000-4000-8000-0000000000b7',
  'b7b7b7b7-0000-4000-8000-000000000001', 'b7f00000-0000-4000-8000-000000000001',
  'b7e00000-0000-4000-8000-000000000001');

-- ---------------- UJ (aluno de J) contra o lado de K ----------------
select set_config('request.jwt.claims', '{"sub":"b9000000-0000-4000-8000-0000000000b9","role":"authenticated"}', false);
select pg_temp.varrer('UJ (aluno)', 'b8000000-0000-4000-8000-0000000000b8', 'b8b8b8b8-0000-4000-8000-000000000001',
  'b8e00000-0000-4000-8000-000000000001');
select pg_temp.gravar('UJ (aluno)', 'b9000000-0000-4000-8000-0000000000b9', 'b8000000-0000-4000-8000-0000000000b8',
  'b8b8b8b8-0000-4000-8000-000000000001', 'b8f00000-0000-4000-8000-000000000001',
  'b8e00000-0000-4000-8000-000000000001');

-- ---------------- UK (aluno de K) contra o lado de J ----------------
select set_config('request.jwt.claims', '{"sub":"ba000000-0000-4000-8000-0000000000ba","role":"authenticated"}', false);
select pg_temp.varrer('UK (aluno)', 'b7000000-0000-4000-8000-0000000000b7', 'b7b7b7b7-0000-4000-8000-000000000001',
  'b7e00000-0000-4000-8000-000000000001');

-- ---------------- Visitante sem login ----------------
reset role;
select set_config('request.jwt.claims', '', false);
set role anon;
do $$
declare t text; n int; viu text[] := '{}';
begin
  foreach t in array pg_temp.tabelas() loop
    begin
      execute format('select count(*) from %s', t) into n;
      if n > 0 then viu := viu || t; end if;
    exception when others then null;
    end;
  end loop;
  perform pg_temp.okd('visitante sem login não vê nada', cardinality(viu) = 0, array_to_string(viu, ', '));
end $$;

-- ---------------- Nada mudou ----------------
reset role;
select pg_temp.okd('os dados de J e de K continuam iguais depois das tentativas',
  pg_temp.contagem('b8000000-0000-4000-8000-0000000000b8', 'b8b8b8b8-0000-4000-8000-000000000001',
    'b8e00000-0000-4000-8000-000000000001') = current_setting('teste.antes_k')::jsonb
  and pg_temp.contagem('b7000000-0000-4000-8000-0000000000b7', 'b7b7b7b7-0000-4000-8000-000000000001',
    'b7e00000-0000-4000-8000-000000000001') = current_setting('teste.antes_j')::jsonb);

-- ---------------- Regras gerais do banco ----------------
select pg_temp.okd('todas as tabelas do esquema public têm RLS ligado e pelo menos uma regra',
  not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
       and (not c.relrowsecurity or not exists (select 1 from pg_policy p where p.polrelid = c.oid))),
  (select string_agg(c.relname, ', ') from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
      and (not c.relrowsecurity or not exists (select 1 from pg_policy p where p.polrelid = c.oid))));
select pg_temp.okd('visitante sem login não tem permissão em nenhuma tabela do public',
  not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
       and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('anon', c.oid, 'insert')
         or has_table_privilege('anon', c.oid, 'update') or has_table_privilege('anon', c.oid, 'delete'))));
select pg_temp.okd('funções do public: só ver_link_publico é liberada para visitante sem login',
  not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname <> 'ver_link_publico' and has_function_privilege('anon', p.oid, 'execute')),
  (select string_agg(p.proname, ', ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname <> 'ver_link_publico' and has_function_privilege('anon', p.oid, 'execute')));
select pg_temp.okd('funções security definer têm search_path fixo',
  not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'privado') and p.prosecdef
       and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) x where x like 'search_path=%')),
  (select string_agg(p.proname, ', ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'privado') and p.prosecdef
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) x where x like 'search_path=%')));

-- ---------------- Resultado ----------------
reset role;
select set_config('request.jwt.claims', '', false);
select e.i::int as n, e.v ->> 'teste' as teste, (e.v ->> 'ok')::boolean as ok, e.v ->> 'detalhe' as detalhe
  from jsonb_array_elements(current_setting('teste.d')::jsonb) with ordinality as e(v, i)
 order by n;
