/**
 * Supabase FALSO para os testes de tela.
 * O build do e2e aponta para https://teste-e2e.supabase.invalid (scripts/e2e.mjs).
 * Aqui o Playwright responde a essas chamadas com um banco em memória, com dados fictícios.
 * Imita só o que os apps usam do PostgREST: filtros simples, ordem, limite, insert, upsert,
 * update, delete e algumas funções (rpc). Não há RLS aqui: o RLS é testado em supabase/testes.
 */
import type { Page, Route } from '@playwright/test';
import { randomUUID } from 'node:crypto';

export const URL_FALSA = 'https://teste-e2e.supabase.invalid';
type Linha = Record<string, unknown>;
export type BancoFalso = Record<string, Linha[]>;
export type FuncaoRpc = (args: Linha, banco: BancoFalso) => unknown;

const CHAVES = ['id', 'token', 'versao'];
const CONTROLE = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']);

function comparar(valor: unknown, op: string, alvo: string): boolean {
  const v = valor === null || valor === undefined ? null : String(valor);
  switch (op) {
    case 'eq':
      return v === alvo;
    case 'neq':
      return v !== alvo;
    case 'gt':
      return v !== null && (isNum(v, alvo) ? +v > +alvo : v > alvo);
    case 'gte':
      return v !== null && (isNum(v, alvo) ? +v >= +alvo : v >= alvo);
    case 'lt':
      return v !== null && (isNum(v, alvo) ? +v < +alvo : v < alvo);
    case 'lte':
      return v !== null && (isNum(v, alvo) ? +v <= +alvo : v <= alvo);
    case 'in':
      return alvo
        .replace(/^\(|\)$/g, '')
        .split(',')
        .map((s) => s.replace(/^"|"$/g, ''))
        .includes(v ?? '');
    case 'is':
      return alvo === 'null' ? v === null : v === alvo;
    default:
      throw new Error(`Supabase falso: filtro "${op}" não implementado`);
  }
}
const isNum = (a: string, b: string) => a !== '' && b !== '' && !isNaN(+a) && !isNaN(+b);

function filtrar(linhas: Linha[], params: URLSearchParams): Linha[] {
  let r = linhas;
  for (const [col, expr] of params) {
    if (CONTROLE.has(col)) continue;
    const neg = expr.startsWith('not.');
    const e = neg ? expr.slice(4) : expr;
    const i = e.indexOf('.');
    const op = e.slice(0, i);
    const alvo = decodeURIComponent(e.slice(i + 1));
    r = r.filter((l) => comparar(l[col], op, alvo) !== neg);
  }
  return r;
}

function ordenar(linhas: Linha[], params: URLSearchParams): Linha[] {
  const ordem = params.get('order');
  let r = [...linhas];
  if (ordem) {
    const partes = ordem.split(',').map((p) => p.split('.'));
    r.sort((a, b) => {
      for (const [col, dir] of partes) {
        const x = a[col] as string | number;
        const y = b[col] as string | number;
        if (x === y) continue;
        const s = x > y ? 1 : -1;
        return dir === 'desc' ? -s : s;
      }
      return 0;
    });
  }
  const off = Number(params.get('offset') || 0);
  const lim = params.get('limit');
  r = r.slice(off, lim ? off + Number(lim) : undefined);
  return r;
}

function escolherColunas(linhas: Linha[], params: URLSearchParams): Linha[] {
  const sel = params.get('select');
  if (!sel || sel === '*') return linhas;
  if (sel.includes('('))
    throw new Error(`Supabase falso: select com junção não implementado (${sel})`);
  const cols = sel.split(',').map((c) => c.trim());
  return linhas.map((l) => Object.fromEntries(cols.map((c) => [c, l[c] ?? null])));
}

/** Valores padrão das colunas, iguais às migrações (supabase/migrations). */
const PADROES: Record<string, Linha> = {
  alunos: {
    user_id: null,
    status: 'ativo',
    perfis: [],
    financeiro: {},
    extras: {},
    nascimento: null,
    sexo: null,
    telefone: null,
    email: null,
  },
  fichas: { ativa: false, anamnese: {}, extras: {} },
  anamneses: { dados: {}, parq: null, status: 'pendente', revisada_em: null },
  avaliacoes: { testes: {}, rm: {} },
  registros: {
    itens: [],
    origem: 'aluno',
    letra: null,
    pse: null,
    nota: null,
    km: null,
    tempo: null,
    dor: null,
  },
  comentarios: { lido_em: null },
  alertas: { destaque: false, resolvido_em: null, registro_id: null, detalhe: null },
  pagamentos: { metodo: 'pix' },
  convites: { usado_em: null, usado_por: null, email: null },
};

