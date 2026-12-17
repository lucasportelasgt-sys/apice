// Etapa 5.2: na reavaliação (exerciciosAnteriores), os principais ficam e os acessórios trocam.
import { describe, expect, it } from 'vitest';
import * as Motor from '../src/engine.js';
import type { Anamnese, Contexto, Plano } from '../src/engine.js';

const semHora = (p: Plano) => JSON.parse(JSON.stringify({ ...p, geradoEm: '' }));
const itens = (p: Plano) => p.sessoes.flatMap((s) => (s.blocos || []).flatMap((b) => b.itens));
const principais = (p: Plano) =>
  p.sessoes.map((s) =>
    (s.blocos || []).flatMap((b) => b.itens.filter((it) => it.papel === 'P').map((it) => it.id)),
  );

const base: Anamnese = {
  nome: 'Teste',
  sexo: 'M',
  peso: 80,
  altura: 178,
  nascimento: '1992-01-01',
  parq: [false, false, false, false, false, false, false],
  inicio: '2027-01-04',
  semanas: 8,
};

const casos: Anamnese[] = [];
for (const experiencia of ['nunca', '6a24', 'mais24'] as const)
  for (const objetivo of ['hipertrofia', 'forca', 'emagrecimento', 'funcional', 'saude'] as const)
    for (const dias of [2, 3, 4, 5])
      for (const duracao of [45, 60, 90])
        for (const local of ['academia', 'casa'] as const)
          for (const dor of [null, 'joelho', 'lombar', 'ombro'] as const)
            casos.push({
              ...base,
              experiencia,
              objetivo,
              dias,
              duracao,
              local,
              ...(local === 'casa' ? { equip: ['halter', 'elastico'] } : {}),
              dores: dor ? { [dor]: { sev: 2 } } : {},
            });
casos.push(
  { ...base, sexo: 'F', estado: 'gestante', gestSemanas: 20, gestTreinava: 'sim', gestLiberada: true, objetivo: 'saude', dias: 3, duracao: 45, local: 'academia' },
  { ...base, nascimento: '1950-01-01', objetivo: 'autonomia', dias: 3, duracao: 60, local: 'academia' },
  { ...base, objetivo: 'hipertrofia', estrutura: 'repetir', dias: 4, duracao: 60, local: 'academia', experiencia: '6a24' },
);

describe('reavaliação: exerciciosAnteriores', () => {
  it('sem a lista, ou com a lista vazia, a ficha sai igual', () => {
    for (const a of casos.slice(0, 60)) {
      const hoje = semHora(Motor.gerar(structuredClone(a)).plano);
      expect(semHora(Motor.gerar({ ...structuredClone(a), exerciciosAnteriores: [] }).plano)).toEqual(hoje);
    }
  });

  it('principais iguais, acessório troca quando há opção e tudo continua permitido', () => {
    let comAcessorio = 0;
    let comTroca = 0;
    for (const a of casos) {
      const caso = JSON.stringify(a);
      const antes = Motor.gerar(structuredClone(a)).plano;
      const ids = itens(antes).map((it) => it.id);
      const { plano, ctx } = Motor.gerar({ ...structuredClone(a), exerciciosAnteriores: ids }) as {
        plano: Plano;
        ctx: Contexto;
      };
      // Principais: os mesmos, na mesma sessão e na mesma ordem
      expect(principais(plano), caso).toEqual(principais(antes));
      // Segurança: todo item passa por permitido() (o motor aceita a forma relaxada como último recurso)
      for (const it of itens(plano)) {
        const e = Motor.EXI[it.id];
        if (e) expect(Motor.permitido(e, ctx, true), `${caso} ${it.id}`).toBe(true);
      }
      // Nenhum exercício repetido na mesma sessão
      for (const s of plano.sessoes) {
        const n = (s.blocos || []).flatMap((b) => b.itens.map((it) => it.id));
        expect(new Set(n).size, caso).toBe(n.length);
      }
      // Acessórios: pelo menos um muda quando existe outra opção segura do mesmo padrão
      const anteriores = new Set(ids);
      const acessoriosAntes = itens(antes).filter((it) => it.papel === 'A');
      if (!acessoriosAntes.length) continue;
      comAcessorio++;
      const haOpcao = acessoriosAntes.some((it) =>
        Motor.EX.some((e) => e.p === it.p && !anteriores.has(e.id) && Motor.permitido(e, ctx)),
      );
      const trocados = itens(plano).filter((it) => it.papel === 'A' && !anteriores.has(it.id));
      if (haOpcao) expect(trocados.length, caso).toBeGreaterThan(0);
      if (trocados.length) comTroca++;
    }
    expect(comAcessorio).toBeGreaterThan(500);
    expect(comTroca).toBe(comAcessorio);
  }, 30_000); // gera centenas de fichas: passa dos 5 s padrão em máquina ocupada

  it('ids desconhecidos ou repetidos na lista não quebram nada', () => {
    const a = { ...base, objetivo: 'hipertrofia', experiencia: '6a24', dias: 4, duracao: 60, local: 'academia' } as Anamnese;
    const antes = Motor.gerar(structuredClone(a)).plano;
    const ids = itens(antes).map((it) => it.id);
    const depois = Motor.gerar({ ...structuredClone(a), exerciciosAnteriores: [...ids, ...ids, 'nao_existe'] }).plano;
    expect(principais(depois)).toEqual(principais(antes));
  });
});
