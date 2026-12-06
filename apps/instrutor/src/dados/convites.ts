/**
 * Convite do aluno: o instrutor gera um link (vale 7 dias) e manda pelo WhatsApp.
 * O aluno abre o link no Ápice Aluno, cria a conta (ou entra) e o banco liga a conta ao cadastro
 * dele (função aceitar_convite). Cada convite só pode ser usado uma vez.
 */
import { formatarData, type Convite } from '@apice/core';
import { checar, meuId, supabase } from './base';

export type SituacaoConvite = 'aceito' | 'expirado' | 'enviado';

export function situacaoConvite(c: Convite, agora = new Date()): SituacaoConvite {
  if (c.usado_em) return 'aceito';
  if (new Date(c.expira_em) <= agora) return 'expirado';
  return 'enviado';
}

export const NOME_SITUACAO: Record<SituacaoConvite, string> = {
  aceito: 'aceito',
  expirado: 'expirado',
  enviado: 'enviado, esperando o aluno',
};

/**
 * Endereço do convite no Ápice Aluno. Os dois apps ficam lado a lado no mesmo site
 * (…/instrutor/ e …/aluno/), então troca a última pasta.
 */
export function linkConvite(token: string, enderecoInstrutor = window.location.href): string {
  return linkAppAluno(`/convite/${token}`, enderecoInstrutor);
}

/** Endereço de uma tela do Ápice Aluno (ex.: '/anamnese'). */
export function linkAppAluno(rota: string, enderecoInstrutor = window.location.href): string {
  const u = new URL(enderecoInstrutor);
  u.hash = '';
  u.search = '';
  u.pathname = u.pathname.replace(/[^/]*\/?[^/]*$/, '') + 'aluno/';
  return `${u.toString()}#${rota}`;
}

export function textoConvite(op: {
  aluno: string;
  marca: string;
  link: string;
  expira: string;
}): string {
  const nome = op.aluno.trim().split(/\s+/)[0] || op.aluno;
  return (
    `Olá, ${nome}! Este é o seu convite para o app de treino (${op.marca}).\n\n` +
    `1. Toque no link: ${op.link}\n` +
    `2. Crie a sua conta com e-mail e senha (ou entre com o Google).\n` +
    `3. Pronto: o app fica ligado a mim e você passa a ver os seus treinos.\n\n` +
    `O link vale até ${formatarData(op.expira)} e só pode ser usado uma vez. Não repasse para outra pessoa.`
  );
}

export async function listarConvites(alunoId: string): Promise<Convite[]> {
  return checar(
    await supabase()
      .from('convites')
      .select('*')
      .eq('aluno_id', alunoId)
      .order('criado_em', { ascending: false }),
    'carregar os convites',
  );
}

/** Gera um convite novo e encerra os anteriores que ainda não foram usados (só vale o último link). */
export async function criarConvite(alunoId: string): Promise<Convite> {
  const id = await meuId();
  const sb = supabase();
  checar(
    await sb
      .from('convites')
      .update({ expira_em: new Date().toISOString() })
      .eq('aluno_id', alunoId)
      .is('usado_em', null)
      .gt('expira_em', new Date().toISOString()),
    'encerrar o convite anterior',
  );
  return checar(
    await sb
      .from('convites')
      .insert({ instrutor_id: id, aluno_id: alunoId })
      .select('*')
      .single(),
    'gerar o convite',
  );
}
