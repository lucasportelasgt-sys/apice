import { describe, expect, it } from 'vitest';
import { gerar } from '@apice/motor';
import { formDeExemplo } from '../src/anamnese';
import { faltasRecentes, ordenarAlertas } from '../src/painel';

const plano = gerar(formDeExemplo('ex1', '2027-01-04')).plano; // segunda-feira, 4x/semana

describe('faltas recentes', () => {
  it('conta os treinos previstos sem registro nos últimos 7 dias, até ontem', () => {
    // De 04/01 a 10/01 estão previstos 4 treinos (veja acompanhamento.test.ts)
    const f = faltasRecentes(plano, [{ data: '2027-01-04', tipo: 'forca' }], '2027-01-11')!;
    expect(f).toEqual({ faltas: 3, previstos: 4, ultimo: '2027-01-04' });
  });

  it('o dia de hoje ainda não conta como falta', () => {
    expect(faltasRecentes(plano, [], '2027-01-04')).toBeNull();
  });

  it('sem faltas ou fora do ciclo: null', () => {
    const regs = ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08'].map(
      (data) => ({ data, tipo: 'forca' as const }),
    );
    expect(faltasRecentes(plano, regs, '2027-01-11')).toBeNull();
    expect(faltasRecentes(plano, [], '2026-12-20')).toBeNull();
    expect(faltasRecentes(plano, [], '2027-04-01')).toBeNull();
  });

  it('sem nenhum registro: último é null', () => {
    expect(faltasRecentes(plano, [], '2027-01-11')?.ultimo).toBeNull();
  });
});

describe('ordem dos alertas', () => {
  it('dor forte primeiro, depois os mais novos', () => {
    const l = ordenarAlertas([
      { id: 'velho', destaque: false, criado_em: '2027-01-01T10:00:00Z' },
      { id: 'novo', destaque: false, criado_em: '2027-01-03T10:00:00Z' },
      { id: 'forte', destaque: true, criado_em: '2027-01-02T10:00:00Z' },
    ]);
    expect(l.map((a) => a.id)).toEqual(['forte', 'novo', 'velho']);
  });
});
