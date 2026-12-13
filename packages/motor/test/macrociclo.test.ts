import { describe, expect, it } from 'vitest';
import { gerar, proximaFase } from '../src/engine.js';

const base = {
  nome: 'Teste Macro',
  sexo: 'M',
  peso: 80,
  altura: 178,
  nascimento: '1992-03-10',
  experiencia: '6a24',
  objetivo: 'hipertrofia',
  dias: 4,
  duracao: 60,
  local: 'academia',
  periodizacao: 'fases',
  semanas: 12,
  inicio: '2027-01-04',
  parq: [false, false, false, false, false, false, false],
  dores: {},
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const plano = (a: Record<string, unknown>): any => gerar({ ...base, ...a } as never).plano;
const fases = (p: { fasesForca?: { fase: string }[] }) =>
  (p.fasesForca ?? []).map((b) => b.fase);

describe('macrociclo: a ficha nova continua a fase anterior', () => {
  it('sem faseInicial a ficha sai igual (fora o campo macro)', () => {
    const p = plano({});
    expect(fases(p)[0]).toBe('aa');
    expect(p.macro.ciclos).toEqual([{ ciclo: 1, fases: p.fasesForca.filter((b: { fase: string }) => b.fase !== 'del').map((b: { nome: string }) => b.nome) }]);
    expect(plano({ semExerciciosExtras: true }).macro).toBeUndefined();
  });

  it('com faseInicial a ficha começa na fase pedida e segue a ordem do objetivo', () => {
    for (const semanas of [4, 6, 8, 10, 12, 16]) {
      for (const [objetivo, ordem] of [
        ['hipertrofia', ['aa', 'hip', 'fm', 'man']],
        ['forca', ['aa', 'hip', 'fm', 'pot']],
      ] as const) {
        for (const ini of ['hip', 'fm', ordem[3]]) {
          const p = plano({ objetivo, semanas, faseInicial: ini });
          const f = fases(p);
          expect(f[0]).toBe(ini);
          expect(f[f.length - 1]).toBe('del');
          const vistas = [...new Set(f.filter((k) => k !== 'del'))];
          // Começando na última fase, ela fecha o macrociclo e o próximo começa na hipertrofia
          const esperado =
            ini === ordem[3]
              ? semanas >= 6
                ? [ini, 'hip', 'fm'].slice(0, Math.max(2, vistas.length))
                : [ini]
              : ordem.slice(ordem.indexOf(ini as never)).slice(0, vistas.length);
          expect(vistas).toEqual(esperado);
          if (ini === ordem[3] && semanas >= 6) {
            // A fase que fecha o macrociclo é curta
            expect(f.filter((k) => k === ini).length).toBeLessThanOrEqual(3);
          }
          expect(p.progressao).toHaveLength(semanas);
          expect(p.fasesForca[p.fasesForca.length - 1].ate).toBe(semanas);
        }
      }
    }
  });

  it('4 semanas: uma fase só e o deload', () => {
    const f = fases(plano({ semanas: 4, faseInicial: 'fm' }));
    expect(f).toEqual(['fm', 'del']);
  });

  it('proximaFase encadeia AA → Hip → FM → Man → Hip (e Pot na força)', () => {
    const ultima = (fase: string) => ({ fasesForca: [{ fase: 'aa' }, { fase }, { fase: 'del' }] });
    expect(proximaFase(ultima('aa'), { objetivo: 'hipertrofia' })?.fase).toBe('hip');
    expect(proximaFase(ultima('hip'), { objetivo: 'hipertrofia' })?.fase).toBe('fm');
    expect(proximaFase(ultima('fm'), { objetivo: 'hipertrofia' })?.fase).toBe('man');
    expect(proximaFase(ultima('fm'), { objetivo: 'forca' })?.fase).toBe('pot');
    const fim = proximaFase(ultima('man'), { objetivo: 'hipertrofia' });
    expect(fim?.fase).toBe('hip');
    expect(fim?.novoMacro).toBe(true);
    expect(proximaFase({}, { objetivo: 'forca' })).toBeNull();
    expect(proximaFase(null, {})).toBeNull();
  });

  it('o ciclo seguinte guarda o histórico do macrociclo', () => {
    const p1 = plano({ semanas: 8 });
    const prox = proximaFase(p1, base)!;
    expect(prox.ciclo).toBe(2);
    const p2 = plano({ semanas: 8, faseInicial: prox.fase, macroAnterior: prox.ciclos });
    expect(p2.macro.ciclos).toHaveLength(2);
    expect(p2.macro.ciclos[0]).toEqual(p1.macro.ciclos[0]);
    expect(fases(p2)[0]).toBe(prox.fase);
    expect(p2.regras.some((r: { texto: string }) => r.texto.startsWith('Macrociclo: ciclo 2'))).toBe(true);
  });

  it('gestante, pós-parto, adolescente e autonomia nunca recebem fases', () => {
    const casos = [
      { sexo: 'F', estado: 'gestante', gestSemanas: 20 },
      { sexo: 'F', estado: 'posparto', ppSemanas: 20 },
      { nascimento: '2011-05-01' },
      { objetivo: 'autonomia' },
    ];
    for (const c of casos) {
      for (const ini of ['hip', 'fm', 'pot']) {
        expect(plano({ ...c, faseInicial: ini }).fasesForca).toBeUndefined();
      }
    }
  });
});
