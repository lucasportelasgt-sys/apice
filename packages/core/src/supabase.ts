/**
 * Cliente do Supabase e sessão do usuário.
 * O app chama `configurarSupabase()` uma vez, com os valores do `.env`
 * (VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY).
 */
import { createClient, type Session, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { Perfil } from './banco';
import { capturarVoltaLogin, esquecerVoltaLogin, MARCA_NOVA_SENHA } from './volta-login';

let cliente: SupabaseClient | null = null;

export interface ConfigSupabase {
  url?: string;
  chave?: string;
  /** Cada app guarda o próprio login: os dois ficam no mesmo endereço (github.io). */
  app: 'aluno' | 'instrutor';
}

/**
 * Antes os dois apps dividiam o mesmo lugar, e entrar em um derrubava o outro. Quem já estava
 * conectado continua: o login antigo passa para o primeiro app que abrir. É mudado de lugar, e não
 * copiado, porque dois apps renovando o mesmo acesso fariam o Supabase encerrar os dois.
 */
function trazerLoginAntigo(url: string, nova: string) {
  try {
    const antiga = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
    for (const fim of ['', '-code-verifier']) {
      const valor = localStorage.getItem(antiga + fim);
      if (valor === null || localStorage.getItem(nova + fim) !== null) continue;
      localStorage.setItem(nova + fim, valor);
      localStorage.removeItem(antiga + fim);
    }
  } catch {
    /* navegador sem armazenamento */
  }
}

/** Cria o cliente. Devolve null se o .env não estiver preenchido (o app mostra um aviso). */
export function configurarSupabase({ url, chave, app }: ConfigSupabase): SupabaseClient | null {
  if (!url || !chave || url.includes('SEU-PROJETO')) {
    cliente = null;
    return null;
  }
  capturarVoltaLogin();
  const storageKey = `apice-login-${app}`;
  trazerLoginAntigo(url, storageKey);
  cliente = createClient(url, chave, {
    auth: {
      storageKey,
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

/**
 * A sessão guardada neste aparelho. Sem internet o Supabase não consegue renovar o acesso e
 * responde "sem sessão", mas a pessoa não saiu: o app pode abrir com o que já está salvo.
 * (Quem sai de verdade, ou perde o acesso, tem esta cópia apagada pelo próprio Supabase.)
 */
export function sessaoGuardada(): Session | null {
  if (!cliente) return null;
  try {
    const s = JSON.parse(localStorage.getItem(chaveDaSessao()) ?? 'null') as Session | null;
    return s?.access_token && s.user?.id ? s : null;
  } catch {
    return null;
  }
}

const chaveDaSessao = () => (supabase().auth as unknown as { storageKey: string }).storageKey;

/** O erro foi falta de internet (e não uma resposta do servidor)? */
export function ehErroDeRede(e: unknown): boolean {
  const m = e && typeof e === 'object' && 'message' in e ? String(e.message) : String(e);
  return /fetch|network|load failed|sem internet/i.test(m);
}

/** Começo do nome das cópias de dados guardadas no aparelho (apagadas ao sair). */
export const PREFIXO_COPIA = 'apice-copia:';

export function guardarCopia(nome: string, dados: unknown) {
  try {
    localStorage.setItem(PREFIXO_COPIA + nome, JSON.stringify(dados));
  } catch {
    /* sem espaço ou navegação privada: o app segue, só não abre sem internet */
  }
}

export function lerCopia<T>(nome: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(PREFIXO_COPIA + nome) ?? 'null') as T | null;
  } catch {
    return null;
  }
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

/**
 * Cria a conta com e-mail e senha. Com "Confirm email" ligado no Supabase, não entra na hora:
 * devolve precisaConfirmar = true e o link do e-mail volta para `voltarPara`.
 */
export async function criarConta(email: string, senha: string, voltarPara: string) {
  const { data, error } = await supabase().auth.signUp({
    email,
    password: senha,
    options: { emailRedirectTo: voltarPara },
  });
  if (error) throw traduzirErroLogin(error.message);
  // E-mail já cadastrado: o Supabase responde sem erro, mas com a lista de identidades vazia.
  if (!data.session && data.user && data.user.identities?.length === 0)
    throw new Error('Já existe uma conta com este e-mail. Toque em "Já tenho conta" e entre.');
  return { sessao: data.session, precisaConfirmar: !data.session };
}

/**
 * Entrar sem senha: manda um código de 6 números para o e-mail (só para quem já tem conta).
 * No Supabase, o modelo de e-mail "Magic Link" precisa mostrar o {{ .Token }} (docs/supabase.md).
 */
export async function pedirCodigoEmail(email: string, voltarPara: string) {
  const { error } = await supabase().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: voltarPara },
  });
  if (error) throw traduzirErroLogin(error.message);
}

/** Confere o código que chegou no e-mail e abre a sessão. */
export async function entrarComCodigo(email: string, codigo: string) {
  const { data, error } = await supabase().auth.verifyOtp({
    email,
    token: codigo.replace(/\D/g, ''),
    type: 'email',
  });
  if (error) throw traduzirErroLogin(error.message);
  return data.session;
}

/** Abre o login do Google e volta para `voltarPara` (a página atual do app). */
export async function entrarComGoogle(voltarPara: string) {
  esquecerVoltaLogin();
  const { error } = await supabase().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: voltarPara },
  });
  if (error) throw traduzirErroLogin(error.message);
}

