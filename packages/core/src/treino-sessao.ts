/**
 * Treino em andamento no app do aluno: as séries de cada exercício (com a última vez e a
 * sugestão de carga do motor), o resumo do fim (séries feitas e recordes) e o registro que
 * vai para o banco, no mesmo formato que o instrutor já lê.
 */
import { sugestaoCarga, type Plano, type SugestaoCarga, type TreinoDoDia } from '@apice/motor';
import { maiorCarga, ultimaVez, type UltimaVez } from './acompanhamento';
import type { Dor, ItemFeito, Registro } from './banco';
import { lerNumero } from './formato';
import { exerciciosDoDia } from './treino-aluno';

export interface SerieAndamento {
  kg: string;
  reps: string;
  feita: boolean;
}

export interface ExercicioAndamento {
  id: string;
  nome: string;
  /** Repetições pedidas na semana ("8–12"). */
  alvo: string;
  /** Descanso em segundos depois de cada série. */
  pausa: number;
  /** Biset: "A1", "A2"… (no A1, a pausa é só a troca de aparelho). */
  par?: string | null;
  /** Técnica da última série nesta semana, ou null. */
  tecnica?: string | null;
  tecnicaComo?: string | null;
  /** Cadência da semana ("Desça em 3 s"), ou null. */
  cadencia?: string | null;
  series: SerieAndamento[];
  ultima: UltimaVez | null;
  sugestao: SugestaoCarga | null;
}

const kgTexto = (v: unknown) => {
  const n = lerNumero(v);
  return n == null ? '' : String(n).replace('.', ',');
};

/** As séries do treino de força do dia, já com a carga sugerida preenchida. */
export function montarAndamento(
  plano: Plano,
  t: TreinoDoDia | null,
  registros: Pick<Registro, 'data' | 'tipo' | 'itens'>[],
): ExercicioAndamento[] {
  return exerciciosDoDia(plano, t).map((e) => {
    const ultima = ultimaVez(registros, e.item.id, t?.data);
    const sugestao = ultima ? sugestaoCarga({ nome: e.item.nome, reps: e.reps }, ultima) : null;
    const kg = kgTexto(sugestao?.kg ?? ultima?.kg ?? e.item.kg);
    return {
      id: e.item.id,
      nome: e.item.nome,
      alvo: e.reps,
      pausa: e.pausa,
      par: e.par,
      tecnica: e.tecnica,
      tecnicaComo: e.tecnicaComo,
      cadencia: e.cadencia,
      series: Array.from({ length: e.series }, () => ({ kg, reps: '', feita: false })),
      ultima,
      sugestao,
    };
  });
}

/** "40 kg × 12, 12, 11" (o que foi feito da última vez). */
export function textoUltimaVez(u: UltimaVez | null): string {
  if (!u) return '';
  const kg = kgTexto(u.kg);
  return [kg ? `${kg} kg` : '', u.reps ? `${kg ? '× ' : ''}${u.reps}` : '']
    .filter(Boolean)
    .join(' ');
}

/** Só os exercícios com alguma série marcada como feita. Guarda os dois formatos de item. */
export function itensDoAndamento(ex: ExercicioAndamento[]): ItemFeito[] {
  return ex
    .map((e) => {
      const feitas = e.series.filter((s) => s.feita);
      if (!feitas.length) return null;
      const series = feitas.map((s) => ({
        kg: lerNumero(s.kg),
        reps: lerNumero(s.reps) ?? lerNumero(e.alvo.split(/[–-]/)[0]),
      }));
      const item: ItemFeito = {
        id: e.id,
        nome: e.nome,
        series,
        feito: true,
        reps: series.map((s) => s.reps ?? '').join(', '),
      };
      item.kg = maiorCarga(item);
      return item;
    })
    .filter((x): x is ItemFeito => !!x);
}

export interface ResumoAndamento {
  seriesFeitas: number;
  seriesTotal: number;
  exerciciosFeitos: number;
  /** Nomes dos exercícios com carga maior que a maior já registrada. */
  recordes: string[];
}

