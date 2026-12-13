/**
 * Texto da ficha para o WhatsApp, igual ao do app atual (referencia/app-atual/app.js, "Texto para WhatsApp").
 * A diferença: o cabeçalho usa a marca do instrutor em vez de "PORTELA".
 */
import { formatarData } from '@apice/core';
import type { Plano, PlanoCorrida, SemanaCorrida, Sessao } from '@apice/motor';
import { linkVideo, type MapaVideos } from '../dados/videos';
import {
  linhaItem,
  resumoDias,
  rotacaoTxt,
  textoMacrociclo,
  totalSemana,
  totalTreino,
} from '../ficha/textos';
import type { ExtrasLigados } from '../ficha/textos';

/** Nome do arquivo sem acentos e espaços: "Ana Lúcia" → "Ana_Lucia". */
export function slug(s: string): string {
  return (
    String(s || 'aluno')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'aluno'
  );
}

/** Número para o link do WhatsApp: só dígitos, com 55 na frente quando faltar. */
export function telWhats(t: string | null | undefined): string {
  let d = String(t || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.length <= 11) d = '55' + d;
  return d;
}

/** Link do WhatsApp com o texto (cortado em 3500 letras, como no app atual). */
export const linkWhats = (tel: string, texto: string) =>
  'https://wa.me/' + tel + '?text=' + encodeURIComponent(texto.slice(0, 3500));

export function textoSessao(s: Sessao, videos: MapaVideos = {}): string {
  const l = [`*${s.titulo}* (≈${s.minutos} min)`];
  if (s.repeticao) l.push(`_${s.repeticao}_`);
  if (s.aquecimento?.length)
    l.push(`_Aquecimento (8 min):_ ${s.aquecimento.slice(0, 4).join('; ')}`);
  (s.blocos ?? []).forEach((b) => {
    l.push(`_${b.titulo}_`);
    b.itens.forEach((it, i) => {
      const v = linkVideo(videos, it.id, it.nome);
      l.push(linhaItem(it, i, b) + (v.meu ? `\n   Vídeo: ${v.url}` : ''));
    });
  });
  if (s.cardio)
    l.push(
      `_${s.cardio.tipo === 'hiit' ? 'Intervalado' : 'Aeróbio'}:_ ${s.cardio.nome} · ${s.cardio.min} · ${s.cardio.intensidade}`,
    );
  if (s.voltaCalma?.length) l.push(`_Volta à calma (5 min):_ ${s.voltaCalma.join('; ')}`);
  return l.join('\n');
}

export function textoSemanaCorrida(w: SemanaCorrida): string {
  const l = [
    `*Semana ${w.semana} · ${w.faseNome}*${totalSemana(w) ? ' (' + totalSemana(w) + ')' : ''}`,
  ];
  if (w.nota) l.push(`_${w.nota}_`);
  (w.treinos ?? []).forEach((t) => {
    l.push(`• *${t.dia} · ${t.titulo}*${totalTreino(t) ? ' (' + totalTreino(t) + ')' : ''}`);
    t.partes.forEach((x) => l.push(`   ${x}`));
  });
  return l.join('\n');
}

/** `so`: todas as semanas (undefined), só a primeira ('primeira') ou uma semana (índice). */
export function textoCorrida(c: PlanoCorrida, so?: 'primeira' | number): string {
  const l = [
    `*${c.modo === 'pausado' ? 'Corrida pausada' : c.modo === 'leve' ? 'Corrida em ritmo leve' : 'Corrida'}* (${c.dias}× por semana${c.vdot ? ' · VDOT ' + String(c.vdot).replace('.', ',') : ''})`,
  ];
  if (c.modo !== 'completo') l.push(`_${c.motivo}_`);
  if (c.ritmos.length) l.push('*Ritmos:* ' + c.ritmos.map((r) => `${r.k} ${r.ritmo}`).join(' · '));
  if (so == null)
    l.push(
      '*Fases:* ' +
        c.fases.map((f) => `${f.nome} (S${f.de}${f.ate > f.de ? '–' + f.ate : ''})`).join(' → '),
    );
  const ws = so == null ? c.semanas : so === 'primeira' ? c.semanas.slice(0, 1) : [c.semanas[so]];
  ws.filter(Boolean).forEach((w) => l.push('\n' + textoSemanaCorrida(w)));
  if (so === 'primeira' && c.semanas.length > 1)
    l.push('\n_As outras semanas estão no PDF e em "Corrida · semana" nesta tela._');
  return l.join('\n');
}

export interface OpcaoTexto {
  valor: string;
  nome: string;
}

/** O que dá para enviar: ficha completa, cada sessão, corrida inteira ou uma semana. */
export function opcoesTexto(pl: Plano): OpcaoTexto[] {
  return [
    { valor: 'todas', nome: 'Ficha completa' },
    ...pl.sessoes.map((s, i) => ({ valor: String(i), nome: s.titulo })),
    ...(pl.corrida
      ? [
          { valor: 'corrida', nome: 'Corrida: todas as semanas' },
          ...pl.corrida.semanas.map((w, i) => ({
            valor: 'corrida-' + i,
            nome: `Corrida · semana ${w.semana}`,
          })),
        ]
      : []),
  ];
}

