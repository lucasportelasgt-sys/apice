// Ápice: técnicas de intensidade (drop-set e rest-pause) na última série.
import { describe, expect, it } from 'vitest';
import * as Motor from '../src/engine.js';
import type { Anamnese, Item, Plano } from '../src/engine.js';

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
  dias: 4,
  duracao: 60,
  local: 'academia',
};
const plano = (extra: Partial<Anamnese>): Plano => Motor.gerar(structuredClone({ ...base, ...extra })).plano;
const itens = (p: Plano): Item[] => p.sessoes.flatMap((s) => (s.blocos || []).flatMap((b) => b.itens));
const comTecnica = (p: Plano) => itens(p).filter((it) => it.tecnica);
const dataDaSemana = (w: number) => {
  const d = new Date('2027-01-04T12:00:00');
  d.setDate(d.getDate() + (w - 1) * 7);
  return d.toISOString().slice(0, 10);
};

describe('técnicas de intensidade', () => {
  it('hipertrofia intermediária (auto): uma por sessão, só acessório em máquina ou cabo, alternando', () => {
    const p = plano({});
    const tipos: string[] = [];
    for (const s of p.sessoes) {
      const t = (s.blocos || []).flatMap((b) => b.itens).filter((it) => it.tecnica);
      expect(t.length, s.letra).toBeLessThanOrEqual(1);
      for (const it of t) {
        const e = Motor.EXI[it.id];
        expect(it.papel).toBe('A');
        expect(it.par).toBeUndefined();
        expect(e.eq.split('|').every((q) => q === 'maquina' || q === 'cabo'), it.id).toBe(true);
        expect(it.tecnica!.texto).toMatch(/^Última série: (drop-set|rest-pause)/);
        tipos.push(it.tecnica!.tipo);
      }
    }
    expect(tipos.length).toBeGreaterThan(1);
    tipos.forEach((t, k) => expect(t).toBe(k % 2 === 0 ? 'drop' : 'restpause'));
    expect(p.tecnicas?.semanas.length).toBeGreaterThan(0);
  });

  it('nunca em peso livre composto, core, equilíbrio, potência ou isometria', () => {
    const proibidos = ['agach_barra', 'terra', 'rdl_barra', 'supino_barra'];
    for (const objetivo of ['hipertrofia', 'forca', 'emagrecimento'] as const)
      for (const local of ['academia', 'casa'] as const)
        for (const it of comTecnica(plano({ objetivo, local, tecnicas: 'sim' }))) {
          expect(proibidos).not.toContain(it.id);
          expect(it.p).not.toMatch(/^core|equilibrio|potencia|isometria/);
        }
  });

  it('só nas semanas de progressão e pico: nunca na 1ª, no deload, na AA nem na potência', () => {
    for (const extra of [{}, { semanas: 12, periodizacao: 'fases' as const }, { objetivo: 'forca' as const, semanas: 12, tecnicas: 'sim' as const }]) {
      const p = plano(extra);
      for (let w = 1; w <= p.semanas; w++) {
        let t = null;
        for (let d = 0; d < 7 && !t?.forca; d++) {
          const dt = new Date(dataDaSemana(w) + 'T12:00:00');
          dt.setDate(dt.getDate() + d);
          t = Motor.treinoDoDia(p, dt.toISOString().slice(0, 10));
        }
        if (!t) continue;
        const vale = Motor.tecnicaNaSemana(t);
        expect(vale, `semana ${w}`).toBe(!!p.tecnicas?.semanas.includes(w));
        if (w === 1 || t.deload) expect(vale, `semana ${w}`).toBe(false);
        if (t.faseForca && ['aa', 'pot', 'del'].includes(String(t.faseForca.fase))) expect(vale).toBe(false);
        if (!t.faseForca && vale) expect(['Progressão', 'Pico']).toContain(t.prog?.fase);
      }
    }
  });

  it('auto: fica de fora em outros objetivos e em iniciantes; "não" desliga; "sim" liga em emagrecimento', () => {
    expect(comTecnica(plano({ objetivo: 'emagrecimento' })).length).toBe(0);
    expect(comTecnica(plano({ experiencia: 'nunca' })).length).toBe(0);
    expect(comTecnica(plano({ tecnicas: 'nao' })).length).toBe(0);
    expect(plano({ tecnicas: 'nao' }).tecnicas).toBeUndefined();
    expect(comTecnica(plano({ objetivo: 'emagrecimento', tecnicas: 'sim' })).length).toBeGreaterThan(0);
  });

  it('exclusões: idoso, adolescente, gestante, hipertenso, liberação pendente, saúde e autonomia', () => {
    const casos: Partial<Anamnese>[] = [
      { nascimento: '1950-01-01' },
      { nascimento: '2011-01-01' },
      { sexo: 'F', estado: 'gestante', gestLiberada: true },
      { condicoes: { hipertensao: true } } as Partial<Anamnese>,
      { parq: [true, false, false, false, false, false, false] },
      { objetivo: 'saude' },
      { objetivo: 'autonomia' },
    ];
    for (const c of casos)
      expect(comTecnica(plano({ tecnicas: 'sim', ...c })).length, JSON.stringify(c)).toBe(0);
  });

  it('dor marcada na região: o exercício que carrega a região não recebe técnica', () => {
    for (const r of ['joelho', 'ombro', 'lombar'] as const) {
      const p = plano({ dores: { [r]: { on: true, int: 3 } } });
      for (const it of comTecnica(p)) expect(Motor.cargaEm(Motor.EXI[it.id], r), `${r} ${it.id}`).toBe(0);
    }
  });

  it('biset e técnica na mesma ficha, mas nunca no mesmo exercício', () => {
    const p = plano({ metodo: 'biset', duracao: 60, dias: 3 });
    for (const it of comTecnica(p)) expect(it.par).toBeUndefined();
  });

  it('com semExerciciosExtras (motor original) não há técnicas', () => {
    const p = plano({ tecnicas: 'sim', semExerciciosExtras: true });
    expect(comTecnica(p).length).toBe(0);
    expect(p.tecnicas).toBeUndefined();
  });
});
