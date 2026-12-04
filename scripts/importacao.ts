/**
 * Converte o backup do app atual (Portela Treino) nas linhas do banco do Ápice.
 * Função pura: não lê arquivo nem fala com a internet (assim dá para testar).
 *
 * Os ids novos (uuid) são calculados a partir dos ids antigos: importar duas vezes
 * não duplica nada, só atualiza.
 */
import { createHash } from 'node:crypto';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Qualquer = any;

export interface Linhas {
  alunos: Record<string, unknown>[];
  anamneses: Record<string, unknown>[];
  avaliacoes: Record<string, unknown>[];
  fichas: Record<string, unknown>[];
  registros: Record<string, unknown>[];
  pagamentos: Record<string, unknown>[];
  modelos: Record<string, unknown>[];
  videos_exercicios: Record<string, unknown>[];
}

export interface ResumoAluno {
  nome: string;
  fichas: number;
  fichaAtiva: boolean;
  registros: number;
  avaliacoes: number;
  pagamentos: number;
}

export interface Importacao {
  linhas: Linhas;
  resumo: ResumoAluno[];
  avisos: string[];
}

/** Ordem de gravação (por causa das ligações entre tabelas). */
export const ORDEM: (keyof Linhas)[] = [
  'alunos',
  'anamneses',
  'avaliacoes',
  'fichas',
  'registros',
  'pagamentos',
  'modelos',
  'videos_exercicios',
];

/** uuid fixo a partir de um texto (o mesmo texto sempre dá o mesmo uuid). */
export function uuidDe(texto: string): string {
  const h = createHash('sha256')
    .update('apice-importacao:' + texto)
    .digest('hex');
  const variante = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variante}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const ehData = (v: unknown): v is string =>
  typeof v === 'string' && DATA.test(v) && !Number.isNaN(Date.parse(v));

/** '12,5' / '12.5' / 12.5 -> 12.5; vazio ou inválido -> null. */
export function numero(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const t = String(v ?? '').trim();
  if (!t) return null;
  const n = Number(/,/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t);
  return Number.isFinite(n) ? n : null;
}

/** Número dentro de [min, max], senão null (com aviso). */
function faixa(
  v: unknown,
  min: number,
  max: number,
  onde: string,
  avisos: string[],
): number | null {
  const n = numero(v);
  if (n == null) return null;
  if (n < min || n > max) {
    avisos.push(`${onde}: valor ${n} fora do esperado (${min} a ${max}), ficou em branco.`);
    return null;
  }
  return n;
}

/**
 * Pressão arterial em mmHg. "11 por 7" (cmHg, como se fala no Brasil) vira 110/70.
 * Só converte valores pequenos demais para mmHg (até 30), e avisa.
 */
export function pressao(
  v: unknown,
  min: number,
  max: number,
  onde: string,
  avisos: string[],
): number | null {
  const n = numero(v);
  if (n != null && n >= 3 && n <= 30) {
    avisos.push(`${onde}: ${n} parece estar em cmHg ("${n} por …"); gravado como ${n * 10} mmHg.`);
    return n * 10;
  }
  return faixa(v, min, max, onde, avisos);
}

/** '35:20' -> 2120 s; '1:02:05' -> 3725 s; '45' -> 2700 s (minutos). */
export function segundos(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v) : null;
  const t = String(v ?? '')
    .trim()
    .replace(/[hH]/g, ':')
    .replace(/min/i, '');
  if (!t) return null;
  const p = t.split(':').map((x) => Number(x.trim()));
  if (p.some((x) => !Number.isFinite(x))) return null;
  if (p.length === 1) return Math.round(p[0] * 60);
  if (p.length === 2) return p[0] * 60 + p[1];
  if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
  return null;
}

const comHora = (v: unknown, padrao: string) =>
  typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : padrao;