/**
 * "Esqueci minha senha": manda um link para o e-mail. O link volta para `voltarPara` com uma
 * marca no endereço, e o app abre a tela "Criar nova senha" (sessao.tsx).
 * Não diz se o e-mail tem conta (ninguém descobre quem é aluno pelo formulário).
 */
export async function pedirNovaSenha(email: string, voltarPara: string) {
  const u = new URL(voltarPara);
  u.searchParams.set(MARCA_NOVA_SENHA, '1');
  const { error } = await supabase().auth.resetPasswordForEmail(email, {
    redirectTo: u.toString(),
  });
  if (error) throw traduzirErroLogin(error.message);
}

/** A conta já tem senha? (Quem só entrou pelo Google não tem.) */
export function temSenha(u: User): boolean {
  const provedores = (u.app_metadata?.providers as string[] | undefined) ?? [];
  return (
    !!u.user_metadata?.tem_senha ||
    provedores.includes('email') ||
    (u.identities ?? []).some((i) => i.provider === 'email')
  );
}

/**
 * Troca (ou cria) a senha e desconecta os outros aparelhos.
 * Com `atual`, confere a senha atual antes: um celular esquecido aberto não basta para trocar.
 */
export async function trocarSenha(nova: string, atual?: string) {
  if (atual !== undefined) {
    const email = (await obterSessao())?.user.email;
    if (!email) throw new Error('Entre de novo para trocar a senha.');
    const { error } = await supabase().auth.signInWithPassword({ email, password: atual });
    if (error)
      throw /invalid login credentials/i.test(error.message)
        ? new Error('A senha atual está errada.')
        : traduzirErroLogin(error.message);
  }
  const { error } = await supabase().auth.updateUser({ password: nova, data: { tem_senha: true } });
  if (error) throw traduzirErroLogin(error.message);
  // A senha já mudou; se só esta parte falhar, não vale avisar erro.
  await supabase()
    .auth.signOut({ scope: 'others' })
    .catch(() => {});
}

/** Desconecta a conta dos outros aparelhos; este continua conectado. */
export async function sairDosOutrosAparelhos() {
  const { error } = await supabase().auth.signOut({ scope: 'others' });
  if (error) throw traduzirErroLogin(error.message);
}

/** Sai só deste app, neste aparelho. Os outros continuam conectados. */
export async function sair() {
  // Não deixar dados de saúde no aparelho de quem saiu.
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIXO_COPIA))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* navegador sem armazenamento */
  }
  const { error } = await supabase().auth.signOut({ scope: 'local' });
  if (error && sessaoGuardada()) {
    // Sem internet o Supabase não sai: apaga a sessão daqui e abre o app de novo.
    localStorage.removeItem(chaveDaSessao());
    window.location.reload();
  }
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
  if (m.includes('token has expired') || m.includes('otp') || m.includes('token is invalid'))
    return new Error('Código errado ou vencido. Confira os 6 números ou peça outro código.');
  if (m.includes('signups not allowed') || m.includes('user not found'))
    return new Error(
      'Não achamos uma conta com este e-mail. Confira o e-mail ou crie a sua conta.',
    );
  if (m.includes('already registered') || m.includes('already been registered'))
    return new Error('Já existe uma conta com este e-mail. Toque em "Já tenho conta" e entre.');
  if (m.includes('different from the old'))
    return new Error('A senha nova precisa ser diferente da atual.');
  if (m.includes('reauthenticat'))
    return new Error('Por segurança, saia e entre de novo antes de trocar a senha.');
  if (m.includes('password should be') || m.includes('weak password'))
    return new Error('A senha precisa ter pelo menos 8 letras ou números.');
  if (m.includes('invalid') && m.includes('email'))
    return new Error('Confira o e-mail: parece que está escrito errado.');
  if (m.includes('email not confirmed'))
    return new Error('Confirme o seu e-mail antes de entrar (veja a sua caixa de entrada).');
  if (m.includes('rate limit') || m.includes('too many'))
    return new Error('Muitas tentativas. Espere um pouco e tente de novo.');
  if (m.includes('network') || m.includes('fetch'))
    return new Error('Sem conexão com a internet. Tente de novo.');
  return new Error('Não foi possível entrar: ' + msg);
}
