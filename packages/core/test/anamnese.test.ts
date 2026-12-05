import { describe, expect, it } from 'vitest';
import { avaliacaoDoForm, formVazio, num, pressaoEmMmHg } from '../src/anamnese';

describe('anamnese', () => {
  it('num aceita vírgula e recusa texto', () => {
    expect(num('72,5')).toBe(72.5);
    expect(num('')).toBeNull();
    expect(num('abc')).toBeNull();
  });

  it('pressão em cmHg vira mmHg, e mmHg fica como está', () => {
    expect(pressaoEmMmHg('12')).toEqual({ valor: 120, convertido: true });
    expect(pressaoEmMmHg('7,5')).toEqual({ valor: 75, convertido: true });
    expect(pressaoEmMmHg(120)).toEqual({ valor: 120, convertido: false });
    expect(pressaoEmMmHg('')).toEqual({ valor: '', convertido: false });
  });

  it('anamnese em branco não gera avaliação', () => {
    expect(avaliacaoDoForm(formVazio('2027-01-04'))).toBeNull();
  });

  it('avaliação tirada da anamnese, com 1RM estimado e pressão convertida', () => {
    const av = avaliacaoDoForm({
      ...formVazio('2027-01-04'),
      peso: '80,2',
      paS: '12',
      paD: '8',
      testes: { flexoes: '20', prancha: '' },
      rm: { supino: { carga: 60, reps: 8 } },
    });
    expect(av).toMatchObject({ data: '2027-01-04', peso: 80.2, pa_s: 120, pa_d: 80 });
    expect(av!.testes).toEqual({ flexoes: 20 });
    expect(av!.rm.supino).toBeGreaterThan(60);
  });
});
