import { describe, expect, it } from 'vitest';
import type { RelatorioMensal } from '@apice/core';
import {
  diferenca,
  montarPdfRelatorio,
  ritmoTexto,
  textoRelatorio,
} from '../src/exportar/relatorio';
import { mesSugerido } from '../src/componentes/RelatorioDoAluno';

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';

const rel: RelatorioMensal = {
  mes: '2027-01',
  titulo: 'janeiro de 2027',
  contadoAte: '2027-01-31',
  frequencia: {
    previstos: 16,
    feitos: 12,
    pct: 75,
    diasTreinados: 12,
    forca: 9,
    corrida: 3,
    mobilidade: 2,
  },
  medidas: {
    data: '2027-01-20',
    dataAntes: '2026-12-01',
    itens: [
      { nome: 'Peso', unidade: 'kg', antes: 70, depois: 68.5, sentido: 0 },
      { nome: 'Cintura', unidade: 'cm', antes: 82, depois: 80, sentido: 1 },
    ],
  },
  cargas: [
    {
      nome: 'Agachamento',
      inicio: 40,
      fim: 45,
      pontos: [
        { x: '2027-01-04', y: 40 },
        { x: '2027-01-11', y: 42.5 },
        { x: '2027-01-18', y: 45 },
      ],
    },
  ],
  corrida: { treinos: 3, km: 15, tempo: 5400, ritmo: 360 },
  pse: { media: 7.5, registros: 10, maximo: 9 },
  dores: [{ regiao: 'joelho', vezes: 2, maior: 6 }],
  comentarios: [{ data: '2027-01-11', texto: 'Boa subida de carga!' }],
  proximos: ['Subir 2 kg no agachamento.', 'Reavaliar em fevereiro.'],
};

describe('relatório mensal em PDF', () => {
  it('tem todas as seções, o gráfico de carga, o logo e a assinatura', () => {
    const pdf = montarPdfRelatorio(rel, {
      aluno: 'Bruna Teste',
      marca: 'Marca Teste',
      assinatura: 'Paulo Teste · CREF 000000-G/SP',
      logo: { dataUrl: PNG, w: 1, h: 1 },
    }).output();
    for (const t of [
      'Relat',
      'Bruna Teste',
      'Janeiro de 2027',
      'Medidas e testes',
      'Cargas dos exerc',
      'Agachamento',
      'Corrida',
      '15 km',
      'ritmo m',
      '6:00/km',
      'Esfor',
      'Dor em joelho',
      'Boa subida de carga!',
      'Subir 2 kg no agachamento.',
      'CREF 000000-G/SP',
      '/Subtype /Image',
    ])
      expect(pdf, t).toContain(t);
    expect(pdf).toContain('75%');
    expect(pdf).toContain('12 de 16');
  });

  it('mês vazio também gera, com os avisos', () => {
    const vazio: RelatorioMensal = {
      ...rel,
      frequencia: {
        previstos: 0,
        feitos: 0,
        pct: null,
        diasTreinados: 0,
        forca: 0,
        corrida: 0,
        mobilidade: 0,
      },
      medidas: null,
      cargas: [],
      corrida: null,
      pse: null,
      dores: [],
      comentarios: [],
      proximos: [],
    };
    const pdf = montarPdfRelatorio(vazio, { aluno: 'X', marca: 'M' }).output();
    expect(pdf).toContain('Sem avalia');
    expect(pdf).toContain('Nenhuma carga registrada');
    expect(pdf).toContain('Nenhuma dor registrada.');
    expect(pdf).not.toContain('/Subtype /Image');
  });

  it('diferenças, ritmo e texto do WhatsApp', () => {
    expect(diferenca({ antes: 70, depois: 68.5, unidade: 'kg' })).toBe('-1,5 kg');
    expect(diferenca({ antes: 10, depois: 14, unidade: 'reps' })).toBe('+4 reps');
    expect(diferenca({ antes: 5, depois: 5, unidade: 'kg' })).toBe('igual');
    expect(diferenca({ antes: null, depois: 5, unidade: 'kg' })).toBe('');
    expect(ritmoTexto(360)).toBe('6:00/km');
    const t = textoRelatorio(rel, { aluno: 'Bruna Teste', marca: 'Marca', assinatura: 'Paulo' });
    expect(t).toContain('Olá, Bruna!');
    expect(t).toContain('Frequência: 75% (12 de 16 treinos)');
    expect(t).toContain('Agachamento (40 -> 45 kg)');
    expect(t).toContain('peso -1,5 kg, cintura -2 cm');
    expect(t).toContain('- Reavaliar em fevereiro.');
    expect(t.endsWith('_Paulo_')).toBe(true);
  });

  it('mês sugerido: o anterior nos 10 primeiros dias, senão o atual', () => {
    expect(mesSugerido('2027-01-05')).toBe('2026-12');
    expect(mesSugerido('2027-01-20')).toBe('2027-01');
  });
});
