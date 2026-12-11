/**
 * Guarda o código do convite enquanto o aluno cria a conta ou entra.
 * O login do Google e o link de confirmação do e-mail voltam para o app sem o "#/convite/…",
 * por isso o código fica no aparelho (localStorage) e também vai no endereço de volta (?convite=).
 */
const CHAVE = 'apice-convite';

/**
 * O link público do professor ("#/professor/<código>") usa o mesmo caminho do convite, guardado
 * como "link:<código>".
 */
const PREFIXO_LINK = 'link:';
const CODIGO_LINK = /^[a-z0-9-]{3,40}$/;

/** O código do link público, ou null se for um convite individual. */
export const codigoDoLink = (token: string): string | null =>
  token.startsWith(PREFIXO_LINK) ? token.slice(PREFIXO_LINK.length) : null;

/** Código do convite no endereço: "#/convite/<código>" ou "?convite=<código>" (ou o do link público). */
export function conviteNoEndereco(hash: string, busca: string): string | null {
  const m = hash.match(/^#\/convite\/([A-Za-z0-9_-]{8,200})\/?$/);
  if (m) return m[1];
  const params = new URLSearchParams(busca);
  const doHash = hash.match(/^#\/professor\/([^/?]+)\/?$/)?.[1];
  const link = (doHash ?? params.get('professor') ?? '').toLowerCase();
  if (CODIGO_LINK.test(link)) return PREFIXO_LINK + link;
  const q = params.get('convite');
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
export function enderecoDeVolta(token: string): string {
  const link = codigoDoLink(token);
  const busca = link ? '?professor=' + link : '?convite=' + encodeURIComponent(token);
  return window.location.origin + window.location.pathname + busca;
}

/** Tira o código do endereço (sem recarregar), para não reaparecer depois. */
export function limparEndereco() {
  window.history.replaceState(null, '', window.location.pathname + '#/');
}
