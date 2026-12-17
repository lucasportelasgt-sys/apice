import { describe, expect, it } from 'vitest';
import { gerar, type Item, type TreinoDoDia } from '@apice/motor';
import { formDeExemplo } from '../src/anamnese';
import {
  dataNoCiclo,
  descansoDoPar,
  parNoBloco,
  diasComTreino,
  exerciciosDoDia,
  passosDaCorrida,
  segundaDaSemana,
  semanaDoCiclo,
  seriesDaSemana,
  textoPausa,
} from '../src/treino-aluno';

const plano = gerar({ ...formDeExemplo('ex1', '2027-01-04'), semExerciciosExtras: true }).plano; // começa numa segunda

const item = (series: number, papel = 'A') => ({ series, papel, reps: '10–12' }) as unknown as Item;
const dia = (extra: Partial<TreinoDoDia>) => extra as TreinoDoDia;

describe('semana do aluno', () => {
  it('acha a segunda-feira', () => {
    expect(segundaDaSemana('2027-01-07')).toBe('2027-01-04');
    expect(segundaDaSemana('2027-01-10')).toBe('2027-01-04');
    expect(segundaDaSemana('2027-01-04')).toBe('2027-01-04');
  });
  it('mostra só os dias com treino', () => {
    const dias = diasComTreino(plano, '2027-01-06');
    expect(dias.map((d) => d.curto)).toEqual(['Seg', 'Ter', 'Qui', 'Sex']);
    expect(dias[0].numero).toBe(4);
    expect(dias[0].t.forca?.letra).toBe('A');
  });
  it('não passa do ciclo', () => {
    expect(diasComTreino(plano, '2026-12-30')).toEqual([]);
    expect(dataNoCiclo(plano, '2026-12-01')).toBe('2027-01-04');
    expect(dataNoCiclo(plano, '2030-01-01')).toBe('2027-02-28');
    expect(dataNoCiclo(plano, '2027-01-20')).toBe('2027-01-20');
    expect(semanaDoCiclo(plano, '2027-01-20')).toBe(3);
  });
});

describe('séries da semana', () => {
  it('segue a progressão', () => {
    expect(
      seriesDaSemana(item(4), dia({ prog: { series: 'Base −1 série (mínimo 1)' } as never })),
    ).toBe(3);
    expect(seriesDaSemana(item(1), dia({ prog: { series: 'Base −1 série' } as never }))).toBe(1);
    expect(
      seriesDaSemana(item(3, 'P'), dia({ prog: { series: 'Base +1 no principal' } as never })),
    ).toBe(4);
    expect(
      seriesDaSemana(item(3), dia({ prog: { series: 'Base +1 no principal' } as never })),
    ).toBe(3);
    expect(seriesDaSemana(item(3), dia({ prog: { series: 'Base +1' } as never }), true)).toBe(4);
    expect(seriesDaSemana(item(4), dia({ prog: { series: 'Metade das séries' } as never }))).toBe(
      2,
    );
    expect(seriesDaSemana(item(3), dia({ prog: { series: 'Base' } as never }))).toBe(3);
  });
  it('corta pela metade no deload', () => {
    expect(seriesDaSemana(item(3), dia({ faseForca: { nome: 'Deload' } as never }))).toBe(2);
  });
  it('monta os exercícios do dia com a semana', () => {
    const [seg] = diasComTreino(plano, '2027-01-04');
    const ex = exerciciosDoDia(plano, seg.t);
    expect(ex.length).toBeGreaterThan(3);
    expect(ex[0].item.nome).toBe('Supino reto com barra');
    expect(ex[0].series).toBe(3); // 4 da base, semana 1 tira uma
    expect(ex[0].pausa).toBe(120);
    expect(exerciciosDoDia(plano, null)).toEqual([]);
  });
});

