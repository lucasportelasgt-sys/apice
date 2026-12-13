// Testa a função "avisos" com banco e servidor de avisos de mentira.
import { beforeEach, describe, expect, it } from 'vitest';
import { gerar } from '../../packages/motor/src/engine.js';
import { formDeExemplo } from '../../packages/core/src/anamnese';
import {
  agoraEmBrasilia,
  assinar,
  criarAtendente,
  enderecoPermitido,
  naHora,
  textoDoLembrete,
} from '../funcoes-fonte/avisos';
import { deB64url, paraB64url } from '../funcoes-fonte/cifra';

type L = Record<string, unknown>;
const CELULAR = 'https://fcm.googleapis.com/fcm/send/abc';
const IPHONE = 'https://web.push.apple.com/xyz';
const ALUNA = 'https://fcm.googleapis.com/fcm/send/aluna';
const SEGUNDA = '2026-12-14'; // o exemplo 1 treina segunda, terça, quinta e sexta
const AS_7H02 = new Date('2026-12-14T10:02:00Z'); // 07:02 em Brasília

// ---------------- Aparelho de mentira que decifra o aviso ----------------
const CURVA = { name: 'ECDH', namedCurve: 'P-256' } as const;
interface Celular {
  p256dh: string;
  auth: string;
  privada: CryptoKey;
}
async function novoCelular(): Promise<Celular> {
  const par = (await crypto.subtle.generateKey(CURVA, true, ['deriveBits'])) as CryptoKeyPair;
  return {
    p256dh: paraB64url(await crypto.subtle.exportKey('raw', par.publicKey)),
    auth: paraB64url(crypto.getRandomValues(new Uint8Array(16))),
    privada: par.privateKey,
  };
}
async function hmac(k: Uint8Array<ArrayBuffer>, d: Uint8Array<ArrayBuffer>) {
  const c = await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  return new Uint8Array(await crypto.subtle.sign('HMAC', c, d));
}
const junta = (...p: Uint8Array[]) => Uint8Array.from(p.flatMap((x) => [...x]));
async function decifrar(c: Celular, corpo: Uint8Array): Promise<L> {
  const sal = corpo.slice(0, 16);
  const asPub = corpo.slice(21, 21 + corpo[20]);
  const cifrado = corpo.slice(21 + corpo[20]);
  const chaveAs = await crypto.subtle.importKey('raw', asPub, CURVA, false, []);
  const ecdh = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: chaveAs }, c.privada, 256),
  );
  const te = new TextEncoder();
  const ikm = await hmac(
    await hmac(deB64url(c.auth), ecdh),
    junta(te.encode('WebPush: info\0'), deB64url(c.p256dh), asPub, [1] as never),
  );
  const prk = await hmac(sal, ikm);
  const cek = (
    await hmac(prk, junta(te.encode('Content-Encoding: aes128gcm\0'), Uint8Array.of(1)))
  ).slice(0, 16);
  const iv = (
    await hmac(prk, junta(te.encode('Content-Encoding: nonce\0'), Uint8Array.of(1)))
  ).slice(0, 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const claro = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, cifrado));
  expect(claro.at(-1)).toBe(2);
  return JSON.parse(new TextDecoder().decode(claro.slice(0, -1)));
}

// ---------------- Banco de mentira ----------------
let celular: Celular;
let celAluna: Celular;
let chave: L[];
let aparelhos: L[];
let lembretes: L[];
let alunos: L[];
let fichas: L[];
let registros: L[];
let alertas: L[];
let anamneseNova: boolean;
let enviadas: {
  url: string;
  autorizacao: string;
  corpo?: Uint8Array;
  codificacao: string | null;
}[];

beforeEach(async () => {
  celular = await novoCelular();
  celAluna = await novoCelular();
  chave = [];
  aparelhos = [
    {
      endereco: CELULAR,
      instrutor_id: 'prof',
      p256dh: celular.p256dh,
      auth: celular.auth,
      dor: true,
    },
    { endereco: IPHONE, instrutor_id: 'prof', dor: true }, // ligado antes: sem as chaves
    { endereco: 'https://malvado.teste/x', instrutor_id: 'prof', dor: true },
  ];
  lembretes = [
    {
      endereco: ALUNA,
      aluno_id: 'a1',
      p256dh: celAluna.p256dh,
      auth: celAluna.auth,
      hora: '07:00:00',
      ultimo_envio: null,
    },
  ];
  alunos = [{ id: 'a1', user_id: 'aluna', instrutor_id: 'prof', status: 'ativo' }];
  fichas = [{ aluno_id: 'a1', plano: gerar(formDeExemplo('ex1', SEGUNDA)).plano }];
  registros = [];
  alertas = [];
  enviadas = [];
  anamneseNova = true;
});

