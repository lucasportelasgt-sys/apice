import type { Instrutor } from '@apice/core';
import { checar, meuId, supabase } from './base';

export async function meuPerfilInstrutor(): Promise<Instrutor> {
  const id = await meuId();
  return checar(
    await supabase().from('instrutores').select('*').eq('id', id).single(),
    'carregar o seu perfil',
  );
}
