/**
 * Função "avisos" do Supabase (Edge Function): notificação no celular do instrutor.
 *
 * Num arquivo só, sem dependências, para colar no painel do Supabase. Não precisa de segredo:
 * a chave que assina os avisos é criada sozinha e fica na tabela avisos_chave.
 * O aviso vai VAZIO (sem nome nem dado do aluno); o texto está no app (aviso-sw.js).
 */

export interface Ambiente {
  SUPABASE_URL: string;
  chaveSecreta: string;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Só os servidores de aviso dos navegadores: a função nunca chama outro endereço. */
export function enderecoPermitido(endereco: string): boolean {
  try {
    const u = new URL(endereco);
    return (
      u.protocol === 'https:' &&
      !u.port &&
      /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(
        u.hostname,
      )
    );
  } catch {
    return false;
  }
}

const base64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const CURVA = { name: 'ECDSA', namedCurve: 'P-256' };

export async function assinar(privada: JsonWebKey, destino: string, agora: Date): Promise<string> {
  const chave = await crypto.subtle.importKey('jwk', privada, CURVA, false, ['sign']);
  const parte = (o: unknown) => base64url(new TextEncoder().encode(JSON.stringify(o)));
  const texto =
    parte({ typ: 'JWT', alg: 'ES256' }) +
    '.' +
    parte({
      aud: new URL(destino).origin,
      exp: Math.floor(agora.getTime() / 1000) + 12 * 3600,
      sub: 'https://lucasportelasgt-sys.github.io/apice/',
    });
  const assinatura = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    chave,
    new TextEncoder().encode(texto),
  );
  return texto + '.' + base64url(assinatura);
}

export function criarAtendente(amb: Ambiente, buscar: typeof fetch, agora = () => new Date()) {
  async function db<T>(metodo: string, caminho: string, corpo?: unknown, prefer = ''): Promise<T> {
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
    if (!r.ok) throw new Error(`banco ${r.status} em ${caminho.split('?')[0]}: ${texto}`);
    return (texto ? JSON.parse(texto) : null) as T;
  }

  async function chave(): Promise<{ publica: string; privada: JsonWebKey }> {
    type Linha = { publica: string; privada: JsonWebKey };
    const ler = () => db<Linha[]>('GET', 'avisos_chave?id=eq.1&select=publica,privada');
    const [tem] = await ler();
    if (tem) return tem;
    const par = (await crypto.subtle.generateKey(CURVA, true, ['sign', 'verify'])) as CryptoKeyPair;
    await db(
      'POST',
      'avisos_chave?on_conflict=id',
      {
        id: 1,
        publica: base64url(await crypto.subtle.exportKey('raw', par.publicKey)),
        privada: await crypto.subtle.exportKey('jwk', par.privateKey),
      },
      'resolution=ignore-duplicates',
    );
    // Lê de novo: se dois pedidos chegaram juntos, vale a primeira chave.
    return (await ler())[0];
  }

  async function avisar(instrutorId: string): Promise<number> {
    const aparelhos = await db<{ endereco: string }[]>(
      'GET',
      `avisos_aparelhos?instrutor_id=eq.${instrutorId}&select=endereco&limit=20`,
    );
    const validos = aparelhos.filter((a) => enderecoPermitido(a.endereco));
    if (!validos.length) return 0;
    const { publica, privada } = await chave();
    const enviados = await Promise.all(
      validos.map(async ({ endereco }) => {
        try {
          const r = await buscar(endereco, {
            method: 'POST',
            headers: {
              Authorization: `vapid t=${await assinar(privada, endereco, agora())}, k=${publica}`,
              TTL: '86400',
              Urgency: 'high',
            },
          });
          // 404 e 410: o aparelho desligou os avisos ou tirou o app.
          if (r.status === 404 || r.status === 410)
            await db('DELETE', `avisos_aparelhos?endereco=eq.${encodeURIComponent(endereco)}`);
          else if (!r.ok) console.error('aviso recusado', r.status, await r.text());
          return r.ok;
        } catch (e) {
          console.error('aviso', e);
          return false;
        }
      }),
    );
    return enviados.filter(Boolean).length;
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
      const u = await buscar(`${amb.SUPABASE_URL}/auth/v1/user`, {
        headers: {
          apikey: amb.chaveSecreta,
          Authorization: req.headers.get('Authorization') ?? '',
        },
      });
      const uid = u.ok ? (await u.json())?.id : null;
      if (!uid) return responder({ erro: 'Entre na sua conta.' }, 401);
      const { acao } = (await req.json().catch(() => ({}))) as { acao?: string };

      if (acao === 'chave') return responder({ chave: (await chave()).publica });
      // O instrutor testa no próprio aparelho.
      if (acao === 'teste') return responder({ enviados: await avisar(uid) });
      if (acao === 'anamnese') {
        const [aluno] = await db<{ id: string; instrutor_id: string }[]>(
          'GET',
          `alunos?user_id=eq.${uid}&select=id,instrutor_id`,
        );
        if (!aluno) return responder({ erro: 'Aluno não encontrado.' }, 404);
        // Só anamnese enviada e ainda não avisada. Marca antes de mandar: nunca avisa duas vezes.
        const novas = await db<unknown[]>(
          'PATCH',
          `anamneses?aluno_id=eq.${aluno.id}&preenchida_por=eq.aluno&status=eq.pendente&aviso_em=is.null&select=id`,
          { aviso_em: agora().toISOString() },
          'return=representation',
        );
        if (novas.length) await avisar(aluno.instrutor_id);
        return responder({ ok: true });
      }
      return responder({ erro: 'Pedido inválido.' }, 400);
    } catch (e) {
      console.error(e);
      return responder({ erro: 'Não deu para mandar o aviso. Tente de novo.' }, 500);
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
  let nova = '';
  try {
    nova = JSON.parse(v('SUPABASE_SECRET_KEYS') || '{}').default ?? '';
  } catch {
    /* usa a antiga */
  }
  deno.serve(
    criarAtendente(
      { SUPABASE_URL: v('SUPABASE_URL'), chaveSecreta: v('SUPABASE_SERVICE_ROLE_KEY') || nova },
      fetch,
    ),
  );
}