describe('textos', () => {
  it('pausa', () => {
    expect(textoPausa(45)).toBe('45 s');
    expect(textoPausa(90)).toBe('1 min 30 s');
    expect(textoPausa(120)).toBe('2 min');
    expect(textoPausa(0)).toBe('');
  });
  it('corrida em aquecer, principal e desacelerar', () => {
    expect(
      passosDaCorrida([
        'Aquecimento: 2 km em ritmo E (6:44/km)',
        '5 × 1 km em ritmo T (5:10/km), com 1 min de trote entre eles',
        'Volta à calma: 1,5 km em ritmo E',
      ]),
    ).toEqual([
      { titulo: 'Aquecer', texto: '2 km em ritmo E (6:44/km)' },
      {
        titulo: 'Principal',
        texto: '5 × 1 km em ritmo T (5:10/km), com 1 min de trote entre eles',
      },
      { titulo: 'Desacelerar', texto: '1,5 km em ritmo E' },
    ]);
    expect(passosDaCorrida(['6 km em ritmo E (6:44/km)'])).toEqual([
      { titulo: 'Principal', texto: '6 km em ritmo E (6:44/km)' },
    ]);
    expect(passosDaCorrida([])).toEqual([]);
  });
});

describe('biset no treino do aluno', () => {
  it('par só vale com o parceiro ao lado', () => {
    const it = (par?: string) => ({ par }) as unknown as Item;
    expect(parNoBloco([it('A1'), it('A2')], 0)).toBe('A1');
    expect(parNoBloco([it('A1'), it('A2')], 1)).toBe('A2');
    expect(parNoBloco([it('A1'), it()], 0)).toBeNull();
    expect(parNoBloco([it(), it('A2')], 1)).toBeNull();
    expect(descansoDoPar('B1', '15 s')).toBe('sem descanso: vá direto para B2');
    expect(descansoDoPar('B2', '1 min 30 s')).toBe('descanso 1 min 30 s depois do par');
  });
  it('exerciciosDoDia leva o par', () => {
    const bi = gerar({ ...formDeExemplo('ex1', '2027-01-04'), metodo: 'biset' }).plano;
    const seg = diasComTreino(bi, '2027-01-04')[0];
    const ex = exerciciosDoDia(bi, seg.t);
    const k = ex.findIndex((e) => e.par === 'A1');
    expect(k).toBeGreaterThanOrEqual(0);
    expect(ex[k + 1].par).toBe('A2');
    expect(ex[k].pausa).toBe(15);
  });
});

describe('técnicas de intensidade no treino do aluno', () => {
  it('aparecem só nas semanas que valem (nunca na 1ª nem no deload)', () => {
    const pl = gerar({
      ...formDeExemplo('ex1', '2027-01-04'),
      objetivo: 'hipertrofia',
      experiencia: 'mais24',
      tecnicas: 'sim',
    }).plano;
    const semanas = pl.tecnicas?.semanas ?? [];
    expect(semanas.length).toBeGreaterThan(0);
    expect(semanas).not.toContain(1);
    let viu = false;
    for (let w = 1; w <= pl.semanas; w++) {
      const seg = new Date('2027-01-04T12:00:00');
      seg.setDate(seg.getDate() + (w - 1) * 7);
      for (const d of diasComTreino(pl, seg.toISOString().slice(0, 10))) {
        const com = exerciciosDoDia(pl, d.t).filter((e) => e.tecnica);
        if (!semanas.includes(w)) expect(com.length, `semana ${w}`).toBe(0);
        expect(com.length).toBeLessThanOrEqual(1);
        if (com.length) {
          viu = true;
          expect(com[0].tecnica).toMatch(/^Última série/);
          expect(com[0].tecnicaComo).toBeTruthy();
        }
      }
    }
    expect(viu).toBe(true);
  });
});

describe('cadência no treino do aluno', () => {
  it('iniciante: "Desça em 3 s" na 1ª semana, junto da prescrição', () => {
    const pl = gerar({ ...formDeExemplo('ex1', '2027-01-04'), experiencia: 'nunca' }).plano;
    const seg = diasComTreino(pl, '2027-01-04')[0];
    const ex = exerciciosDoDia(pl, seg.t);
    expect(ex.some((e) => e.cadencia === 'Desça em 3 s')).toBe(true);
    const longe = diasComTreino(pl, '2027-02-15')[0];
    expect(exerciciosDoDia(pl, longe.t).every((e) => !e.cadencia)).toBe(true);
  });
});
