import { describe, expect, it } from 'vitest';
import { EXI, gerar, permitido } from '@apice/motor';
import { EXEMPLOS_ANAMNESE, formDeExemplo } from '../src/anamnese';
import { aplicarModelo, nomeSugeridoModelo, planoDoModelo } from '../src/modelos';

const academia = gerar(formDeExemplo('ex1', '2027-01-04'));
const modelo = { nome: 'Hipertrofia 4x', plano: planoDoModelo(academia.plano) };
const itens = (p: { sessoes: { blocos: { itens: { id: string; nome: string }[] }[] }[] }) =>
  p.sessoes.flatMap((s) => s.blocos.flatMap((b) => b.itens));

describe('modelos de ficha', () => {
  it('guarda só os treinos, a semana e a rotação, com o nome do aluno de origem', () => {
    const m = modelo.plano;
    expect(m.sessoes.map((s) => s.letra)).toEqual(academia.plano.sessoes.map((s) => s.letra));
    expect(m.semana).toHaveLength(7);
    expect(m.origem).toBe(academia.plano.aluno);
    expect(nomeSugeridoModelo(academia.plano)).toContain(' treinos · ');
    expect(JSON.stringify(m)).not.toContain('"alertas"');
  });

  it('no mesmo aluno, nada é trocado e a regra registra o modelo', () => {
    const r = aplicarModelo(academia.plano, modelo, academia.ctx);
    expect(r.trocas).toEqual([]);
    expect(itens(r.plano)).toEqual(itens(academia.plano));
    expect(r.plano.regras.at(-1)?.texto).toBe(
      'Treinos do modelo "Hipertrofia 4x", conferidos com a anamnese deste aluno.',
    );
    // a ficha original não muda
    expect(academia.plano.regras.at(-1)?.texto).not.toContain('modelo');
  });

  it('em cada exemplo, só ficam exercícios seguros e cada troca aparece na lista', () => {
    let algumaTroca = false;
    for (const ex of EXEMPLOS_ANAMNESE) {
      const alvo = gerar(formDeExemplo(ex.id, '2027-01-04'));
      if (alvo.plano.bloqueado) continue;
      const r = aplicarModelo(alvo.plano, modelo, alvo.ctx);
      const naoPermitidos = itens(modelo.plano).filter(
        (it) => EXI[it.id] && !permitido(EXI[it.id], alvo.ctx),
      );
      expect(r.trocas.length, ex.id).toBe(naoPermitidos.length);
      for (const it of itens(r.plano))
        if (EXI[it.id]) expect(permitido(EXI[it.id], alvo.ctx), `${ex.id}: ${it.nome}`).toBe(true);
      // corrida, alertas e aquecimento continuam os do aluno
      expect(r.plano.alertas).toEqual(alvo.plano.alertas);
      expect(r.plano.corrida).toEqual(alvo.plano.corrida);
      if (r.trocas.length) algumaTroca = true;
    }
    expect(algumaTroca).toBe(true);
  });
});
