/**
 * Guarda o código do convite enquanto o aluno cria a conta ou entra.
 * O login do Google e o link de confirmação do e-mail voltam para o app sem o "#/convite/…",
 * por isso o código fica no aparelho (localStorage) e também vai no endereço de volta (?convite=).
 */
const CHAVE = 'apice-convite';

/** Código do convite no endereço: "#/convite/<código>" ou "?convite=<código>". */
export function conviteNoEndereco(hash: string, busca: string): string | null {
  const m = hash.match(/^#\/convite\/([A-Za-z0-9_-]{8,200})\/?$/);
  if (m) return m[1];
  const q = new URLSearchParams(busca).get('convite');
  return q && /^[A-Za-z0-9_-]{8,200}$/.test(q) ? q : null;
}

export function guardarConvite(token: string) {
  try {
    localStorage.setItem(CHAVE, token);
  } catch {
    /* navegador sem armazenamento: o código segue só no endereço */
  }
}

export function conviteGuardado(): string | null {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

export function esquecerConvite() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    /* nada a fazer */
  }
}

/** Lê o convite do endereço (e guarda) ou o que já estava guardado. */
export function conviteAtual(): string | null {
  const doEndereco = conviteNoEndereco(window.location.hash, window.location.search);
  if (doEndereco) guardarConvite(doEndereco);
  return doEndereco ?? conviteGuardado();
}

/** Endereço de volta do e-mail e do Google: a página do app com o código do convite. */
export const enderecoDeVolta = (token: string) =>
  window.location.origin + window.location.pathname + '?convite=' + encodeURIComponent(token);

/** Tira o código do endereço (sem recarregar), para não reaparecer depois. */
export function limparEndereco() {
  window.history.replaceState(null, '', window.location.pathname + '#/');
}
