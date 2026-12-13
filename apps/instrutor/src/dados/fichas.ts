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

/** Ids de todos os exercícios de uma ficha. */
export function idsDoPlano(plano: Plano): string[] {
  return [
    ...new Set(
      (plano.sessoes || []).flatMap((s) => (s.blocos || []).flatMap((b) => b.itens.map((it) => it.id))),
    ),
  ];
}

/** Quantos acessórios (papel 'A') da ficha nova não estavam na lista anterior. */
export function contarAcessoriosTrocados(plano: Plano, anteriores: string[]): number {
  const ant = new Set(anteriores);
  return (plano.sessoes || [])
    .flatMap((s) => (s.blocos || []).flatMap((b) => b.itens))
    .filter((it) => it.papel === 'A' && !ant.has(it.id)).length;
}

/**
 * Gera a ficha com o motor e salva como a ficha ativa do aluno.
 * Regra do app atual: gerar de novo no mesmo dia, sem treino registrado, substitui a anterior.
 * Senão, a ficha ativa vai para o histórico e a nova passa a ser a ativa.
 * Se o aluno já tem ficha, o motor recebe os exercícios dela (exerciciosAnteriores): os principais
 * ficam, para comparar a carga, e os acessórios trocam. Ao substituir a ficha de hoje, a referência
 * é a ficha de antes dela, para gerar de novo não trocar os acessórios outra vez.
 * Devolve a ficha salva, se substituiu a anterior e quantos acessórios trocou (null na 1ª ficha).
 */
export async function gerarESalvarFicha(
  alunoId: string,
  anamnese: FormAnamnese,
  hoje = new Date(),
): Promise<{ ficha: Ficha; substituiu: boolean; acessoriosTrocados: number | null }> {
  const ativas = checar(
    await supabase().from('fichas').select('*').eq('aluno_id', alunoId).eq('ativa', true),
    'carregar a ficha ativa',
  ) as Ficha[];
  const atual = ativas[0];
  const substituir =
    !!atual &&
    dataISO(new Date(atual.criada_em)) === dataISO(hoje) &&
    (await contarRegistros(atual.id)) === 0;

  let referencia: Ficha | undefined = substituir ? undefined : atual;
  if (substituir) {
    const antigas = checar(
      await supabase()
        .from('fichas')
        .select('*')
        .eq('aluno_id', alunoId)
        .eq('ativa', false)
        .order('criada_em', { ascending: false })
        .limit(1),
      'carregar a ficha anterior',
    ) as Ficha[];
    referencia = antigas[0];
  }
  const anteriores = referencia?.plano ? idsDoPlano(referencia.plano as Plano) : [];

  const { plano } = gerar({
    ...structuredClone(anamnese),
    ...(anteriores.length ? { exerciciosAnteriores: anteriores } : {}),
  });
  const acessoriosTrocados = anteriores.length ? contarAcessoriosTrocados(plano, anteriores) : null;
  const campos = {
    anamnese,
    plano,
    inicio: plano.inicio,
    semanas: plano.semanas,
    atualizado_em: new Date().toISOString(),
  };

  if (atual && substituir) {
    const ficha = checar(
      await supabase().from('fichas').update(campos).eq('id', atual.id).select('*').single(),
      'substituir a ficha de hoje',
    ) as Ficha;
    return { ficha, substituiu: true, acessoriosTrocados };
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
    return { ficha, substituiu: false, acessoriosTrocados };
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