function preencher(tabela: string, l: Linha): Linha {
  const agora = new Date().toISOString();
  const n: Linha = { ...structuredClone(PADROES[tabela] ?? {}), ...l };
  if (['fichas', 'anamneses', 'registros'].includes(tabela)) n.atualizado_em ??= agora;
  if (tabela === 'anamneses') n.criada_em ??= agora;
  if (tabela === 'fichas') n.criada_em ??= agora;
  if (tabela === 'modelos') n.criado_em ??= agora;
  if (tabela === 'consentimentos') n.aceito_em ??= agora;
  if (tabela === 'termos') n.publicado_em ??= agora;
  if (tabela === 'convites') n.expira_em ??= new Date(Date.now() + 7 * 86400000).toISOString();
  if (
    !('id' in n) &&
    !['convites', 'planos', 'termos', 'consentimentos', 'videos_exercicios'].includes(tabela)
  )
    n.id = randomUUID();
  if (tabela === 'convites' && !n.token) n.token = randomUUID().replace(/-/g, '');
  n.criado_em ??= agora;
  return n;
}

function mesmaChave(a: Linha, b: Linha, cols: string[]) {
  return cols.every((c) => String(a[c]) === String(b[c]));
}

/** Como o login falso responde a "criar conta" e "entrar com e-mail e senha". */
export interface AuthFalso {
  /** Conta que o Supabase falso cria ou deixa entrar. */
  usuario?: { id: string; email: string };
  /** true = imita o "Confirm email" ligado: criar conta não entra na hora. */
  confirmarEmail?: boolean;
  /** Senha certa da conta (sem isto, qualquer senha entra). */
  senha?: string;
}

export function sessaoFalsa(usuario: { id: string; email: string }) {
  return {
    access_token: 'token-falso',
    refresh_token: 'refresh-falso',
    token_type: 'bearer',
    expires_in: 3600 * 24,
    expires_at: Math.floor(Date.now() / 1000) + 3600 * 24,
    user: {
      id: usuario.id,
      email: usuario.email,
      aud: 'authenticated',
      role: 'authenticated',
      app_metadata: {},
      user_metadata: {},
      identities: [{ id: usuario.id, provider: 'email' }],
      created_at: new Date().toISOString(),
    },
  };
}

