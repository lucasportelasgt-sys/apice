import type { Financeiro, Pagamento } from '@apice/core';
import { checar, supabase } from './base';
import { atualizarAluno } from './alunos';

export async function listarPagamentos(alunoId?: string): Promise<Pagamento[]> {
  let q = supabase().from('pagamentos').select('*');
  if (alunoId) q = q.eq('aluno_id', alunoId);
  return checar(await q.order('referencia', { ascending: false }), 'carregar os pagamentos');
}

export async function salvarFinanceiro(alunoId: string, financeiro: Financeiro) {
  return atualizarAluno(alunoId, { financeiro });
}

export async function registrarPagamento(
  p: Pick<Pagamento, 'aluno_id' | 'referencia' | 'valor' | 'pago_em' | 'metodo'>,
): Promise<Pagamento> {
  return checar(
    await supabase().from('pagamentos').insert(p).select('*').single(),
    'registrar o pagamento',
  );
}

export async function excluirPagamento(id: string): Promise<void> {
  checar(await supabase().from('pagamentos').delete().eq('id', id), 'apagar o pagamento');
}
