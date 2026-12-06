/**
 * Relatório mensal de um aluno (etapa 1.17): as contas ficam aqui, o PDF e a tela no app do instrutor.
 */
import { adesao, fimDoCiclo, seriesDeCarga } from './acompanhamento';
import type { Avaliacao, Comentario, Ficha, ItemFeito, Registro } from './banco';
import { somarDias } from './formato';

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

/** "2026-12" → "dezembro de 2026" */
export function nomeDoMes(mes: string): string {
  return `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
}

/** Primeiro e último dia do mês (AAAA-MM-DD). */
export function limitesDoMes(mes: string): { inicio: string; fim: string } {
  const [a, m] = mes.split('-').map(Number);
  const ultimo = new Date(a, m, 0).getDate();
  return { inicio: `${mes}-01`, fim: `${mes}-${String(ultimo).padStart(2, '0')}` };
}

/** Os últimos `n` meses até o de `hoje` (o mais recente primeiro). */
export function mesesRecentes(hoje: string, n = 6): string[] {
  let [a, m] = hoje.slice(0, 7).split('-').map(Number);
  const r: string[] = [];
  for (let i = 0; i < n; i++) {
    r.push(`${a}-${String(m).padStart(2, '0')}`);
    m -= 1;
    if (!m) {
      m = 12;
      a -= 1;
    }
  }
  return r;
}

/** Testes físicos que entram no relatório: [chave, nome, unidade, direção boa]. */
export const TESTES_RELATORIO: [string, string, string, number][] = [
  ['flexoes', 'Flexões', 'reps', 1],
  ['prancha', 'Prancha', 's', 1],
  ['sts30', 'Sentar-levantar 30 s', 'reps', 1],
  ['sts5', '5x sentar-levantar', 's', -1],
  ['tug', 'TUG', 's', -1],
  ['preensao', 'Preensão', 'kg', 1],
  ['c6m', 'Caminhada 6 min', 'm', 1],
  ['cooper', 'Cooper 12 min', 'm', 1],
];

export interface Comparacao {
  nome: string;
  unidade: string;
  antes: number | null;
  depois: number;
  /** 1 = melhorou, -1 = piorou, 0 = igual ou neutro */
  sentido: number;
}

export interface CargaDoMes {
  nome: string;
  inicio: number;
  fim: number;
  pontos: { x: string; y: number }[];
}

export interface RelatorioMensal {
  mes: string;
  titulo: string;
  /** Até que dia os treinos previstos foram contados (o mês todo ou até ontem). */
  contadoAte: string;
  frequencia: {
    previstos: number;
    feitos: number;
    pct: number | null;
    diasTreinados: number;
    forca: number;
    corrida: number;
    mobilidade: number;
  };
  /** Avaliação do mês comparada com a anterior. */
  medidas: { data: string; dataAntes: string | null; itens: Comparacao[] } | null;
  cargas: CargaDoMes[];
  corrida: { treinos: number; km: number; tempo: number; ritmo: number | null } | null;
  pse: { media: number; registros: number; maximo: number } | null;
  dores: { regiao: string; vezes: number; maior: number }[];
  comentarios: { data: string; texto: string }[];
  proximos: string[];
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

function comparar(
  nome: string,
  unidade: string,
  antes: number | null,
  depois: number | null,
  direcao: number,
): Comparacao | null {
  if (depois == null) return null;
  const d = antes == null ? 0 : Math.sign(depois - antes) * direcao || 0;
  return { nome, unidade, antes, depois, sentido: d };
}

/**
 * Junta tudo de um mês. Cada ficha conta os treinos previstos só até a ficha seguinte começar
 * (um ciclo novo substitui o anterior). Registros de mobilidade não contam na frequência.
 */
export function relatorioMensal(op: {
  mes: string;
  hoje: string;
  fichas: Pick<Ficha, 'id' | 'inicio' | 'criada_em' | 'plano'>[];
  registros: Registro[];
  avaliacoes: Avaliacao[];
  comentarios?: Comentario[];
  nomeDe: (item: ItemFeito) => string;
}): RelatorioMensal {
  const { inicio, fim } = limitesDoMes(op.mes);
  const ontem = somarDias(op.hoje, -1);
  const ate = fim < ontem ? fim : ontem;
  const doMes = op.registros
    .filter((r) => r.data >= inicio && r.data <= fim)
    .sort((a, b) => a.data.localeCompare(b.data));

  // Frequência
  const fichas = [...op.fichas].sort(
    (a, b) => a.inicio.localeCompare(b.inicio) || a.criada_em.localeCompare(b.criada_em),
  );
  let previstos = 0;
  let feitos = 0;
  fichas.forEach((f, i) => {
    const proxima = fichas[i + 1];
    const limite = proxima ? somarDias(proxima.inicio, -1) : fimDoCiclo(f.plano);
    const ateF = [ate, limite].sort()[0];
    if (ateF < inicio) return;
    const ad = adesao(
      f.plano,
      op.registros.filter((r) => r.ficha_id === f.id),
      ateF,
      f.inicio > inicio ? f.inicio : inicio,
    );
    if (ad) {
      previstos += ad.previstos;
      feitos += ad.feitos;
    }
  });
  const conta = (t: Registro['tipo']) => doMes.filter((r) => r.tipo === t).length;
  const frequencia = {
    previstos,
    feitos,
    pct: previstos ? Math.round((feitos / previstos) * 100) : null,
    diasTreinados: new Set(doMes.map((r) => r.data)).size,
    forca: conta('forca'),
    corrida: conta('corrida'),
    mobilidade: conta('mob'),
  };

  // Medidas: a última avaliação do mês contra a última antes dela
  const avs = [...op.avaliacoes].sort((a, b) => a.data.localeCompare(b.data));
  const doMesAv = avs.filter((a) => a.data >= inicio && a.data <= fim);
  let medidas: RelatorioMensal['medidas'] = null;
  if (doMesAv.length) {
    const depois = doMesAv[doMesAv.length - 1];
    const antes = [...avs].reverse().find((a) => a.data < depois.data) ?? null;
    const itens = [
      comparar('Peso', 'kg', num(antes?.peso), num(depois.peso), 0),
      comparar('Cintura', 'cm', num(antes?.cintura), num(depois.cintura), -1),
      ...TESTES_RELATORIO.map(([k, nome, u, d]) =>
        comparar(nome, u, num(antes?.testes?.[k]), num(depois.testes?.[k]), d),
      ),
    ].filter((x): x is Comparacao => x !== null);
    medidas = { data: depois.data, dataAntes: antes?.data ?? null, itens };
  }

  // Cargas: os exercícios mais registrados no mês
  const cargas = Object.entries(seriesDeCarga(doMes, op.nomeDe))
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([nome, pontos]) => ({
      nome,
      inicio: pontos[0].y,
      fim: pontos[pontos.length - 1].y,
      pontos,
    }));

  // Corrida
  const corridas = doMes.filter((r) => r.tipo === 'corrida');
  const km = corridas.reduce((s, r) => s + (num(r.km) ?? 0), 0);
  const comRitmo = corridas.filter((r) => (num(r.km) ?? 0) > 0 && (num(r.tempo) ?? 0) > 0);
  const kmR = comRitmo.reduce((s, r) => s + num(r.km)!, 0);
  const tempoR = comRitmo.reduce((s, r) => s + num(r.tempo)!, 0);
  const corrida = corridas.length
    ? {
        treinos: corridas.length,
        km: Math.round(km * 10) / 10,
        tempo: corridas.reduce((s, r) => s + (num(r.tempo) ?? 0), 0),
        ritmo: kmR ? Math.round(tempoR / kmR) : null,
      }
    : null;

  // Esforço (PSE) e dores
  const pses = doMes.map((r) => num(r.pse)).filter((x): x is number => x != null);
  const pse = pses.length
    ? {
        media: Math.round((pses.reduce((a, b) => a + b, 0) / pses.length) * 10) / 10,
        registros: pses.length,
        maximo: Math.max(...pses),
      }
    : null;
  const porRegiao = new Map<string, { vezes: number; maior: number }>();
  for (const r of doMes)
    for (const d of Array.isArray(r.dor) ? r.dor : []) {
      const reg = String(d.regiao || 'não informada');
      const x = porRegiao.get(reg) ?? { vezes: 0, maior: 0 };
      x.vezes += 1;
      x.maior = Math.max(x.maior, num(d.intensidade) ?? 0);
      porRegiao.set(reg, x);
    }
  const dores = [...porRegiao.entries()]
    .map(([regiao, x]) => ({ regiao, ...x }))
    .sort((a, b) => b.maior - a.maior || b.vezes - a.vezes);

  // Comentários do instrutor nos treinos do mês
  const dataDe = new Map(doMes.map((r) => [r.id, r.data]));
  const comentarios = (op.comentarios ?? [])
    .filter((c) => dataDe.has(c.registro_id))
    .map((c) => ({ data: dataDe.get(c.registro_id)!, texto: c.texto }))
    .sort((a, b) => a.data.localeCompare(b.data));

  const rel: RelatorioMensal = {
    mes: op.mes,
    titulo: nomeDoMes(op.mes),
    contadoAte: ate,
    frequencia,
    medidas,
    cargas,
    corrida,
    pse,
    dores,
    comentarios,
    proximos: [],
  };
  rel.proximos = proximosPassos(rel, fichas[fichas.length - 1]?.plano, op.hoje);
  return rel;
}

/** Sugestão de próximos passos (o instrutor edita antes de gerar o PDF). */
export function proximosPassos(
  r: RelatorioMensal,
  plano: { inicio: string; semanas: number } | undefined,
  hoje: string,
): string[] {
  const p: string[] = [];
  const f = r.frequencia;
  if (f.pct != null && f.pct < 70)
    p.push(
      `Frequência de ${f.pct}%: vamos combinar dias e horários fixos para chegar perto de 100%.`,
    );
  else if (f.pct != null) p.push(`Ótima frequência (${f.pct}%): manter a rotina.`);
  if (r.dores.length)
    p.push(
      `Dor em ${r.dores.map((d) => d.regiao).join(', ')}: ajustar os exercícios e avisar se piorar.`,
    );
  if (r.pse && r.pse.media >= 8.5)
    p.push('Esforço muito alto na média: ajustar o volume e cuidar do sono e da recuperação.');
  if (r.cargas.some((c) => c.fim > c.inicio))
    p.push('As cargas subiram: seguir a progressão da ficha.');
  if (plano) {
    const fim = fimDoCiclo(plano);
    if (fim >= hoje && fim <= somarDias(hoje, 31))
      p.push(`O ciclo termina em ${fim.split('-').reverse().join('/')}: marcar a reavaliação.`);
    else if (fim < hoje) p.push('O ciclo já terminou: fazer a reavaliação e a ficha nova.');
  }
  if (!p.length) p.push('Seguir a ficha atual e registrar todos os treinos.');
  return p;
}
