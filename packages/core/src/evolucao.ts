/**
 * Evolução do aluno: o calendário do ciclo (feito, faltou, previsto), os quilômetros por
 * semana, o ritmo da corrida e o esforço ao longo do tempo.
 */
import type { Plano } from '@apice/motor';
import { fimDoCiclo, maiorCarga, treinosPrevistos } from './acompanhamento';
import type { ItemFeito, Registro } from './banco';
import { somarDias } from './formato';
import { segundaDaSemana } from './treino-aluno';

export type EstadoDoDia = 'feito' | 'faltou' | 'hoje' | 'previsto' | 'livre' | 'fora';

export interface DiaDoCiclo {
  data: string;
  estado: EstadoDoDia;
}

/** As semanas do ciclo (segunda a domingo), com o estado de cada dia. */
export function calendarioDoCiclo(
  plano: Plano,
  registros: Pick<Registro, 'data'>[],
  hoje: string,
): DiaDoCiclo[][] {
  const fim = fimDoCiclo(plano);
  const feitos = new Set(registros.map((r) => r.data));
  const semanas: DiaDoCiclo[][] = [];
  for (let seg = segundaDaSemana(plano.inicio); seg <= fim; seg = somarDias(seg, 7)) {
    semanas.push(
      Array.from({ length: 7 }, (_, k): DiaDoCiclo => {
        const data = somarDias(seg, k);
        if (data < plano.inicio || data > fim) return { data, estado: 'fora' };
        if (feitos.has(data)) return { data, estado: 'feito' };
        if (!treinosPrevistos(plano, data)) return { data, estado: 'livre' };
        return { data, estado: data < hoje ? 'faltou' : data === hoje ? 'hoje' : 'previsto' };
      }),
    );
  }
  return semanas;
}

type Corrida = Pick<Registro, 'data' | 'tipo' | 'km' | 'tempo'>;

/** Quilômetros das últimas `n` semanas (a mais antiga primeiro), com zero onde não correu. */
export function kmPorSemana(
  registros: Corrida[],
  hoje: string,
  n = 8,
): { semana: string; km: number }[] {
  const atual = segundaDaSemana(hoje);
  const soma = new Map<string, number>();
  for (const r of registros)
    if (r.tipo === 'corrida' && r.km) {
      const s = segundaDaSemana(r.data);
      soma.set(s, (soma.get(s) ?? 0) + Number(r.km));
    }
  return Array.from({ length: n }, (_, i) => {
    const semana = somarDias(atual, -7 * (n - 1 - i));
    return { semana, km: Math.round((soma.get(semana) ?? 0) * 100) / 100 };
  });
}

/** Segundos por quilômetro de cada dia de corrida (só com distância e tempo). */
export function ritmosDeCorrida(registros: Corrida[]): { x: string; y: number }[] {
  const dias = new Map<string, { km: number; tempo: number }>();
  for (const r of registros)
    if (r.tipo === 'corrida' && r.km && r.tempo) {
      const d = dias.get(r.data) ?? { km: 0, tempo: 0 };
      dias.set(r.data, { km: d.km + Number(r.km), tempo: d.tempo + r.tempo });
    }
  return [...dias]
    .map(([x, d]) => ({ x, y: Math.round(d.tempo / d.km) }))
    .sort((a, b) => a.x.localeCompare(b.x));
}

/** Esforço (PSE) por dia; com mais de um treino no dia, a média. */
export function esforcoPorDia(
  registros: Pick<Registro, 'data' | 'pse'>[],
): { x: string; y: number }[] {
  const dias = new Map<string, number[]>();
  for (const r of registros)
    if (r.pse != null) dias.set(r.data, [...(dias.get(r.data) ?? []), Number(r.pse)]);
  return [...dias]
    .map(([x, v]) => ({ x, y: v.reduce((a, b) => a + b, 0) / v.length }))
    .sort((a, b) => a.x.localeCompare(b.x));
}

export interface RecordeDaSemana {
  nome: string;
  kg: number;
  /** Maior carga antes desta semana. */
  antes: number;
}

export interface ResumoDaSemana {
  /** Segunda e domingo da semana. */
  de: string;
  ate: string;
  feitos: number;
  previstos: number;
  km: number;
  /** Exercícios em que o aluno superou a maior carga de antes. */
  recordes: RecordeDaSemana[];
}

/**
 * Resumo da semana de `hoje` (segunda a domingo): treinos feitos e previstos, quilômetros
 * corridos e recordes de carga, comparando com tudo o que foi anotado antes da semana.
 */
export function resumoDaSemana(
  plano: Plano | null | undefined,
  registros: Pick<Registro, 'data' | 'tipo' | 'itens' | 'km'>[],
  hoje: string,
  nomeDe: (item: ItemFeito) => string,
): ResumoDaSemana {
  const de = segundaDaSemana(hoje);
  const ate = somarDias(de, 6);
  const daSemana = registros.filter((r) => r.data >= de && r.data <= ate);
  let previstos = 0;
  if (plano?.inicio)
    for (let d = de; d <= ate; d = somarDias(d, 1)) previstos += treinosPrevistos(plano, d);
  const feitos = daSemana.filter((r) => r.tipo !== 'mob').length;
  const km = Math.round(daSemana.reduce((s, r) => s + (Number(r.km) || 0), 0) * 10) / 10;

  const antes = new Map<string, number>();
  for (const r of registros)
    if (r.data < de)
      for (const it of r.itens ?? []) {
        const kg = maiorCarga(it);
        if (kg) antes.set(it.id, Math.max(antes.get(it.id) ?? 0, kg));
      }
  const melhor = new Map<string, RecordeDaSemana>();
  for (const r of daSemana)
    for (const it of r.itens ?? []) {
      const kg = maiorCarga(it);
      const velho = antes.get(it.id);
      if (!kg || !velho || kg <= velho) continue;
      const atual = melhor.get(it.id);
      if (!atual || kg > atual.kg)
        melhor.set(it.id, { nome: nomeDe(it).replace(/\s*\(.*?\)/g, ''), kg, antes: velho });
    }
  const recordes = [...melhor.values()].sort((a, b) => b.kg - b.antes - (a.kg - a.antes));
  return { de, ate, feitos, previstos, km, recordes };
}
