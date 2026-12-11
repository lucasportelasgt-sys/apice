/**
 * Paridade com o app atual: a mesma anamnese gera a mesma ficha no Ápice e no app de hoje.
 *
 * O motor "do app atual" é tirado de dentro de referencia/app-atual/app-atual-publicado.html
 * (a página que está publicada hoje), e não de uma cópia, para provar a igualdade de verdade.
 *
 * Casos testados:
 * - os 5 exemplos do app atual e uma anamnese fictícia bem completa (sempre);
 * - as anamneses e fichas do seu backup em dados/ (só no seu computador: a pasta fica fora do
 *   Git e esta parte é pulada no GitHub). Nada do backup é impresso.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import * as Motor from '@apice/motor';
import type { Plano } from '@apice/motor';
import {
  EXEMPLOS_ANAMNESE,
  formDeExemplo,
  formVazio,
  normalizarAnamnese,
  type FormAnamnese,
} from '../src/anamnese';

const RAIZ = path.resolve(__dirname, '../../..');

function motorDoAppAtual(): typeof Motor {
  const html = fs.readFileSync(
    path.join(RAIZ, 'referencia/app-atual/app-atual-publicado.html'),
    'utf8',
  );
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const motor = scripts.find((s) => s.includes('motor de prescrição') && s.includes('root.PTP'));
  if (!motor) throw new Error('Motor não encontrado dentro do app atual publicado.');
  const janela: Record<string, unknown> = {};
  vm.runInNewContext(motor, { window: janela });
  return janela.PTP as typeof Motor;
}
const AppAtual = motorDoAppAtual();

/** Troca textos numéricos ("82.5") por números (82.5), como o formulário novo guarda. */
function paraNumeros(o: unknown): unknown {
  if (Array.isArray(o)) return o.map(paraNumeros);
  if (o && typeof o === 'object')
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, paraNumeros(v)]));
  if (typeof o === 'string' && /^-?\d+([.,]\d+)?$/.test(o)) return parseFloat(o.replace(',', '.'));
  return o;
}

const semHora = (p: Plano) => JSON.parse(JSON.stringify({ ...p, geradoEm: '' }));

function conferir(a: FormAnamnese) {
  // Sem os exercícios a mais do Ápice, que o app atual não tem.
  const novo = Motor.gerar({ ...structuredClone(a), semExerciciosExtras: true }).plano;
  const atual = AppAtual.gerar(structuredClone(a)).plano;
  expect(semHora(novo)).toEqual(semHora(atual));
  // O treino do dia também, em cada dia do ciclo.
  const inicio = new Date(novo.inicio + 'T12:00:00');
  for (let d = 0; d < Number(novo.semanas) * 7; d += 1) {
    const dia = new Date(inicio.getTime() + d * 86400000).toISOString().slice(0, 10);
    expect(Motor.treinoDoDia(novo, dia)).toEqual(AppAtual.treinoDoDia(atual, dia));
  }
}

const COMPLETA: FormAnamnese = {
  ...formVazio('2027-01-04'),
  nome: 'Fictícia Completa',
  nascimento: '1988-03-15',
  sexo: 'F',
  peso: '72,5',
  altura: 168,
  cintura: 80,
  fcRep: 64,
  paS: 128,
  paD: 82,
  condicoes: { hipertensao: true },
  medicacoes: 'losartana',
  parq: [false, false, false, false, true, false, false],
  liberacaoMedica: true,
  dores: { lombar: { on: true, int: 3 }, ombro: { on: true, int: 6 } },
  experiencia: 'mais24',
  objetivo: 'condicionamento',
  modalidade: 'ambos',
  dias: 4,
  duracao: 60,
  local: 'academia',
  periodizacao: 'fases',
  estrutura: 'repetir',
  mobilidade: true,
  hiit: 'sim',
  corridaDias: 3,
  corridaKm: 20,
  provaDist: '10',
  provaTempo: '55:30',
  provaAlvo: '21',
  provaData: '2027-04-18',
  semanas: 12,
  testes: { flexoes: 18, prancha: 70, cooper: 2300 },
  rm: { agachamento: { carga: 60, reps: 8 }, supino: { carga: 35, reps: 8 } },
};

describe('Paridade com o app atual (motor dentro de app-atual-publicado.html)', () => {
  for (const ex of EXEMPLOS_ANAMNESE) {
    it(`exemplo: ${ex.titulo}`, () => conferir(formDeExemplo(ex.id, '2027-01-04')));
  }
  it('anamnese fictícia completa (corrida + musculação, fases, AB repetido, dores)', () =>
    conferir(COMPLETA));

  it('converter a pressão de cmHg não muda nada quando já está em mmHg', () => {
    expect(normalizarAnamnese(COMPLETA).form).toBe(COMPLETA);
    const cm = normalizarAnamnese({ ...COMPLETA, paS: '11', paD: '7' });
    expect(cm.form.paS).toBe(110);
    expect(cm.form.paD).toBe(70);
    expect(cm.aviso).toContain('110/70');
  });
});

// ---------------- Backup real (só no computador do Lucas) ----------------
const pastaDados = path.join(RAIZ, 'dados');
const arquivoBackup = fs.existsSync(pastaDados)
  ? fs
      .readdirSync(pastaDados)
      .filter((n) => /^backup.*\.json$/.test(n))
      .sort()
      .pop()
  : undefined;

describe.skipIf(!arquivoBackup)('Paridade com o backup real (dados/, fora do Git)', () => {
  const backup = arquivoBackup
    ? JSON.parse(fs.readFileSync(path.join(pastaDados, arquivoBackup), 'utf8'))
    : { alunos: [], fichas: {} };
  const alunos: { nome?: string; anamnese?: FormAnamnese }[] = Array.isArray(backup.alunos)
    ? backup.alunos
    : Object.values(backup.alunos ?? {});
  const fichas = Object.values(backup.fichas ?? {}).flatMap((l) =>
    Array.isArray(l) ? l : Object.values(l as object),
  ) as { anamnese?: FormAnamnese }[];

  it('o Lucas está no backup', () => {
    expect(alunos.some((a) => String(a.nome ?? '').startsWith('Lucas'))).toBe(true);
  });

  alunos.forEach((a, i) => {
    // Sem o nome no título do teste: nada do backup aparece na saída.
    it(`anamnese do aluno ${i + 1}`, () => {
      if (a.anamnese) conferir(a.anamnese);
    });
    // O formulário novo guarda números (82.5); o app atual guardava texto ("82.5").
    it(`anamnese do aluno ${i + 1} com números no lugar de texto dá o mesmo plano`, () => {
      if (!a.anamnese) return;
      const comNumeros = paraNumeros(a.anamnese) as FormAnamnese;
      expect(semHora(Motor.gerar(comNumeros).plano)).toEqual(
        semHora(Motor.gerar(structuredClone(a.anamnese)).plano),
      );
    });
  });
  fichas.forEach((f, i) => {
    it(`anamnese da ficha ${i + 1}`, () => {
      if (f.anamnese) conferir(f.anamnese);
    });
  });
});
