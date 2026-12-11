import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { NOMES_APPS, formatarData, hojeISO, timersDoDia, type TimerDoDia } from '@apice/core';
import { treinoDoDia } from '@apice/motor';
import {
  mmss,
  normalizar,
  porExtenso,
  tempoTotal,
  type Sinais,
  type TreinoTimer,
} from '@apice/timer-core';
import { Botao, Campo, Cartao, Mensagem, Pagina, TimerTreino, prepararSinais } from '@apice/ui';
import { Estrutura } from './Estrutura';
import { useDadosAluno } from './useDadosAluno';

const CHAVE = 'apice-timer-livre';
const DESCANSOS = [30, 45, 60, 90, 120, 180];

type CampoLivre = 'exercicios' | 'execucao' | 'transicao' | 'passagens' | 'descanso' | 'preparar';
type Livre = Record<CampoLivre, string>;

const PADRAO: Livre = {
  exercicios: '3',
  execucao: '40',
  transicao: '20',
  passagens: '3',
  descanso: '60',
  preparar: '10',
};
const ROTULOS: [CampoLivre, string][] = [
  ['exercicios', 'Exercícios'],
  ['passagens', 'Voltas'],
  ['execucao', 'Execução (s)'],
  ['transicao', 'Troca (s)'],
  ['descanso', 'Descanso entre voltas (s)'],
  ['preparar', 'Preparar (s)'],
];

function lerLivre(): Livre {
  try {
    return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') };
  } catch {
    return PADRAO;
  }
}

function treinoLivre(l: Livre): TreinoTimer {
  const n = Math.min(30, Math.max(1, Math.round(Number(l.exercicios)) || 1));
  return normalizar({
    nome: 'Treino livre',
    iniciar: l.preparar,
    blocos: [
      {
        nome: 'Volta',
        exercicios: Array.from({ length: n }, (_, i) => ({
          nome: `Exercício ${i + 1}`,
          execucao: l.execucao,
          transicao: l.transicao,
        })),
        passagens: l.passagens,
        descansoPassagens: l.descanso,
      },
    ],
  });
}

const timerDescanso = (seg: number): TreinoTimer =>
  normalizar({
    nome: 'Descanso',
    iniciar: 0,
    blocos: [{ nome: 'Descanso', exercicios: [{ nome: 'Descanso', execucao: seg, transicao: 0 }] }],
  });

interface Rodando {
  treino: TreinoTimer;
  sinais: Sinais;
  doDia?: TimerDoDia;
}

/** Aba Timer: o treino do dia já preenchido, descanso rápido e o modo livre. */
export function TelaTimer() {
  const [busca] = useSearchParams();
  const ir = useNavigate();
  const { dados } = useDadosAluno();
  const [rodando, setRodando] = useState<Rodando | null>(null);
  const [livre, setLivre] = useState(lerLivre);

  const hoje = hojeISO();
  const pedido = busca.get('dia') ?? '';
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(pedido) ? pedido : hoje;
  const plano = dados?.ficha?.plano;
  const doDia = plano ? timersDoDia(plano, treinoDoDia(plano, dia)) : [];
  const previa = treinoLivre(livre);

  const iniciar = (treino: TreinoTimer, t?: TimerDoDia) =>
    setRodando({ treino, sinais: prepararSinais(), doDia: t });

  function mudar(campo: CampoLivre, valor: string) {
    const novo = { ...livre, [campo]: valor };
    setLivre(novo);
    try {
      localStorage.setItem(CHAVE, JSON.stringify(novo));
    } catch {
      /* só não lembra na próxima vez */
    }
  }

  if (rodando)
    return (
      <Pagina titulo={NOMES_APPS.aluno}>
        <TimerTreino
          treino={rodando.treino}
          corrida={rodando.doDia?.tipo === 'corrida'}
          sinais={rodando.sinais}
          aoSair={() => setRodando(null)}
          aoRegistrar={
            rodando.doDia && dia <= hoje
              ? () => ir(`/treino/${dia}/${rodando.doDia!.tipo}`)
              : undefined
          }
        />
      </Pagina>
    );

  return (
    <Estrutura>
      <h1 className="ap-titulo">Timer</h1>
      <Cartao titulo={dia === hoje ? 'Treino de hoje' : `Treino de ${formatarData(dia)}`}>
        {doDia.length ? (
          doDia.map((t) => (
            <div key={t.tipo} className="ap-timer-opcao">
              <p>
                <b>{t.titulo}</b>
                <br />
                <span className="ap-pequeno ap-suave">{porExtenso(tempoTotal(t.treino))}</span>
              </p>
              <Botao onClick={() => iniciar(t.treino, t)}>▶ Iniciar</Botao>
            </div>
          ))
        ) : (
          <p className="ap-suave">
            Este dia não tem circuito nem corrida para contar no relógio. Na musculação, o descanso
            já conta sozinho quando você marca cada série.
          </p>
        )}
        {doDia.some((t) => t.tipo === 'corrida') ? (
          <p className="ap-pequeno ap-suave">
            Na corrida, o tempo de cada parte é uma estimativa pelo seu ritmo.
          </p>
        ) : null}
      </Cartao>
      <Cartao titulo="Descanso rápido">
        <div className="ap-timer-descansos">
          {DESCANSOS.map((s) => (
            <Botao
              key={s}
              variante="secundario"
              aria-label={`Descanso de ${porExtenso(s)}`}
              onClick={() => iniciar(timerDescanso(s))}
            >
              {mmss(s)}
            </Botao>
          ))}
        </div>
      </Cartao>
      <Cartao titulo="Modo livre">
        <div className="ap-grade">
          {ROTULOS.map(([k, rotulo]) => (
            <Campo
              key={k}
              rotulo={rotulo}
              inputMode="numeric"
              value={livre[k]}
              onChange={(ev) => mudar(k, ev.target.value.replace(/\D/g, '').slice(0, 4))}
            />
          ))}
        </div>
        {tempoTotal(previa) ? (
          <>
            <p className="ap-suave">Tempo total: {porExtenso(tempoTotal(previa))}</p>
            <Botao onClick={() => iniciar(previa)}>▶ Iniciar treino livre</Botao>
          </>
        ) : (
          <Mensagem>Preencha o tempo de execução.</Mensagem>
        )}
        <p>
          <a className="ap-link-toque" href="../timer/">
            Abrir o timer completo (para salvar vários treinos)
          </a>
        </p>
      </Cartao>
    </Estrutura>
  );
}
