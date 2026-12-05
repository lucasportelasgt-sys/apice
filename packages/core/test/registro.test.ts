import { describe, expect, it } from 'vitest';
import { gerar, lerResumoAluno, treinoDoDia } from '@apice/motor';
import { formDeExemplo } from '../src/anamnese';
import {
  itensFeitos,
  itensParaAnotar,
  opcoesRegistro,
  registroDoResumo,
  segundosDe,
  tempoTexto,
  textoRegistro,
  type RegistroLido,
} from '../src/registro';

const plano = gerar(formDeExemplo('ex1', '2027-01-04')).plano; // começa numa segunda

describe('tempo da corrida', () => {
  it('lê min:seg, h:min:seg e só minutos', () => {
    expect(segundosDe('42:30')).toBe(2550);
    expect(segundosDe('1:02:03')).toBe(3723);
    expect(segundosDe('40')).toBe(2400);
    expect(segundosDe('')).toBeNull();
    expect(segundosDe('abc')).toBeNull();
  });
  it('escreve de volta', () => {
    expect(tempoTexto(2550)).toBe('42:30');
    expect(tempoTexto(3723)).toBe('1:02:03');
    expect(tempoTexto(null)).toBe('');
  });
});

describe('opções de registro', () => {
  it('o treino do dia vem primeiro e nenhuma sessão se repete', () => {
    const t = treinoDoDia(plano, '2027-01-04');
    const ops = opcoesRegistro(plano, t);
    expect(t?.forca).toBeTruthy();
    expect(ops[0]).toEqual({
      valor: 'f' + t!.forca!.sessao,
      nome: `Treino ${t!.forca!.letra} (do dia)`,
    });
    const valores = ops.map((o) => o.valor);
    expect(new Set(valores).size).toBe(valores.length);
    for (let i = 0; i < plano.sessoes.length; i++) expect(valores).toContain('f' + i);
  });
  it('anota só os blocos de força (sem aquecimento)', () => {
    const itens = itensParaAnotar(plano, 0);
    expect(itens.length).toBeGreaterThan(0);
    expect(itensParaAnotar(plano, 99)).toEqual([]);
  });
});

describe('itens feitos', () => {
  it('só conta exercício com repetições e converte números', () => {
    expect(
      itensFeitos([
        { id: 'a', nome: 'A', kg: '22,5', reps: '12, 11', rir: '2' },
        { id: 'b', nome: 'B', kg: '30', reps: '', rir: '' },
      ]),
    ).toEqual([{ id: 'a', nome: 'A', kg: 22.5, reps: '12, 11', rir: 2, feito: true }]);
  });
});

describe('colar resumo do aluno', () => {
  it('converte o que o motor leu em registro do banco', () => {
    const s = plano.sessoes[0];
    const it0 = s.blocos.find((b) => b.tipo === 'forca')!.itens[0];
    const texto = [
      `04/01 (seg) · Treino ${s.letra} · PSE 7`,
      `- ${it0.nome}: 20 kg x 12, 11, 10`,
      'Obs: tudo certo',
      '06/01 (qua) · Corrida · 5,2 km em 31:10 · PSE 5',
    ].join('\n');
    const lido = lerResumoAluno(texto, plano) as { regs: RegistroLido[]; avisos: string[] };
    expect(lido.regs).toHaveLength(2);
    const [f, c] = lido.regs.map((r) => registroDoResumo(r, 'fic', 'alu'));
    expect(f).toMatchObject({
      data: '2027-01-04',
      tipo: 'forca',
      letra: s.letra,
      pse: 7,
      nota: 'tudo certo',
      origem: 'aluno',
      itens: [{ id: it0.id, kg: 20, reps: '12, 11, 10', feito: true }],
    });
    expect(c).toMatchObject({ tipo: 'corrida', letra: null, km: 5.2, tempo: 1870, pse: 5 });
    expect(textoRegistro(c)).toBe('Corrida 5,2 km em 31:10 · PSE 5');
  });
});
