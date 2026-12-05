import type { Modelo, PlanoModelo } from '@apice/core';
import { checar, meuId, supabase } from './base';

/** Modelo com o plano no formato guardado (só treinos, semana e rotação). */
export type ModeloSalvo = Omit<Modelo, 'plano'> & { plano: PlanoModelo };

export async function listarModelos(): Promise<ModeloSalvo[]> {
  return checar(
    await supabase().from('modelos').select('*').order('criado_em', { ascending: false }),
    'carregar os modelos',
  ) as ModeloSalvo[];
}

export async function salvarModelo(nome: string, plano: PlanoModelo): Promise<ModeloSalvo> {
  const instrutor_id = await meuId();
  return checar(
    await supabase().from('modelos').insert({ instrutor_id, nome, plano }).select().single(),
    'salvar o modelo',
  ) as ModeloSalvo;
}

export async function excluirModelo(id: string): Promise<void> {
  checar(await supabase().from('modelos').delete().eq('id', id), 'excluir o modelo');
}
