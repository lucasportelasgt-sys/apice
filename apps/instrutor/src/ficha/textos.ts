/**
 * Textos e cores da ficha, iguais aos do app atual (referencia/app-atual/app.js).
 * Usados na tela da ficha, no PDF, nas imagens e no texto do WhatsApp.
 */
import { descansoDoPar, parNoBloco, somarDias } from '@apice/core';
import {
  treinoDoDia,
  type Bloco,
  type Item,
  type Plano,
  type SemanaCorrida,
  type Sessao,
  type TreinoCorrida,
} from '@apice/motor';

/** Página pública da base científica, gerada de docs/base-cientifica.md (scripts/montar-site.mjs). */
export const URL_BASE_CIENTIFICA = '../base-cientifica/';

/** Cor do texto sobre uma cor de fundo (o amarelo pede texto escuro). */
export const textoSobre = (cor: string) =>
  String(cor).toUpperCase() === '#E0A100' ? '#121A2F' : '#FFFFFF';

export const COR_BLOCO: Record<string, string | null> = {
  aquecimento: '#E0A100',
  forca: null,
  circuito: null,
  potencia: '#7A4DD8',
  core: '#14935F',
  equilibrio: '#7A4DD8',
  assoalho: '#C2477E',
  diastase: '#C2477E',
  isometria: '#1B5FD1',
};
export const corBloco = (b: Bloco, s: Sessao) => COR_BLOCO[b.tipo] || s.cor;

export const COR_TREINO_CORRIDA: Record<string, string> = {
  E: '#14935F',
  Ea: '#14935F',
  L: '#0E9AA7',
  T: '#E0A100',
  I: '#D7263D',
  R: '#7A4DD8',
  S: '#C2477E',
  P: '#1B5FD1',
  X: '#5B6683',
};
export const COR_FASE_CORRIDA: Record<string, string> = {
  base: '#14935F',
  subidas: '#E0A100',
  qualidade: '#D7263D',
  polimento: '#1B5FD1',
  pos: '#5B6683',
  leve: '#14935F',
  alternativo: '#5B6683',
};
export const COR_FASE_FORCA: Record<string, string> = {
  'Adaptação anatômica': '#14935F',
  Hipertrofia: '#1B5FD1',
  'Força máxima': '#D7263D',
  'Conversão em potência': '#7A4DD8',
  Manutenção: '#5B6683',
  Deload: '#E0A100',
};

export const ORDEM_ALERTA = ['bloqueio', 'liberacao', 'atencao', 'info'];

export function fmtPausa(seg: number | string | undefined): string {
  const s = Number(seg) || 0;
  if (s < 60) return s + ' s';
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ' min' + (r ? ' ' + r + ' s' : '');
}

const virgula = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
export const kmTxt = (x: number) => `${virgula(x)} km`;
export const minTxt = (m: number) =>
  m >= 60
    ? `≈ ${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, '0')}`
    : `≈ ${Math.round(m)} min`;
export const totalTreino = (t: TreinoCorrida) =>
  [t.km != null ? kmTxt(t.km) : '', t.min != null ? minTxt(t.min) : ''].filter(Boolean).join(' · ');
export const totalSemana = (w: SemanaCorrida) =>
  [w.totalKm != null ? kmTxt(w.totalKm) : '', w.totalMin != null ? minTxt(w.totalMin) : '']
    .filter(Boolean)
    .join(' · ');

export function resumoDias(pl: Plano): string {
  const c = pl.corrida;
  if (pl.modalidade === 'corrida' && c) return `${c.dias}× corrida por semana`;
  if (pl.modalidade === 'ambos' && c)
    return `${pl.dias}× musculação (${pl.duracao} min) + ${c.dias}× corrida`;
  return `${pl.dias}× por semana · ${pl.duracao} min`;
}

export const fimDaFicha = (pl: Plano) => somarDias(pl.inicio, Number(pl.semanas) * 7 - 1);

export function rotacaoTxt(pl: Plano): string {
  if (!pl.rotacao || !pl.inicio) return '';
  const sem = (w: number) => {
    const l: string[] = [];
    for (let k = 0; k < 7; k++) {
      const t = treinoDoDia(pl, somarDias(pl.inicio, (w - 1) * 7 + k));
      if (t?.forca) l.push(t.forca.letra);
    }
    return l.join(' ');
  };
  return pl.rotacao.alterna && pl.semanas > 1
    ? `AB repetido: semana 1 = ${sem(1)}; semana 2 = ${sem(2)}; e assim alternando.`
    : `AB repetido: ${sem(1)} toda semana.`;
}

/** O que os textos do biset precisam de um bloco (a imagem usa uma versão simplificada do Bloco). */
type BlocoComPar = {
  tipo: string;
  itens: { nome: string; pausa?: number | string; par?: unknown }[];
};

