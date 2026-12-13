// Etapa 5.3: exercícios novos do Ápice (marcados com `novo`).
import { describe, expect, it } from 'vitest';
import * as Motor from '../src/engine.js';
import type { Anamnese, Contexto, RegiaoDor } from '../src/engine.js';

type Ex = (typeof Motor.EX)[number] & { novo?: boolean };
const novos = (Motor.EX as Ex[]).filter((e) => e.novo);

const base: Anamnese = {
  nome: 'Teste',
  sexo: 'M',
  peso: 80,
  altura: 178,
  nascimento: '1990-01-01',
  parq: [false, false, false, false, false, false, false],
  inicio: '2027-01-04',
  semanas: 8,
  experiencia: 'mais24',
  objetivo: 'hipertrofia',
  dias: 5,
  duracao: 75,
  local: 'academia',
};
const ctxDe = (a: Anamnese) => Motor.analisar(structuredClone(a)) as Contexto;

describe('exercícios novos', () => {
  it('estão no banco com nome, padrão, músculos e dica válidos', () => {
    expect(novos.length).toBeGreaterThanOrEqual(15);
    const nomes = new Set<string>();
    for (const e of novos) {
      expect(Motor.EXI[e.id]).toBe(e);
      expect(Motor.PADROES[e.p as keyof typeof Motor.PADROES], e.id).toBeTruthy();
      for (const m of [...e.m, ...e.s]) expect(Object.keys(Motor.MUSCULOS), e.id).toContain(m);
      expect(e.d.length, e.id).toBeGreaterThan(20);
      expect(nomes.has(e.n), e.id).toBe(false);
      nomes.add(e.n);
    }
    for (const n of ['Cadeira adutora', 'Encolhimento com halteres', 'Rosca Scott', 'Elevação de pernas deitado'])
      expect([...nomes]).toContain(n);
  });

  it('com semExerciciosExtras (motor original) nenhum é permitido', () => {
    const ctx = ctxDe({ ...base, semExerciciosExtras: true });
    for (const e of novos) expect(Motor.permitido(e, ctx, true), e.id).toBe(false);
  });

  it('respeitam a dor: com dor forte, nada que carregue a região acima de 1', () => {
    for (const r of ['joelho', 'ombro', 'lombar', 'quadril', 'punho', 'tornozelo', 'cervical'] as RegiaoDor[]) {
      const ctx = ctxDe({ ...base, dores: { [r]: { on: true, int: 8 } } });
      for (const e of novos)
        if (Motor.cargaEm(e, r) > 1) expect(Motor.permitido(e, ctx, true), `${r} ${e.id}`).toBe(false);
    }
  });

  it('os de joelho, ombro e lombar saem com qualquer dor na região (bloqueio fixo)', () => {
    const casos: [string, string][] = [
      ['joelho', 'pistol'],
      ['ombro', 'paralelas'],
      ['ombro', 'barra_lastro'],
      ['lombar', 'terra_sumo'],
      ['lombar', 'elev_pernas'],
    ];
    for (const [r, id] of casos) {
      const ctx = ctxDe({ ...base, dores: { [r]: { on: true, int: 2 } } });
      expect(Motor.permitido(Motor.EXI[id], ctx, true), `${r} ${id}`).toBe(false);
    }
  });

  it('avançados não aparecem para iniciantes', () => {
    const ctx = ctxDe({ ...base, experiencia: 'nunca' });
    for (const e of novos.filter((x) => x.lv === 3)) expect(Motor.permitido(e, ctx, false), e.id).toBe(false);
  });

  it('gestante a partir de 20 semanas não recebe elevação de pernas nem terra sumô', () => {
    const ctx = ctxDe({
      ...base,
      sexo: 'F',
      estado: 'gestante',
      gestSemanas: 24,
      gestTreinava: 'sim',
      gestLiberada: true,
      experiencia: '6a24',
    });
    for (const id of ['elev_pernas', 'elev_pernas_barra', 'terra_sumo'])
      expect(Motor.permitido(Motor.EXI[id], ctx, true), id).toBe(false);
  });

  it('entram nas trocas seguras e nas fichas geradas', () => {
    const ctx = ctxDe(base);
    expect(Motor.substitutos('rosca_halter', ctx, 10)).toContain('rosca_scott');
    let usados = 0;
    for (const dias of [3, 4, 5])
      for (const objetivo of ['hipertrofia', 'forca'] as const) {
        const { plano } = Motor.gerar({ ...structuredClone(base), dias, objetivo });
        const ids = plano.sessoes.flatMap((s) => (s.blocos || []).flatMap((b) => b.itens.map((i) => i.id)));
        usados += ids.filter((id) => (Motor.EXI[id] as Ex | undefined)?.novo).length;
      }
    expect(usados).toBeGreaterThan(0);
  });
});
