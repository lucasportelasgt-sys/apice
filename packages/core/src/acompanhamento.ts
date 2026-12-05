/**
 * Contas do acompanhamento, iguais às do app atual (referencia/app-atual/app.js):
 * adesão (feitos ÷ previstos), situação do pagamento e maior carga de um exercício.
 */
import { treinoDoDia, type Plano } from '@apice/motor';
import type { Financeiro, ItemFeito, Pagamento, Registro } from './banco';
import { somarDias } from './formato';

/** Último dia do ciclo (AAAA-MM-DD). */
export function fimDoCiclo(plano: Pick<Plano, 'inicio' | 'semanas'>): string {
  return somarDias(plano.inicio, Number(plano.semanas) * 7 - 1);
}

/** Quantos treinos estão previstos num dia: musculação e corrida contam; mobilidade não. */
export function treinosPrevistos(plano: Plano, dia: string): number {
  const t = treinoDoDia(plano, dia);
  if (!t) return 0;
  return (t.forca ? 1 : 0) + (t.corrida && t.corrida.km !== 0 ? 1 : 0);
}

export interface Adesao {
  previstos: number;
  feitos: number;
  /** 0 a 100 */
  pct: number;
}

/** Igual a `adesao()` do app atual: do início do ciclo até `ate` (inclusive). */
export function adesao(
  plano: Plano,
  registros: Pick<Registro, 'data' | 'tipo'>[],
  ate: string,
  desde: string = plano.inicio,
): Adesao | null {
  if (!plano?.inicio) return null;
  const fim = fimDoCiclo(plano) < ate ? fimDoCiclo(plano) : ate;
  let previstos = 0;
  let feitos = 0;
  const inicio = desde > plano.inicio ? desde : plano.inicio;
  for (let d = inicio; d <= fim; d = somarDias(d, 1)) {
    const n = treinosPrevistos(plano, d);
    if (!n) continue;
    previstos += n;
    feitos += Math.min(n, registros.filter((r) => r.data === d && r.tipo !== 'mob').length);
  }
  return previstos ? { previstos, feitos, pct: Math.round((feitos / previstos) * 100) } : null;
}

export type ClassePagamento = 'pago' | 'em_dia' | 'vence_logo' | 'atrasado';
export interface SituacaoPagamento {
  classe: ClassePagamento;
  texto: string;
  /** Mês de referência 'AAAA-MM' */
  referencia: string;
}

/** Igual a `statusPag()` do app atual. Só aluno pagante tem situação. */
export function situacaoPagamento(
  fin: Financeiro | null | undefined,
  pagamentos: Pick<Pagamento, 'referencia'>[],
  hoje: string,
): SituacaoPagamento | null {
  if (!fin || fin.tipo !== 'pagante') return null;
  const referencia = hoje.slice(0, 7);
  const dia = Number(hoje.slice(8, 10));
  const venc = Number(fin.dia_vencimento) || 10;
  if (pagamentos.some((p) => p.referencia === referencia))
    return {
      classe: 'pago',
      texto: 'Pago em ' + referencia.split('-').reverse().join('/'),
      referencia,
    };
  if (dia <= venc)
    return {
      classe: venc - dia <= 3 ? 'vence_logo' : 'em_dia',
      texto: venc === dia ? 'Vence hoje' : `Vence dia ${venc}`,
      referencia,
    };
  return { classe: 'atrasado', texto: `Atrasado (venceu dia ${venc})`, referencia };
}

const n = (v: unknown): number | null => {
  const x = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(x) ? x : null;
};

/**
 * Maior carga (kg) registrada num exercício. Aceita os dois formatos:
 * o novo, com séries ({ series: [{ kg }] }), e o importado do app atual ({ kg }).
 */
export function maiorCarga(item: ItemFeito): number | null {
  const kgs = [n(item.kg), ...(item.series ?? []).map((s) => n(s.kg))].filter(
    (x): x is number => x != null && x > 0,
  );
  return kgs.length ? Math.max(...kgs) : null;
}

/** Séries de carga por exercício (para os gráficos): { nome: [{ x: data, y: kg }] }. */
export function seriesDeCarga(
  registros: Pick<Registro, 'data' | 'itens'>[],
  nomeDe: (item: ItemFeito) => string,
): Record<string, { x: string; y: number }[]> {
  const porNome: Record<string, Record<string, number>> = {};
  for (const r of registros)
    for (const it of r.itens ?? []) {
      const kg = maiorCarga(it);
      if (!kg) continue;
      const nome = nomeDe(it).replace(/\s*\(.*?\)/g, '');
      porNome[nome] ??= {};
      porNome[nome][r.data] = Math.max(porNome[nome][r.data] ?? 0, kg);
    }
  return Object.fromEntries(
    Object.entries(porNome).map(([k, dias]) => [
      k,
      Object.entries(dias)
        .map(([x, y]) => ({ x, y }))
        .sort((a, b) => a.x.localeCompare(b.x)),
    ]),
  );
}

export interface UltimaVez {
  data: string;
  kg?: number | string;
  /** "10, 9, 8" */
  reps?: string;
  rir?: number | string | null;
}

/**
 * Última vez que o exercício foi registrado (igual a `ultimoRegistroDe()` do app atual),
 * no formato que `sugestaoCarga()` do motor espera. Aceita os dois formatos de item.
 */
export function ultimaVez(
  registros: Pick<Registro, 'data' | 'tipo' | 'itens'>[],
  exercicioId: string,
  antesDe?: string,
): UltimaVez | null {
  const lista = registros
    .filter((r) => r.tipo === 'forca' && (!antesDe || r.data < antesDe))
    .sort((a, b) => b.data.localeCompare(a.data));
  for (const r of lista) {
    const x = (r.itens ?? []).find((y) => y.id === exercicioId);
    if (!x) continue;
    if (x.series?.length) {
      const feitas = x.series.filter((s) => s.kg != null || s.reps != null);
      if (!feitas.length) continue;
      const rir = [...feitas].reverse().find((s) => s.rir != null)?.rir ?? null;
      return {
        data: r.data,
        kg: maiorCarga(x) ?? undefined,
        reps: feitas.map((s) => s.reps ?? '').join(', '),
        rir,
      };
    }
    if (x.kg != null || x.reps != null)
      return {
        data: r.data,
        kg: (x.kg as number | string | undefined) ?? undefined,
        reps: x.reps != null ? String(x.reps) : undefined,
        rir: (x.rir as number | null | undefined) ?? null,
      };
  }
  return null;
}
