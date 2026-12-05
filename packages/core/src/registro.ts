/**
 * Registro do treino feito, como no app atual (referencia/app-atual/app.js, "Registro do treino feito"):
 * opções de sessão do dia, exercícios que se anotam, tempo da corrida e o "Colar resumo" do aluno.
 *
 * Os itens ficam no mesmo formato do app atual e da importação: { id, nome, kg, reps: "12, 11, 10", rir }.
 */
import type { Item, Plano, TreinoDoDia } from '@apice/motor';
import type { ItemFeito, Registro } from './banco';
import { lerNumero } from './formato';

/** Campos de um registro novo (o banco cria id e datas). */
export type NovoRegistro = Pick<
  Registro,
  | 'ficha_id'
  | 'aluno_id'
  | 'data'
  | 'tipo'
  | 'letra'
  | 'itens'
  | 'pse'
  | 'nota'
  | 'km'
  | 'tempo'
  | 'dor'
  | 'origem'
>;

/** "42:30" → 2550; "1:02:03" → 3723; "40" (minutos) → 2400. Vazio ou inválido → null. */
export function segundosDe(texto: string | number | null | undefined): number | null {
  if (typeof texto === 'number') return Number.isFinite(texto) ? Math.round(texto) : null;
  const t = String(texto ?? '')
    .trim()
    .replace(/[hH]/g, ':')
    .replace(/min/i, '');
  if (!t) return null;
  const p = t.split(':').map((x) => Number(x.trim().replace(',', '.')));
  if (p.some((x) => !Number.isFinite(x) || x < 0)) return null;
  if (p.length === 1) return Math.round(p[0] * 60);
  if (p.length === 2) return p[0] * 60 + p[1];
  if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
  return null;
}

/** 2550 → "42:30"; 3723 → "1:02:03". */
export function tempoTexto(seg: number | null | undefined): string {
  if (seg == null || !Number.isFinite(seg)) return '';
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = Math.round(seg % 60);
  const dd = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${dd(m)}:${dd(s)}` : `${m}:${dd(s)}`;
}

export interface OpcaoRegistro {
  /** 'f0', 'f1'… (índice da sessão de força), 'corrida' ou 'mob'. */
  valor: string;
  nome: string;
}

/** Sessões que dá para registrar: primeiro as do dia, depois as outras da ficha. */
export function opcoesRegistro(plano: Plano, t: TreinoDoDia | null): OpcaoRegistro[] {
  const ops: OpcaoRegistro[] = [];
  const tem = (v: string) => ops.some((o) => o.valor === v);
  if (t?.forca) ops.push({ valor: 'f' + t.forca.sessao, nome: `Treino ${t.forca.letra} (do dia)` });
  if (t?.corrida) ops.push({ valor: 'corrida', nome: 'Corrida (do dia)' });
  if (t?.mob && plano.mobilidade) ops.push({ valor: 'mob', nome: 'Mobilidade (do dia)' });
  (plano.sessoes ?? []).forEach((s, i) => {
    if (!tem('f' + i)) ops.push({ valor: 'f' + i, nome: `Treino ${s.letra} — ${s.nome}` });
  });
  if (plano.corrida && plano.corrida.modo !== 'pausado' && !tem('corrida'))
    ops.push({ valor: 'corrida', nome: 'Corrida' });
  if (plano.mobilidade && !tem('mob')) ops.push({ valor: 'mob', nome: 'Mobilidade' });
  return ops;
}

const BLOCOS_ANOTADOS = ['forca', 'circuito', 'core', 'diastase', 'potencia'];

/** Exercícios de uma sessão que recebem carga e repetições (sem aquecimento e volta à calma). */
export function itensParaAnotar(plano: Plano, sessao: number): Item[] {
  const s = plano.sessoes?.[sessao];
  if (!s) return [];
  return s.blocos.filter((b) => BLOCOS_ANOTADOS.includes(b.tipo)).flatMap((b) => b.itens);
}

export interface LinhaAnotada {
  id: string;
  nome: string;
  kg: string;
  reps: string;
  rir: string;
}

/**
 * Itens feitos a partir do que foi digitado. Como no app atual, só conta o exercício com
 * repetições: carga sem repetições veio da sugestão e não quer dizer que foi feito.
 */
export function itensFeitos(linhas: LinhaAnotada[]): ItemFeito[] {
  return linhas
    .filter((l) => l.reps.trim())
    .map((l) => ({
      id: l.id,
      nome: l.nome,
      kg: lerNumero(l.kg),
      reps: l.reps.trim(),
      rir: lerNumero(l.rir),
      feito: true,
    }));
}

/** O que `lerResumoAluno()` do motor devolve para cada treino do resumo colado. */
export interface RegistroLido {
  data: string;
  tipo: 'forca' | 'corrida' | 'mob';
  letra?: string;
  itens: { id: string | null; nome: string; kg: string; reps: string; rir: string }[];
  pse: string;
  nota: string;
  km?: number;
  tempo?: string;
}

/** Converte um treino do resumo colado em registro do banco. */
export function registroDoResumo(r: RegistroLido, fichaId: string, alunoId: string): NovoRegistro {
  const pse = lerNumero(r.pse);
  return {
    ficha_id: fichaId,
    aluno_id: alunoId,
    data: r.data,
    tipo: r.tipo,
    letra: r.tipo === 'forca' && r.letra ? r.letra : null,
    itens: (r.itens ?? []).map((it) => ({
      id: it.id ?? '',
      nome: it.nome,
      kg: lerNumero(it.kg),
      reps: it.reps || null,
      rir: lerNumero(it.rir),
      feito: true,
    })),
    pse: pse != null && pse >= 0 && pse <= 10 ? pse : null,
    nota: r.nota || null,
    km: r.km ?? null,
    tempo: segundosDe(r.tempo),
    dor: null,
    origem: 'aluno',
  };
}

/** Texto curto de um registro: "Treino A · 3 exercício(s) anotado(s)", "Corrida 5,2 km em 31:10". */
export function textoRegistro(
  r: Pick<Registro, 'tipo' | 'letra' | 'itens' | 'km' | 'tempo' | 'pse'>,
): string {
  const base =
    r.tipo === 'corrida'
      ? 'Corrida' +
        (r.km ? ' ' + String(r.km).replace('.', ',') + ' km' : '') +
        (r.tempo ? ' em ' + tempoTexto(r.tempo) : '')
      : r.tipo === 'mob'
        ? 'Mobilidade'
        : `Treino ${r.letra ?? ''} · ${(r.itens ?? []).length} exercício(s) anotado(s)`;
  return base + (r.pse != null ? ' · PSE ' + r.pse : '');
}