const para = (url: string) => enviadas.find((e) => e.url === url)!;
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });
const igual = (v: string | null) => (v ?? '').replace(/^eq\./, '');
const falso = (async (entrada: string, op: RequestInit = {}) => {
  const url = new URL(entrada);
  const q = url.searchParams;
  const corpo = op.body && typeof op.body === 'string' ? JSON.parse(op.body) : null;
  if (url.host !== 'banco.teste') {
    enviadas.push({
      url: entrada,
      autorizacao: new Headers(op.headers).get('Authorization')!,
      codificacao: new Headers(op.headers).get('Content-Encoding'),
      corpo: op.body as Uint8Array | undefined,
    });
    return new Response(null, { status: entrada === IPHONE ? 410 : 201 });
  }
  if (url.pathname === '/auth/v1/user') {
    const t = new Headers(op.headers).get('Authorization');
    return t ? json({ id: t.replace('Bearer ', '') }) : json({}, 401);
  }
  const tabela = url.pathname.replace('/rest/v1/', '');
  const tirar = (lista: L[]) => {
    const alvo = decodeURIComponent(igual(q.get('endereco')));
    return lista.filter((e) => e.endereco !== alvo);
  };
  switch (tabela) {
    case 'avisos_chave':
      if (op.method === 'POST' && !chave.length) chave = [corpo];
      return op.method === 'POST' ? new Response(null, { status: 201 }) : json(chave);
    case 'alunos':
      if (q.get('user_id'))
        return json(alunos.filter((a) => a.user_id === igual(q.get('user_id'))));
      return json(alunos);
    case 'anamneses': {
      const r = anamneseNova ? [{ id: 'n1' }] : [];
      anamneseNova = false;
      return json(r);
    }
    case 'fichas':
      return json(fichas);
    case 'registros':
      return json(registros.filter((r) => r.data === igual(q.get('data'))));
    case 'alertas': {
      const desde = q.get('criado_em')!.replace('gte.', '');
      const novos = alertas.filter(
        (a) => a.tipo === 'dor' && !a.aviso_em && !a.resolvido_em && String(a.criado_em) >= desde,
      );
      novos.forEach((a) => (a.aviso_em = corpo.aviso_em));
      return json(novos);
    }
    case 'avisos_aparelhos':
      if (op.method === 'DELETE') {
        aparelhos = tirar(aparelhos);
        return new Response(null, { status: 204 });
      }
      return json(
        aparelhos.filter(
          (a) =>
            a.instrutor_id === igual(q.get('instrutor_id')) && (!q.get('dor') || a.dor === true),
        ),
      );
    case 'lembretes_aparelhos': {
      if (op.method === 'DELETE') {
        lembretes = tirar(lembretes);
        return new Response(null, { status: 204 });
      }
      const data = (q.get('or') ?? '').match(/lt\.(\d{4}-\d\d-\d\d)/)?.[1];
      const pendente = (l: L) => !data || !l.ultimo_envio || String(l.ultimo_envio) < data;
      if (op.method === 'PATCH') {
        const alvo = decodeURIComponent(igual(q.get('endereco')));
        const r = lembretes.filter((l) => l.endereco === alvo && pendente(l));
        r.forEach((l) => (l.ultimo_envio = corpo.ultimo_envio));
        return json(r);
      }
      if (q.get('aluno_id'))
        return json(lembretes.filter((l) => l.aluno_id === igual(q.get('aluno_id'))));
      return json(lembretes.filter(pendente));
    }
  }
  return json({ message: 'tabela ' + tabela }, 404);
}) as unknown as typeof fetch;

async function pedir(quem: string | null, acao: string, quando = AS_7H02) {
  const r = await criarAtendente(
    { SUPABASE_URL: 'https://banco.teste', chaveSecreta: 'x' },
    falso,
    () => quando,
  )(
    new Request('https://f.teste', {
      method: 'POST',
      headers: quem ? { Authorization: 'Bearer ' + quem } : {},
      body: JSON.stringify({ acao }),
    }),
  );
  return { status: r.status, ...((await r.json()) as L) } as L;
}

describe('anamnese', () => {
  it('o aluno avisa o professor uma vez só, com texto cifrado e assinatura', async () => {
    expect((await pedir('aluna', 'anamnese')).ok).toBe(true);
    expect(enviadas.map((e) => e.url).sort()).toEqual([CELULAR, IPHONE].sort()); // nunca o endereço estranho
    expect(para(CELULAR).codificacao).toBe('aes128gcm');
    expect(await decifrar(celular, para(CELULAR).corpo!)).toEqual({
      titulo: 'Ápice: novidade de aluno',
      texto: 'Um aluno terminou a anamnese e espera você. Toque para ver.',
    });
    expect(para(IPHONE).corpo).toBeUndefined(); // aparelho antigo: vai vazio
    expect(enviadas[0].autorizacao).toMatch(/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]{87}$/);
    expect(aparelhos.map((a) => a.endereco)).not.toContain(IPHONE); // respondeu 410: sai
    await pedir('aluna', 'anamnese');
    expect(enviadas).toHaveLength(2);
  });

  it('sem login ou sem ser aluno, não avisa ninguém', async () => {
    expect((await pedir(null, 'anamnese')).status).toBe(401);
    expect((await pedir('estranho', 'anamnese')).status).toBe(404);
    expect((await pedir('prof', 'outra')).status).toBe(400);
    expect(enviadas).toHaveLength(0);
  });

  it('a chave pública é sempre a mesma e a privada nunca sai', async () => {
    const a = await pedir('prof', 'chave');
    const b = await pedir('prof', 'chave');
    expect(a.chave).toBe(b.chave);
    expect(Object.keys(a).sort()).toEqual(['chave', 'status']);
  });

  it('o teste vai para os aparelhos de quem pediu', async () => {
    expect(await pedir('prof', 'teste')).toMatchObject({ enviados: 1 });
    expect(await pedir('aluna', 'teste')).toMatchObject({ enviados: 1 });
    expect(enviadas.at(-1)!.url).toBe(ALUNA);
    expect(await decifrar(celAluna, enviadas.at(-1)!.corpo!)).toMatchObject({
      texto: 'Os avisos estão ligados neste aparelho.',
    });
  });
});