function converterDor(d: unknown): Qualquer[] | null {
  if (!d) return null;
  if (Array.isArray(d)) {
    const l = d
      .filter((x) => x && typeof x === 'object')
      .map((x: Qualquer) => ({
        regiao: String(x.regiao ?? x.r ?? '?'),
        intensidade: numero(x.intensidade ?? x.int ?? x.nivel) ?? 0,
        ...(x.exercicio_id || x.ex ? { exercicio_id: String(x.exercicio_id ?? x.ex) } : {}),
        ...(x.obs ? { obs: String(x.obs) } : {}),
      }));
    return l.length ? l : null;
  }
  if (typeof d === 'object') {
    const l = Object.entries(d as Qualquer)
      .filter(([, v]: Qualquer) => v && (v.on ?? true))
      .map(([regiao, v]: Qualquer) => ({
        regiao,
        intensidade: numero(v.int ?? v.intensidade) ?? 0,
      }));
    return l.length ? l : null;
  }
  return null;
}

export function montarImportacao(
  backup: Qualquer,
  instrutorId: string,
  agora = new Date(),
): Importacao {
  const avisos: string[] = [];
  const agoraIso = agora.toISOString();
  const linhas: Linhas = {
    alunos: [],
    anamneses: [],
    avaliacoes: [],
    fichas: [],
    registros: [],
    pagamentos: [],
    modelos: [],
    videos_exercicios: [],
  };
  const resumo: ResumoAluno[] = [];

  if (!backup || !Array.isArray(backup.alunos)) {
    throw new Error('Arquivo não parece um backup do app atual (falta a lista "alunos").');
  }

  for (const [i, a] of (backup.alunos as Qualquer[]).entries()) {
    const nome = String(a.nome || a.anamnese?.nome || `Aluno ${i + 1}`)
      .trim()
      .slice(0, 120);
    const onde = `Aluno ${i + 1}`;
    if (!a.id) {
      avisos.push(`${onde}: sem id, ficou de fora.`);
      continue;
    }
    const alunoId = uuidDe('aluno:' + a.id);
    const an: Qualquer = a.anamnese || {};
    const fin: Qualquer = a.fin || a.financeiro || null;

    linhas.alunos.push({
      id: alunoId,
      instrutor_id: instrutorId,
      nome,
      nascimento: ehData(an.nascimento) ? an.nascimento : null,
      sexo: an.sexo === 'M' || an.sexo === 'F' ? an.sexo : null,
      telefone: an.telefone ? String(an.telefone).slice(0, 30) : null,
      email: an.email ? String(an.email).slice(0, 200) : null,
      status: 'ativo',
      perfis: Array.isArray(a.perfis) ? a.perfis.map(String) : [],
      financeiro: fin
        ? {
            tipo: fin.tipo ?? null,
            plano: fin.plano ?? null,
            valor: numero(fin.valor),
            dia_vencimento: numero(fin.vencDia ?? fin.dia_vencimento),
          }
        : {},
      extras: {
        origem: 'app-atual',
        id_original: a.id,
        ...(a.paginaAluno ? { pagina_aluno: a.paginaAluno } : {}),
        ...(a.ultimaFicha ? { ultima_ficha: a.ultimaFicha } : {}),
        ...(a.atualizadoEm ? { atualizado_em_original: a.atualizadoEm } : {}),
      },
      criado_em: comHora(a.criadoEm, agoraIso),
    });

    if (a.anamnese && typeof a.anamnese === 'object') {
      linhas.anamneses.push({
        id: uuidDe('anamnese:' + a.id),
        aluno_id: alunoId,
        preenchida_por: 'instrutor',
        dados: a.anamnese,
        parq: Array.isArray(an.parq) ? an.parq : null,
        status: 'revisada',
        criada_em: comHora(a.atualizadoEm ?? a.criadoEm, agoraIso),
        revisada_em: comHora(a.atualizadoEm ?? a.criadoEm, agoraIso),
      });
    }

    let nAval = 0;
    for (const [j, v] of ((a.avaliacoes as Qualquer[]) || []).entries()) {
      if (!ehData(v?.data)) {
        avisos.push(`${onde}, avaliação ${j + 1}: sem data válida, ficou de fora.`);
        continue;
      }
      linhas.avaliacoes.push({
        id: uuidDe(`avaliacao:${a.id}:${v.data}:${j}`),
        aluno_id: alunoId,
        data: v.data,
        peso: faixa(v.peso, 1, 499, `${onde}, avaliação ${v.data}, peso`, avisos),
        cintura: faixa(v.cintura, 1, 299, `${onde}, avaliação ${v.data}, cintura`, avisos),
        pa_s: pressao(v.paS, 50, 300, `${onde}, avaliação ${v.data}, PA sistólica`, avisos),
        pa_d: pressao(v.paD, 30, 200, `${onde}, avaliação ${v.data}, PA diastólica`, avisos),
        fc_rep: faixa(v.fcRep, 20, 250, `${onde}, avaliação ${v.data}, FC de repouso`, avisos),
        testes: v.testes && typeof v.testes === 'object' ? v.testes : {},
        rm:
          v.rm1 && typeof v.rm1 === 'object' ? v.rm1 : v.rm && typeof v.rm === 'object' ? v.rm : {},
      });
      nAval++;
    }

    let nPag = 0;
    for (const p of (fin?.pagamentos as Qualquer[]) || []) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(p?.ref))) {
        avisos.push(`${onde}: pagamento sem mês de referência válido, ficou de fora.`);
        continue;
      }
      linhas.pagamentos.push({
        id: uuidDe(`pagamento:${a.id}:${p.ref}`),
        aluno_id: alunoId,
        referencia: p.ref,
        valor: numero(p.valor) ?? numero(fin.valor) ?? 0,
        pago_em: ehData(p.data) ? p.data : `${p.ref}-01`,
        metodo: 'pix',
      });
      nPag++;
    }

    const fichasDoAluno: Qualquer[] = (backup.fichas?.[a.id] as Qualquer[]) || [];
    const idAtiva = a.ultimaFicha?.id ?? null;
    let nReg = 0;
    let temAtiva = false;
    for (const [j, f] of fichasDoAluno.entries()) {
      const pl = f?.plano;
      const ondeF = `${onde}, ficha ${j + 1}`;
      if (!f?.id || !pl || typeof pl !== 'object') {
        avisos.push(`${ondeF}: sem plano, ficou de fora.`);
        continue;
      }
      const inicio = ehData(pl.inicio)
        ? pl.inicio
        : ehData(String(f.criadaEm).slice(0, 10))
          ? String(f.criadaEm).slice(0, 10)
          : null;
      const semanas = numero(pl.semanas);
      if (!inicio || !semanas || semanas < 1 || semanas > 52) {
        avisos.push(`${ondeF}: sem data de início ou número de semanas, ficou de fora.`);
        continue;
      }
      const fichaId = uuidDe('ficha:' + f.id);
      const ativa = f.id === idAtiva;
      temAtiva ||= ativa;
      linhas.fichas.push({
        id: fichaId,
        aluno_id: alunoId,
        instrutor_id: instrutorId,
        criada_em: comHora(f.criadaEm, agoraIso),
        inicio,
        semanas,
        ativa,
        anamnese: f.anamnese && typeof f.anamnese === 'object' ? f.anamnese : {},
        plano: pl,
        extras: {
          id_original: f.id,
          ...(f.extrasOn ? { extras_on: f.extrasOn } : {}),
          ...(f.ia ? { ia: f.ia } : {}),
        },
      });

      // Um registro por (data, tipo, letra): se houver repetido, fica o último.
      const porChave = new Map<string, Qualquer>();
      for (const r of (f.registros as Qualquer[]) || []) {
        if (!ehData(r?.data)) {
          avisos.push(`${ondeF}: registro sem data válida, ficou de fora.`);
          continue;
        }
        const tipo = ['forca', 'corrida', 'mob'].includes(r.tipo) ? r.tipo : 'forca';
        porChave.set(`${r.data}|${tipo}|${r.letra || ''}`, { ...r, tipo });
      }
      for (const r of porChave.values()) {
        const criado = comHora(r.criadoEm, agoraIso);
        linhas.registros.push({
          id: uuidDe('registro:' + (r.id || `${f.id}:${r.data}:${r.tipo}:${r.letra || ''}`)),
          ficha_id: fichaId,
          aluno_id: alunoId,
          data: r.data,
          tipo: r.tipo,
          letra: r.tipo === 'forca' && r.letra ? String(r.letra).slice(0, 3) : null,
          itens: ((r.itens as Qualquer[]) || []).map((it) => ({
            id: String(it.id ?? ''),
            nome: it.nome ?? null,
            kg: numero(it.kg),
            reps: it.reps != null ? String(it.reps) : null,
            rir: numero(it.rir),
            feito: true,
          })),
          pse: faixa(r.pse, 0, 10, `${ondeF}, registro ${r.data}, PSE`, avisos),
          nota: r.nota ? String(r.nota).slice(0, 2000) : null,
          km: faixa(r.km, 0, 999, `${ondeF}, registro ${r.data}, km`, avisos),
          tempo: segundos(r.tempo),
          dor: converterDor(r.dor),
          origem: r.origem === 'aluno' ? 'aluno' : 'instrutor',
          criado_em: criado,
          atualizado_em: criado,
        });
        nReg++;
      }
    }
    if (fichasDoAluno.length && !temAtiva) {
      // Sem "última ficha" marcada: a mais recente fica ativa.
      const doAluno = linhas.fichas.filter((x) => x.aluno_id === alunoId);
      const maisNova = doAluno.sort((x, y) =>
        String(y.criada_em).localeCompare(String(x.criada_em)),
      )[0];
      if (maisNova) {
        maisNova.ativa = true;
        temAtiva = true;
      }
    }

    resumo.push({
      nome,
      fichas: linhas.fichas.filter((x) => x.aluno_id === alunoId).length,
      fichaAtiva: temAtiva,
      registros: nReg,
      avaliacoes: nAval,
      pagamentos: nPag,
    });
  }

  for (const [i, m] of ((backup.modelos as Qualquer[]) || []).entries()) {
    if (!m?.plano) continue;
    linhas.modelos.push({
      id: uuidDe('modelo:' + (m.id || i)),
      instrutor_id: instrutorId,
      nome: String(m.nome || `Modelo ${i + 1}`).slice(0, 120),
      plano: m.plano,
      criado_em: comHora(m.criadoEm, agoraIso),
    });
  }

  const mapa = backup.configuracoes?.cfg_videos?.map || {};
  for (const [exercicio_id, url] of Object.entries(mapa)) {
    if (typeof url === 'string' && /^https:\/\//.test(url)) {
      linhas.videos_exercicios.push({ instrutor_id: instrutorId, exercicio_id, url });
    } else {
      avisos.push(`Vídeo de "${exercicio_id}": link sem https, ficou de fora.`);
    }
  }

  return { linhas, resumo, avisos };
}

/** Grava as linhas num Postgres (usado no teste local com PGlite). */
export async function gravarPostgres(
  db: { query: (q: string, p?: unknown[]) => Promise<unknown> },
  linhas: Linhas,
) {
  for (const tabela of ORDEM) {
    for (const linha of linhas[tabela]) {
      const cols = Object.keys(linha);
      const vals = cols.map((c) => {
        const v = (linha as Record<string, unknown>)[c];
        return v !== null && typeof v === 'object' && !Array.isArray(v)
          ? JSON.stringify(v)
          : Array.isArray(v) && tabela !== 'alunos'
            ? JSON.stringify(v)
            : v;
      });
      const ph = cols.map((_, i) => `$${i + 1}`).join(', ');
      await db.query(`insert into public.${tabela} (${cols.join(', ')}) values (${ph})`, vals);
    }
  }
}
