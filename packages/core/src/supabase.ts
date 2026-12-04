/**
 * Cliente do Supabase e sessão do usuário.
 * O app chama `configurarSupabase()` uma vez, com os valores do `.env`
 * (VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY).
 */
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import type { Perfil } from './banco';

let cliente: SupabaseClient | null = null;

export interface ConfigSupabase {
  url?: string;
  chave?: string;
}

/** Cria o cliente. Devolve null se o .env não estiver preenchido (o app mostra um aviso). */
export function configurarSupabase({ url, chave }: ConfigSupabase): SupabaseClient | null {
  if (!url || !chave || url.includes('SEU-PROJETO')) {
    cliente = null;
    return null;
  }
  cliente = createClient(url, chave, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      // PKCE: o jeito seguro de voltar do login do Google num app publicado.
      flowType: 'pkce',
    },
  });
  return cliente;
}

export function supabase(): SupabaseClient {
  if (!cliente)
    throw new Error('Supabase não configurado: preencha o .env (veja docs/supabase.md).');
  return cliente;
}

export function supabaseConfigurado(): boolean {
  return cliente !== null;
}

export async function obterSessao(): Promise<Session | null> {
  const { data } = await supabase().auth.getSession();
  return data.session;
}

/** 'instrutor', 'aluno' ou null (login sem cadastro). */
export async function obterPerfil(): Promise<Perfil | null> {
  const { data, error } = await supabase().rpc('meu_perfil');
  if (error) throw error;
  return (data as Perfil | null) ?? null;
}

export async function entrarComEmail(email: string, senha: string) {
  const { data, error } = await supabase().auth.signInWithPassword({ email, password: senha });
  if (error) throw traduzirErroLogin(error.message);
  return data.session;
}

/** Abre o login do Google e volta para `voltarPara` (a página atual do app). */
export async function entrarComGoogle(voltarPara: string) {
  const { error } = await supabase().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: voltarPara },
  });
  if (error) throw traduzirErroLogin(error.message);
}

export async function sair() {
  await supabase().auth.signOut();
}

/** Avisa quando a pessoa entra ou sai. Devolve a função para parar de ouvir. */
export function aoMudarSessao(fn: (sessao: Session | null) => void): () => void {
  const { data } = supabase().auth.onAuthStateChange((_evento, sessao) => fn(sessao));
  return () => data.subscription.unsubscribe();
}

/** Mensagens do login em português. */
export function traduzirErroLogin(msg: string): Error {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) return new Error('E-mail ou senha incorretos.');
  if (m.includes('email not confirmed'))
    return new Error('Confirme o seu e-mail antes de entrar (veja a sua caixa de entrada).');
  if (m.includes('rate limit') || m.includes('too many'))
    return new Error('Muitas tentativas. Espere um pouco e tente de novo.');
  if (m.includes('network') || m.includes('fetch'))
    return new Error('Sem conexão com a internet. Tente de novo.');
  return new Error('Não foi possível entrar: ' + msg);
}
