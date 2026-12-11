/**
 * Função "mercado-pago" do Supabase (Edge Function): cria e confere as cobranças.
 *
 * Fica num arquivo só, sem dependências, para poder ser colada no painel do Supabase.
 * Segredo que precisa existir no Supabase: MP_ACCESS_TOKEN (a chave do Mercado Pago).
 * Se houver mais de um instrutor: MP_INSTRUTOR_ID (o dono da conta que recebe).
 *
 * Nada do que o celular manda é aceito como verdade: o preço vem do banco, e "pago" só vale
 * quando o próprio Mercado Pago responde que está pago.
 */

type Json = Record<string, unknown>;

export interface Ambiente {
  SUPABASE_URL: string;
  chaveSecreta: string;
  MP_ACCESS_TOKEN: string;
  MP_INSTRUTOR_ID?: string;
  APP_ALUNO_URL?: string;
}

interface Aluno {
  id: string;
  instrutor_id: string;
  user_id: string | null;
  nome: string;
  status: string;
  financeiro: { tipo?: string; plano?: string; valor?: number; dia_vencimento?: number } | null;
}
interface Assinatura {
  id: string;
  aluno_id: string;
  valor: number;
  status: string;
  mp_id: string | null;
}
interface Pix {
  id: string;
  aluno_id: string;
  plano: string;
  valor: number;
  referencia: string;
  status: string;
  mp_id: string | null;
  codigo: string | null;
  link: string | null;
  expira_em: string;
}
interface PagamentoMP {
  id: number | string;
  status: string;
  transaction_amount?: number;
  date_approved?: string | null;
  point_of_interaction?: { transaction_data?: { qr_code?: string; ticket_url?: string } };
}

/** Erro com texto que a pessoa pode ler. */
class Aviso extends Error {
  constructor(
    texto: string,
    readonly status = 400,
  ) {
    super(texto);
  }
}

const MODALIDADES: Record<string, string> = {
  musculacao: 'Musculação',
  corrida: 'Corrida',
  combo: 'Musculação e corrida',
};
const STATUS_MP: Record<string, string> = {
  pending: 'pendente',
  authorized: 'ativa',
  paused: 'pausada',
  cancelled: 'cancelada',
};
const APP_ALUNO = 'https://lucasportelasgt-sys.github.io/apice/aluno/';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** 'AAAA-MM-DD' no horário de Brasília. */
export function diaBR(d: Date): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(d);
}

export function mesSeguinte(ref: string): string {
  const [a, m] = ref.split('-').map(Number);
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
}

