/**
 * A volta do login do Google (ou do link do e-mail) pode trazer um erro no endereço.
 * Aqui ele vira uma mensagem em português para a tela de entrada, em vez de sumir calado.
 * O texto do endereço nunca é mostrado: qualquer pessoa poderia montar um link com ele.
 */
const PARAMETROS = ['error', 'error_code', 'error_description', 'sb'];

let mensagem: string | null = null;

/** Marca no endereço de volta do link "Esqueci minha senha". */
export const MARCA_NOVA_SENHA = 'nova-senha';
let novaSenhaNoEndereco = false;
const CHAVE_NOVA_SENHA = 'apice-nova-senha';

/** Mensagem para o erro (ou o código que sobrou) no endereço; null se não há nada. */
export function lerVoltaLogin(busca: string, hash: string): string | null {
  // "#/..." é rota do app; o Supabase usa "#error=...".
  const doHash = new URLSearchParams(/^#(?!\/)/.test(hash) ? hash.slice(1) : '');
  const daBusca = new URLSearchParams(busca);
  const pegar = (n: string) => daBusca.get(n) ?? doHash.get(n) ?? '';
  const erro = pegar('error');
  const codigo = pegar('error_code');
  const detalhe = pegar('error_description').toLowerCase();
  const novaSenha = daBusca.has(MARCA_NOVA_SENHA);

  if (erro || codigo || detalhe) {
    if (novaSenha && codigo === 'otp_expired')
      return 'O link para criar uma nova senha venceu ou já foi usado. Toque em "Esqueci minha senha" e peça outro.';
    if (codigo === 'otp_expired')
      return 'O link do e-mail venceu ou já foi usado. Entre abaixo ou peça outro código.';
    if (detalhe.includes('exchange external code'))
      return 'O Google confirmou a sua conta, mas o login do Ápice com o Google está mal configurado (código G1). Por enquanto, entre com e-mail e senha.';
    if (detalhe.includes('external provider') || detalhe.includes('user profile'))
      return 'O Google confirmou a sua conta, mas não mandou os seus dados para o Ápice (código G2). Por enquanto, entre com e-mail e senha.';
    if (detalhe.includes('email') && detalhe.includes('verif'))
      return 'O e-mail dessa conta ainda não foi confirmado (código G3). Confirme pelo e-mail que você recebeu e tente de novo.';
    if (erro === 'access_denied')
      return 'O login foi cancelado ou o Google não liberou a conta (código G4). Tente de novo ou entre com e-mail e senha.';
    const id = /^[a-z0-9_]{1,40}$/.test(codigo || erro) ? ': ' + (codigo || erro) : '';
    return `O login não deu certo (código G5${id}). Tente de novo ou entre com e-mail e senha.`;
  }
  if (novaSenha && daBusca.get('code'))
    return 'Para criar a nova senha, o link precisa ser aberto no mesmo aparelho e navegador em que você pediu. Toque em "Esqueci minha senha" aqui e peça outro: ele vai funcionar neste navegador.';
  if (daBusca.get('code'))
    return 'O login não terminou neste navegador (código G6). Se você acabou de confirmar o e-mail, entre abaixo com a sua senha. Se usou o Google, tente de novo.';
  return null;
}

/** Guarda o que veio no endereço e tira o erro dele. Chamar antes de criar o cliente do Supabase. */
export function capturarVoltaLogin() {
  if (typeof window === 'undefined') return;
  const { search, hash, pathname } = window.location;
  mensagem = lerVoltaLogin(search, hash);
  const busca = new URLSearchParams(search);
  const novaSenha = busca.has(MARCA_NOVA_SENHA);
  novaSenhaNoEndereco = novaSenha && !!busca.get('code');
  if (!mensagem && !novaSenha) return;
  // O "?code=" fica: o Supabase ainda vai usar para abrir a sessão.
  if (busca.get('code') && !novaSenha) return;
  if (!busca.get('code')) PARAMETROS.forEach((p) => busca.delete(p));
  busca.delete(MARCA_NOVA_SENHA);
  const q = busca.toString();
  const rota = hash.startsWith('#/') ? hash : '';
  window.history.replaceState(null, '', pathname + (q ? '?' + q : '') + rota);
}

/** A página abriu pelo link do "Esqueci minha senha" (vale uma vez). */
export function voltouParaNovaSenha(): boolean {
  const v = novaSenhaNoEndereco;
  novaSenhaNoEndereco = false;
  return v;
}

/** Falta criar a nova senha (guardado até fechar a aba, para sobreviver a um recarregar). */
export function pedeNovaSenha(): boolean {
  try {
    return sessionStorage.getItem(CHAVE_NOVA_SENHA) === '1';
  } catch {
    return false;
  }
}

export function lembrarNovaSenha(sim: boolean) {
  try {
    if (sim) sessionStorage.setItem(CHAVE_NOVA_SENHA, '1');
    else sessionStorage.removeItem(CHAVE_NOVA_SENHA);
  } catch {
    /* navegação privada */
  }
}

/** Por que o último login não terminou (a tela de entrada mostra). */
export const mensagemVoltaLogin = (): string | null => mensagem;

/** Entrou, ou vai tentar de novo: o aviso não vale mais. */
export function esquecerVoltaLogin() {
  mensagem = null;
}
