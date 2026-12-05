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
      const novo = Motor.gerar(structuredClone(a));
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
    expect(Object.keys(Motor).filter((k) => k !== 'default').sort()).toEqual(
      Object.keys(Original).sort(),
    );
    expect(PTP.gerar).toBe(Motor.gerar);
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
