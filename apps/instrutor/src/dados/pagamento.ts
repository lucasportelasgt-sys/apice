/** Recebimento pelo Mercado Pago: preços, assinaturas e conferência. */
import {
  chamarPagamento,
  type Assinatura,
  type Instrutor,
  type Modalidade,
  type PlanoPreco,
} from '@apice/core';
import { ErroDados, checar, meuId, supabase } from './base';

/** A migração do Mercado Pago ainda não foi aplicada no Supabase. */
const faltaMigracao = (e: { code?: string } | null) =>
  !!e && ['42P01', '42703', 'PGRST204', 'PGRST205'].includes(e.code ?? '');
const FALTA =
  'Falta ativar esta função no Supabase: rode o arquivo 20261211000200_mercado_pago.sql.';

export async function meusPrecos(): Promise<PlanoPreco[]> {
  const r = await supabase().from('planos').select('*');
  if (faltaMigracao(r.error)) throw new ErroDados(FALTA);
  return checar(r, 'carregar os seus preços') as PlanoPreco[];
}

/** Preço vazio (null) = não vende essa modalidade. */
export async function salvarPrecos(
  precos: Record<Modalidade, number | null>,
  ativo: boolean,
): Promise<Instrutor> {
  const instrutor_id = await meuId();
  const todos = Object.entries(precos) as [Modalidade, number | null][];
  const com = todos.filter(([, v]) => v != null);
  if (com.some(([, v]) => v! < 1 || v! > 10000))
    throw new ErroDados('Cada preço precisa ficar entre R$ 1 e R$ 10.000.');
  const sem = todos.filter(([, v]) => v == null).map(([m]) => m);
  if (com.length)
    checar(
      await supabase()
        .from('planos')
        .upsert(
          com.map(([modalidade, valor]) => ({ instrutor_id, modalidade, valor, ativo: true })),
          { onConflict: 'instrutor_id,modalidade' },
        ),
      'salvar os seus preços',
    );
  if (sem.length)
    checar(
      await supabase()
        .from('planos')
        .delete()
        .eq('instrutor_id', instrutor_id)
        .in('modalidade', sem),
      'salvar os seus preços',
    );
  return checar(
    await supabase()
      .from('instrutores')
      .update({ mp_ativo: ativo })
      .eq('id', instrutor_id)
      .select('*')
      .single(),
    'salvar os seus preços',
  );
}

/** A assinatura valendo do aluno; null se não há (ou se a função ainda não foi ativada). */
export async function assinaturaDoAluno(alunoId: string): Promise<Assinatura | null> {
  const r = await supabase()
    .from('assinaturas')
    .select('*')
    .eq('aluno_id', alunoId)
    .neq('status', 'cancelada')
    .limit(1);
  if (faltaMigracao(r.error)) return null;
  return (checar(r, 'carregar a assinatura') as Assinatura[])[0] ?? null;
}

export const cancelarAssinatura = (alunoId: string) =>
  chamarPagamento('cancelar', { aluno_id: alunoId });

let ultima = 0;
/** Pergunta ao Mercado Pago o que foi pago. Devolve false se acabou de conferir (30 minutos). */
export async function conferirPagamentos(): Promise<boolean> {
  if (Date.now() - ultima < 30 * 60000) return false;
  ultima = Date.now();
  await chamarPagamento('conferir');
  return true;
}
