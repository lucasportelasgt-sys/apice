import { describe, expect, it } from 'vitest';
import { gerar } from '@apice/motor';
import {
  adesao,
  fimDoCiclo,
  maiorCarga,
  seriesDeCarga,
  situacaoPagamento,
  ultimaVez,
} from '../src/acompanhamento';
import { formDeExemplo } from '../src/anamnese';

const plano = gerar(formDeExemplo('ex1', '2027-01-04')).plano; // segunda-feira, 4x/semana, 8 semanas

describe('adesão', () => {
  it('fim do ciclo', () => expect(fimDoCiclo(plano)).toBe('2027-02-28'));

  it('sem registros: 0 %, e conta só os dias previstos até a data', () => {
    const a = adesao(plano, [], '2027-01-10')!;
    expect(a.previstos).toBe(4);
    expect(a).toMatchObject({ feitos: 0, pct: 0 });
  });

  it('registros de mobilidade não contam; dois no mesmo dia contam até o previsto', () => {
    const regs = [
      { data: '2027-01-04', tipo: 'forca' as const },
      { data: '2027-01-04', tipo: 'corrida' as const },
      { data: '2027-01-05', tipo: 'mob' as const },
    ];
    const a = adesao(plano, regs, '2027-01-10')!;
    expect(a.feitos).toBe(1);
    expect(a.pct).toBe(25);
  });
});

describe('situação do pagamento', () => {
  const fin = { tipo: 'pagante' as const, valor: 150, dia_vencimento: 10 };
  it('só pagante tem situação', () => {
    expect(situacaoPagamento({ tipo: 'cortesia' }, [], '2027-01-05')).toBeNull();
    expect(situacaoPagamento({}, [], '2027-01-05')).toBeNull();
  });
  it('em dia, vence logo, vence hoje, atrasado e pago', () => {
    expect(situacaoPagamento(fin, [], '2027-01-02')?.classe).toBe('em_dia');
    expect(situacaoPagamento(fin, [], '2027-01-08')?.classe).toBe('vence_logo');
    expect(situacaoPagamento(fin, [], '2027-01-10')?.texto).toBe('Vence hoje');
    expect(situacaoPagamento(fin, [], '2027-01-11')).toMatchObject({
      classe: 'atrasado',
      texto: 'Atrasado (venceu dia 10)',
    });
    expect(situacaoPagamento(fin, [{ referencia: '2027-01' }], '2027-01-20')?.texto).toBe(
      'Pago em 01/2027',
    );
  });
});

describe('cargas', () => {
  it('maior carga nos dois formatos', () => {
    expect(maiorCarga({ id: 'x', series: [{ kg: 20 }, { kg: 22.5 }, { kg: null }] })).toBe(22.5);
    expect(maiorCarga({ id: 'x', kg: '30,5' })).toBe(30.5);
    expect(maiorCarga({ id: 'x' })).toBeNull();
  });
  it('séries por exercício, uma por dia (a maior), em ordem de data', () => {
    const s = seriesDeCarga(
      [
        { data: '2027-01-08', itens: [{ id: 'sup', series: [{ kg: 42 }] }] },
        { data: '2027-01-04', itens: [{ id: 'sup', series: [{ kg: 40 }, { kg: 41 }] }] },
      ],
      () => 'Supino (barra)',
    );
    expect(s).toEqual({
      Supino: [
        { x: '2027-01-04', y: 41 },
        { x: '2027-01-08', y: 42 },
      ],
    });
  });
});

describe('última vez do exercício', () => {
  const regs = [
    {
      data: '2027-01-04',
      tipo: 'forca' as const,
      itens: [{ id: 'sup', kg: 40, reps: '10, 9, 8', rir: 2 }],
    },
    {
      data: '2027-01-08',
      tipo: 'forca' as const,
      itens: [
        {
          id: 'sup',
          series: [
            { kg: 42, reps: 10, rir: 3 },
            { kg: 42, reps: 9, rir: 2 },
          ],
        },
      ],
    },
    { data: '2027-01-09', tipo: 'corrida' as const, itens: [] },
  ];
  it('pega o registro mais recente, no formato novo (séries)', () => {
    expect(ultimaVez(regs, 'sup')).toEqual({ data: '2027-01-08', kg: 42, reps: '10, 9', rir: 2 });
  });
  it('antes de uma data, e no formato importado', () => {
    expect(ultimaVez(regs, 'sup', '2027-01-08')).toEqual({
      data: '2027-01-04',
      kg: 40,
      reps: '10, 9, 8',
      rir: 2,
    });
  });
  it('exercício nunca registrado', () => expect(ultimaVez(regs, 'agacha')).toBeNull());
});
