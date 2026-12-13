/**
 * Texto do aviso criptografado para o aparelho (padrão da web: RFC 8291, "aes128gcm").
 * Só o celular que ligou os avisos consegue ler; o servidor do Google/Apple não.
 * Usa só a criptografia que já vem no Supabase (WebCrypto), sem biblioteca.
 */

const te = new TextEncoder();

export const paraB64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export function deB64url(t: string): Uint8Array<ArrayBuffer> {
  const b = atob(t.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

function juntar(...partes: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const r = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) {
    r.set(p, i);
    i += p.length;
  }
  return r;
}

async function hmac(chave: Uint8Array<ArrayBuffer>, dados: Uint8Array<ArrayBuffer>) {
  const k = await crypto.subtle.importKey('raw', chave, { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, dados));
}

const CURVA = { name: 'ECDH', namedCurve: 'P-256' } as const;

/** Par de chaves de uso único do servidor (os testes passam um fixo). */
export interface ParServidor {
  privada: CryptoKey;
  publica: Uint8Array<ArrayBuffer>;
}

export async function novoParServidor(): Promise<ParServidor> {
  const par = (await crypto.subtle.generateKey(CURVA, true, ['deriveBits'])) as CryptoKeyPair;
  return {
    privada: par.privateKey,
    publica: new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey)),
  };
}

/**
 * Corpo do aviso para o aparelho com as chaves `p256dh` e `auth` (base64url, como o navegador dá).
 * `par` e `sal` só vêm dos testes.
 */
export async function cifrar(
  texto: string,
  p256dh: string,
  auth: string,
  par?: ParServidor,
  sal: Uint8Array<ArrayBuffer> = crypto.getRandomValues(new Uint8Array(16)),
): Promise<Uint8Array<ArrayBuffer>> {
  const uaPublica = deB64url(p256dh);
  const segredo = deB64url(auth);
  const as = par ?? (await novoParServidor());
  const chaveUa = await crypto.subtle.importKey('raw', uaPublica, CURVA, false, []);
  const ecdh = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: chaveUa }, as.privada, 256),
  );
  // RFC 8291, seção 3.4
  const prkChave = await hmac(segredo, ecdh);
  const ikm = await hmac(
    prkChave,
    juntar(te.encode('WebPush: info\0'), uaPublica, as.publica, new Uint8Array([1])),
  );
  // RFC 8188
  const prk = await hmac(sal, ikm);
  const cek = (
    await hmac(prk, juntar(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))
  ).slice(0, 16);
  const nonce = (
    await hmac(prk, juntar(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))
  ).slice(0, 12);
  const chave = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: nonce },
      chave,
      juntar(te.encode(texto), new Uint8Array([2])),
    ),
  );
  const cabecalho = new Uint8Array(21);
  cabecalho.set(sal, 0);
  new DataView(cabecalho.buffer).setUint32(16, 4096);
  cabecalho[20] = as.publica.length;
  return juntar(cabecalho, as.publica, cifrado);
}
