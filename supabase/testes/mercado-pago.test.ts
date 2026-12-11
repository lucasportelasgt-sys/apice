// Testa a função "mercado-pago" com um banco e um Mercado Pago de mentira (nada sai do computador).
import { beforeEach, describe, expect, it } from 'vitest';
import { criarAtendente, diaBR, mesSeguinte } from '../functions/mercado-pago/index';

type L = Record<string, unknown>;
const PROF = '11111111-0000-4000-8000-000000000001';
const ALUNO = '22222222-0000-4000-8000-000000000002';
const OUTRO = '33333333-0000-4000-8000-000000000003';

let banco: Record<string, L[]>;
let mp: { preapproval: Record<string, L>; payments: Record<string, L>; faturas: L[] };
let chamadas: { metodo: string; url: string; corpo: L }[];
let mpCai: boolean;

beforeEach(() => {
  banco = {
    instrutores: [{ id: PROF, mp_ativo: true }],
    alunos: [
      {
        id: 'a1',
        user_id: ALUNO,
        instrutor_id: PROF,
        nome: 'Bia Teste',
        status: 'ativo',
        financeiro: {},
      },
    ],
    planos: [{ instrutor_id: PROF, modalidade: 'combo', valor: 150, ativo: true }],
    assinaturas: [],
    cobrancas_pix: [],
    pagamentos: [],
  };
  mp = { preapproval: {}, payments: {}, faturas: [] };
  chamadas = [];
  mpCai = false;
});

const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });

function filtrar(linhas: L[], q: URLSearchParams): L[] {
  return linhas.filter((l) =>
    [...q].every(([k, v]) => {
      if (['select', 'limit', 'on_conflict', 'or'].includes(k)) return true;
      const [op, ...resto] = v.split('.');
      const alvo = resto.join('.');
      const x = String(l[k]);
      if (op === 'eq' || op === 'is') return x === alvo;
      if (op === 'neq') return x !== alvo;
      if (op === 'gt') return x > alvo;
      throw new Error('filtro ' + v);
    }),
  );
}

const falso = (async (entrada: string, op: RequestInit = {}) => {
  const url = new URL(String(entrada));
  const metodo = op.method ?? 'GET';
  const corpo = op.body ? (JSON.parse(String(op.body)) as L) : {};
  chamadas.push({ metodo, url: url.pathname, corpo });
  if (url.pathname === '/auth/v1/user') {
    const t = new Headers(op.headers).get('Authorization')!.replace('Bearer ', '');
    return t === 'ruim' ? json({}, 401) : json({ id: t, email: 'bia@teste.invalid' });
  }
  if (url.host === 'api.mercadopago.com') {
    if (mpCai) return json({ message: 'fora do ar' }, 500);
    const id = url.pathname.split('/').pop()!;
    if (url.pathname === '/preapproval') {
      const novo = { id: 'pre' + Object.keys(mp.preapproval).length, status: 'pending', ...corpo };
      mp.preapproval[novo.id] = novo;
      return json({ ...novo, init_point: 'https://mp.teste/' + novo.id });
    }
    if (url.pathname.startsWith('/preapproval/')) {
      if (metodo === 'PUT') Object.assign(mp.preapproval[id], corpo);
      return json(mp.preapproval[id]);
    }
    if (url.pathname === '/authorized_payments/search') return json({ results: mp.faturas });
    if (url.pathname === '/v1/payments') {
      const novo = {
        id: 900 + Object.keys(mp.payments).length,
        status: 'pending',
        transaction_amount: corpo.transaction_amount,
        point_of_interaction: {
          transaction_data: { qr_code: 'PIX-COPIA', ticket_url: 'https://mp.teste/pix' },
        },
      };
      mp.payments[novo.id] = novo;
      return json(novo);
    }
    return json(mp.payments[id]);
  }
  const tabela = url.pathname.replace('/rest/v1/', '');
  if (metodo === 'GET') return json(filtrar(banco[tabela], url.searchParams));
  if (metodo === 'POST') {
    if (tabela === 'pagamentos' && banco.pagamentos.some((p) => p.mp_id === corpo.mp_id))
      return json([]);
    const linha: L = {
      id: 'l' + chamadas.length,
      status: 'pendente',
      mp_id: null,
      criado_em: '2026-12-11T12:00:00Z',
      atualizado_em: '2026-12-11T12:00:00Z',
      ...corpo,
    };
    banco[tabela].push(linha);
    return json([linha], 201);
  }
  const alvo = filtrar(banco[tabela], url.searchParams);
  if (metodo === 'PATCH') alvo.forEach((l) => Object.assign(l, corpo));
  if (metodo === 'DELETE') banco[tabela] = banco[tabela].filter((l) => !alvo.includes(l));
  return new Response(null, { status: 204 });
}) as unknown as typeof fetch;

