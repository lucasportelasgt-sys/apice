/**
 * Evolução do aluno: o calendário do ciclo (feito, faltou, previsto), os quilômetros por
 * semana, o ritmo da corrida e o esforço ao longo do tempo.
 */
import type { Plano } from '@apice/motor';
import { fimDoCiclo, treinosPrevistos } from './acompanhamento';
import type { Registro } from './banco';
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
