/**
 * Backup completo do instrutor em JSON (LGPD: o titular dos dados pode pedir uma cópia, e o instrutor
 * guarda a dele). Junta tudo o que o RLS deixa o instrutor ver: perfil, alunos, convites, termos aceitos,
 * anamneses, avaliações, fichas, registros, comentários, alertas, pagamentos, modelos e vídeos.
 *
 * Cada tabela vem em partes de 1000 linhas (o limite do Supabase por pedido), para não perder nada.
 */
import { NOME_APP, hojeISO } from '@apice/core';
import { checar, supabase } from './base';

export const TABELAS_BACKUP = [
  'instrutores',
  'alunos',
  'convites',
  'consentimentos',
  'anamneses',
  'avaliacoes',
  'fichas',
  'registros',
  'comentarios',
  'alertas',
  'pagamentos',
  'modelos',
  'videos_exercicios',
  'planos',
  'assinaturas',
  'cobrancas_pix',
] as const;
export type TabelaBackup = (typeof TABELAS_BACKUP)[number];

export interface Backup {
  app: string;
  formato: 1;
  exportadoEm: string;
  tabelas: Record<TabelaBackup, Record<string, unknown>[]>;
}

const PARTE = 1000;

async function lerTudo(tabela: TabelaBackup): Promise<Record<string, unknown>[]> {
  const linhas: Record<string, unknown>[] = [];
  for (let de = 0; ; de += PARTE) {
    const r = await supabase()
      .from(tabela)
      .select('*')
      .range(de, de + PARTE - 1);
    // Tabela de uma migração que ainda não foi aplicada: não há o que copiar.
    if (r.error && ['42P01', 'PGRST205'].includes(r.error.code)) return linhas;
    const parte = checar(r, 'montar o backup') as Record<string, unknown>[];
    linhas.push(...parte);
    if (parte.length < PARTE) return linhas;
  }
}

export async function montarBackup(): Promise<Backup> {
  const listas = await Promise.all(TABELAS_BACKUP.map(lerTudo));
  return {
    app: NOME_APP + ' Instrutor',
    formato: 1,
    exportadoEm: new Date().toISOString(),
    tabelas: Object.fromEntries(TABELAS_BACKUP.map((t, i) => [t, listas[i]])) as Backup['tabelas'],
  };
}

export const nomeArquivoBackup = (hoje = hojeISO()) => `backup-apice-${hoje}.json`;

/** "6 aluno(s), 7 ficha(s) e 3 registro(s)". */
export function resumoBackup(b: Backup): string {
  const n = (t: TabelaBackup) => b.tabelas[t].length;
  return `${n('alunos')} aluno(s), ${n('fichas')} ficha(s) e ${n('registros')} registro(s)`;
}
