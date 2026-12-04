/**
 * Formato do treino do timer e a sequência de fases.
 * Tradução fiel de `apps/timer/public/js/modelo.js` (Forja Timer). Veja `docs/timer.md`.
 */

export const FORMATO = 'portela-timer';
export const VERSAO = 1;
/** Limite de cada tempo: 99:59. */
export const MAX_SEG = 99 * 60 + 59;

export interface ExercicioTimer {
  nome: string;
  /** Segundos de execução. */
  execucao: number;
  /** Segundos de pausa até o próximo exercício (ignorada no último da passagem). */
  transicao: number;
}

export interface BlocoTimer {
  nome: string;
  exercicios: ExercicioTimer[];
  /** Quantas vezes o circuito do bloco se repete (1 a 99). */
  passagens: number;
  /** Descanso depois de cada passagem, menos a última. */
  descansoPassagens: number;
  /** Descanso entre este bloco e o próximo (ignorado no último bloco). */
  descansoDepois: number;
}

export interface TreinoTimer {
  formato: typeof FORMATO;
  versao: number;
  id: string;
  nome: string;
  /** Contagem antes do 1º exercício. */
  iniciar: number;
  blocos: BlocoTimer[];
}

export type TipoFase = 'preparacao' | 'execucao' | 'transicao' | 'descanso';

export interface Fase {
  tipo: TipoFase;
  /** Segundos. */
  duracao: number;
  bloco: number;
  passagem: number;
  exercicio: number;
  titulo: string;
  proximo: string;
  /** Só nos descansos: entre passagens ou entre blocos. */
  subtipo?: 'passagens' | 'blocos';
}

export function novoId(): string {
  return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function novoExercicio(nome?: string): ExercicioTimer {
  return { nome: nome || '', execucao: 40, transicao: 15 };
}

export function novoBloco(nome?: string): BlocoTimer {
  return {
    nome: nome || 'Bloco A',
    exercicios: [novoExercicio('Exercício 1')],
    passagens: 3,
    descansoPassagens: 60,
    descansoDepois: 60,
  };
}

export function novoTreino(): TreinoTimer {
  return {
    formato: FORMATO,
    versao: VERSAO,
    id: novoId(),
    nome: 'Meu treino',
    iniciar: 10,
    blocos: [novoBloco('Bloco A')],
  };
}

function segundos(v: unknown, padrao: number): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return padrao;
  return Math.min(MAX_SEG, Math.max(0, n));
}

export function letra(i: number): string {
  return String.fromCharCode(65 + (i % 26));
}

