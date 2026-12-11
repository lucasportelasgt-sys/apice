import { describe, expect, it } from 'vitest';
import { gerar, treinoDoDia } from '@apice/motor';
import { montarSequencia, tempoTotal } from '@apice/timer-core';
import { EXEMPLOS_ANAMNESE, formVazio, type FormAnamnese } from '../src/anamnese';
import { calendarioDoCiclo, esforcoPorDia, kmPorSemana, ritmosDeCorrida } from '../src/evolucao';
import { timerDaCorrida, timersDoDia } from '../src/treino-timer';
import { somarDias } from '../src/formato';

const plano = (extra: Partial<FormAnamnese> = {}, i = 0) =>
  gerar({ ...formVazio('2026-11-30'), ...EXEMPLOS_ANAMNESE[i].a, ...extra }).plano;

describe('evolução', () => {
  it('calendário: feito, faltou, hoje, previsto e livre', () => {
    const c = calendarioDoCiclo(plano(), [{ data: '2026-11-30' }], '2026-12-03');
    expect(c).toHaveLength(8);
    expect(c[0].map((d) => d.estado)).toEqual([
      'feito',
      'faltou',
      'livre',
      'hoje',
      'previsto',
      'livre',
      'livre',
    ]);
  });

  it('quilômetros por semana, com zero onde não correu', () => {
    const r = (data: string, km: number) => ({ data, km, tipo: 'corrida' as const, tempo: null });
    const s = kmPorSemana([r('2026-12-01', 5), r('2026-12-06', 2.5)], '2026-12-08', 3);
    expect(s).toEqual([
      { semana: '2026-11-23', km: 0 },
      { semana: '2026-11-30', km: 7.5 },
      { semana: '2026-12-07', km: 0 },
    ]);
  });

  it('ritmo e esforço por dia', () => {
    const c = { data: '2026-12-01', tipo: 'corrida' as const, km: 5, tempo: 1500 };
    expect(ritmosDeCorrida([c, { ...c, data: '2026-12-02', tempo: null }])).toEqual([
      { x: '2026-12-01', y: 300 },
    ]);
    expect(
      esforcoPorDia([
        { data: '2026-12-01', pse: 6 },
        { data: '2026-12-01', pse: 8 },
      ]),
    ).toEqual([{ x: '2026-12-01', y: 7 }]);
  });
});

describe('timer do dia', () => {
  const corrida = (partes: string[]) =>
    timerDaCorrida({ i: 0, dia: 'Seg', tipo: 'I', titulo: 'Teste', partes, km: 0, min: 0 });

  it('tiros: aquecimento, tiro e trote só entre os tiros, volta à calma', () => {
    const t = corrida([
      'Aquecimento: 2 km em ritmo E (6:20–5:40/km)',
      '4 × 800 m em ritmo I (4:30/km; cada 800 m em 3:36), com 3:36 de trote entre eles',
      'Volta à calma: 1,5 km em ritmo E',
    ])!;
    expect(montarSequencia(t).map((f) => [f.tipo, f.duracao])).toEqual([
      ['preparacao', 10],
      ['execucao', 720],
      ['execucao', 216],
      ['descanso', 216],
      ['execucao', 216],
      ['descanso', 216],
      ['execucao', 216],
      ['descanso', 216],
      ['execucao', 216],
      ['execucao', 540],
    ]);
  });

  it('"1.000 m" são mil metros, e sem ritmo não inventa o tempo', () => {
    const t = corrida(['3 × 1.000 m em ritmo I (4:00/km), com 4:00 de trote entre eles'])!;
    expect(t.blocos[0].exercicios[0].execucao).toBe(240);
    expect(corrida(['5 km em ritmo leve'])).toBeNull();
    expect(corrida(['Corra como quiser'])).toBeNull();
  });

  it('em todas as corridas que o motor gera, o tempo bate com o previsto', () => {
    let total = 0;
    let comTimer = 0;
    const sem = new Set<string>();
    const errados = new Set<string>();
    for (const [i] of EXEMPLOS_ANAMNESE.entries())
      for (const experiencia of ['nunca', '6a24', 'mais24'] as const)
        for (const corridaDias of [2, 4])
          for (const prova of [
            {},
            { provaDist: '5000', provaTempo: '25:00', corridaKm: 30, provaAlvo: '21097' },
            { provaDist: '10000', provaTempo: '1:05:00', corridaKm: 15 },
          ]) {
            const p = plano(
              { modalidade: 'ambos', semanas: 12, corridaDias, experiencia, ...prova },
              i,
            );
            for (const s of p.corrida?.semanas ?? [])
              for (const c of s.treinos ?? []) {
                total++;
                const t = timerDaCorrida(c);
                if (!t) {
                  sem.add(c.partes.join(' | ').replace(/\d+/g, '#'));
                  continue;
                }
                comTimer++;
                const min = (tempoTotal(t) - 10) / 60;
                if (c.min && Math.abs(min - c.min) > Math.max(8, c.min * 0.25))
                  errados.add(`${c.partes.join(' | ')} → ${Math.round(min)} (motor: ${c.min})`);
              }
          }
    expect([...errados]).toEqual([]);
    expect(total).toBeGreaterThan(100);
    expect(comTimer / total, [...sem].join('\n')).toBeGreaterThan(0.9);
  });

  it('circuito: estações, voltas da semana e descanso', () => {
    let achou = 0;
    for (const [i] of EXEMPLOS_ANAMNESE.entries()) {
      const p = plano({ metodo: 'circuito' }, i);
      for (let k = 0; k < 14; k++) {
        const t = treinoDoDia(p, somarDias(p.inicio, k));
        const timer = timersDoDia(p, t).find((x) => x.tipo === 'forca');
        if (!timer) continue;
        achou++;
        const b = p.sessoes[t!.forca!.sessao].blocos.find((x) => x.tipo === 'circuito')!;
        expect(timer.treino.blocos[0].exercicios.map((e) => e.execucao)).toEqual(
          b.itens.map(() => b.estacaoSeg),
        );
        expect(timer.treino.blocos[0].passagens).toBeGreaterThanOrEqual(1);
      }
    }
    expect(achou).toBeGreaterThan(0);
  });
});
