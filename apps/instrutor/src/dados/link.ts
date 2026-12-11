/**
 * Link público de cadastro do instrutor (para a bio do Instagram). Quem se cadastra por ele vira
 * aluno "pendente" (função entrar_pelo_link, em supabase/migrations).
 */
import type { LinkPublico } from '@apice/core';
import { ErroDados, checar, meuId, supabase } from './base';
import { linkAppAluno } from './convites';

const semTabela = (e: { code?: string; message: string } | null) =>
  !!e && (e.code === '42P01' || e.code === 'PGRST205' || /links_publicos.*(not|não)/i.test(e.message));

export const linkPublico = (codigo: string, enderecoInstrutor?: string) =>
  linkAppAluno(`/professor/${codigo}`, enderecoInstrutor);

/** "Lucas Portela Treinos" → "lucas-portela-treinos" (só letras sem acento, números e traço). */
export function codigoDoTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[^\x20-\x7e]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-+|-+$/g, '');
}

export async function meuLink(): Promise<LinkPublico | null> {
  const r = await supabase().from('links_publicos').select('*').limit(1);
  if (semTabela(r.error))
    throw new ErroDados(
      'Falta ativar esta função no Supabase: rode o arquivo 20261211000100_link_publico.sql.',
    );
  return (checar(r, 'carregar o seu link') as LinkPublico[])[0] ?? null;
}

export async function salvarLink(codigo: string, ativo: boolean): Promise<LinkPublico> {
  if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(codigo))
    throw new ErroDados('O final do link precisa ter de 3 a 40 letras ou números.');
  const instrutor_id = await meuId();
  const r = await supabase()
    .from('links_publicos')
    .upsert({ instrutor_id, codigo, ativo }, { onConflict: 'instrutor_id' })
    .select('*')
    .single();
  if (r.error?.code === '23505')
    throw new ErroDados('Outro professor já usa este final de link. Escolha outro.');
  return checar(r, 'salvar o seu link');
}
