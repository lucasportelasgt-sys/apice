-- Ápice: gatilhos (ações automáticas do banco).

-- ---------------- Registros: conferência e conflito offline ----------------
-- 1. A ficha do registro tem de ser do mesmo aluno.
-- 2. Conflito de sincronização: vale a versão com o "atualizado_em" mais novo.
--    Se chegar uma versão mais velha (ex.: celular que ficou dias sem internet),
--    o banco ignora a alteração em silêncio e mantém a mais nova.
create or replace function privado.registros_antes_de_gravar()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.fichas f where f.id = new.ficha_id and f.aluno_id = new.aluno_id) then
    raise exception 'A ficha não pertence a este aluno.' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' then
    if new.atualizado_em < old.atualizado_em then
      return null; -- versão velha: ignora
    end if;
    new.criado_em := old.criado_em;
  end if;
  return new;
end;
$$;

create or replace trigger registros_antes_de_gravar
  before insert or update on public.registros
  for each row execute function privado.registros_antes_de_gravar();

-- ---------------- Registros: alertas para o instrutor ----------------
-- Qualquer dor gera alerta. Dor de 7/10 ou mais sai com destaque.
-- PSE de 9 ou mais gera alerta de esforço alto.
-- Não duplica: se já houver alerta aberto do mesmo tipo para o registro, atualiza o texto.
create or replace function privado.maior_dor(p_dor jsonb)
returns numeric language sql immutable set search_path = '' as $$
  select max(nullif(x ->> 'intensidade', '')::numeric)
  from jsonb_array_elements(case when jsonb_typeof(p_dor) = 'array' then p_dor else '[]'::jsonb end) x;
$$;

create or replace function privado.tem_dor(p_dor jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case jsonb_typeof(p_dor)
    when 'array' then jsonb_array_length(p_dor) > 0
    when 'object' then p_dor <> '{}'::jsonb
    else false
  end;
$$;

create or replace function privado.registros_gerar_alertas()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_instrutor uuid;
  v_maior numeric;
  v_regioes text;
  v_detalhe text;
begin
  select a.instrutor_id into v_instrutor from public.alunos a where a.id = new.aluno_id;

  if privado.tem_dor(new.dor)
     and (tg_op = 'INSERT' or new.dor is distinct from old.dor) then
    v_maior := privado.maior_dor(new.dor);
    select string_agg(distinct coalesce(x ->> 'regiao', '?'), ', ')
      into v_regioes
      from jsonb_array_elements(case when jsonb_typeof(new.dor) = 'array' then new.dor else '[]'::jsonb end) x;
    v_detalhe := 'Dor' || coalesce(' (' || v_regioes || ')', '')
      || coalesce(' ' || trim(to_char(v_maior, 'FM90.0')) || '/10', '')
      || ' em ' || to_char(new.data, 'DD/MM/YYYY');
    update public.alertas
       set detalhe = v_detalhe, destaque = coalesce(v_maior >= 7, false)
     where registro_id = new.id and tipo = 'dor' and resolvido_em is null;
    if not found then
      insert into public.alertas (instrutor_id, aluno_id, tipo, registro_id, detalhe, destaque)
      values (v_instrutor, new.aluno_id, 'dor', new.id, v_detalhe, coalesce(v_maior >= 7, false));
    end if;
  end if;

  if new.pse >= 9 and (tg_op = 'INSERT' or new.pse is distinct from old.pse) then
    v_detalhe := 'PSE ' || trim(to_char(new.pse, 'FM90.0')) || '/10 em ' || to_char(new.data, 'DD/MM/YYYY');
    update public.alertas set detalhe = v_detalhe
     where registro_id = new.id and tipo = 'pse_alto' and resolvido_em is null;
    if not found then
      insert into public.alertas (instrutor_id, aluno_id, tipo, registro_id, detalhe)
      values (v_instrutor, new.aluno_id, 'pse_alto', new.id, v_detalhe);
    end if;
  end if;
  return null;
end;
$$;

create or replace trigger registros_gerar_alertas
  after insert or update on public.registros
  for each row execute function privado.registros_gerar_alertas();

-- ---------------- Fichas: só uma ativa por aluno ----------------
create or replace function privado.fichas_uma_ativa()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.ativa then
    update public.fichas set ativa = false
     where aluno_id = new.aluno_id and id <> new.id and ativa;
  end if;
  new.atualizado_em := now();
  return new;
end;
$$;

create or replace trigger fichas_uma_ativa
  before insert or update on public.fichas
  for each row execute function privado.fichas_uma_ativa();

-- ---------------- Anamneses: data de atualização ----------------
create or replace function privado.tocar_atualizado_em()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create or replace trigger anamneses_atualizado_em
  before update on public.anamneses
  for each row execute function privado.tocar_atualizado_em();

-- As funções de gatilho não são chamadas diretamente por ninguém.
revoke execute on function privado.registros_antes_de_gravar() from public, authenticated;
revoke execute on function privado.registros_gerar_alertas() from public, authenticated;
revoke execute on function privado.fichas_uma_ativa() from public, authenticated;
revoke execute on function privado.tocar_atualizado_em() from public, authenticated;
