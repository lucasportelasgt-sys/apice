/** Avisos no celular do instrutor: aluno enviou a anamnese e aluno com dor. */
import {
  FALTA_AVISOS,
  dadosDaInscricao,
  faltaMigracao,
  inscricaoAtual,
  novaInscricao,
  situacaoDoAparelho,
  testarAvisos,
  type SituacaoAvisos,
} from '@apice/core';
import { ErroDados, checar, meuId, supabase } from './base';

export type { SituacaoAvisos };

export interface EstadoAvisos {
  s: SituacaoAvisos;
  /** Também avisa quando um aluno registra dor. */
  dor: boolean;
}

export async function situacaoAvisos(): Promise<EstadoAvisos> {
  const antes = situacaoDoAparelho();
  if (antes) return { s: antes, dor: true };
  const sub = await inscricaoAtual();
  if (!sub) return { s: 'desligado', dor: true };
  const r = await supabase()
    .from('avisos_aparelhos')
    .select('endereco, p256dh, dor')
    .eq('endereco', sub.endpoint);
  if (r.error) {
    // Sem a migração nova ainda: lê como antes.
    const v = await supabase().from('avisos_aparelhos').select('endereco').eq('endereco', sub.endpoint);
    return { s: !v.error && !v.data.length ? 'desligado' : 'ligado', dor: true };
  }
  // Aparelho que o servidor já tirou da lista conta como desligado (a tela oferece ligar de novo).
  const linha = r.data[0] as { p256dh: string | null; dor: boolean } | undefined;
  if (!linha) return { s: 'desligado', dor: true };
  // Ligado antes das chaves existirem: completa agora, para os avisos virem com texto.
  if (!linha.p256dh) {
    const { p256dh, auth } = dadosDaInscricao(sub);
    await supabase().from('avisos_aparelhos').update({ p256dh, auth }).eq('endereco', sub.endpoint);
  }
  return { s: 'ligado', dor: linha.dor !== false };
}

export async function ligarAvisos(): Promise<EstadoAvisos> {
  const n = await novaInscricao();
  if (n.situacao !== 'ok') return { s: n.situacao, dor: true };
  const d = dadosDaInscricao(n.inscricao);
  let r = await supabase()
    .from('avisos_aparelhos')
    .insert({ ...d, instrutor_id: await meuId() });
  // Sem a migração nova: guarda só o endereço (os avisos vêm sem texto até rodar a migração).
  if (r.error && faltaMigracao(r.error) && r.error.code !== 'PGRST205' && r.error.code !== '42P01')
    r = await supabase()
      .from('avisos_aparelhos')
      .insert({ endereco: d.endereco, instrutor_id: await meuId() });
  if (r.error) {
    await n.inscricao.unsubscribe();
    if (faltaMigracao(r.error)) throw new ErroDados(FALTA_AVISOS);
    checar(r, 'ligar os avisos');
  }
  return { s: 'ligado', dor: true };
}

export async function desligarAvisos(): Promise<void> {
  const s = await inscricaoAtual();
  if (!s) return;
  checar(
    await supabase().from('avisos_aparelhos').delete().eq('endereco', s.endpoint),
    'desligar os avisos',
  );
  await s.unsubscribe();
}

export async function avisoDeDor(ligado: boolean): Promise<void> {
  const s = await inscricaoAtual();
  if (!s) return;
  const r = await supabase()
    .from('avisos_aparelhos')
    .update({ dor: ligado })
    .eq('endereco', s.endpoint);
  if (faltaMigracao(r.error)) throw new ErroDados(FALTA_AVISOS);
  checar(r, 'mudar o aviso de dor');
}

export { testarAvisos as testarAviso };
