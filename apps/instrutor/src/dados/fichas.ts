import { dataISO, type FormAnamnese, type Ficha } from '@apice/core';
import { gerar, type Plano } from '@apice/motor';
import { checar, meuId, supabase } from './base';

export const EXTRAS_PADRAO = { extras_on: { habitos: true, alerta: true, reav: true } };

export async function obterFicha(id: string): Promise<Ficha> {
  return checar(
    await supabase().from('fichas').select('*').eq('id', id).single(),
    'carregar a ficha',
  );
}

async function contarRegistros(fichaId: string): Promise<number> {
  const l = checar(
    await supabase().from('registros').select('id').eq('ficha_id', fichaId).limit(1),
    'conferir os registros da ficha',
  ) as { id: string }[];
  return l.length;
}

/**
 * Gera a ficha com o motor e salva como a ficha ativa do aluno.
 * Regra do app atual: gerar de novo no mesmo dia, sem treino registrado, substitui a anterior.
 * Senão, a ficha ativa vai para o histórico e a nova passa a ser a ativa.
 * Devolve a ficha salva e se substituiu a anterior.
 */
export async function gerarESalvarFicha(
  alunoId: string,
  anamnese: FormAnamnese,
  hoje = new Date(),
): Promise<{ ficha: Ficha; substituiu: boolean }> {
  const { plano } = gerar(structuredClone(anamnese));
  const campos = {
    anamnese,
    plano,
    inicio: plano.inicio,
    semanas: plano.semanas,
    atualizado_em: new Date().toISOString(),
  };
  const ativas = checar(
    await supabase().from('fichas').select('*').eq('aluno_id', alunoId).eq('ativa', true),
    'carregar a ficha ativa',
  ) as Ficha[];
  const atual = ativas[0];

  if (
    atual &&
    dataISO(new Date(atual.criada_em)) === dataISO(hoje) &&
    (await contarRegistros(atual.id)) === 0
  ) {
    const ficha = checar(
      await supabase().from('fichas').update(campos).eq('id', atual.id).select('*').single(),
      'substituir a ficha de hoje',
    ) as Ficha;
    return { ficha, substituiu: true };
  }

  // Uma ficha ativa por aluno (regra do banco): primeiro a antiga vai para o histórico.
  if (atual)
    checar(
      await supabase().from('fichas').update({ ativa: false }).eq('id', atual.id),
      'guardar a ficha anterior no histórico',
    );
  const instrutor_id = await meuId();
  try {
    const ficha = checar(
      await supabase()
        .from('fichas')
        .insert({ ...campos, aluno_id: alunoId, instrutor_id, ativa: true, extras: EXTRAS_PADRAO })
        .select('*')
        .single(),
      'salvar a ficha nova',
    ) as Ficha;
    return { ficha, substituiu: false };
  } catch (e) {
    // Se a nova não salvou, a anterior volta a ser a ativa.
    if (atual) await supabase().from('fichas').update({ ativa: true }).eq('id', atual.id);
    throw e;
  }
}

/** Salva as edições da ficha (exercícios, séries, orientações ligadas). */
export async function salvarEdicaoFicha(
  id: string,
  plano: Plano,
  extras: Record<string, unknown>,
): Promise<void> {
  checar(
    await supabase()
      .from('fichas')
      .update({ plano, extras, atualizado_em: new Date().toISOString() })
      .eq('id', id),
    'salvar a ficha',
  );
}

/** Torna esta ficha a ativa do aluno (a ativa anterior vai para o histórico). */
export async function tornarAtiva(ficha: Ficha): Promise<void> {
  checar(
    await supabase().from('fichas').update({ ativa: false }).eq('aluno_id', ficha.aluno_id).eq('ativa', true),
    'trocar a ficha ativa',
  );
  checar(
    await supabase().from('fichas').update({ ativa: true }).eq('id', ficha.id),
    'trocar a ficha ativa',
  );
}

export async function excluirFicha(id: string): Promise<void> {
  checar(await supabase().from('fichas').delete().eq('id', id), 'excluir a ficha');
}
