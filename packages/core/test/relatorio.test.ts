import { describe, expect, it } from 'vitest';
import { gerar } from '@apice/motor';
import { formDeExemplo } from '../src/anamnese';
import type { Avaliacao, Comentario, Registro } from '../src/banco';
import { limitesDoMes, mesesRecentes, nomeDoMes, relatorioMensal } from '../src/relatorio';

const plano = gerar(formDeExemplo('ex1', '2027-01-04')).plano; // segunda, 4x/semana, 8 semanas
const ficha = { id: 'f1', inicio: plano.inicio, criada_em: '2027-01-03T00:00:00Z', plano };

function reg(data: string, extra: Partial<Registro> = {}): Registro {
  return {
    id: 'r' + data + (extra.tipo ?? ''),
    ficha_id: 'f1',
    aluno_id: 'a',
    data,
    tipo: 'forca',
    letra: 'A',
    itens: [],
    pse: null,
    nota: null,
    km: null,
    tempo: null,
    dor: null,
    origem: 'aluno',
    criado_em: data,
    atualizado_em: data,
    ...extra,
  };
}

function av(data: string, peso: number, cintura: number, flexoes: number): Avaliacao {
  return {
    id: data,
    aluno_id: 'a',
    data,
    peso,
    cintura,
    pa_s: null,
    pa_d: null,
    fc_rep: null,
    testes: { flexoes },
    rm: {},
    criado_em: data,
  };
}

describe('meses', () => {
  it('nome, limites e meses recentes', () => {
    expect(nomeDoMes('2027-03')).toBe('março de 2027');
    expect(limitesDoMes('2028-02')).toEqual({ inicio: '2028-02-01', fim: '2028-02-29' });
    expect(mesesRecentes('2027-02-10', 3)).toEqual(['2027-02', '2027-01', '2026-12']);
  });
});

describe('relatório mensal', () => {
  const registros = [
    reg('2027-01-04', {
      pse: 7,
      itens: [{ id: 'agacho', nome: 'Agachamento (livre)', series: [{ kg: 40 }] }],
    }),
    reg('2027-01-11', {
      pse: 8,
      itens: [{ id: 'agacho', nome: 'Agachamento (livre)', series: [{ kg: 45 }] }],
    }),
    reg('2027-01-12', {
      tipo: 'corrida',
      letra: null,
      km: 5,
      tempo: 1800,
      pse: 9,
      dor: [{ regiao: 'joelho', intensidade: 6 }],
    }),
    reg('2027-01-13', { tipo: 'mob', letra: null }),
    reg('2026-12-30'), // outro mês
  ];
  const comentarios: Comentario[] = [
    {
      id: 'c1',
      registro_id: 'r2027-01-11',
      autor_id: 'i',
      texto: 'Boa subida de carga!',
      criado_em: '2027-01-11',
      lido_em: null,
    },
  ];
  const r = relatorioMensal({
    mes: '2027-01',
    hoje: '2027-02-05',
    fichas: [ficha],
    registros,
    avaliacoes: [av('2026-12-01', 70, 82, 10), av('2027-01-20', 68, 80, 14)],
    comentarios,
    nomeDe: (i) => String(i.nome ?? i.id),
  });

  it('frequência do mês (mobilidade não conta como treino previsto)', () => {
    expect(r.titulo).toBe('janeiro de 2027');
    expect(r.contadoAte).toBe('2027-01-31');
    expect(r.frequencia.previstos).toBeGreaterThan(10);
    expect(r.frequencia.feitos).toBe(3);
    expect(r.frequencia).toMatchObject({ diasTreinados: 4, forca: 2, corrida: 1, mobilidade: 1 });
  });

  it('medidas comparadas com a avaliação anterior', () => {
    expect(r.medidas?.data).toBe('2027-01-20');
    expect(r.medidas?.dataAntes).toBe('2026-12-01');
    expect(r.medidas?.itens).toEqual([
      { nome: 'Peso', unidade: 'kg', antes: 70, depois: 68, sentido: 0 },
      { nome: 'Cintura', unidade: 'cm', antes: 82, depois: 80, sentido: 1 },
      { nome: 'Flexões', unidade: 'reps', antes: 10, depois: 14, sentido: 1 },
    ]);
  });

  it('cargas, corrida, esforço, dores e comentários', () => {
    expect(r.cargas).toEqual([
      {
        nome: 'Agachamento',
        inicio: 40,
        fim: 45,
        pontos: [
          { x: '2027-01-04', y: 40 },
          { x: '2027-01-11', y: 45 },
        ],
      },
    ]);
    expect(r.corrida).toEqual({ treinos: 1, km: 5, tempo: 1800, ritmo: 360 });
    expect(r.pse).toEqual({ media: 8, registros: 3, maximo: 9 });
    expect(r.dores).toEqual([{ regiao: 'joelho', vezes: 1, maior: 6 }]);
    expect(r.comentarios).toEqual([{ data: '2027-01-11', texto: 'Boa subida de carga!' }]);
  });

  it('próximos passos sugeridos', () => {
    expect(r.proximos.join(' ')).toMatch(/Frequência de \d+%/);
    expect(r.proximos.join(' ')).toContain('Dor em joelho');
    expect(r.proximos.join(' ')).toContain('As cargas subiram');
    expect(r.proximos.join(' ')).toContain('O ciclo termina em 28/02/2027');
  });

  it('mês em andamento conta só até ontem; mês sem nada fica vazio', () => {
    const atual = relatorioMensal({
      mes: '2027-01',
      hoje: '2027-01-06',
      fichas: [ficha],
      registros,
      avaliacoes: [],
      nomeDe: () => 'x',
    });
    expect(atual.contadoAte).toBe('2027-01-05');
    expect(atual.frequencia.previstos).toBe(2);
    expect(atual.medidas).toBeNull();
    const vazio = relatorioMensal({
      mes: '2026-06',
      hoje: '2027-01-06',
      fichas: [ficha],
      registros: [],
      avaliacoes: [],
      nomeDe: () => 'x',
    });
    expect(vazio.frequencia).toMatchObject({ previstos: 0, feitos: 0, pct: null });
    expect(vazio.cargas).toEqual([]);
    expect(vazio.corrida).toBeNull();
    expect(vazio.pse).toBeNull();
  });

  it('ficha nova substitui a anterior a partir do início dela', () => {
    const nova = { ...ficha, id: 'f2', inicio: '2027-01-18', criada_em: '2027-01-17T00:00:00Z' };
    const r2 = relatorioMensal({
      mes: '2027-01',
      hoje: '2027-02-05',
      fichas: [ficha, nova],
      registros: [],
      avaliacoes: [],
      nomeDe: () => 'x',
    });
    // f1 conta de 04 a 17/01 e f2 de 18 a 31/01: o mesmo total de uma ficha só, sem contar duas vezes
    expect(r2.frequencia.previstos).toBe(r.frequencia.previstos);
  });
});