describe('lembrete de treino', () => {
  it('na hora, manda "Hoje é Treino ..." uma vez só no dia', async () => {
    expect(await pedir(null, 'rodar')).toMatchObject({ lembretes: 1, dor: 0 });
    expect(enviadas.map((e) => e.url)).toEqual([ALUNA]);
    expect(await decifrar(celAluna, enviadas[0].corpo!)).toEqual({
      titulo: 'Ápice: hora do treino',
      texto: expect.stringMatching(/^Hoje é Treino [A-F]\. Bora\?$/),
    });
    expect(lembretes[0].ultimo_envio).toBe(SEGUNDA);
    await pedir(null, 'rodar', new Date('2026-12-14T10:07:00Z'));
    expect(enviadas).toHaveLength(1);
  });

  it('não manda antes da hora, muito depois, em dia sem treino, se já treinou ou se está pausado', async () => {
    await pedir(null, 'rodar', new Date('2026-12-14T09:55:00Z')); // 06:55
    expect(enviadas).toHaveLength(0);
    expect(lembretes[0].ultimo_envio).toBeNull();
    lembretes[0].hora = '04:00:00';
    await pedir(null, 'rodar'); // 07:02: mais de 2 horas depois
    expect(enviadas).toHaveLength(0);
    lembretes[0].hora = '07:00:00';
    await pedir(null, 'rodar', new Date('2026-12-16T10:02:00Z')); // quarta: sem treino
    expect(enviadas).toHaveLength(0);
    expect(lembretes[0].ultimo_envio).toBe('2026-12-16'); // já conferido hoje
    registros = [{ aluno_id: 'a1', data: '2026-12-17' }];
    await pedir(null, 'rodar', new Date('2026-12-17T10:02:00Z')); // quinta, mas já registrou
    expect(enviadas).toHaveLength(0);
    alunos[0].status = 'pausado';
    await pedir(null, 'rodar', new Date('2026-12-18T10:02:00Z'));
    expect(enviadas).toHaveLength(0);
  });

  it('o fuso é o de Brasília', () => {
    expect(agoraEmBrasilia(new Date('2026-12-15T02:30:00Z'))).toEqual({
      data: '2026-12-14',
      hora: '23:30',
    });
    expect(naHora('07:00:00', '07:00')).toBe(true);
    expect(naHora('07:00', '09:00')).toBe(true);
    expect(naHora('07:00', '09:01')).toBe(false);
    expect(naHora('07:30', '07:29')).toBe(false);
  });

  it('textos de cada tipo de dia', () => {
    const plano = gerar(formDeExemplo('ex1', SEGUNDA)).plano;
    expect(textoDoLembrete(plano, SEGUNDA)?.texto).toMatch(/^Hoje é Treino/);
    expect(textoDoLembrete(plano, '2026-12-16')).toBeNull();
    expect(textoDoLembrete(plano, '2030-01-01')).toBeNull(); // ficha acabou
  });
});

describe('aviso de dor', () => {
  it('avisa o professor uma vez, só alertas de dor novos e só nos aparelhos com dor ligado', async () => {
    aparelhos[0].dor = true;
    aparelhos.push({
      endereco: 'https://fcm.googleapis.com/fcm/send/sem-dor',
      instrutor_id: 'prof',
      dor: false,
    });
    alertas = [
      { tipo: 'dor', instrutor_id: 'prof', criado_em: '2026-12-14T09:00:00.000Z' },
      { tipo: 'pse_alto', instrutor_id: 'prof', criado_em: '2026-12-14T09:00:00.000Z' },
      { tipo: 'dor', instrutor_id: 'prof', criado_em: '2026-12-01T09:00:00.000Z' }, // antigo
    ];
    lembretes = [];
    expect(await pedir(null, 'rodar')).toMatchObject({ dor: 1 });
    expect(enviadas.map((e) => e.url).sort()).toEqual([CELULAR, IPHONE].sort());
    expect(await decifrar(celular, para(CELULAR).corpo!)).toEqual({
      titulo: 'Ápice: aluno com dor',
      texto: 'Um aluno registrou dor no treino. Toque para ver.',
    });
    await pedir(null, 'rodar');
    expect(enviadas).toHaveLength(2);
  });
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