export function nomeExercicio(ex: ExercicioTimer, i: number): string {
  return (ex.nome && ex.nome.trim()) || 'Exercício ' + (i + 1);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Qualquer = any;

/** Recebe qualquer coisa (por exemplo, vinda de um link) e devolve um treino válido. */
export function normalizar(entrada: unknown): TreinoTimer {
  const t: Qualquer = entrada && typeof entrada === 'object' ? entrada : {};
  const blocos: Qualquer[] = Array.isArray(t.blocos) && t.blocos.length ? t.blocos : [novoBloco()];
  return {
    formato: FORMATO,
    versao: VERSAO,
    id: typeof t.id === 'string' && t.id ? t.id : novoId(),
    nome: String(t.nome || 'Meu treino').slice(0, 80),
    iniciar: segundos(t.iniciar, 10),
    blocos: blocos.map((b: Qualquer, i: number) => {
      const exs: Qualquer[] =
        Array.isArray(b && b.exercicios) && b.exercicios.length ? b.exercicios : [novoExercicio()];
      return {
        nome: String((b && b.nome) || 'Bloco ' + letra(i)).slice(0, 60),
        exercicios: exs.map((e: Qualquer) => ({
          nome: String((e && e.nome) || '').slice(0, 60),
          execucao: segundos(e && e.execucao, 40),
          transicao: segundos(e && e.transicao, 0),
        })),
        passagens: Math.min(99, Math.max(1, Math.round(Number(b && b.passagens)) || 1)),
        descansoPassagens: segundos(b && b.descansoPassagens, 0),
        descansoDepois: segundos(b && b.descansoDepois, 0),
      };
    }),
  };
}

function proximoNome(t: TreinoTimer, bi: number, p: number, ei: number): string {
  const bloco = t.blocos[bi];
  if (ei < bloco.exercicios.length - 1) return nomeExercicio(bloco.exercicios[ei + 1], ei + 1);
  if (p < bloco.passagens) return nomeExercicio(bloco.exercicios[0], 0);
  if (bi < t.blocos.length - 1) return nomeExercicio(t.blocos[bi + 1].exercicios[0], 0);
  return '';
}

/**
 * A sequência de fases. Regras:
 * 1. "Tempo para iniciar" só antes do primeiro bloco.
 * 2. Entre exercícios da mesma passagem: transição do exercício.
 * 3. Depois do último exercício da passagem: descanso entre passagens.
 * 4. A última passagem vai para o descanso entre blocos (se houver próximo) ou encerra.
 * 5. Fases com 0 segundos são puladas.
 */
export function montarSequencia(treino: unknown): Fase[] {
  const t = normalizar(treino);
  const fases: Fase[] = [];
  const totalBlocos = t.blocos.length;
  const add = (f: Fase) => {
    if (f.duracao > 0) fases.push(f);
  };

  t.blocos.forEach((bloco, bi) => {
    const exs = bloco.exercicios;
    const primeiroNome = nomeExercicio(exs[0], 0);
    if (bi === 0) {
      add({
        tipo: 'preparacao',
        duracao: t.iniciar,
        bloco: bi,
        passagem: 1,
        exercicio: -1,
        titulo: 'Prepare-se',
        proximo: primeiroNome,
      });
    }
    for (let p = 1; p <= bloco.passagens; p++) {
      const ultimaPassagem = p === bloco.passagens;
      exs.forEach((ex, ei) => {
        const ultimoEx = ei === exs.length - 1;
        add({
          tipo: 'execucao',
          duracao: ex.execucao,
          bloco: bi,
          passagem: p,
          exercicio: ei,
          titulo: nomeExercicio(ex, ei),
          proximo: proximoNome(t, bi, p, ei),
        });
        if (!ultimoEx) {
          add({
            tipo: 'transicao',
            duracao: ex.transicao,
            bloco: bi,
            passagem: p,
            exercicio: ei,
            titulo: 'Transição',
            proximo: nomeExercicio(exs[ei + 1], ei + 1),
          });
        } else if (!ultimaPassagem) {
          add({
            tipo: 'descanso',
            duracao: bloco.descansoPassagens,
            bloco: bi,
            passagem: p,
            exercicio: ei,
            titulo: 'Descanso',
            subtipo: 'passagens',
            proximo: primeiroNome,
          });
        } else if (bi < totalBlocos - 1) {
          const prox = t.blocos[bi + 1];
          add({
            tipo: 'descanso',
            duracao: bloco.descansoDepois,
            bloco: bi,
            passagem: p,
            exercicio: ei,
            titulo: 'Descanso',
            subtipo: 'blocos',
            proximo: nomeExercicio(prox.exercicios[0], 0),
          });
        }
      });
    }
  });
  return fases;
}

export function tempoTotal(treino: unknown): number {
  return montarSequencia(treino).reduce((s, f) => s + f.duracao, 0);
}

export function tempoBloco(treino: unknown, bi: number): number {
  return montarSequencia(treino)
    .filter((f) => f.bloco === bi && f.tipo !== 'preparacao' && f.subtipo !== 'blocos')
    .reduce((s, f) => s + f.duracao, 0);
}

/** 580 -> "9:40". */
export function mmss(seg: number): string {
  seg = Math.max(0, Math.round(seg));
  const m = Math.floor(seg / 60);
  const s = seg % 60;
  return m + ':' + String(s).padStart(2, '0');
}

/** 580 -> "9 min 40 s". */
export function porExtenso(seg: number): string {
  seg = Math.max(0, Math.round(seg));
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = seg % 60;
  const partes: string[] = [];
  if (h) partes.push(h + ' h');
  if (m) partes.push(m + ' min');
  if (s || !partes.length) partes.push(s + ' s');
  return partes.join(' ');
}

/** Lê o que a pessoa digitou: "1:30", "1.30", "90" (segundos), "2m", "45s". */
export function lerTempo(texto: unknown): number | null {
  const t = String(texto || '')
    .trim()
    .toLowerCase()
    .replace(',', '.');
  if (!t) return null;
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(\d{1,2})\s*[:.]\s*(\d{1,2})$/))) {
    return Math.min(MAX_SEG, Number(m[1]) * 60 + Math.min(59, Number(m[2])));
  }
  if ((m = t.match(/^(\d{1,2})\s*m(in)?\s*(\d{1,2})?\s*s?$/))) {
    return Math.min(MAX_SEG, Number(m[1]) * 60 + Math.min(59, Number(m[3] || 0)));
  }
  if ((m = t.match(/^(\d{1,4})\s*s?$/))) {
    return Math.min(MAX_SEG, Number(m[1]));
  }
  return null;
}
