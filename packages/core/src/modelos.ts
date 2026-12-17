/**
 * Modelos de ficha do instrutor, iguais aos do app atual (referencia/app-atual/app.js, "Modelos do professor").
 *
 * O modelo guarda só os treinos de força (sessões), a semana e a rotação. Ao aplicar em outro aluno,
 * cada exercício é conferido com a anamnese dele (`permitido` do motor); o que não for seguro é trocado
 * pelo primeiro substituto seguro (`substitutos`) ou removido, e a lista de trocas é mostrada.
 * Aquecimento, alertas, corrida e progressão continuam os da ficha do aluno.
 */
import {
  EXI,
  ajustarParaAluno,
  herdarExtras,
  montarItem,
  permitido,
  substitutos,
  volumeSemanal,
  type Contexto,
  type DiaModelo,
  type Item,
  type Plano,
  type Sessao,
} from '@apice/motor';

/** O que fica guardado em `modelos.plano`. */
export interface PlanoModelo {
  sessoes: Sessao[];
  semana: Pick<DiaModelo, 'dia' | 'treino'>[];
  rotacao: Plano['rotacao'] | null;
  objetivoNome: string;
  localNome: string;
  /** Nome do aluno da ficha de origem. */
  origem: string;
}

const LETRA = /^[A-F]$/;

export function planoDoModelo(pl: Plano): PlanoModelo {
  return {
    sessoes: structuredClone(pl.sessoes),
    semana: pl.semana.map((d) => ({
      dia: d.dia,
      treino: d.treino && LETRA.test(d.treino.rotulo) ? structuredClone(d.treino) : null,
    })),
    rotacao: pl.rotacao ? structuredClone(pl.rotacao) : null,
    objetivoNome: pl.objetivoNome,
    localNome: pl.localNome,
    origem: pl.aluno,
  };
}

export const nomeSugeridoModelo = (pl: Plano) =>
  `${pl.objetivoNome} · ${pl.sessoes.length} treinos · ${pl.localNome}`;

export interface ModeloAplicado {
  plano: Plano;
  /** "Supino reto → Flexão de braço" ou "Salto: removido (sem opção segura)". */
  trocas: string[];
}

export function aplicarModelo(
  pl: Plano,
  md: { nome: string; plano: PlanoModelo },
  ctx: Contexto,
): ModeloAplicado {
  const sessoes = structuredClone(md.plano.sessoes);
  const trocas: string[] = [];
  sessoes.forEach((s) =>
    (s.blocos ?? []).forEach((b) => {
      b.itens = b.itens
        .map((it): Item | null => {
          const e = it.id ? EXI[it.id] : undefined;
          if (!e || permitido(e, ctx)) return it;
          const alt = substitutos(it.id, ctx, 1)[0];
          if (!alt) {
            trocas.push(`${it.nome}: removido (sem opção segura)`);
            return null;
          }
          const novo = montarItem(EXI[alt], it.papel, ctx, 1, s.zona);
          novo.series = it.series;
          if (b.tipo === 'circuito') {
            novo.reps = it.reps;
            novo.pausa = it.pausa;
            novo.esforco = it.esforco;
          }
          trocas.push(`${it.nome} → ${novo.nome}`);
          return herdarExtras(novo, it, pl, ctx);
        })
        .filter((x): x is Item => x !== null);
    }),
  );
  sessoes.forEach((s) => {
    s.blocos = (s.blocos ?? []).filter((b) => b.itens.length);
  });
  const novo = structuredClone(pl);
  const nAntes = novo.sessoes.length;
  novo.sessoes = sessoes;
  novo.rotacao = md.plano.rotacao ?? undefined;
  if (sessoes.length !== nAntes || md.plano.rotacao)
    novo.semana = novo.semana.map((d, i) => ({
      ...d,
      treino:
        md.plano.semana[i]?.treino ?? (d.treino && !LETRA.test(d.treino.rotulo) ? d.treino : null),
    }));
  const pesos = novo.rotacao
    ? sessoes.map(
        (x) => novo.semana.filter((d) => d.treino && d.treino.rotulo === x.letra).length || 1,
      )
    : null;
  novo.volume = volumeSemanal(sessoes, pesos);
  // O modelo pode ter vindo de outro perfil: biset, técnicas e cadência seguem a anamnese deste aluno
  ajustarParaAluno(novo, ctx);
  novo.regras = [
    ...(novo.regras ?? []),
    {
      texto: `Treinos do modelo "${md.nome}", conferidos com a anamnese deste aluno${trocas.length ? ': ' + trocas.length + ' troca(s) por segurança' : ''}.`,
      ref: '',
    },
  ];
  return { plano: novo, trocas };
}
