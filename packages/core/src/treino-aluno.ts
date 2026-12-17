/**
 * O que o app do aluno mostra do plano: os dias com treino da semana, os exercícios do dia
 * com séries e repetições já ajustadas à semana do ciclo e os passos da corrida.
 * Tudo sai do motor (`treinoDoDia`); aqui só se organiza para a tela.
 */
import {
  cadenciaNoDia,
  tecnicaNaSemana,
  treinoDoDia,
  type Item,
  type Plano,
  type TreinoDoDia,
} from '@apice/motor';
import { fimDoCiclo } from './acompanhamento';
import { somarDias } from './formato';

/**
 * Ápice (biset): a posição do exercício no par ("A1", "A2"…), só quando o parceiro está logo
 * ao lado no bloco (se o instrutor tirou um dos dois, o outro volta a ser exercício normal).
 */
export function parNoBloco(itens: { par?: unknown }[], k: number): string | null {
  const par = itens[k]?.par;
  if (typeof par !== 'string' || !/^[A-Z][12]$/.test(par)) return null;
  const outro = par.endsWith('1') ? itens[k + 1] : itens[k - 1];
  return outro?.par === par[0] + (par.endsWith('1') ? '2' : '1') ? par : null;
}

/** Ápice (biset): "sem descanso: vá direto para A2" ou "descanso 90 s depois do par". */
export function descansoDoPar(par: string, pausa: string): string {
  return par.endsWith('1')
    ? `sem descanso: vá direto para ${par[0]}2`
    : `descanso ${pausa} depois do par`;
}

export const DIAS_CURTOS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;

/** Segunda-feira da semana da data (as semanas do app começam na segunda). */
export function segundaDaSemana(data: string): string {
  const d = new Date(data + 'T12:00:00');
  return somarDias(data, -((d.getDay() + 6) % 7));
}

/** Dia com algo para fazer (força, corrida, condicionamento ou mobilidade). */
export function temTreino(t: TreinoDoDia | null): t is TreinoDoDia {
  return !!t && !t.descanso && !!(t.forca || t.corrida || t.cond || t.mob);
}

export interface DiaDaSemana {
  data: string;
  /** "Seg", "Ter"… */
  curto: string;
  /** Dia do mês. */
  numero: number;
  t: TreinoDoDia;
}

/** Os dias da semana da data que têm treino, de segunda a domingo, dentro do ciclo. */
export function diasComTreino(plano: Plano, data: string): DiaDaSemana[] {
  const seg = segundaDaSemana(data);
  const fim = fimDoCiclo(plano);
  const out: DiaDaSemana[] = [];
  for (let k = 0; k < 7; k++) {
    const d = somarDias(seg, k);
    if (d < plano.inicio || d > fim) continue;
    const t = treinoDoDia(plano, d);
    if (temTreino(t)) out.push({ data: d, curto: DIAS_CURTOS[k], numero: Number(d.slice(8)), t });
  }
  return out;
}

/** A data para abrir: hoje, se estiver no ciclo; senão o começo ou o fim do ciclo. */
export function dataNoCiclo(plano: Plano, hoje: string): string {
  if (hoje < plano.inicio) return plano.inicio;
  const fim = fimDoCiclo(plano);
  return hoje > fim ? fim : hoje;
}

/** Repetições do exercício na fase da semana (periodização por fases). */
export function repsDoItem(it: Item, t: TreinoDoDia | null): string {
  const ff = t?.faseForca;
  if (!ff || ff.nome === 'Deload') return String(it.reps);
  return it.papel === 'P' ? ff.repsP.replace(/ \(.*\)/, '') : ff.repsA;
}

/**
 * Séries da semana, como `ajusta()` da página do aluno do app atual: "−1" tira uma série,
 * "+1" soma uma no principal (ou no circuito), "metade" e o deload cortam pela metade.
 */
export function seriesDaSemana(it: Item, t: TreinoDoDia | null, circuito = false): number {
  const base = Number(it.series) || 1;
  if (t?.faseForca?.nome === 'Deload') return Math.max(1, Math.ceil(base / 2));
  const s = t?.prog?.series ?? '';
  // Semana com uma série a menos: quem já tem só 2 continua com 2.
  if (/[−-]1/.test(s)) return Math.max(Math.min(base, 2), base - 1);
  if (/\+1/.test(s)) return circuito || it.papel === 'P' ? base + 1 : base;
  if (/metade/i.test(s)) return Math.max(1, Math.ceil(base / 2));
  return base;
}

