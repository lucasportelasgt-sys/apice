import { describe, expect, it } from 'vitest';
import { gerar, treinoDoDia } from '@apice/motor';
import { formDeExemplo } from '../src/anamnese';
import { ultimaVez } from '../src/acompanhamento';
import {
  itensDoAndamento,
  montarAndamento,
  notaDoTreino,
  registroDoAluno,
  relogio,
  resumoAndamento,
  textoUltimaVez,
  videoParaEmbutir,
} from '../src/treino-sessao';

const plano = gerar({ ...formDeExemplo('ex1', '2027-01-04'), semExerciciosExtras: true }).plano;
const seg1 = treinoDoDia(plano, '2027-01-04'); // treino A, semana 1
const seg2 = treinoDoDia(plano, '2027-01-11'); // treino A, semana 2

const feitoSemana1 = {
  data: '2027-01-04',
  tipo: 'forca' as const,
  itens: [
    {
      id: 'supino_barra',
      nome: 'Supino reto com barra',
      series: [
        { kg: 40, reps: 8 },
        { kg: 40, reps: 8 },
        { kg: 40, reps: 8 },
      ],
      feito: true,
    },
  ],
};

describe('treino em andamento', () => {
  it('monta as séries da semana com a carga do motor', () => {
    const ex = montarAndamento(plano, seg1, []);
    expect(ex[0]).toMatchObject({ id: 'supino_barra', alvo: '6–8', pausa: 120, ultima: null });
    expect(ex[0].series).toHaveLength(3);
    expect(ex[0].series[0]).toEqual({ kg: '62,5', reps: '', feita: false }); // kg do % de 1RM
  });

  it('usa a última vez e a sugestão de carga', () => {
    const ex = montarAndamento(plano, seg2, [feitoSemana1]);
    expect(ex[0].ultima).toMatchObject({ data: '2027-01-04', kg: 40, reps: '8, 8, 8' });
    expect(ex[0].sugestao?.tipo).toBe('sobe'); // bateu o topo da faixa
    expect(Number(ex[0].series[0].kg.replace(',', '.'))).toBeGreaterThan(40);
    expect(textoUltimaVez(ex[0].ultima)).toBe('40 kg × 8, 8, 8');
  });

  it('grava só o que foi feito, nos dois formatos', () => {
    const ex = montarAndamento(plano, seg2, [feitoSemana1]);
    ex[0].series[0] = { kg: '42,5', reps: '8', feita: true };
    ex[0].series[1] = { kg: '42,5', reps: '', feita: true }; // sem reps: usa o início da faixa
    const itens = itensDoAndamento(ex);
    expect(itens).toHaveLength(1);
    expect(itens[0]).toMatchObject({
      id: 'supino_barra',
      kg: 42.5,
      reps: '8, 6',
      feito: true,
      series: [
        { kg: 42.5, reps: 8 },
        { kg: 42.5, reps: 6 },
      ],
    });
    // O instrutor e a próxima "última vez" leem igual
    expect(ultimaVez([{ data: '2027-01-11', tipo: 'forca', itens }], 'supino_barra')).toMatchObject(
      {
        kg: 42.5,
        reps: '8, 6',
      },
    );
    const r = resumoAndamento(ex, [feitoSemana1], '2027-01-11');
    expect(r).toMatchObject({ seriesFeitas: 2, exerciciosFeitos: 1 });
    expect(r.recordes).toEqual(['Supino reto com barra']);
    expect(resumoAndamento(ex, [], '2027-01-11').recordes).toEqual([]); // sem histórico, sem recorde
  });

  it('monta a nota e o registro', () => {
    expect(notaDoTreino('  ', [])).toBeNull();
    expect(
      notaDoTreino('Foi bom', [{ exercicio: 'Supino reto com barra', texto: 'Muito fácil' }]),
    ).toBe('Supino reto com barra: Muito fácil\nFoi bom');
    const r = registroDoAluno({
      id: 'x',
      fichaId: 'f',
      alunoId: 'a',
      data: '2027-01-11',
      tipo: 'forca',
      letra: 'A',
      itens: [],
      pse: 7,
      nota: null,
      tempo: 3000,
      dor: [],
    });
    expect(r).toMatchObject({ ficha_id: 'f', letra: 'A', dor: null, km: null, origem: 'aluno' });
  });

  it('relógio e vídeo', () => {
    expect(relogio(65)).toBe('1:05');
    expect(relogio(3723)).toBe('1:02:03');
    expect(videoParaEmbutir('https://youtu.be/abcDEF123')).toBe(
      'https://www.youtube-nocookie.com/embed/abcDEF123',
    );
    expect(videoParaEmbutir('https://www.youtube.com/watch?v=abcDEF123&t=3')).toContain(
      '/embed/abcDEF123',
    );
    expect(videoParaEmbutir('https://www.youtube.com/results?search_query=x')).toBeNull();
  });
});
