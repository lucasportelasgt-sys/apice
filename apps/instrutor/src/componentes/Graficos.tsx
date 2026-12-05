import { seriesDeCarga, type Avaliacao, type Ficha, type Registro } from '@apice/core';
import { EXI } from '@apice/motor';
import { GraficoLinha } from '@apice/ui';
import { valorMetrica } from './TabelaEvolucao';

/** [chave, título, unidade, direção] igual a `graficosAvaliacao()` do app atual. */
const METRICAS_GRAF: [string, string, string, number][] = [
  ['peso', 'Peso', 'kg', 0],
  ['cintura', 'Cintura', 'cm', -1],
  ['flexoes', 'Flexões', 'rep.', 1],
  ['prancha', 'Prancha', 's', 1],
  ['sts30', 'Sentar-levantar 30 s', 'rep.', 1],
  ['tug', 'TUG', 's', -1],
  ['preensao', 'Preensão', 'kg', 1],
  ['c6m', 'Caminhada 6 min', 'm', 1],
  ['cooper', 'Cooper', 'm', 1],
  ['rm_agachamento', '1RM agachamento', 'kg', 1],
  ['rm_supino', '1RM supino', 'kg', 1],
  ['rm_terra', '1RM terra', 'kg', 1],
];

export function nomeDoItem(item: { id: string; nome?: unknown }): string {
  return (typeof item.nome === 'string' && item.nome) || EXI[item.id]?.n || item.id;
}

/** Gráficos de peso, cintura, testes, pressão, VDOT e cargas dos exercícios mais registrados. */
export function Graficos({
  avaliacoes,
  fichas,
  registros,
}: {
  avaliacoes: Avaliacao[];
  fichas: Ficha[];
  registros: Registro[];
}) {
  const num = (v: unknown) => (typeof v === 'number' ? v : null);
  const cargas = Object.entries(seriesDeCarga(registros, nomeDoItem))
    .filter(([, v]) => v.length >= 2)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 4);
  const graficos = [
    ...METRICAS_GRAF.map(([k, t, u, d]) => (
      <GraficoLinha
        key={k}
        titulo={t}
        unidade={u}
        direcao={d}
        pontos={avaliacoes.map((av) => ({ x: av.data, y: num(valorMetrica(av, k)) }))}
      />
    )),
    <GraficoLinha
      key="pas"
      titulo="Pressão sistólica"
      unidade="mmHg"
      direcao={-1}
      pontos={avaliacoes.map((av) => ({ x: av.data, y: av.pa_s }))}
    />,
    <GraficoLinha
      key="vdot"
      titulo="VDOT (corrida)"
      unidade=""
      direcao={1}
      pontos={fichas.map((f) => ({
        x: f.criada_em.slice(0, 10),
        y: f.plano?.corrida?.vdot ?? null,
      }))}
    />,
    ...cargas.map(([nome, pts]) => (
      <GraficoLinha
        key={'c-' + nome}
        titulo={'Carga: ' + nome}
        unidade="kg"
        direcao={1}
        pontos={pts}
      />
    )),
  ];
  return <div className="ap-graficos">{graficos}</div>;
}