export function criarAtendente(amb: Ambiente, buscar: typeof fetch, agora = () => new Date()) {
  // ---------------- Banco (com a chave secreta, que ignora o RLS: conferir sempre o dono) ----------------
  async function db<T>(metodo: string, caminho: string, corpo?: Json, prefer = ''): Promise<T> {
    const r = await buscar(`${amb.SUPABASE_URL}/rest/v1/${caminho}`, {
      method: metodo,
      headers: {
        apikey: amb.chaveSecreta,
        Authorization: `Bearer ${amb.chaveSecreta}`,
        'Content-Type': 'application/json',
        ...(prefer ? { Prefer: prefer } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const texto = await r.text();
    if (!r.ok) {
      if (r.status === 409) throw new Aviso('Já existe um pedido em andamento. Tente de novo.');
      throw new Error(`banco ${r.status} em ${metodo} ${caminho.split('?')[0]}: ${texto}`);
    }
    return (texto ? JSON.parse(texto) : null) as T;
  }
  const ler = <T>(caminho: string) => db<T[]>('GET', caminho);

  // ---------------- Mercado Pago ----------------
  async function mp<T>(metodo: string, caminho: string, corpo?: Json, unico?: string): Promise<T> {
    const r = await buscar(`https://api.mercadopago.com${caminho}`, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${amb.MP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        ...(unico ? { 'X-Idempotency-Key': unico } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const texto = await r.text();
    if (r.ok) return (texto ? JSON.parse(texto) : null) as T;
    console.error(`Mercado Pago ${r.status} em ${metodo} ${caminho.split('?')[0]}: ${texto}`);
    if (r.status === 401 || r.status === 403)
      throw new Aviso('O Mercado Pago recusou a chave do professor. Avise o seu professor.', 502);
    let detalhe = '';
    try {
      detalhe = String(JSON.parse(texto).message ?? '');
    } catch {
      /* resposta sem texto */
    }
    throw new Aviso(
      `O Mercado Pago não aceitou o pedido${detalhe ? ` (${detalhe})` : ''}. Tente de novo.`,
      502,
    );
  }

  // ---------------- Regras ----------------
  async function quemE(req: Request): Promise<{ id: string; email: string }> {
    const autorizacao = req.headers.get('Authorization') ?? '';
    if (!autorizacao) throw new Aviso('Entre na sua conta.', 401);
    const r = await buscar(`${amb.SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: amb.chaveSecreta, Authorization: autorizacao },
    });
    if (!r.ok) throw new Aviso('A sua sessão terminou. Entre de novo.', 401);
    const u = await r.json();
    if (!u?.id) throw new Aviso('A sua sessão terminou. Entre de novo.', 401);
    return { id: u.id, email: u.email ?? '' };
  }

  /** O dinheiro cai numa conta só: cobrar aluno de outro instrutor seria dinheiro no bolso errado. */
  async function conferirRecebedor(instrutorId: string) {
    if (!amb.MP_ACCESS_TOKEN) throw new Aviso('O pagamento pelo app ainda não foi ligado.', 503);
    if (amb.MP_INSTRUTOR_ID) {
      if (amb.MP_INSTRUTOR_ID === instrutorId) return;
    } else {
      const todos = await ler<{ id: string }>('instrutores?select=id&limit=2');
      if (todos.length === 1 && todos[0].id === instrutorId) return;
    }
    throw new Aviso('Este professor ainda não recebe pagamentos pelo app.', 403);
  }

  async function alunoQuePaga(uid: string): Promise<Aluno> {
    const [a] = await ler<Aluno>(`alunos?user_id=eq.${uid}&select=*`);
    if (!a) throw new Aviso('A sua conta não está ligada a um professor.', 403);
    await conferirRecebedor(a.instrutor_id);
    const [i] = await ler<{ mp_ativo: boolean }>(
      `instrutores?id=eq.${a.instrutor_id}&select=mp_ativo`,
    );
    if (!i?.mp_ativo) throw new Aviso('O seu professor não recebe pelo app. Fale com ele.', 403);
    if (a.status === 'pendente')
      throw new Aviso('O seu professor ainda vai aceitar o seu cadastro.');
    return a;
  }

  /** O preço combinado com o aluno (Financeiro) ou o da modalidade escolhida. */
  async function preco(a: Aluno, modalidade: unknown): Promise<{ plano: string; valor: number }> {
    const f = a.financeiro ?? {};
    if (f.tipo && f.tipo !== 'pagante') throw new Aviso('Você não precisa pagar.');
    if (f.tipo === 'pagante' && Number(f.valor) >= 1) {
      if (f.plano && f.plano !== 'Mensal')
        throw new Aviso('O seu plano não é mensal. Combine o pagamento com o seu professor.');
      return { plano: 'Mensal', valor: Number(f.valor) };
    }
    const m = String(modalidade ?? '');
    if (!MODALIDADES[m]) throw new Aviso('Escolha o seu plano.');
    const [p] = await ler<{ valor: number }>(
      `planos?instrutor_id=eq.${a.instrutor_id}&modalidade=eq.${m}&ativo=is.true&select=valor`,
    );
    if (!p) throw new Aviso('Este plano não está mais disponível.');
    return { plano: MODALIDADES[m], valor: Number(p.valor) };
  }

  async function anotarPago(
    alunoId: string,
    pg: { mpId: string; valor: number; dia: string; referencia: string; metodo: 'pix' | 'cartao' },
  ) {
    await db(
      'POST',
      'pagamentos?on_conflict=mp_id',
      {
        aluno_id: alunoId,
        mp_id: pg.mpId,
        valor: pg.valor,
        pago_em: pg.dia,
        referencia: pg.referencia,
        metodo: pg.metodo,
      },
      'resolution=ignore-duplicates',
    );
    // Primeiro pagamento de quem ainda não tinha o financeiro preenchido.
    const [a] = await ler<Aluno>(`alunos?id=eq.${alunoId}&select=*`);
    if (a && !a.financeiro?.tipo)
      await db('PATCH', `alunos?id=eq.${alunoId}`, {
        financeiro: {
          tipo: 'pagante',
          plano: 'Mensal',
          valor: pg.valor,
          dia_vencimento: Math.min(28, Number(pg.dia.slice(8, 10))),
        },
      });
  }

  /** Dinheiro devolvido ou contestado: deixa de contar como pago. */
  const desfazerPago = (mpId: string) =>
    db('DELETE', `pagamentos?mp_id=eq.${encodeURIComponent(mpId)}`);
  const DEVOLVIDO = ['refunded', 'charged_back'];

  async function conferirAssinatura(s: Assinatura): Promise<string> {
    if (!s.mp_id) return s.status;
    const p = await mp<{ status: string; next_payment_date?: string }>(
      'GET',
      `/preapproval/${s.mp_id}`,
    );
    const status = STATUS_MP[p.status] ?? s.status;
    await db('PATCH', `assinaturas?id=eq.${s.id}`, {
      status,
      proxima_cobranca:
        status === 'ativa' && p.next_payment_date ? diaBR(new Date(p.next_payment_date)) : null,
      atualizado_em: agora().toISOString(),
    });
    const faturas = await mp<{
      results?: {
        transaction_amount?: number;
        debit_date?: string;
        payment?: { id?: number; status?: string };
      }[];
    }>('GET', `/authorized_payments/search?preapproval_id=${s.mp_id}`);
    for (const f of faturas.results ?? []) {
      if (!f.payment?.id) continue;
      const mpId = String(f.payment.id);
      if (DEVOLVIDO.includes(f.payment.status ?? '')) await desfazerPago(mpId);
      if (f.payment.status !== 'approved') continue;
      const dia = diaBR(f.debit_date ? new Date(f.debit_date) : agora());
      await anotarPago(s.aluno_id, {
        mpId,
        valor: Number(f.transaction_amount ?? s.valor),
        dia,
        referencia: dia.slice(0, 7),
        metodo: 'cartao',
      });
    }
    return status;
  }

  async function conferirPix(c: Pix) {
    if (!c.mp_id) return;
    const p = await mp<PagamentoMP>('GET', `/v1/payments/${c.mp_id}`);
    if (p.status === 'approved') {
      await anotarPago(c.aluno_id, {
        mpId: String(p.id),
        valor: Number(p.transaction_amount ?? c.valor),
        dia: diaBR(p.date_approved ? new Date(p.date_approved) : agora()),
        referencia: c.referencia,
        metodo: 'pix',
      });
      if (c.status !== 'paga') await db('PATCH', `cobrancas_pix?id=eq.${c.id}`, { status: 'paga' });
    } else if (['cancelled', 'rejected', ...DEVOLVIDO].includes(p.status)) {
      if (DEVOLVIDO.includes(p.status)) await desfazerPago(String(p.id));
      if (c.status !== 'cancelada')
        await db('PATCH', `cobrancas_pix?id=eq.${c.id}`, { status: 'cancelada' });
    }
  }

  /** Pergunta ao Mercado Pago a situação de tudo o que é recente. `filtro` ex.: "aluno_id=eq.…". */
  async function conferir(filtro: string): Promise<number> {
    const desde = encodeURIComponent(new Date(agora().getTime() - 60 * 86400000).toISOString());
    const assinaturas = await ler<Assinatura>(
      `assinaturas?${filtro}&or=(status.neq.cancelada,atualizado_em.gt.${desde})&select=*`,
    );
    const pix = await ler<Pix>(
      `cobrancas_pix?${filtro}&status=neq.cancelada&criado_em=gt.${desde}&select=*`,
    );
    let falhas = 0;
    for (const item of [
      ...assinaturas.map((s) => () => conferirAssinatura(s)),
      ...pix.map((c) => () => conferirPix(c)),
    ])
      try {
        await item();
      } catch (e) {
        falhas++;
        console.error('conferir', e);
      }
    return falhas;
  }

  const assinaturasValendo = (alunoId: string) =>
    ler<Assinatura>(`assinaturas?aluno_id=eq.${alunoId}&status=neq.cancelada&select=*`);

  async function cancelarAssinatura(s: Assinatura) {
    if (s.mp_id)
      try {
        await mp('PUT', `/preapproval/${s.mp_id}`, { status: 'cancelled' });
      } catch (e) {
        // Já estava cancelada lá? Então está tudo certo; senão, o erro segue.
        const p = await mp<{ status: string }>('GET', `/preapproval/${s.mp_id}`);
        if (p.status !== 'cancelled') throw e;
      }
    await db('PATCH', `assinaturas?id=eq.${s.id}`, {
      status: 'cancelada',
      proxima_cobranca: null,
      atualizado_em: agora().toISOString(),
    });
  }

  /** Confere no Mercado Pago e avisa se o aluno já tem assinatura cobrando. Devolve as pendentes. */
  async function semAssinaturaAtiva(alunoId: string): Promise<Assinatura[]> {
    const valendo = await assinaturasValendo(alunoId);
    const pendentes: Assinatura[] = [];
    for (const s of valendo) {
      const status = await conferirAssinatura(s);
      if (status === 'ativa' || status === 'pausada')
        throw new Aviso('Você já tem uma assinatura no cartão.');
      if (status === 'pendente') pendentes.push(s);
    }
    return pendentes;
  }

  // ---------------- Pedidos ----------------
  async function assinar(u: { id: string }, corpo: Json) {
    const a = await alunoQuePaga(u.id);
    const email = String(corpo.email ?? '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200)
      throw new Aviso('Escreva o e-mail da sua conta do Mercado Pago.');
    const { plano, valor } = await preco(a, corpo.modalidade);
    // Um pedido antigo que ficou pela metade é cancelado, para o aluno nunca pagar dois.
    for (const s of await semAssinaturaAtiva(a.id)) await cancelarAssinatura(s);

    const [nova] = await db<Assinatura[]>(
      'POST',
      'assinaturas',
      { aluno_id: a.id, instrutor_id: a.instrutor_id, plano, valor },
      'return=representation',
    );
    try {
      const p = await mp<{ id: string; init_point: string }>(
        'POST',
        '/preapproval',
        {
          reason: `Treino mensal: ${plano}`.slice(0, 60),
          external_reference: nova.id,
          payer_email: email,
          back_url: (amb.APP_ALUNO_URL || APP_ALUNO) + '?pagamento=1',
          status: 'pending',
          auto_recurring: {
            frequency: 1,
            frequency_type: 'months',
            transaction_amount: valor,
            currency_id: 'BRL',
          },
        },
        nova.id,
      );
      await db('PATCH', `assinaturas?id=eq.${nova.id}`, { mp_id: p.id });
      return { link: p.init_point };
    } catch (e) {
      await db('PATCH', `assinaturas?id=eq.${nova.id}`, { status: 'cancelada' });
      throw e;
    }
  }

  const resumoPix = (c: Pix) => ({
    codigo: c.codigo,
    link: c.link,
    valor: Number(c.valor),
    referencia: c.referencia,
    expira_em: c.expira_em,
  });

  async function pix(u: { id: string; email: string }, corpo: Json) {
    const a = await alunoQuePaga(u.id);
    await conferir(`aluno_id=eq.${a.id}`);
    await semAssinaturaAtiva(a.id);
    const { plano, valor } = await preco(a, corpo.modalidade);

    const pagos = new Set(
      (await ler<{ referencia: string }>(`pagamentos?aluno_id=eq.${a.id}&select=referencia`)).map(
        (p) => p.referencia,
      ),
    );
    let referencia = diaBR(agora()).slice(0, 7);
    if (pagos.has(referencia)) referencia = mesSeguinte(referencia);
    if (pagos.has(referencia)) throw new Aviso('Este mês e o próximo já estão pagos.');

    // Daqui a pouco ainda vale? Então é o mesmo código, para não pagar dois.
    const limite = encodeURIComponent(new Date(agora().getTime() + 10 * 60000).toISOString());
    const abertas = await ler<Pix>(
      `cobrancas_pix?aluno_id=eq.${a.id}&status=eq.pendente&referencia=eq.${referencia}&expira_em=gt.${limite}&select=*`,
    );
    const igual = abertas.find((c) => c.codigo && Number(c.valor) === valor);
    if (igual) return resumoPix(igual);

    const expira = new Date(agora().getTime() + 24 * 3600000);
    const [nova] = await db<Pix[]>(
      'POST',
      'cobrancas_pix',
      {
        aluno_id: a.id,
        instrutor_id: a.instrutor_id,
        plano,
        valor,
        referencia,
        expira_em: expira.toISOString(),
      },
      'return=representation',
    );
    try {
      const p = await mp<PagamentoMP>(
        'POST',
        '/v1/payments',
        {
          transaction_amount: valor,
          description: `Treino ${referencia.split('-').reverse().join('/')}: ${plano}`,
          payment_method_id: 'pix',
          external_reference: nova.id,
          date_of_expiration: expira.toISOString().replace('Z', '+00:00'),
          payer: { email: u.email, first_name: a.nome.split(/\s+/)[0] },
        },
        nova.id,
      );
      const t = p.point_of_interaction?.transaction_data;
      if (!t?.qr_code) throw new Aviso('O Mercado Pago não gerou o Pix. Tente de novo.', 502);
      const dados = { mp_id: String(p.id), codigo: t.qr_code, link: t.ticket_url ?? null };
      await db('PATCH', `cobrancas_pix?id=eq.${nova.id}`, dados);
      return resumoPix({ ...nova, ...dados });
    } catch (e) {
      await db('PATCH', `cobrancas_pix?id=eq.${nova.id}`, { status: 'cancelada' });
      throw e;
    }
  }

  async function cancelar(u: { id: string }, corpo: Json) {
    const alvo = String(corpo.aluno_id ?? '');
    if (alvo && !/^[0-9a-f-]{36}$/i.test(alvo)) throw new Aviso('Aluno não encontrado.', 404);
    // O aluno cancela a própria; o instrutor, a de um aluno dele.
    const [a] = await ler<Aluno>(
      alvo
        ? `alunos?id=eq.${alvo}&instrutor_id=eq.${u.id}&select=*`
        : `alunos?user_id=eq.${u.id}&select=*`,
    );
    if (!a) throw new Aviso('Aluno não encontrado.', 404);
    await conferirRecebedor(a.instrutor_id);
    for (const s of await assinaturasValendo(a.id)) await cancelarAssinatura(s);
    return { ok: true };
  }

  async function conferirMeus(u: { id: string }) {
    const [i] = await ler<{ id: string }>(`instrutores?id=eq.${u.id}&select=id`);
    if (i) {
      await conferirRecebedor(u.id);
      return { falhas: await conferir(`instrutor_id=eq.${u.id}`) };
    }
    const [a] = await ler<Aluno>(`alunos?user_id=eq.${u.id}&select=*`);
    if (!a) throw new Aviso('A sua conta não está ligada a um professor.', 403);
    await conferirRecebedor(a.instrutor_id);
    return { falhas: await conferir(`aluno_id=eq.${a.id}`) };
  }

  return async function atender(req: Request): Promise<Response> {
    const responder = (dados: unknown, status = 200) =>
      new Response(JSON.stringify(dados), {
        status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return responder({ erro: 'Pedido inválido.' }, 405);
    try {
      const u = await quemE(req);
      const corpo = (await req.json().catch(() => ({}))) as Json;
      switch (corpo.acao) {
        case 'assinar':
          return responder(await assinar(u, corpo));
        case 'pix':
          return responder(await pix(u, corpo));
        case 'cancelar':
          return responder(await cancelar(u, corpo));
        case 'conferir':
          return responder(await conferirMeus(u));
      }
      return responder({ erro: 'Pedido inválido.' }, 400);
    } catch (e) {
      if (e instanceof Aviso) return responder({ erro: e.message }, e.status);
      console.error(e);
      return responder({ erro: 'Algo deu errado no pagamento. Tente de novo.' }, 500);
    }
  };
}

// ---------------- Só no Supabase ----------------
interface DenoMinimo {
  env: { get(nome: string): string | undefined };
  serve(f: (r: Request) => Promise<Response>): void;
}
const deno = (globalThis as { Deno?: DenoMinimo }).Deno;
if (deno) {
  const v = (nome: string) => deno.env.get(nome)?.trim() ?? '';
  // Projetos novos têm a chave secreta em SUPABASE_SECRET_KEYS; os antigos, na service_role.
  let nova = '';
  try {
    nova = JSON.parse(v('SUPABASE_SECRET_KEYS') || '{}').default ?? '';
  } catch {
    /* usa a antiga */
  }
  deno.serve(
    criarAtendente(
      {
        SUPABASE_URL: v('SUPABASE_URL'),
        chaveSecreta: v('SUPABASE_SERVICE_ROLE_KEY') || nova,
        MP_ACCESS_TOKEN: v('MP_ACCESS_TOKEN'),
        MP_INSTRUTOR_ID: v('MP_INSTRUTOR_ID') || undefined,
        APP_ALUNO_URL: v('APP_ALUNO_URL') || undefined,
      },
      fetch,
    ),
  );
}
