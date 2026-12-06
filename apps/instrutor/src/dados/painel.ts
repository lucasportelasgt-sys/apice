/**
 * Painel do dia: alertas que o banco cria sozinho (dor e esforço alto) e
 * comentários do instrutor nos treinos registrados.
 */
import type { Alerta, Comentario } from '@apice/core';
import { checar, meuId, supabase } from './base';

export async function listarAlertasAbertos(): Promise<Alerta[]> {
  return checar(
    await supabase()
      .from('alertas')
      .select('*')
      .is('resolvido_em', null)
      .order('criado_em', { ascending: false }),
    'carregar os alertas',
  );
}

export async function resolverAlerta(id: string): Promise<void> {
  checar(
    await supabase()
      .from('alertas')
      .update({ resolvido_em: new Date().toISOString() })
      .eq('id', id),
    'resolver o alerta',
  );
}

/** Comentários dos registros pedidos, do mais antigo para o mais novo. */
export async function listarComentarios(registroIds: string[]): Promise<Comentario[]> {
  if (!registroIds.length) return [];
  return checar(
    await supabase()
      .from('comentarios')
      .select('*')
      .in('registro_id', registroIds)
      .order('criado_em', { ascending: true }),
    'carregar os comentários',
  );
}

export const LIMITE_COMENTARIO = 1000;

export async function comentar(registroId: string, texto: string): Promise<Comentario> {
  const t = texto.trim();
  if (!t) throw new Error('Escreva o comentário.');
  if (t.length > LIMITE_COMENTARIO)
    throw new Error(`O comentário pode ter até ${LIMITE_COMENTARIO} letras.`);
  return checar(
    await supabase()
      .from('comentarios')
      .insert({ registro_id: registroId, autor_id: await meuId(), texto: t })
      .select('*')
      .single(),
    'enviar o comentário',
  );
}

export async function excluirComentario(id: string): Promise<void> {
  checar(await supabase().from('comentarios').delete().eq('id', id), 'apagar o comentário');
}
