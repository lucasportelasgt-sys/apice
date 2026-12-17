// Ápice: cadência controlada ("Desça em 3 s").
import { describe, expect, it } from 'vitest';
import * as Motor from '../src/engine.js';
import type { Anamnese, Item, Plano, TreinoDoDia } from '../src/engine.js';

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
  dias: 3,
  duracao: 60,
  local: 'academia',
};
const gerar = (extra: Partial<Anamnese>) => Motor.gerar(structuredClone({ ...base, ...extra })).plano;
const itens = (p: Plano): Item[] => p.sessoes.flatMap((s) => (s.blocos || []).flatMap((b) => b.itens));
const comCadencia = (p: Plano) => itens(p).filter((it) => it.cadencia);
const semCadencia = (p: Plano) => JSON.stringify(p.sessoes.map((s) => s.blocos?.map((b) => b.itens.map((it) => ({ ...it, cadencia: undefined })))));
/** Primeiro dia com musculação de cada semana. */
const diasDeForca = (p: Plano): TreinoDoDia[] => {
  const out: TreinoDoDia[] = [];
  for (let w = 0; w < p.semanas; w++)
    for (let d = 0; d < 7; d++) {
      const dt = new Date('2027-01-04T12:00:00');
      dt.setDate(dt.getDate() + w * 7 + d);
      const t = Motor.treinoDoDia(p, dt.toISOString().slice(0, 10));
      if (t?.forca) {
        out.push(t);
        break;
      }
    }
  return out;
};

describe('cadência', () => {
  it('não muda séries, repetições nem a estrutura do treino', () => {
    for (const extra of [{ cadencia: 'sim' as const }, { experiencia: 'nunca' as const }, { dores: { joelho: { on: true, int: 4 } } }])
      expect(semCadencia(gerar(extra))).toBe(semCadencia(gerar({ ...extra, cadencia: 'nao' })));
  });

  it('iniciante: só no 1º bloco, antes do primeiro pico ou deload', () => {
    const p = gerar({ experiencia: 'nunca' });
    expect(comCadencia(p).length).toBeGreaterThan(0);
    for (const t of diasDeForca(p)) {
      const s = p.sessoes[t.forca!.sessao];
      const n = s.blocos.flatMap((b) => b.itens).filter((it) => Motor.cadenciaNoDia(it, t)).length;
      const fase = p.progressao[t.semana - 1].fase;
      if (t.semana > 1 && /pico|deload/i.test(p.progressao.slice(0, t.semana).map((r) => r.fase).join(' '))) expect(n, `semana ${t.semana}`).toBe(0);
      if (t.semana === 1) expect(n, fase).toBeGreaterThan(0);
    }
  });

  it('dor de 1 a 6 na região: o ciclo todo, só nos exercícios que carregam a região', () => {
    const p = gerar({ dores: { joelho: { on: true, int: 4 } } });
    expect(comCadencia(p).length).toBeGreaterThan(0);
    for (const it of itens(p))
      if (it.cadencia) {
        expect(it.cadencia.texto).toBe('Desça em 3 s, sem dor');
        expect(it.cadencia.semanas).toBeUndefined();
        expect(Motor.cargaEm(Motor.EXI[it.id], 'joelho')).toBeGreaterThan(0);
      }
    expect(comCadencia(gerar({ dores: { joelho: { on: true, int: 8 } } })).length).toBe(0);
  });

  it('adaptação anatômica (Bompa): só nas semanas da AA; força máxima vira "desça controlado"', () => {
    const p = gerar({ semanas: 12, periodizacao: 'fases' });
    const aa = (p.fasesForca as { fase: string; de: number; ate: number }[]).find((b) => b.fase === 'aa')!;
    for (const it of comCadencia(p)) for (const w of it.cadencia!.semanas!) expect(w >= aa.de && w <= aa.ate).toBe(true);
    const sim = gerar({ semanas: 12, periodizacao: 'fases', cadencia: 'sim' });
    let viuFm = false;
    for (const t of diasDeForca(sim)) {
      const its = sim.sessoes[t.forca!.sessao].blocos.flatMap((b) => b.itens);
      for (const it of its) {
        const c = Motor.cadenciaNoDia(it, t);
        if (t.faseForca?.fase === 'fm' && c) {
          viuFm = true;
          expect(c).toBe('Desça controlado');
        }
      }
    }
    expect(viuFm).toBe(true);
  });

  it('nunca em potência, equilíbrio, isometria, core por tempo, carregar e na técnica da última série', () => {
    for (const extra of [{ cadencia: 'sim' as const, objetivo: 'funcional' as const }, { cadencia: 'sim' as const, tecnicas: 'sim' as const, dias: 4 }, { cadencia: 'sim' as const, nascimento: '1950-01-01' }])
      for (const it of comCadencia(gerar(extra))) {
        const e = Motor.EXI[it.id];
        expect(e.u).not.toBe('s');
        expect(['potencia', 'equilibrio', 'isometria', 'carregar']).not.toContain(e.p);
      }
  });

  it('automático sem motivo: nada; "não" desliga; semExerciciosExtras sai igual ao original', () => {
    expect(comCadencia(gerar({})).length).toBe(0);
    expect(comCadencia(gerar({ experiencia: 'nunca', cadencia: 'nao' })).length).toBe(0);
    expect(comCadencia(gerar({ cadencia: 'sim', semExerciciosExtras: true })).length).toBe(0);
  });

  it('técnica e cadência no mesmo exercício nunca valem na mesma semana', () => {
    const p = gerar({ cadencia: 'sim', dias: 4 });
    const t = itens(p).filter((it) => it.tecnica);
    expect(t.length).toBeGreaterThan(0);
    for (const it of t)
      for (const w of it.cadencia?.semanas ?? []) expect(p.tecnicas!.semanas).not.toContain(w);
  });

  it('fase de potência: os principais ficam sem cadência', () => {
    const p = gerar({ objetivo: 'forca', semanas: 12, periodizacao: 'fases', cadencia: 'sim' });
    const dias = diasDeForca(p).filter((t) => t.faseForca?.fase === 'pot');
    expect(dias.length).toBeGreaterThan(0);
    for (const t of dias)
      for (const it of itens(p))
        if (it.papel === 'P') expect(Motor.cadenciaNoDia(it, t), it.id).toBeNull();
  });

  it('biset: par desfeito devolve a pausa normal; troca no mesmo grupo mantém o par', () => {
    const a = { ...base, metodo: 'biset' } as Anamnese;
    const { plano: p, ctx } = Motor.gerar(a);
    const bloco = p.sessoes.flatMap((s) => s.blocos).find((b) => b.itens.some((it) => it.par === 'A1'))!;
    const k = bloco.itens.findIndex((it) => it.par === 'A1');
    const a1 = bloco.itens[k];
    expect(a1.pausa).toBe(15);
    const alt = Motor.substitutos(a1.id, ctx, 1)[0];
    const novo = Motor.herdarExtras(Motor.montarItem(Motor.EXI[alt], a1.papel, ctx, 1), a1, p, ctx);
    expect(novo.par).toBe('A1');
    expect(novo.pausa).toBe(15);
    bloco.itens.splice(k + 1, 1);
    Motor.soltarPares(bloco.itens);
    expect(a1.par).toBeUndefined();
    expect(a1.pausa).toBeGreaterThanOrEqual(60);
  });
});
