import { describe, expect, it } from 'vitest';
import {
  dataISO,
  deISO,
  formatarData,
  formatarDataLonga,
  formatarDinheiro,
  formatarDuracao,
  formatarKg,
  formatarKm,
  formatarNumero,
  formatarRitmo,
  hojeISO,
  lerData,
  lerNumero,
  somarDias,
} from '../src';

describe('datas pt-BR', () => {
  it('formata e lê dd/mm/aaaa', () => {
    expect(formatarData('2027-01-05')).toBe('05/01/2027');
    expect(lerData('05/01/2027')).toBe('2027-01-05');
    expect(lerData('5/1/2027')).toBe('2027-01-05');
    expect(lerData('31/02/2027')).toBe(null);
    expect(lerData('abc')).toBe(null);
    expect(formatarData('')).toBe('');
  });
  it('hoje usa o relógio do aparelho, não o de Londres', () => {
    // 23h de 4/12 em Brasília ainda é dia 4, mesmo que em UTC já seja dia 5.
    const noite = new Date(2026, 11, 4, 23, 30);
    expect(hojeISO(noite)).toBe('2026-12-04');
    expect(dataISO(deISO('2027-03-01'))).toBe('2027-03-01');
  });
  it('soma dias atravessando mês e ano', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
    expect(somarDias('2027-03-01', -1)).toBe('2027-02-28');
  });
  it('data longa', () => {
    expect(formatarDataLonga('2027-01-05')).toBe('Terça, 5 de janeiro');
  });
});

describe('números pt-BR', () => {
  it('vírgula decimal, kg e km', () => {
    expect(formatarNumero(12.5)).toBe('12,5');
    expect(formatarNumero(1234.5)).toBe('1.234,5');
    expect(formatarKg(42.5)).toBe('42,5 kg');
    expect(formatarKm(5.25)).toBe('5,25 km');
    expect(formatarDinheiro(150)).toBe('R$ 150,00');
  });
  it('lê o que a pessoa digita', () => {
    expect(lerNumero('12,5')).toBe(12.5);
    expect(lerNumero('12.5')).toBe(12.5);
    expect(lerNumero('1.234,5')).toBe(1234.5);
    expect(lerNumero(' 40 ')).toBe(40);
    expect(lerNumero('')).toBe(null);
    expect(lerNumero('abc')).toBe(null);
  });
  it('tempo e ritmo da corrida', () => {
    expect(formatarDuracao(125)).toBe('2:05');
    expect(formatarDuracao(3725)).toBe('1:02:05');
    expect(formatarRitmo(1650, 5)).toBe('5:30/km');
    expect(formatarRitmo(100, 0)).toBe('');
  });
});