/** Pausa de um exercício no texto: "pausa 90 s" ou, no biset, o descanso do par. Vazio no circuito. */
export function textoPausaItem(b: BlocoComPar, i: number): string {
  const it = b.itens[i];
  if (b.tipo === 'circuito') return '';
  const par = parNoBloco(b.itens, i);
  if (par) return descansoDoPar(par, fmtPausa(it.pausa));
  return it.pausa ? 'pausa ' + fmtPausa(it.pausa) : '';
}

/** Nome com o par do biset na frente: "A1 · Supino reto". */
export function nomeComPar(b: BlocoComPar, i: number): string {
  const par = b.tipo === 'circuito' ? null : parNoBloco(b.itens, i);
  return (par ? par + ' · ' : '') + b.itens[i].nome;
}

/** Técnica de intensidade do item: "Última série: drop-set (−25% e continue), só nas semanas de progressão e pico". */
export function textoTecnica(it: { tecnica?: unknown }): string {
  const t = it.tecnica as { texto?: string; quando?: string } | undefined;
  if (!t?.texto) return '';
  return t.quando ? `${t.texto}, ${t.quando}` : t.texto;
}

/** "1–3, 5" a partir de [1, 2, 3, 5]. */
export function faixasDeSemanas(ws: number[]): string {
  const out: string[] = [];
  for (let k = 0; k < ws.length; k++) {
    let j = k;
    while (j + 1 < ws.length && ws[j + 1] === ws[j] + 1) j++;
    out.push(j > k ? `${ws[k]}–${ws[j]}` : String(ws[k]));
    k = j;
  }
  return out.join(', ');
}

/** Cadência do item: "Desça em 3 s" ou "Desça em 3 s (sem. 1–2)". */
export function textoCadencia(it: { cadencia?: unknown }): string {
  const c = it.cadencia as { texto?: string; semanas?: number[] } | undefined;
  if (!c?.texto) return '';
  return c.texto + (c.semanas?.length ? ` (sem. ${faixasDeSemanas(c.semanas)})` : '');
}

/** Pausa curta para as colunas estreitas dos PDFs: "90 s", "vá ao A2" ou "90 s após o par". */
export function pausaCurta(b: BlocoComPar, i: number): string {
  if (b.tipo === 'circuito') return '';
  const par = parNoBloco(b.itens, i);
  const pausa = b.itens[i].pausa ? fmtPausa(b.itens[i].pausa) : '';
  if (!par) return pausa;
  return par.endsWith('1') ? `vá ao ${par[0]}2` : `${pausa} após o par`;
}

/** Séries × repetições com a cadência junto: "3 × 8–12 · Desça em 3 s". */
export function prescComCadencia(it: {
  series?: unknown;
  reps?: unknown;
  cadencia?: unknown;
}): string {
  const cad = textoCadencia(it);
  return `${String(it.series)} × ${String(it.reps)}${cad ? ' · ' + cad : ''}`;
}

/** Linha de um exercício no texto (WhatsApp, imagem). */
export function linhaItem(it: Item, i: number, b: Bloco): string {
  const pausa = textoPausaItem(b, i);
  const tecnica = textoTecnica(it);
  return `${i + 1}. ${nomeComPar(b, i)} — ${prescComCadencia(it)}${it.esforco ? ' · ' + it.esforco : ''}${pausa ? ' · ' + pausa : ''}${tecnica ? ' · 🔥 ' + tecnica : ''}${it.kg ? ' · ≈' + String(it.kg).replace('.', ',') + ' kg' : ''}${it.cuidado ? ' · ⚠️ ' + it.cuidado : ''}`;
}

/** Quais orientações extras entram na ficha (padrão: todas). */
export interface ExtrasLigados {
  habitos: boolean;
  alerta: boolean;
  reav: boolean;
}
export function extrasLigados(extras: Record<string, unknown> | undefined): ExtrasLigados {
  const on = (extras?.extras_on ?? {}) as Partial<ExtrasLigados>;
  return { habitos: on.habitos ?? true, alerta: on.alerta ?? true, reav: on.reav ?? true };
}

/** Macrociclo: os ciclos feitos até esta ficha e a próxima fase sugerida (ou null). */
export function textoMacrociclo(pl: {
  macro?: { ciclos: { ciclo: number; fases: string[] }[]; proxima: { nome: string } };
}): string | null {
  const m = pl.macro;
  if (!m?.ciclos.length) return null;
  const n = m.ciclos.length;
  const ciclos = m.ciclos
    .map(
      (c, i) => `Ciclo ${c.ciclo}${i === n - 1 && n > 1 ? ' (atual)' : ''}: ${c.fases.join(' → ')}`,
    )
    .join(' · ');
  return `${ciclos}. Próxima ficha: ${m.proxima.nome}.`;
}
