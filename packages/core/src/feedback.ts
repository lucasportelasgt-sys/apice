/**
 * "Reportar problema": o aluno e o instrutor contam o que deu errado.
 * O banco põe quem enviou e o professor que recebe (migração 20261213000100_feedback.sql).
 */
import { faltaMigracao } from './avisos';
import { supabase } from './supabase';

export const FALTA_FEEDBACK =
  'Falta ativar o "Reportar problema" no Supabase (migração 20261213000100_feedback.sql).';

export const MAX_FEEDBACK = 2000;

export interface Feedback {
  id: string;
  user_id: string;
  instrutor_id: string | null;
  app: 'aluno' | 'instrutor';
  texto: string;
  tela: string | null;
  versao: string | null;
  aparelho: string | null;
  resolvido_em: string | null;
  criado_em: string;
}

/** Tela atual (a parte depois do #), sem códigos de convite ou de link. */
export function telaAtual(hash = typeof location === 'undefined' ? '' : location.hash): string {
  const tela = hash.replace(/^#/, '').split('?')[0] || '/';
  return tela.replace(/\/(convite|link|c)\/[^/]+/g, '/$1/…').slice(0, 200);
}

export async function enviarFeedback(texto: string, versao: string): Promise<void> {
  const limpo = texto.trim();
  if (limpo.length < 3) throw new Error('Conte um pouco mais do que aconteceu.');
  const { error } = await supabase()
    .from('feedback')
    .insert({
      texto: limpo.slice(0, MAX_FEEDBACK),
      tela: telaAtual(),
      versao: versao.slice(0, 60),
      aparelho: typeof navigator === 'undefined' ? null : navigator.userAgent.slice(0, 300),
    });
  if (faltaMigracao(error)) throw new Error(FALTA_FEEDBACK);
  if (error) throw new Error(error.message || 'Não deu para enviar. Tente de novo.');
}

/** Para o instrutor: relatos dele e dos alunos dele, os abertos primeiro. */
export async function listarFeedback(): Promise<Feedback[] | 'falta'> {
  const { data, error } = await supabase()
    .from('feedback')
    .select('*')
    .order('criado_em', { ascending: false })
    .limit(100);
  if (faltaMigracao(error)) return 'falta';
  if (error) throw error;
  const lista = (data ?? []) as Feedback[];
  return [...lista.filter((f) => !f.resolvido_em), ...lista.filter((f) => f.resolvido_em)];
}

export async function resolverFeedback(id: string, resolvido: boolean): Promise<void> {
  const { error } = await supabase()
    .from('feedback')
    .update({ resolvido_em: resolvido ? new Date().toISOString() : null })
    .eq('id', id);
  if (error) throw error;
}
