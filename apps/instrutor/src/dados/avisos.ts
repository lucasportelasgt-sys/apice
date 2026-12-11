/** Avisos no celular do instrutor (função "avisos" e tabela avisos_aparelhos). */
import { ErroDados, checar, meuId, supabase } from './base';

export type SituacaoAvisos = 'ligado' | 'desligado' | 'bloqueado' | 'sem-suporte';

const FALTA = 'Falta ativar os avisos no Supabase (veja docs/avisos.md).';

const temSuporte = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

async function inscricao(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ?? null;
}

async function chamar<T>(acao: 'chave' | 'teste'): Promise<T> {
  const r = await supabase().functions.invoke('avisos', { body: { acao } });
  if (!r.error) return r.data as T;
  const resposta = (r.error as { context?: unknown }).context;
  if (resposta instanceof Response && resposta.status === 404) throw new ErroDados(FALTA);
  throw new ErroDados('Não deu para falar com os avisos. Confira a internet e tente de novo.');
}

export async function situacaoAvisos(): Promise<SituacaoAvisos> {
  if (!temSuporte()) return 'sem-suporte';
  if (Notification.permission === 'denied') return 'bloqueado';
  const s = await inscricao();
  if (!s) return 'desligado';
  // Aparelho que o servidor já tirou da lista conta como desligado (a tela oferece ligar de novo).
  const r = await supabase().from('avisos_aparelhos').select('endereco').eq('endereco', s.endpoint);
  return !r.error && !r.data.length ? 'desligado' : 'ligado';
}

function bytes(base64url: string): Uint8Array<ArrayBuffer> {
  const b = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

/** Chamar no toque do botão: o celular só pergunta da permissão assim. */
export async function ligarAvisos(): Promise<SituacaoAvisos> {
  // iPhone: a pergunta precisa vir antes de qualquer espera.
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') return permissao === 'denied' ? 'bloqueado' : 'desligado';
  const { chave } = await chamar<{ chave: string }>('chave');
  const reg = await navigator.serviceWorker.ready;
  // Uma inscrição antiga pode ser de outra chave ou de outra conta neste aparelho.
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  const s = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: bytes(chave),
  });
  const r = await supabase()
    .from('avisos_aparelhos')
    .insert({ endereco: s.endpoint, instrutor_id: await meuId() });
  if (r.error) {
    await s.unsubscribe();
    if (['42P01', 'PGRST205'].includes(r.error.code)) throw new ErroDados(FALTA);
    checar(r, 'ligar os avisos');
  }
  return 'ligado';
}

export async function desligarAvisos(): Promise<void> {
  const s = await inscricao();
  if (!s) return;
  checar(
    await supabase().from('avisos_aparelhos').delete().eq('endereco', s.endpoint),
    'desligar os avisos',
  );
  await s.unsubscribe();
}

export async function testarAviso(): Promise<void> {
  const { enviados } = await chamar<{ enviados: number }>('teste');
  if (!enviados) throw new ErroDados('O aviso não saiu. Desligue, ligue de novo e tente outra vez.');
}