export interface ExercicioDoDia {
  item: Item;
  series: number;
  reps: string;
  /** Segundos de descanso entre séries (no circuito, o descanso entre voltas). */
  pausa: number;
  bloco: string;
  circuito: boolean;
  /** Biset: "A1", "A2"… (null fora do par). */
  par: string | null;
  /** Técnica da última série que vale nesta semana ("Última série: drop-set (−25% e continue)"), ou null. */
  tecnica: string | null;
  /** Como fazer a técnica, em uma frase. */
  tecnicaComo: string | null;
  /** Cadência que vale nesta semana ("Desça em 3 s"), ou null. */
  cadencia: string | null;
}

const BLOCOS_DO_TREINO = ['forca', 'circuito', 'potencia', 'core', 'diastase'];

/** Os exercícios do treino de força do dia, na ordem, já com a prescrição da semana. */
export function exerciciosDoDia(plano: Plano, t: TreinoDoDia | null): ExercicioDoDia[] {
  if (!t?.forca) return [];
  const s = plano.sessoes?.[t.forca.sessao];
  if (!s) return [];
  return s.blocos
    .filter((b) => BLOCOS_DO_TREINO.includes(b.tipo))
    .flatMap((b) => {
      const circuito = b.tipo === 'circuito';
      return b.itens.map((item, k) => ({
        item,
        series: circuito ? seriesDaSemana(item, t, true) : seriesDaSemana(item, t),
        reps: repsDoItem(item, t),
        pausa: circuito
          ? Number(b.pausaVoltaSeg) || Number(item.pausa) || 0
          : Number(item.pausa) || 0,
        bloco: b.titulo,
        circuito,
        par: circuito ? null : parNoBloco(b.itens, k),
        tecnica: item.tecnica && tecnicaNaSemana(t) ? item.tecnica.texto : null,
        tecnicaComo: item.tecnica && tecnicaNaSemana(t) ? item.tecnica.como : null,
        cadencia: circuito ? null : cadenciaNoDia(item, t),
      }));
    });
}

/** "60 s", "1 min 30 s", "2 min". */
export function textoPausa(seg: number): string {
  if (!seg) return '';
  if (seg < 60) return `${seg} s`;
  const m = Math.floor(seg / 60);
  const r = seg % 60;
  return `${m} min${r ? ` ${r} s` : ''}`;
}

export interface PassoCorrida {
  titulo: string;
  texto: string;
}

/**
 * As partes da corrida do dia em três momentos que o aluno leigo entende:
 * aquecer, principal e desacelerar. Com só uma parte, ela é o principal.
 */
export function passosDaCorrida(partes: string[]): PassoCorrida[] {
  const p = partes.filter(Boolean);
  if (!p.length) return [];
  const aquece = /aquec/i;
  const calma = /volta [àa] calma|desaquec|soltura|caminhada final|trote final/i;
  const out: PassoCorrida[] = [];
  let i = 0;
  let j = p.length;
  const limpa = (x: string) => x.replace(/^(aquecimento|volta [àa] calma)\s*:\s*/i, '');
  if (p.length > 1 && aquece.test(p[0])) {
    out.push({ titulo: 'Aquecer', texto: limpa(p[0]) });
    i = 1;
  }
  const ultimo = p.length > 1 && calma.test(p[p.length - 1]) ? p[p.length - 1] : null;
  if (ultimo) j = p.length - 1;
  const meio = p.slice(i, j);
  if (meio.length) out.push({ titulo: 'Principal', texto: meio.join(' · ') });
  if (ultimo) out.push({ titulo: 'Desacelerar', texto: limpa(ultimo) });
  return out;
}

/** Semana do ciclo (1, 2…) da data. */
export function semanaDoCiclo(plano: Pick<Plano, 'inicio'>, data: string): number {
  const dias = Math.round(
    (new Date(data + 'T12:00:00').getTime() - new Date(plano.inicio + 'T12:00:00').getTime()) /
      86400000,
  );
  return Math.floor(dias / 7) + 1;
}

/** { id do exercício: link do vídeo do instrutor } */
export type MapaVideos = Record<string, string>;

/** Link do vídeo: o do instrutor, ou uma busca no YouTube (igual a `linkVideo()` do app atual). */
export function linkVideo(
  videos: MapaVideos,
  id: string | undefined,
  nome: string,
): { url: string; meu: boolean } {
  const v = id ? videos[id] : undefined;
  if (v) return { url: v, meu: true };
  return {
    url:
      'https://www.youtube.com/results?search_query=' +
      encodeURIComponent(
        'como fazer ' + String(nome).replace(/\(.*?\)/g, '') + ' execução correta',
      ),
    meu: false,
  };
}
