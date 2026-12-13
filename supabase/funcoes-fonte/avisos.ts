/**
 * Função "avisos" do Supabase (Edge Function): notificações no celular.
 *
 * - Instrutor: aluno enviou a anamnese; aluno registrou dor.
 * - Aluno: lembrete do treino do dia, no horário que ele escolheu.
 *
 * Esta é a FONTE. O arquivo que vai para o Supabase (supabase/functions/avisos/index.ts) sai
 * daqui com `npm run funcoes -w supabase`, que junta o motor (treinoDoDia) num arquivo só.
 * Não precisa de segredo: a chave que assina os avisos é criada sozinha (tabela avisos_chave).
 * O texto nunca leva nome nem dado de saúde do aluno.
 */
import { treinoDoDia } from '../../packages/motor/src/engine.js';
import type { Plano } from '../../packages/motor/src/engine.js';
import { cifrar, paraB64url } from './cifra';

export interface Ambiente {
  SUPABASE_URL: string;
  chaveSecreta: string;
}

export interface Mensagem {
  titulo: string;
  texto: string;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export const MSG_ANAMNESE: Mensagem = {
  titulo: 'Ápice: novidade de aluno',
  texto: 'Um aluno terminou a anamnese e espera você. Toque para ver.',
};
export const MSG_DOR: Mensagem = {
  titulo: 'Ápice: aluno com dor',
  texto: 'Um aluno registrou dor no treino. Toque para ver.',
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

const CURVA = { name: 'ECDSA', namedCurve: 'P-256' };

export async function assinar(privada: JsonWebKey, destino: string, agora: Date): Promise<string> {
  const chave = await crypto.subtle.importKey('jwk', privada, CURVA, false, ['sign']);
  const parte = (o: unknown) => paraB64url(new TextEncoder().encode(JSON.stringify(o)));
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
  return texto + '.' + paraB64url(assinatura);
}

/** Data (AAAA-MM-DD) e hora (HH:MM) em Brasília. */
export function agoraEmBrasilia(d: Date): { data: string; hora: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}

const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

/** O lembrete deste horário já pode sair? (até 2 horas depois; mais tarde que isso, fica para amanhã) */
export function naHora(horaLembrete: string, agora: string): boolean {
  const d = minutos(agora) - minutos(horaLembrete);
  return d >= 0 && d <= 120;
}

/** Texto do lembrete, ou null em dia sem treino. */
export function textoDoLembrete(plano: Plano, data: string): Mensagem | null {
  const t = treinoDoDia(plano, data);
  if (!t || t.descanso) return null;
  const titulo = 'Ápice: hora do treino';
  if (t.forca) return { titulo, texto: `Hoje é Treino ${t.forca.letra}. Bora?` };
  if (t.corrida) return { titulo, texto: 'Hoje tem corrida. Bora?' };
  if (t.cond) return { titulo, texto: 'Hoje tem condicionamento. Bora?' };
  if (t.mob) return { titulo, texto: 'Hoje tem mobilidade. Bora?' };
  return null;
}

interface Aparelho {
  endereco: string;
  p256dh?: string | null;
  auth?: string | null;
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
        publica: paraB64url(await crypto.subtle.exportKey('raw', par.publicKey)),
        privada: await crypto.subtle.exportKey('jwk', par.privateKey),
      },
      'resolution=ignore-duplicates',
    );
    // Lê de novo: se dois pedidos chegaram juntos, vale a primeira chave.
    return (await ler())[0];
  }

  /** Manda para cada aparelho; tira da lista quem desligou (404/410). Devolve quantos foram. */
  async function enviar(tabela: string, aparelhos: Aparelho[], msg: Mensagem): Promise<number> {
    const validos = aparelhos.filter((a) => enderecoPermitido(a.endereco));
    if (!validos.length) return 0;
    const { publica, privada } = await chave();
    const texto = JSON.stringify(msg);
    const enviados = await Promise.all(
      validos.map(async (a) => {
        try {
          // Aparelho antigo, sem as chaves: vai vazio e o celular mostra um texto geral.
          const corpo = a.p256dh && a.auth ? await cifrar(texto, a.p256dh, a.auth) : undefined;
          const r = await buscar(a.endereco, {
            method: 'POST',
            headers: {
              Authorization: `vapid t=${await assinar(privada, a.endereco, agora())}, k=${publica}`,
              TTL: '86400',
              Urgency: 'high',
              ...(corpo
                ? { 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' }
                : {}),
            },
            body: corpo,
          });
          if (r.status === 404 || r.status === 410)
            await db('DELETE', `${tabela}?endereco=eq.${encodeURIComponent(a.endereco)}`);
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

  async function avisarInstrutor(instrutorId: string, msg: Mensagem, soDor = false) {
    const aparelhos = await db<Aparelho[]>(
      'GET',
      `avisos_aparelhos?instrutor_id=eq.${instrutorId}${soDor ? '&dor=eq.true' : ''}&select=*&limit=20`,
    );
    return enviar('avisos_aparelhos', aparelhos, msg);
  }

  /** Roda a cada 5 minutos (pg_cron): lembretes na hora e alertas de dor novos. */
  async function rodar(): Promise<{ lembretes: number; dor: number }> {
    const { data, hora } = agoraEmBrasilia(agora());
    // ---- Lembretes ----
    type Lembrete = Aparelho & { aluno_id: string; hora: string };
    const pendentes = (
      await db<Lembrete[]>(
        'GET',
        `lembretes_aparelhos?select=endereco,p256dh,auth,aluno_id,hora&hora=lte.${hora}:59&or=(ultimo_envio.is.null,ultimo_envio.lt.${data})&limit=500`,
      )
    ).filter((l) => naHora(l.hora, hora));
    let lembretes = 0;
    if (pendentes.length) {
      const ids = [...new Set(pendentes.map((l) => l.aluno_id))].join(',');
      const [alunos, fichas, feitos] = await Promise.all([
        db<{ id: string; status: string }[]>('GET', `alunos?id=in.(${ids})&select=id,status`),
        db<{ aluno_id: string; plano: Plano }[]>(
          'GET',
          `fichas?aluno_id=in.(${ids})&ativa=eq.true&select=aluno_id,plano`,
        ),
        db<{ aluno_id: string }[]>(
          'GET',
          `registros?aluno_id=in.(${ids})&data=eq.${data}&select=aluno_id`,
        ),
      ]);
      const treinou = new Set(feitos.map((r) => r.aluno_id));
      for (const l of pendentes) {
        // Marca antes de mandar: duas rodadas juntas nunca mandam duas vezes.
        const marcado = await db<unknown[]>(
          'PATCH',
          `lembretes_aparelhos?endereco=eq.${encodeURIComponent(l.endereco)}&or=(ultimo_envio.is.null,ultimo_envio.lt.${data})&select=endereco`,
          { ultimo_envio: data },
          'return=representation',
        );
        if (!marcado.length) continue;
        const ativo = alunos.find((a) => a.id === l.aluno_id)?.status === 'ativo';
        const plano = fichas.find((f) => f.aluno_id === l.aluno_id)?.plano;
        const msg =
          ativo && plano && !treinou.has(l.aluno_id) ? textoDoLembrete(plano, data) : null;
        if (msg) lembretes += await enviar('lembretes_aparelhos', [l], msg);
      }
    }
    // ---- Dor (só alertas do último dia, para não avisar os antigos) ----
    const desde = new Date(agora().getTime() - 86400000).toISOString();
    const novos = await db<{ instrutor_id: string }[]>(
      'PATCH',
      `alertas?tipo=eq.dor&aviso_em=is.null&resolvido_em=is.null&criado_em=gte.${encodeURIComponent(desde)}&select=instrutor_id`,
      { aviso_em: agora().toISOString() },
      'return=representation',
    );
    let dor = 0;
    for (const id of new Set(novos.map((a) => a.instrutor_id)))
      dor += await avisarInstrutor(id, MSG_DOR, true);
    return { lembretes, dor };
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
      const { acao } = (await req.json().catch(() => ({}))) as { acao?: string };
      // O relógio do banco chama sem login. Chamar a mais não faz mal: só sai o que está na hora.
      if (acao === 'rodar') return responder(await rodar());

      const u = await buscar(`${amb.SUPABASE_URL}/auth/v1/user`, {
        headers: {
          apikey: amb.chaveSecreta,
          Authorization: req.headers.get('Authorization') ?? '',
        },
      });
      const uid = u.ok ? (await u.json())?.id : null;
      if (!uid) return responder({ erro: 'Entre na sua conta.' }, 401);

      if (acao === 'chave') return responder({ chave: (await chave()).publica });
      const [aluno] = await db<{ id: string; instrutor_id: string }[]>(
        'GET',
        `alunos?user_id=eq.${uid}&select=id,instrutor_id`,
      );
      // Teste no próprio aparelho (instrutor ou aluno).
      if (acao === 'teste') {
        const msg = { titulo: 'Ápice: teste', texto: 'Os avisos estão ligados neste aparelho.' };
        if (!aluno) return responder({ enviados: await avisarInstrutor(uid, msg) });
        const meus = await db<Aparelho[]>(
          'GET',
          `lembretes_aparelhos?aluno_id=eq.${aluno.id}&select=endereco,p256dh,auth&limit=20`,
        );
        return responder({ enviados: await enviar('lembretes_aparelhos', meus, msg) });
      }
      if (acao === 'anamnese') {
        if (!aluno) return responder({ erro: 'Aluno não encontrado.' }, 404);
        // Só anamnese enviada e ainda não avisada. Marca antes de mandar: nunca avisa duas vezes.
        const novas = await db<unknown[]>(
          'PATCH',
          `anamneses?aluno_id=eq.${aluno.id}&preenchida_por=eq.aluno&status=eq.pendente&aviso_em=is.null&select=id`,
          { aviso_em: agora().toISOString() },
          'return=representation',
        );
        if (novas.length) await avisarInstrutor(aluno.instrutor_id, MSG_ANAMNESE);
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