interface Diastase {
  etapa: number;
  etapas: { n: number; nome: string; objetivo: string; criterio: string }[];
}

export function textoFicha(
  pl: Plano,
  qual: string,
  op: { marca: string; extrasOn: ExtrasLigados; videos?: MapaVideos; assinatura?: string },
): string {
  const videos = op.videos ?? {};
  const cab = [
    `*${op.marca.toUpperCase()} · TREINO PERSONALIZADO*`,
    `*Aluno(a):* ${pl.aluno}`,
    `*Objetivo:* ${pl.objetivoNome} · *Nível:* ${pl.nivelNome}`,
    `*Ciclo:* ${pl.semanas} semanas a partir de ${formatarData(pl.inicio)} · ${resumoDias(pl)}`,
  ];
  if (pl.pendente) cab.push('*Atenção: iniciar somente após liberação médica.*');
  if (pl.seguranca?.length)
    cab.push(
      `*Dores:* ${pl.seguranca.map((r) => r.nome.toLowerCase() + ' ' + r.int + '/10').join(', ')}. Exercícios adaptados: pare se a dor passar de 3/10 e me avise.`,
    );
  const partes = [cab.join('\n')];
  if (qual === 'todas') {
    partes.push(
      '*Semana:* ' +
        pl.semana
          .map(
            (d) =>
              d.dia +
              ' ' +
              ([
                d.treino ? d.treino.rotulo : '',
                d.corrida
                  ? d.corrida.rotulo === 'Ae'
                    ? 'aeróbio'
                    : 'corrida ' + d.corrida.rotulo
                  : '',
              ]
                .filter(Boolean)
                .join('+') || '–'),
          )
          .join(' · '),
    );
    if (pl.corrida) partes.push(textoCorrida(pl.corrida, 'primeira'));
    if (pl.rotacao) partes.push('_' + rotacaoTxt(pl) + '_');
    if (pl.fasesForca)
      partes.push(
        '*Fases da musculação:* ' +
          pl.fasesForca
            .map(
              (f) =>
                `${f.nome} (S${f.de}${f.ate > f.de ? '–' + f.ate : ''}${f.nome !== 'Deload' ? ': ' + f.repsP + ' rep., RIR ' + f.rir : ''})`,
            )
            .join(' → '),
      );
    if (textoMacrociclo(pl)) partes.push('_Macrociclo: ' + textoMacrociclo(pl) + '_');
    pl.sessoes.forEach((s) => partes.push(textoSessao(s, videos)));
    if (pl.mobilidade)
      partes.push(
        `*${pl.mobilidade.titulo}* (${pl.mobilidade.duracao})\n_${pl.mobilidade.nota}_\n` +
          pl.mobilidade.itens.map((x) => `• ${x.nome}: ${x.dose}`).join('\n'),
      );
    (
      (pl.condicionamento ?? []) as {
        titulo: string;
        nome: string;
        min: string;
        intensidade: string;
      }[]
    ).forEach((c) => partes.push(`*${c.titulo}*\n${c.nome} · ${c.min}\n${c.intensidade}`));
    const compl = (pl.aerobio as { complementoTxt?: string } | undefined)?.complementoTxt;
    if (compl) partes.push('_Aeróbio extra:_ ' + compl);
    const dia = pl.diastase as Diastase | undefined;
    if (dia?.etapas) {
      const e = dia.etapas[dia.etapa - 1];
      partes.push(
        `*Diástase: etapa ${e.n} (${e.nome})*\n${e.objetivo}\n_Para avançar:_ ${e.criterio}\nSolte o ar no esforço; se a barriga abaular, reduza a carga.`,
      );
    }
    if (pl.progressao.length)
      partes.push(
        '*Progressão:* ' + pl.progressao.map((w) => `S${w.semana} ${w.fase}`).join(' · '),
      );
  } else if (qual === 'corrida' && pl.corrida) partes.push(textoCorrida(pl.corrida));
  else if (qual.startsWith('corrida-') && pl.corrida)
    partes.push(textoCorrida(pl.corrida, Number(qual.slice(8))));
  else if (pl.sessoes[Number(qual)]) partes.push(textoSessao(pl.sessoes[Number(qual)], videos));
  const ex = pl.extras;
  const on = op.extrasOn;
  if (on.habitos && ex?.habitos?.length)
    partes.push('*Hábitos*\n' + ex.habitos.map((h) => '• ' + h).join('\n'));
  if (on.alerta && ex?.alerta?.length)
    partes.push('*Sinais de alerta*\n' + ex.alerta.map((h) => '• ' + h).join('\n'));
  if (on.reav && ex?.reavaliacao)
    partes.push(`*Reavaliação:* ${formatarData(ex.reavaliacao.data)}`);
  if (pl.sessoes.length)
    partes.push('_RIR = repetições que ainda daria para fazer ao terminar a série._');
  if (pl.corrida?.modo === 'completo')
    partes.push('_E = fácil · M = maratona · T = limiar · I = intervalado · R = repetição._');
  if (op.assinatura) partes.push('_' + op.assinatura + '_');
  return partes.join('\n\n');
}
