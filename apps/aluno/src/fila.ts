/**
 * Treinos feitos pelo aluno: gravados primeiro no celular (fila offline) e enviados ao
 * professor quando houver internet.
 */
import {
  BancoLocal,
  FilaOffline,
  remotoSupabase,
  supabase,
  type EstadoSync,
  type Registro,
} from '@apice/core';

let fila: FilaOffline<Registro> | null = null;

export function filaRegistros(): FilaOffline<Registro> {
  fila ??= new FilaOffline<Registro>(
    'registros',
    new BancoLocal('apice-aluno'),
    remotoSupabase<Registro>(supabase()),
  );
  return fila;
}

/** Grava no celular, tenta enviar e diz como ficou. */
export async function salvarTreino(r: Omit<Registro, 'atualizado_em'>): Promise<EstadoSync> {
  const f = filaRegistros();
  await f.salvar(r);
  await f.sincronizar();
  return (await f.estado(r.id)) ?? 'pendente';
}

/** Junta o que veio do servidor com o que ainda está só no celular (o mais novo vale). */
export async function juntarComLocais(
  doServidor: Registro[],
  alunoId: string,
): Promise<Registro[]> {
  let locais: Registro[] = [];
  try {
    // Só os deste aluno: outra conta pode ter usado o mesmo celular.
    locais = (await filaRegistros().listar()).filter((l) => l.aluno_id === alunoId);
  } catch {
    /* sem IndexedDB (navegação privada antiga): só o servidor */
  }
  const porId = new Map(doServidor.map((r) => [r.id, r]));
  for (const l of locais) {
    const s = porId.get(l.id);
    if (!s || Date.parse(l.atualizado_em) > Date.parse(s.atualizado_em)) porId.set(l.id, l);
  }
  return [...porId.values()].sort((a, b) => b.data.localeCompare(a.data));
}

/** Envia o que ficou pendente quando a internet voltar. */
export function sincronizarAoVoltarInternet(): () => void {
  const enviar = () => void filaRegistros().sincronizar();
  enviar();
  window.addEventListener('online', enviar);
  return () => window.removeEventListener('online', enviar);
}
