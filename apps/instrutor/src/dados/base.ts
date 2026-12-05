/**
 * Base da camada de dados do instrutor.
 * As telas chamam as funções de `dados/`, nunca o Supabase direto.
 * O RLS do banco garante que cada instrutor só recebe os próprios dados.
 */
import { supabase } from '@apice/core';

export { supabase };

/** Erro do banco em português. */
export class ErroDados extends Error {}

interface RespostaBanco<T> {
  data: T | null;
  error: { message: string; code?: string } | null;
}

/** Devolve os dados ou lança um erro com mensagem amigável. */
export function checar<T>(r: RespostaBanco<T>, oQue: string): T {
  if (r.error) {
    const m = r.error.message.toLowerCase();
    if (m.includes('fetch') || m.includes('network'))
      throw new ErroDados(`Sem internet: não foi possível ${oQue}.`);
    if (r.error.code === '42501' || m.includes('row-level security'))
      throw new ErroDados(`Sem permissão para ${oQue}.`);
    throw new ErroDados(`Não foi possível ${oQue}. (${r.error.message})`);
  }
  return r.data as T;
}

/** id do instrutor logado (é o mesmo id do login). */
export async function meuId(): Promise<string> {
  const { data } = await supabase().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new ErroDados('Sua sessão terminou. Entre de novo.');
  return id;
}
