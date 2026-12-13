/** Lembrete de treino no celular do aluno (tabela lembretes_aparelhos; o envio é da função "avisos"). */
import {
  FALTA_AVISOS,
  dadosDaInscricao,
  faltaMigracao,
  inscricaoAtual,
  novaInscricao,
  situacaoDoAparelho,
  supabase,
  type SituacaoAvisos,
} from '@apice/core';

export interface EstadoLembrete {
  s: SituacaoAvisos;
  /** HH:MM */
  hora: string;
}

export const HORA_PADRAO = '07:00';

function erro(e: { message: string; code?: string } | null, oQue: string) {
  if (!e) return;
  if (faltaMigracao(e)) throw new Error(FALTA_AVISOS);
  if (/fetch|network/i.test(e.message)) throw new Error(`Sem internet: não foi possível ${oQue}.`);
  throw new Error(`Não foi possível ${oQue}. Tente de novo.`);
}

export async function situacaoLembrete(): Promise<EstadoLembrete> {
  const antes = situacaoDoAparelho();
  if (antes) return { s: antes, hora: HORA_PADRAO };
  const sub = await inscricaoAtual();
  if (!sub) return { s: 'desligado', hora: HORA_PADRAO };
  const r = await supabase()
    .from('lembretes_aparelhos')
    .select('hora')
    .eq('endereco', sub.endpoint);
  const linha = r.data?.[0] as { hora: string } | undefined;
  if (r.error || !linha) return { s: 'desligado', hora: HORA_PADRAO };
  return { s: 'ligado', hora: linha.hora.slice(0, 5) };
}

export async function ligarLembrete(alunoId: string, hora: string): Promise<EstadoLembrete> {
  const n = await novaInscricao();
  if (n.situacao !== 'ok') return { s: n.situacao, hora };
  const r = await supabase()
    .from('lembretes_aparelhos')
    .insert({ ...dadosDaInscricao(n.inscricao), aluno_id: alunoId, hora });
  if (r.error) {
    await n.inscricao.unsubscribe();
    erro(r.error, 'ligar o lembrete');
  }
  return { s: 'ligado', hora };
}

export async function mudarHoraLembrete(hora: string): Promise<void> {
  const sub = await inscricaoAtual();
  if (!sub) return;
  const r = await supabase()
    .from('lembretes_aparelhos')
    .update({ hora })
    .eq('endereco', sub.endpoint);
  erro(r.error, 'mudar o horário');
}

export async function desligarLembrete(): Promise<void> {
  const sub = await inscricaoAtual();
  if (!sub) return;
  const r = await supabase().from('lembretes_aparelhos').delete().eq('endereco', sub.endpoint);
  erro(r.error, 'desligar o lembrete');
  await sub.unsubscribe();
}