export function criarResponder(
  banco: BancoFalso,
  rpcs: Record<string, FuncaoRpc> = {},
  auth: AuthFalso = {},
) {
  return async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const caminho = url.pathname;
    const json = (dados: unknown, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify(dados),
      });

    if (req.method() === 'OPTIONS')
      return route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': '*',
        },
      });

    if (caminho === '/auth/v1/signup' && auth.usuario) {
      banco['auth.signup'] = [
        { email: req.postDataJSON()?.email, redirect_to: url.searchParams.get('redirect_to') },
      ];
      if (auth.confirmarEmail) return json(sessaoFalsa(auth.usuario).user);
      return json(sessaoFalsa(auth.usuario));
    }
    if (caminho === '/auth/v1/token' && auth.usuario) {
      const corpo = req.postDataJSON() ?? {};
      if (
        url.searchParams.get('grant_type') === 'password' &&
        auth.senha &&
        corpo.password !== auth.senha
      )
        return json(
          { error: 'invalid_grant', error_description: 'Invalid login credentials' },
          400,
        );
      return json(sessaoFalsa(auth.usuario));
    }
    // Senha: pedir o link, trocar e sair dos outros aparelhos (o teste confere o que foi pedido).
    if (caminho === '/auth/v1/recover') {
      banco['auth.recover'] = [
        { email: req.postDataJSON()?.email, redirect_to: url.searchParams.get('redirect_to') },
      ];
      return json({});
    }
    if (caminho === '/auth/v1/user' && req.method() === 'PUT' && auth.usuario) {
      const corpo = req.postDataJSON() ?? {};
      banco['auth.senha'] = [...(banco['auth.senha'] ?? []), { senha: corpo.password }];
      const u = sessaoFalsa(auth.usuario).user;
      return json({ ...u, user_metadata: { ...u.user_metadata, ...(corpo.data ?? {}) } });
    }
    if (caminho === '/auth/v1/logout') {
      banco['auth.logout'] = [
        ...(banco['auth.logout'] ?? []),
        { scope: url.searchParams.get('scope') },
      ];
      return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
    }
    // Entrar com código no e-mail: pedir o código e conferir (o código certo é 123456).
    if (caminho === '/auth/v1/otp') {
      banco['auth.otp'] = [...(banco['auth.otp'] ?? []), { email: req.postDataJSON()?.email }];
      return json({});
    }
    if (caminho === '/auth/v1/verify' && auth.usuario) {
      if (req.postDataJSON()?.token !== '123456')
        return route.fulfill({
          status: 403,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 403,
            error_code: 'otp_expired',
            msg: 'Token has expired or is invalid',
          }),
        });
      return json(sessaoFalsa(auth.usuario));
    }
    if (caminho.startsWith('/auth/v1/')) return json({});

    if (caminho.startsWith('/rest/v1/rpc/')) {
      const fn = caminho.slice('/rest/v1/rpc/'.length);
      const f = rpcs[fn];
      if (!f) return json({ message: `função ${fn} não existe no Supabase falso` }, 404);
      try {
        return json(f(req.postDataJSON() ?? {}, banco) ?? null);
      } catch (e) {
        return json({ message: (e as Error).message, code: 'P0001' }, 400);
      }
    }

    // Edge Functions: passadas junto das rpcs, com o nome 'funcao:<nome>'.
    if (caminho.startsWith('/functions/v1/')) {
      const f = rpcs['funcao:' + caminho.slice('/functions/v1/'.length)];
      if (!f) return json({}, 404);
      try {
        return json(f(req.postDataJSON() ?? {}, banco));
      } catch (e) {
        return json({ erro: (e as Error).message }, 400);
      }
    }

    if (caminho.startsWith('/storage/v1/')) return storage(req, caminho, banco, json, route);

    const tabela = caminho.replace('/rest/v1/', '');
    banco[tabela] ??= [];
    const params = url.searchParams;
    const prefer = req.headers()['prefer'] ?? '';
    const umSo = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object');
    const devolver = (linhas: Linha[], status = 200) => {
      const r = escolherColunas(linhas, params);
      if (umSo) {
        if (r.length !== 1)
          return json(
            { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' },
            406,
          );
        return json(r[0], status);
      }
      return json(r, status);
    };

    switch (req.method()) {
      case 'GET':
      case 'HEAD':
        return devolver(ordenar(filtrar(banco[tabela], params), params));
      case 'POST': {
        const corpo = req.postDataJSON();
        const novas = (Array.isArray(corpo) ? corpo : [corpo]).map((l: Linha) =>
          preencher(tabela, l),
        );
        const upsert = prefer.includes('merge-duplicates') || prefer.includes('ignore-duplicates');
        const cols =
          params.get('on_conflict')?.split(',') ??
          CHAVES.filter((c) => novas[0] && c in novas[0]).slice(0, 1);
        const gravadas: Linha[] = [];
        for (const n of novas) {
          const i = upsert ? banco[tabela].findIndex((l) => mesmaChave(l, n, cols)) : -1;
          if (i >= 0) {
            if (prefer.includes('ignore-duplicates')) continue;
            banco[tabela][i] = { ...banco[tabela][i], ...n };
            gravadas.push(banco[tabela][i]);
          } else {
            banco[tabela].push(n);
            gravadas.push(n);
          }
        }
        return prefer.includes('return=representation') ? devolver(gravadas, 201) : json(null, 201);
      }
      case 'PATCH': {
        const mudanca = req.postDataJSON() as Linha;
        const alvo = filtrar(banco[tabela], params);
        for (const l of alvo) Object.assign(l, mudanca);
        return prefer.includes('return=representation') ? devolver(alvo) : json(null, 204);
      }
      case 'DELETE': {
        const alvo = new Set(filtrar(banco[tabela], params));
        banco[tabela] = banco[tabela].filter((l) => !alvo.has(l));
        return prefer.includes('return=representation') ? devolver([...alvo]) : json(null, 204);
      }
    }
    return json({ message: 'método não suportado' }, 405);
  };
}