async function pedir(quem: string, corpo: L, extra: L = {}) {
  const atender = criarAtendente(
    { SUPABASE_URL: 'https://banco.teste', chaveSecreta: 'x', MP_ACCESS_TOKEN: 't', ...extra },
    falso,
    () => new Date('2026-12-11T12:00:00Z'),
  );
  const r = await atender(
    new Request('https://f.teste', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + quem },
      body: JSON.stringify(corpo),
    }),
  );
  return { status: r.status, ...((await r.json()) as L) } as L;
}

describe('função mercado-pago: quem pode', () => {
  it('sem sessão, professor sem conta, desligado, pendente ou isento: recusa sem cobrar', async () => {
    expect((await pedir('ruim', { acao: 'pix' })).status).toBe(401);
    const tentar = () => pedir(ALUNO, { acao: 'pix', modalidade: 'combo' });
    expect(
      (await pedir(ALUNO, { acao: 'pix', modalidade: 'combo' }, { MP_ACCESS_TOKEN: '' })).status,
    ).toBe(503);
    banco.instrutores[0].mp_ativo = false;
    expect((await tentar()).status).toBe(403);
    banco.instrutores[0].mp_ativo = true;
    banco.alunos[0].status = 'pendente';
    expect((await tentar()).erro).toMatch(/aceitar/);
    banco.alunos[0].status = 'ativo';
    banco.alunos[0].financeiro = { tipo: 'familia' };
    expect((await tentar()).erro).toMatch(/não precisa pagar/);
    expect(chamadas.some((c) => c.url === '/v1/payments')).toBe(false);
  });

  it('com dois instrutores, só o dono da conta do Mercado Pago recebe', async () => {
    banco.instrutores.push({ id: OUTRO, mp_ativo: true });
    const p = { acao: 'pix', modalidade: 'combo' };
    expect((await pedir(ALUNO, p)).status).toBe(403);
    expect((await pedir(ALUNO, p, { MP_INSTRUTOR_ID: OUTRO })).status).toBe(403);
    expect((await pedir(ALUNO, p, { MP_INSTRUTOR_ID: PROF })).status).toBe(200);
  });
});

describe('função mercado-pago: Pix', () => {
  const pix = (extra: L = {}) => pedir(ALUNO, { acao: 'pix', modalidade: 'combo', ...extra });

  it('usa o preço do banco, repete o mesmo código e só vira pago quando o Mercado Pago confirma', async () => {
    const r = await pix({ valor: 1 }); // o celular não manda no preço
    expect(r).toMatchObject({ codigo: 'PIX-COPIA', valor: 150, referencia: '2026-12' });
    await pix();
    expect(Object.keys(mp.payments)).toHaveLength(1);

    await pedir(ALUNO, { acao: 'conferir' });
    expect(banco.pagamentos).toHaveLength(0);
    Object.assign(mp.payments[900], {
      status: 'approved',
      date_approved: '2026-12-11T10:00:00-04:00',
    });
    await pedir(ALUNO, { acao: 'conferir' });
    await pedir(PROF, { acao: 'conferir' });
    expect(banco.pagamentos).toHaveLength(1);
    expect(banco.pagamentos[0]).toMatchObject({
      aluno_id: 'a1',
      mp_id: '900',
      valor: 150,
      pago_em: '2026-12-11',
      referencia: '2026-12',
      metodo: 'pix',
    });
    expect(banco.alunos[0].financeiro).toMatchObject({
      tipo: 'pagante',
      valor: 150,
      dia_vencimento: 11,
    });

    // Devolvido: deixa de contar
    mp.payments[900].status = 'refunded';
    await pedir(ALUNO, { acao: 'conferir' });
    expect(banco.pagamentos).toHaveLength(0);
  });

  it('mês já pago cobra o seguinte; os dois pagos, recusa; preço combinado vale mais', async () => {
    banco.alunos[0].financeiro = {
      tipo: 'pagante',
      plano: 'Mensal',
      valor: 99.9,
      dia_vencimento: 5,
    };
    banco.pagamentos.push({ id: 'p', aluno_id: 'a1', referencia: '2026-12', mp_id: null });
    expect(await pix()).toMatchObject({ referencia: '2027-01', valor: 99.9 });
    banco.pagamentos.push({ id: 'q', aluno_id: 'a1', referencia: '2027-01', mp_id: 'z' });
    expect((await pix()).erro).toMatch(/já estão pagos/);
    banco.alunos[0].financeiro = { tipo: 'pagante', plano: 'Trimestral', valor: 300 };
    expect((await pix()).erro).toMatch(/já estão pagos|não é mensal/);
  });

  it('Mercado Pago fora do ar: avisa e não deixa cobrança pendurada', async () => {
    mpCai = true;
    expect((await pix()).status).toBe(502);
    expect(banco.cobrancas_pix[0].status).toBe('cancelada');
  });
});

