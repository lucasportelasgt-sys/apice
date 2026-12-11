// Testa a função "avisos" com banco e servidor de avisos de mentira.
import { beforeEach, expect, it } from 'vitest';
import { assinar, criarAtendente, enderecoPermitido } from '../functions/avisos/index';

type L = Record<string, unknown>;
const CELULAR = 'https://fcm.googleapis.com/fcm/send/abc';
const IPHONE = 'https://web.push.apple.com/xyz';
let chave: L[];
let aparelhos: string[];
let enviadas: { url: string; autorizacao: string; corpo: unknown }[];
let anamneseNova: boolean;

beforeEach(() => {
  chave = [];
  aparelhos = [CELULAR, IPHONE, 'https://malvado.teste/x'];
  enviadas = [];
  anamneseNova = true;
});

const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });
const falso = (async (entrada: string, op: RequestInit = {}) => {
  const url = new URL(entrada);
  if (url.host !== 'banco.teste') {
    enviadas.push({
      url: entrada,
      autorizacao: new Headers(op.headers).get('Authorization')!,
      corpo: op.body,
    });
    return new Response(null, { status: entrada === IPHONE ? 410 : 201 });
  }
  if (url.pathname === '/auth/v1/user') {
    const t = new Headers(op.headers).get('Authorization');
    return t ? json({ id: t.replace('Bearer ', '') }) : json({}, 401);
  }
  const tabela = url.pathname.replace('/rest/v1/', '');
  if (tabela === 'avisos_chave') {
    if (op.method === 'POST' && !chave.length) chave = [JSON.parse(String(op.body))];
    return op.method === 'POST' ? new Response(null, { status: 201 }) : json(chave);
  }
  if (tabela === 'alunos')
    return json(
      url.searchParams.get('user_id') === 'eq.aluna' ? [{ id: 'a1', instrutor_id: 'prof' }] : [],
    );
  if (tabela === 'anamneses') {
    const r = anamneseNova ? [{ id: 'n1' }] : [];
    anamneseNova = false;
    return json(r);
  }
  if (op.method === 'DELETE') {
    const alvo = url.searchParams.get('endereco')!.replace('eq.', '');
    aparelhos = aparelhos.filter((e) => e !== alvo);
    return new Response(null, { status: 204 });
  }
  return json(aparelhos.map((endereco) => ({ endereco })));
}) as unknown as typeof fetch;

async function pedir(quem: string | null, acao: string) {
  const r = await criarAtendente(
    { SUPABASE_URL: 'https://banco.teste', chaveSecreta: 'x' },
    falso,
  )(
    new Request('https://f.teste', {
      method: 'POST',
      headers: quem ? { Authorization: 'Bearer ' + quem } : {},
      body: JSON.stringify({ acao }),
    }),
  );
  return { status: r.status, ...((await r.json()) as L) } as L;
}

it('o aluno que envia a anamnese avisa o professor uma vez só, sem dados e com assinatura', async () => {
  expect((await pedir('aluna', 'anamnese')).ok).toBe(true);
  expect(enviadas.map((e) => e.url)).toEqual([CELULAR, IPHONE]); // nunca o endereço estranho
  expect(enviadas[0].corpo).toBeUndefined();
  expect(enviadas[0].autorizacao).toMatch(/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]{87}$/);
  expect(aparelhos).not.toContain(IPHONE); // respondeu 410: sai da lista
  await pedir('aluna', 'anamnese');
  expect(enviadas).toHaveLength(2);
});

it('sem login ou sem ser aluno, não avisa ninguém', async () => {
  expect((await pedir(null, 'anamnese')).status).toBe(401);
  expect((await pedir('estranho', 'anamnese')).status).toBe(404);
  expect((await pedir('prof', 'outra')).status).toBe(400);
  expect(enviadas).toHaveLength(0);
});

it('a chave pública é sempre a mesma e a privada nunca sai; o teste conta os envios', async () => {
  const a = await pedir('prof', 'chave');
  const b = await pedir('prof', 'chave');
  expect(a.chave).toBe(b.chave);
  expect(Object.keys(a).sort()).toEqual(['chave', 'status']);
  expect(await pedir('prof', 'teste')).toMatchObject({ enviados: 1 });
});

it('a assinatura confere com a chave pública', async () => {
  const par = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ])) as CryptoKeyPair;
  const jwt = await assinar(
    await crypto.subtle.exportKey('jwk', par.privateKey),
    CELULAR,
    new Date('2026-12-11T00:00:00Z'),
  );
  const [h, c, s] = jwt.split('.');
  expect(JSON.parse(Buffer.from(c, 'base64url').toString()).aud).toBe('https://fcm.googleapis.com');
  expect(
    await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      par.publicKey,
      Buffer.from(s, 'base64url'),
      new TextEncoder().encode(h + '.' + c),
    ),
  ).toBe(true);
});

it('só aceita os servidores de aviso conhecidos', () => {
  for (const ok of [
    CELULAR,
    IPHONE,
    'https://updates.push.services.mozilla.com/wpush/v2/x',
    'https://db5p.notify.windows.com/w/?token=x',
  ])
    expect(enderecoPermitido(ok)).toBe(true);
  for (const nao of [
    'http://fcm.googleapis.com/x',
    'https://fcm.googleapis.com.mal.teste/x',
    'https://malpush.apple.com.br/x',
    'https://mauapush.apple.com/x',
    'https://localhost/x',
    'x',
  ])
    expect(enderecoPermitido(nao)).toBe(false);
});
