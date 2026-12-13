/**
 * Avisos no celular (web push), usado pelos dois apps:
 * o instrutor (anamnese e dor) e o aluno (lembrete de treino). O envio é da função "avisos".
 */
import { supabase } from './supabase';

export type SituacaoAvisos = 'ligado' | 'desligado' | 'bloqueado' | 'sem-suporte';

export const FALTA_AVISOS = 'Falta ativar os avisos no Supabase (veja docs/avisos.md).';

export const temSuporteAvisos = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

/** Situação antes de olhar o banco (sem suporte, bloqueado, ou se há inscrição no aparelho). */
export async function inscricaoAtual(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ?? null;
}

export function situacaoDoAparelho(): SituacaoAvisos | null {
  if (!temSuporteAvisos()) return 'sem-suporte';
  if (Notification.permission === 'denied') return 'bloqueado';
  return null;
}

/** Endereço e chaves do aparelho, do jeito que as tabelas guardam. */
export function dadosDaInscricao(s: PushSubscription) {
  const j = s.toJSON();
  return { endereco: s.endpoint, p256dh: j.keys?.p256dh ?? '', auth: j.keys?.auth ?? '' };
}

/** A função "avisos" não está no Supabase (ainda não foi ativada)? */
function faltaFuncao(erro: unknown): boolean {
  const resposta = (erro as { context?: unknown }).context;
  return resposta instanceof Response && resposta.status === 404;
}

export async function chamarAvisos<T>(acao: 'chave' | 'teste'): Promise<T> {
  const r = await supabase().functions.invoke('avisos', { body: { acao } });
  if (!r.error) return r.data as T;
  if (faltaFuncao(r.error)) throw new Error(FALTA_AVISOS);
  throw new Error('Não deu para falar com os avisos. Confira a internet e tente de novo.');
}

function bytes(base64url: string): Uint8Array<ArrayBuffer> {
  const b = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

/**
 * Pede a permissão e cria a inscrição neste aparelho. Chamar no toque do botão:
 * o celular (principalmente o iPhone) só pergunta assim. Devolve null se a pessoa não deixou.
 */
export async function novaInscricao(): Promise<
  { situacao: 'bloqueado' | 'desligado' } | { situacao: 'ok'; inscricao: PushSubscription }
> {
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted')
    return { situacao: permissao === 'denied' ? 'bloqueado' : 'desligado' };
  const { chave } = await chamarAvisos<{ chave: string }>('chave');
  const reg = await navigator.serviceWorker.ready;
  // Uma inscrição antiga pode ser de outra chave ou de outra conta neste aparelho.
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  const inscricao = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: bytes(chave),
  });
  return { situacao: 'ok', inscricao };
}

/** Erro do banco de "tabela ou coluna não existe": falta rodar a migração. */
export function faltaMigracao(erro: { code?: string } | null): boolean {
  return !!erro && ['42P01', '42703', 'PGRST204', 'PGRST205'].includes(erro.code ?? '');
}

export async function testarAvisos(): Promise<void> {
  const { enviados } = await chamarAvisos<{ enviados: number }>('teste');
  if (!enviados) throw new Error('O aviso não saiu. Desligue, ligue de novo e tente outra vez.');
}
