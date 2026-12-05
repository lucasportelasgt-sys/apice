import type { NovoRegistro, Registro } from '@apice/core';
import { checar, supabase } from './base';

/** Registros de treino de um aluno (todas as fichas), por data. */
export async function listarRegistrosDoAluno(alunoId: string): Promise<Registro[]> {
  return checar(
    await supabase()
      .from('registros')
      .select('*')
      .eq('aluno_id', alunoId)
      .order('data', { ascending: true }),
    'carregar os registros',
  );
}

/** Registros de todos os alunos num intervalo de datas (inclusive). */
export async function listarRegistrosEntre(de: string, ate: string): Promise<Registro[]> {
  return checar(
    await supabase().from('registros').select('*').gte('data', de).lte('data', ate),
    'carregar os registros',
  );
}

export async function listarRegistrosDaFicha(fichaId: string): Promise<Registro[]> {
  return checar(
    await supabase()
      .from('registros')
      .select('*')
      .eq('ficha_id', fichaId)
      .order('data', { ascending: false }),
    'carregar os registros',
  );
}

/** Registros das fichas pedidas (para a tela Hoje: adesão e o que já foi feito). */
export async function listarRegistrosDasFichas(fichaIds: string[]): Promise<Registro[]> {
  if (!fichaIds.length) return [];
  return checar(
    await supabase().from('registros').select('*').in('ficha_id', fichaIds),
    'carregar os registros',
  );
}

/**
 * Grava um treino feito. Como no app atual, um registro por ficha, dia, tipo e letra:
 * registrar de novo o mesmo treino no mesmo dia substitui o anterior.
 */
export async function salvarRegistro(novo: NovoRegistro): Promise<Registro> {
  return checar(
    await supabase()
      .from('registros')
      .upsert(
        { ...novo, atualizado_em: new Date().toISOString() },
        { onConflict: 'ficha_id,data,tipo,letra' },
      )
      .select()
      .single(),
    'salvar o registro',
  );
}

export async function excluirRegistro(id: string): Promise<void> {
  checar(await supabase().from('registros').delete().eq('id', id), 'excluir o registro');
}
