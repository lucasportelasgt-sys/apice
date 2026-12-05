/**
 * Eventos do ciclo (um por dia com treino) e o CSV para importar no Google Agenda, iguais aos do app atual
 * (referencia/app-atual/app.js, "Calendário do ciclo … e Google Agenda").
 */
import { somarDias } from '@apice/core';
import { treinoDoDia, type Item, type Plano, type TreinoDoDia } from '@apice/motor';
import { linkVideo, type MapaVideos } from '../dados/videos';
import { fimDaFicha, totalTreino } from '../ficha/textos';

/** Repetições do exercício na fase da semana (periodização por fases). */
export function repsDoItem(it: Item, t: TreinoDoDia | null): string {
  const ff = t?.faseForca;
  if (!ff || ff.nome === 'Deload') return String(it.reps);
  return it.papel === 'P' ? ff.repsP.replace(/ \(.*\)/, '') : ff.repsA;
}

/** Meses do ciclo: [[2027, 1], [2027, 2]…]. */
export function mesesDoCiclo(pl: Plano): [number, number][] {
  const fim = fimDaFicha(pl);
  const out: [number, number][] = [];
  let y = Number(pl.inicio.slice(0, 4));
  let m = Number(pl.inicio.slice(5, 7));
  while (`${y}-${String(m).padStart(2, '0')}` <= fim.slice(0, 7)) {
    out.push([y, m]);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

export interface EventoAgenda {
  data: string;
  titulo: string;
  desc: string;
}

export function eventosCiclo(pl: Plano, videos: MapaVideos = {}): EventoAgenda[] {
  const ev: EventoAgenda[] = [];
  const fim = fimDaFicha(pl);
  for (let d = pl.inicio; d <= fim; d = somarDias(d, 1)) {
    const t = treinoDoDia(pl, d);
    if (!t || t.descanso) continue;
    const tit: string[] = [];
    const desc = [`Semana ${t.semana} de ${pl.semanas}${t.fase ? ' · ' + t.fase : ''}`];
    if (t.forca) {
      const s = pl.sessoes[t.forca.sessao];
      tit.push(`Treino ${t.forca.letra}${t.forca.volume ? ' (volume)' : ''}`);
      s?.blocos.forEach((b) =>
        b.itens.forEach((it) => {
          const v = linkVideo(videos, it.id, it.nome);
          desc.push(
            `${it.nome}: ${it.series}x${repsDoItem(it, t)}${it.esforco ? ' · ' + it.esforco : ''}${v.meu ? ' · vídeo: ' + v.url : ''}`,
          );
        }),
      );
    }
    if (t.cond) tit.push(t.cond.nome);
    if (t.corrida) {
      tit.push(
        `Corrida ${t.corrida.titulo}${totalTreino(t.corrida) ? ' ' + totalTreino(t.corrida) : ''}`,
      );
      (t.corrida.partes ?? []).forEach((x) => desc.push(x));
    }
    if (t.mob && pl.mobilidade) {
      tit.push('Mobilidade');
      desc.push(pl.mobilidade.itens.map((x) => x.nome).join('; '));
    }
    if (!tit.length) continue;
    ev.push({ data: d, titulo: tit.join(' + ') + ' · ' + pl.aluno, desc: desc.join('\n') });
  }
  return ev;
}

/** CSV no formato de importação do Google Agenda: datas MM/DD/AAAA, evento de dia inteiro. */
export function csvAgenda(pl: Plano, videos: MapaVideos = {}): { csv: string; n: number } {
  const q = (x: string) => '"' + String(x).replace(/"/g, '""') + '"';
  const us = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`;
  const ev = eventosCiclo(pl, videos);
  const linhas = ['Subject,Start Date,All Day Event,End Date,Description,Private'].concat(
    ev.map((e) => [q(e.titulo), us(e.data), 'True', us(e.data), q(e.desc), 'True'].join(',')),
  );
  return { csv: linhas.join('\r\n') + '\r\n', n: ev.length };
}