export function resumoAndamento(
  ex: ExercicioAndamento[],
  registros: Pick<Registro, 'data' | 'tipo' | 'itens'>[],
  data: string,
): ResumoAndamento {
  const antes = registros.filter((r) => r.tipo === 'forca' && r.data !== data);
  const recordes = itensDoAndamento(ex)
    .filter((it) => {
      const agora = maiorCarga(it);
      if (agora == null) return false;
      const anteriores = antes
        .flatMap((r) => r.itens ?? [])
        .filter((x) => x.id === it.id)
        .map((x) => maiorCarga(x))
        .filter((x): x is number => x != null);
      return anteriores.length > 0 && agora > Math.max(...anteriores);
    })
    .map((it) => String(it.nome));
  return {
    seriesFeitas: ex.reduce((n, e) => n + e.series.filter((s) => s.feita).length, 0),
    seriesTotal: ex.reduce((n, e) => n + e.series.length, 0),
    exerciciosFeitos: ex.filter((e) => e.series.some((s) => s.feita)).length,
    recordes,
  };
}

/** Escala de esforço (PSE de 0 a 10), com carinhas para quem não conhece a escala. */
export const ESCALA_PSE: { n: number; rosto: string; texto: string }[] = [
  { n: 0, rosto: '😴', texto: 'Repouso' },
  { n: 1, rosto: '😌', texto: 'Muito leve' },
  { n: 2, rosto: '🙂', texto: 'Muito leve' },
  { n: 3, rosto: '🙂', texto: 'Leve' },
  { n: 4, rosto: '😊', texto: 'Leve' },
  { n: 5, rosto: '😐', texto: 'Moderado' },
  { n: 6, rosto: '😐', texto: 'Moderado' },
  { n: 7, rosto: '😓', texto: 'Difícil' },
  { n: 8, rosto: '😣', texto: 'Difícil' },
  { n: 9, rosto: '😫', texto: 'Muito difícil' },
  { n: 10, rosto: '🥵', texto: 'Máximo' },
];

/** Avisos prontos do "Avisar o professor" (além da dor, que tem região e nota). */
export const AVISOS_PRONTOS = ['Muito fácil', 'Muito difícil', 'Não consegui fazer'] as const;

export interface AvisoAluno {
  /** Nome do exercício, ou vazio para o treino todo. */
  exercicio: string;
  texto: string;
}

/** Recado do aluno com os avisos, para o campo `nota` do registro. */
export function notaDoTreino(recado: string, avisos: AvisoAluno[]): string | null {
  const linhas = [
    ...avisos.map((a) => (a.exercicio ? `${a.exercicio}: ${a.texto}` : a.texto)),
    recado.trim(),
  ].filter(Boolean);
  return linhas.length ? linhas.join('\n').slice(0, 2000) : null;
}

export interface DadosRegistroAluno {
  id: string;
  fichaId: string;
  alunoId: string;
  data: string;
  tipo: Registro['tipo'];
  letra: string | null;
  itens: ItemFeito[];
  pse: number | null;
  nota: string | null;
  km?: number | null;
  tempo: number | null;
  dor: Dor[];
}

/** O registro que vai para a fila offline (o `atualizado_em` a fila põe). */
export function registroDoAluno(
  d: DadosRegistroAluno,
): Omit<Registro, 'criado_em' | 'atualizado_em'> {
  return {
    id: d.id,
    ficha_id: d.fichaId,
    aluno_id: d.alunoId,
    data: d.data,
    tipo: d.tipo,
    letra: d.tipo === 'forca' ? d.letra : null,
    itens: d.itens,
    pse: d.pse,
    nota: d.nota,
    km: d.km ?? null,
    tempo: d.tempo,
    dor: d.dor.length ? d.dor : null,
    origem: 'aluno',
  };
}

/** "12:05" ou "1:02:03". */
export function relogio(seg: number): string {
  const s = Math.max(0, Math.floor(seg));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}

/** Endereço para mostrar o vídeo dentro do app (YouTube), ou null se não der. */
export function videoParaEmbutir(url: string): string | null {
  const m =
    url.match(/youtu\.be\/([\w-]{6,})/) ??
    url.match(/youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)([\w-]{6,})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}
