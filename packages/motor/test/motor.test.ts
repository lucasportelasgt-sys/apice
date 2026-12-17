// Prova que o motor ESM (packages/motor) é o mesmo motor de referencia/motor/engine.js,
// e que os tipos batem com os exemplos.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import * as Motor from '../src/engine.js';
import PTP from '../src/engine.js';
import type { Anamnese, Plano, TreinoDoDia } from '../src/engine.js';
import exemploPlano from './exemplo-plano.json';
import exemploDia from './exemplo-treino-do-dia.json';

// Carrega o motor original como o Node antigo carregava (module.exports), num ambiente separado.
function motorOriginal() {
  const arquivo = path.resolve(__dirname, '../../../referencia/motor/engine.js');
  const modulo: { exports: Record<string, unknown> } = { exports: {} };
  vm.runInNewContext(fs.readFileSync(arquivo, 'utf8'), { module: modulo, globalThis: {} });
  return modulo.exports as unknown as typeof Motor;
}
const Original = motorOriginal();

// Remove a hora em que foi gerado, única coisa que muda entre duas chamadas.
const semHora = (p: Plano) => JSON.parse(JSON.stringify({ ...p, geradoEm: '' }));

const base: Anamnese = {
  nome: 'Teste',
  sexo: 'M',
  peso: 80,
  altura: 178,
  experiencia: '6a24',
  parq: [false, false, false, false, false, false, false],
  inicio: '2027-01-04',
  semanas: 8,
};

const casos: Record<string, Anamnese> = {
  hipertrofia: { ...base, objetivo: 'hipertrofia', dias: 4, duracao: 60, local: 'academia' },
  ab_repetido: {
    ...base,
    objetivo: 'hipertrofia',
    dias: 4,
    duracao: 60,
    local: 'academia',
    estrutura: 'repetir',
  },
  fases_bompa: {
    ...base,
    objetivo: 'forca',
    experiencia: 'mais24',
    dias: 4,
    duracao: 75,
    local: 'academia',
    periodizacao: 'fases',
    semanas: 12,
  },
  corrida_e_musculacao: {
    ...base,
    objetivo: 'condicionamento',
    modalidade: 'ambos',
    dias: 3,
    duracao: 60,
    local: 'academia',
    corridaDias: 3,
    corridaKm: 20,
    provaDist: '5000',
    provaTempo: '28:00',
    mobilidade: true,
  },
  so_corrida: {
    ...base,
    objetivo: 'condicionamento',
    modalidade: 'corrida',
    corridaDias: 4,
    corridaKm: 30,
    provaDist: '10000',
    provaTempo: '55:00',
  },
  dor_joelho: {
    ...base,
    objetivo: 'emagrecimento',
    dias: 3,
    duracao: 45,
    local: 'casa',
    equip: ['halter', 'elastico'],
    dores: { joelho: { on: true, int: 6 } },
  },
  gestante: {
    ...base,
    sexo: 'F',
    estado: 'gestante',
    gestSemanas: 20,
    gestTreinava: 'sim',
    gestLiberada: true,
    objetivo: 'saude',
    dias: 3,
    duracao: 45,
    local: 'academia',
  },
};

describe('motor ESM = motor original', () => {
  for (const [nome, a] of Object.entries(casos)) {
    it(`gerar() igual: ${nome}`, () => {
      const novo = Motor.gerar({ ...structuredClone(a), semExerciciosExtras: true });
      const antigo = Original.gerar(structuredClone(a));
      expect(semHora(novo.plano)).toEqual(semHora(antigo.plano));
      // treino do dia em todas as datas do ciclo e uma antes/depois
      const inicio = new Date('2027-01-03T12:00:00');
      for (let d = 0; d <= novo.plano.semanas * 7 + 1; d++) {
        const iso = new Date(inicio.getTime() + d * 864e5).toISOString().slice(0, 10);
        expect(Motor.treinoDoDia(novo.plano, iso)).toEqual(
          Original.treinoDoDia(antigo.plano, iso),
        );
      }
    });
  }

  it('exporta tudo o que o original exporta', () => {
    // O Ápice só acrescenta o que está nesta lista; tudo o que o original exporta continua igual.
    const SO_DO_APICE = ['proximaFase', 'tecnicaNaSemana', 'TECNICAS', 'cadenciaNoDia', 'ajustarParaAluno', 'herdarExtras', 'soltarPares'];
    expect(
      Object.keys(Motor)
        .filter((k) => k !== 'default' && !SO_DO_APICE.includes(k))
        .sort(),
    ).toEqual(Object.keys(Original).sort());
    expect(PTP.gerar).toBe(Motor.gerar);
  });
});

