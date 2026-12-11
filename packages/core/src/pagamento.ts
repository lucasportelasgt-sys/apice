/** Pagamento pelo Mercado Pago: o que os dois apps usam. Quem cobra é a função "mercado-pago". */
import type { Modalidade } from './banco';
import { supabase } from './supabase';

export const MODALIDADES: { valor: Modalidade; rotulo: string }[] = [
  { valor: 'musculacao', rotulo: 'Musculação' },
  { valor: 'corrida', rotulo: 'Corrida' },
  { valor: 'combo', rotulo: 'Musculação e corrida' },
];

type Acao = 'assinar' | 'pix' | 'cancelar' | 'conferir';

/** Chama a função do Supabase (supabase/functions/mercado-pago) e traduz os erros. */
export async function chamarPagamento<T = unknown>(
  acao: Acao,
  dados: Record<string, unknown> = {},
): Promise<T> {
  const r = await supabase().functions.invoke('mercado-pago', { body: { acao, ...dados } });
  if (!r.error) return r.data as T;
  const resposta = (r.error as { context?: unknown }).context;
  if (!(resposta instanceof Response))
    throw new Error('Não deu para falar com o pagamento. Confira a internet e tente de novo.');
  const corpo = (await resposta.json().catch(() => null)) as { erro?: string } | null;
  throw new Error(
    corpo?.erro ??
      (resposta.status === 404
        ? 'O pagamento pelo app ainda não foi ativado.'
        : 'Algo deu errado no pagamento. Tente de novo.'),
  );
}
