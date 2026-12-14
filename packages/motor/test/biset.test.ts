// Ápice: método biset / supersérie (pares A1/A2, descanso só depois do par).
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
const itensForca = (p: Plano): Item[][] =>
  p.sessoes.map((s) => (s.blocos || []).filter((b) => b.tipo === 'forca').flatMap((b) => b.itens));
const pares = (p: Plano) => itensForca(p).flat().filter((it) => it.par);
const series = (p: Plano) => itensForca(p).flat().reduce((t, it) => t + it.series, 0);

const GRUPO: Record<string, string> = {
  emp_h: 'emp', emp_v: 'emp', peito_iso: 'emp', ombro_iso: 'emp', triceps: 'emp',
  pux_h: 'pux', pux_v: 'pux', ombro_post: 'pux', biceps: 'pux', trapezio: 'pux',
};
const grupo = (p: string) => GRUPO[p] || 'inf';

describe('biset', () => {
  it('metodo "biset": forma pares A1/A2 que não competem, com descanso só depois do par', () => {
    const p = plano({ metodo: 'biset' });
    expect(p.metodo).toBe('biset');
    expect(pares(p).length).toBeGreaterThan(0);
    for (const itens of itensForca(p))
      itens.forEach((it, k) => {
        if (!it.par || !String(it.par).endsWith('1')) return;
        const b = itens[k + 1];
        expect(b.par).toBe(String(it.par).slice(0, -1) + '2');
        expect(grupo(b.p)).not.toBe(grupo(it.p));
        expect(it.pausa).toBe(15);
        expect(b.pausa).toBeGreaterThanOrEqual(60);
      });
    expect(p.regras.some((r) => r.texto.startsWith('Biset'))).toBe(true);
    expect(p.parametros.pausa).toContain('depois do par');
  });

  it('cada sessão continua cabendo no tempo', () => {
    for (const duracao of [30, 45, 60]) {
      const p = plano({ metodo: 'biset', duracao });
      for (const s of p.sessoes) expect(s.minutos, `${duracao} ${s.letra}`).toBeLessThanOrEqual(duracao + 2);
    }
  });

  it('o tempo economizado vira volume: biset tem pelo menos as séries da tradicional', () => {
    for (const duracao of [30, 45]) {
      const bi = plano({ metodo: 'biset', duracao });
      const tr = plano({ metodo: 'tradicional', duracao });
      expect(pares(tr).length).toBe(0);
      expect(series(bi), String(duracao)).toBeGreaterThanOrEqual(series(tr));
    }
    expect(series(plano({ metodo: 'biset', duracao: 30 }))).toBeGreaterThan(series(plano({ metodo: 'tradicional', duracao: 30 })));
  });

  it('automático: entra com 45 min ou menos e em casa; fica de fora com 60 min na academia', () => {
    expect(plano({ duracao: 45 }).metodo).toBe('biset');
    expect(pares(plano({ duracao: 45 })).length).toBeGreaterThan(0);
    expect(plano({ local: 'casa', equip: ['halter', 'elastico'] }).metodo).toBe('biset');
    const p60 = plano({});
    expect(p60.metodo).toBe('tradicional');
    expect(pares(p60).length).toBe(0);
  });

  it('força: os principais (P) ficam fora dos pares', () => {
    const p = plano({ metodo: 'biset', objetivo: 'forca' });
    for (const it of itensForca(p).flat()) if (it.papel === 'P') expect(it.par, it.id).toBeUndefined();
  });

  it('nada de biset em quem tem condição especial ou liberação pendente', () => {
    const casos: Partial<Anamnese>[] = [
      { sexo: 'F', estado: 'gestante', gestLiberada: true },
      { nascimento: '1950-01-01' },
      { nascimento: '2011-01-01' },
      { queda12m: true },
      { parq: [true, false, false, false, false, false, false] },
    ];
    for (const c of casos) {
      const p = plano({ metodo: 'biset', duracao: 45, ...c });
      expect(pares(p).length, JSON.stringify(c)).toBe(0);
      expect(p.metodo, JSON.stringify(c)).not.toBe('biset');
    }
  });

  it('com semExerciciosExtras (motor original) não há biset', () => {
    for (const extra of [{ metodo: 'biset' }, { duracao: 45 }, { local: 'casa' as const }]) {
      const p = plano({ ...extra, semExerciciosExtras: true });
      expect(pares(p).length).toBe(0);
      expect(p.metodo).toBe('tradicional');
    }
  });
});