describe('mais exercícios quando o tempo permite (Ápice)', () => {
  const contar = (p: Plano) =>
    p.sessoes.map((s) =>
      s.blocos
        .filter((b) => b.tipo === 'forca' || b.tipo === 'core')
        .reduce((n, b) => n + b.itens.length, 0),
    );
  const soma = (l: number[]) => l.reduce((x, y) => x + y, 0);
  const comum = { ...base, nascimento: '1992-01-01', local: 'academia' as const };

  it('em 60 min ou mais entram exercícios; nunca estoura o tempo, repete ou usa exercício proibido', () => {
    for (const objetivo of ['hipertrofia', 'emagrecimento', 'forca', 'saude'] as const)
      for (const experiencia of ['nunca', '6a24', 'mais24'] as const)
        for (const dias of [2, 3, 4, 5, 6])
          for (const estrutura of ['auto', 'repetir'] as const)
            for (const duracao of [30, 45, 60, 75, 90]) {
              const a = { ...comum, objetivo, experiencia, dias, estrutura, duracao };
              const antes = Motor.gerar({ ...a, semExerciciosExtras: true }).plano;
              const { plano, ctx } = Motor.gerar(a) as { plano: Plano; ctx: never };
              const caso = JSON.stringify({ objetivo, experiencia, dias, estrutura, duracao });
              expect(soma(contar(plano)), caso).toBeGreaterThanOrEqual(soma(contar(antes)));
              plano.sessoes.forEach((s, i) => {
                const tetoAntes = antes.sessoes[i].minutos ?? 0;
                expect(s.minutos, caso).toBeLessThanOrEqual(Math.max(duracao + 2, tetoAntes));
                const ids = s.blocos.flatMap((b) => b.itens.map((it) => it.id));
                expect(new Set(ids).size, caso).toBe(ids.length);
                for (const id of ids) expect(Motor.permitido(Motor.EXI[id], ctx, true)).toBe(true);
              });
            }
    const de = (d: number) =>
      soma(
        contar(
          Motor.gerar({ ...comum, objetivo: 'hipertrofia', dias: 4, duracao: d }).plano,
        ),
      );
    const original = soma(
      contar(
        Motor.gerar({
          ...comum,
          objetivo: 'hipertrofia',
          dias: 4,
          duracao: 60,
          semExerciciosExtras: true,
        }).plano,
      ),
    );
    expect(de(60)).toBeGreaterThanOrEqual(original + 4); // pelo menos 1 a mais por sessão, em média
    expect(de(90)).toBeGreaterThan(de(60));
  });

  it('não muda nada para gestante, pós-parto, idoso, adolescente ou liberação médica pendente', () => {
    const especiais: Anamnese[] = [
      casos.gestante,
      { ...comum, sexo: 'F', estado: 'posparto', ppSemanas: 10, dias: 3, duracao: 60 } as Anamnese,
      { ...comum, nascimento: '1950-01-01', dias: 3, duracao: 60 },
      { ...comum, nascimento: '2011-01-01', dias: 3, duracao: 60 },
      { ...comum, parq: [true, false, false, false, false, false, false], dias: 3, duracao: 75 },
    ];
    // A cadência ("Desça em 3 s") é só um texto e vale também para eles; aqui se confere o resto.
    for (const a of especiais)
      expect(semHora(Motor.gerar({ ...structuredClone(a), cadencia: 'nao' }).plano)).toEqual(
        semHora(Motor.gerar({ ...structuredClone(a), semExerciciosExtras: true }).plano),
      );
  });
});

describe('exemplos e tipos', () => {
  it('treinoDoDia do exemplo bate com exemplo-treino-do-dia.json', () => {
    const plano = exemploPlano as unknown as Plano;
    const dia: TreinoDoDia | null = Motor.treinoDoDia(plano, exemploDia.data);
    expect(dia).toEqual(exemploDia);
  });

  it('o plano de exemplo tem os campos que os apps usam', () => {
    const plano = exemploPlano as unknown as Plano;
    expect(plano.sessoes.length).toBeGreaterThan(0);
    for (const s of plano.sessoes) {
      expect(typeof s.letra).toBe('string');
      for (const b of s.blocos) for (const it of b.itens) expect(typeof it.pausa).toBe('number');
    }
    expect(plano.semana).toHaveLength(7);
  });

  it('sugestaoCarga (dupla progressão)', () => {
    expect(
      Motor.sugestaoCarga({ nome: 'Supino', reps: '8–12' }, { kg: '40', reps: '12, 12, 12', rir: 2 }),
    ).toMatchObject({ tipo: 'sobe', kg: 41 });
    expect(
      Motor.sugestaoCarga({ nome: 'Supino', reps: '8–12' }, { kg: '40', reps: '9, 8, 8', rir: 2 }),
    ).toMatchObject({ tipo: 'mantem', kg: 40 });
  });

  it('substitutos devolve ids de exercícios (o tipo .d.ts diz string[])', () => {
    const { plano } = Motor.gerar(structuredClone(casos.hipertrofia));
    const ctx = Motor.analisar(structuredClone(casos.hipertrofia));
    const item = plano.sessoes[0].blocos.find((b) => b.itens.length)!.itens[0];
    const ids: string[] = Motor.substitutos(item.id, ctx, 6);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(typeof id).toBe('string');
      expect(Motor.EXI[id]).toBeDefined();
    }
  });
});