describe('função mercado-pago: assinatura', () => {
  const assinar = () =>
    pedir(ALUNO, { acao: 'assinar', modalidade: 'combo', email: 'bia@mp.invalid' });

  it('cria, confirma, anota cada cobrança uma vez, impede a segunda e cancela', async () => {
    expect((await pedir(ALUNO, { acao: 'assinar', modalidade: 'combo', email: 'x' })).erro).toMatch(
      /e-mail/,
    );
    const r = await assinar();
    expect(r.link).toBe('https://mp.teste/pre0');
    expect(mp.preapproval.pre0).toMatchObject({
      payer_email: 'bia@mp.invalid',
      auto_recurring: { transaction_amount: 150, frequency: 1, frequency_type: 'months' },
    });

    // Desistiu e tentou de novo: a primeira é cancelada lá também
    await assinar();
    expect(mp.preapproval.pre0.status).toBe('cancelled');
    expect(banco.assinaturas.map((s) => s.status)).toEqual(['cancelada', 'pendente']);

    mp.preapproval.pre1.status = 'authorized';
    mp.preapproval.pre1.next_payment_date = '2027-01-11T10:00:00.000-04:00';
    mp.faturas = [
      {
        transaction_amount: 150,
        debit_date: '2026-12-11T10:00:00-04:00',
        payment: { id: 5, status: 'approved' },
      },
      { transaction_amount: 150, debit_date: '2027-01-11T10:00:00-04:00' },
    ];
    await pedir(PROF, { acao: 'conferir' });
    await pedir(ALUNO, { acao: 'conferir' });
    expect(banco.assinaturas[1]).toMatchObject({ status: 'ativa', proxima_cobranca: '2027-01-11' });
    expect(banco.pagamentos.filter((p) => p.mp_id === '5')).toHaveLength(1);

    expect((await assinar()).erro).toMatch(/já tem uma assinatura/);
    expect((await pedir(ALUNO, { acao: 'pix', modalidade: 'combo' })).erro).toMatch(
      /já tem uma assinatura/,
    );

    // Outra pessoa não cancela; o professor cancela
    const id = '44444444-0000-4000-8000-000000000004';
    banco.alunos[0].id = id;
    banco.assinaturas.forEach((s) => (s.aluno_id = id));
    expect((await pedir(OUTRO, { acao: 'cancelar', aluno_id: id })).status).toBe(404);
    expect(mp.preapproval.pre1.status).toBe('authorized');
    expect((await pedir(PROF, { acao: 'cancelar', aluno_id: id })).status).toBe(200);
    expect(mp.preapproval.pre1.status).toBe('cancelled');
    expect(banco.assinaturas[1].status).toBe('cancelada');
  });

  it('se o cancelamento falhar no Mercado Pago, não finge que cancelou', async () => {
    await assinar();
    mpCai = true;
    expect((await pedir(ALUNO, { acao: 'cancelar' })).status).toBe(502);
    expect(banco.assinaturas[0].status).toBe('pendente');
  });
});

it('datas no horário de Brasília', () => {
  expect(diaBR(new Date('2027-01-01T02:00:00Z'))).toBe('2026-12-31');
  expect(mesSeguinte('2026-12')).toBe('2027-01');
  expect(mesSeguinte('2026-09')).toBe('2026-10');
});