/** Coloca uma sessão de login falsa no navegador (o supabase-js lê do localStorage). */
export async function entrarComo(page: Page, usuario: { id: string; email: string }) {
  const sessao = {
    access_token: 'token-falso',
    refresh_token: 'refresh-falso',
    token_type: 'bearer',
    expires_in: 3600 * 24,
    expires_at: Math.floor(Date.now() / 1000) + 3600 * 24,
    user: {
      id: usuario.id,
      email: usuario.email,
      aud: 'authenticated',
      role: 'authenticated',
      app_metadata: {},
      user_metadata: {},
      created_at: new Date().toISOString(),
    },
  };
  await page.addInitScript((s) => {
    localStorage.setItem('sb-teste-e2e-auth-token', s);
  }, JSON.stringify(sessao));
}

/** Liga o Supabase falso nesta página. Devolve o banco, para o teste conferir o que foi gravado. */
export async function ligarSupabaseFalso(
  page: Page,
  banco: BancoFalso,
  rpcs: Record<string, FuncaoRpc> = {},
  auth: AuthFalso = {},
): Promise<BancoFalso> {
  await page.route(`${URL_FALSA}/**`, criarResponder(banco, rpcs, auth));
  return banco;
}

/**
 * Storage falso: guarda os arquivos enviados em banco['storage.objects'] (conteúdo em base64)
 * e devolve pelo endereço público, para a tela e os PDFs conseguirem mostrar a imagem.
 */
function storage(
  req: ReturnType<Route['request']>,
  caminho: string,
  banco: BancoFalso,
  json: (dados: unknown, status?: number) => Promise<void>,
  route: Route,
) {
  const objetos = (banco['storage.objects'] ??= []);
  const publico = caminho.match(/^\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
  if (publico && req.method() === 'GET') {
    const o = objetos.find((x) => x.bucket_id === publico[1] && x.name === publico[2]);
    if (!o) return json({ message: 'Object not found' }, 404);
    return route.fulfill({
      status: 200,
      contentType: String(o.tipo),
      headers: { 'access-control-allow-origin': '*' },
      body: Buffer.from(String(o.corpo), 'base64'),
    });
  }
  // Baixar com o login (buckets privados, como o das fotos).
  const comLogin = caminho.match(/^\/storage\/v1\/object\/(?:authenticated\/)?([^/]+)\/(.+)$/);
  if (comLogin && req.method() === 'GET') {
    const nome = decodeURIComponent(comLogin[2]);
    const o = objetos.find((x) => x.bucket_id === comLogin[1] && x.name === nome);
    if (!o) return json({ message: 'Object not found' }, 404);
    return route.fulfill({
      status: 200,
      contentType: String(o.tipo),
      headers: { 'access-control-allow-origin': '*' },
      body: Buffer.from(String(o.corpo), 'base64'),
    });
  }
  const arquivo = caminho.match(/^\/storage\/v1\/object\/([^/]+)\/(.+)$/);
  if (arquivo && (req.method() === 'POST' || req.method() === 'PUT')) {
    const [, bucket_id, name] = arquivo;
    const novo = {
      bucket_id,
      name,
      tipo: req.headers()['content-type'] ?? 'application/octet-stream',
      corpo: (req.postDataBuffer() ?? Buffer.alloc(0)).toString('base64'),
    };
    const i = objetos.findIndex((x) => x.bucket_id === bucket_id && x.name === name);
    if (i >= 0) objetos[i] = novo;
    else objetos.push(novo);
    return json({ Key: `${bucket_id}/${name}` });
  }
  const balde = caminho.match(/^\/storage\/v1\/object\/([^/]+)$/);
  if (balde && req.method() === 'DELETE') {
    const nomes: string[] = req.postDataJSON()?.prefixes ?? [];
    const apagados = objetos.filter(
      (x) => x.bucket_id === balde[1] && nomes.includes(String(x.name)),
    );
    banco['storage.objects'] = objetos.filter((x) => !apagados.includes(x));
    return json(apagados.map((x) => ({ name: x.name })));
  }
  return json({ message: 'rota do Storage não existe no Supabase falso' }, 404);
}
