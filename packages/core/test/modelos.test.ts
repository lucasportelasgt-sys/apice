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

  it('biset, técnicas e cadência do modelo não passam para quem não pode', () => {
    const base = {
      ...formDeExemplo('ex1', '2027-01-04'),
      objetivo: 'hipertrofia' as const,
      experiencia: 'mais24' as const,
      dias: 4,
    };
    const lista = (p: typeof academia.plano) =>
      p.sessoes.flatMap((s) => s.blocos.flatMap((b) => b.itens));
    const tec = gerar({ ...base, metodo: 'tradicional', cadencia: 'sim' }).plano;
    const bi = gerar({ ...base, metodo: 'biset' }).plano;
    expect(lista(tec).some((it) => it.tecnica)).toBe(true);
    expect(lista(bi).some((it) => it.par)).toBe(true);
    const alvos = [
      { ...base, condicoes: { hipertensao: true } },
      { ...base, nascimento: '1950-01-01' },
      { ...base, sexo: 'F' as const, estado: 'gestante' as const, gestLiberada: true },
    ];
    alvos.forEach((a, i) => {
      const alvo = gerar({ ...a, cadencia: 'nao' });
      for (const pl of [tec, bi]) {
        const r = aplicarModelo(alvo.plano, { nome: 'M', plano: planoDoModelo(pl) }, alvo.ctx);
        for (const it of lista(r.plano)) {
          expect(it.tecnica, `${i} ${it.id}`).toBeUndefined();
          expect(it.cadencia, `${i} ${it.id}`).toBeUndefined();
          if (i > 0) expect(it.par, `${i} ${it.id}`).toBeUndefined();
          if (i > 0) expect(it.pausa, `${i} ${it.id}`).not.toBe(15);
        }
      }
    });
  });
});
