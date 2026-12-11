/**
 * O timer rodando na tela toda: fase, tempo grande, próximo exercício e os sinais (bipe, voz
 * e vibração). A conta do tempo é do `timer-core`, igual à do timer avulso.
 */
import { useEffect, useRef, useState } from 'react';
import {
  Cronometro,
  criarSinais,
  mmss,
  montarSequencia,
  novaMemoriaSinais,
  sinalDoQuadro,
  type Fase,
  type Sinais,
  type TreinoTimer,
} from '@apice/timer-core';
import { Botao } from '../componentes';

/** Na corrida, o "descanso" entre os tiros é trote ou caminhada. */
const nomeDaFase = (f: Fase, corrida: boolean) =>
  corrida && f.tipo === 'descanso' ? 'Trote ou caminhada' : f.titulo;

/** Criado no toque em "Iniciar": o iPhone só libera o som depois de um toque. */
export function prepararSinais(): Sinais {
  const s = criarSinais();
  s.destravar();
  return s;
}

export function TimerTreino({
  treino,
  corrida = false,
  sinais,
  aoSair,
  aoRegistrar,
}: {
  treino: TreinoTimer;
  corrida?: boolean;
  sinais: Sinais;
  aoSair: () => void;
  /** Aparece no fim, quando o timer é do treino do dia. */
  aoRegistrar?: () => void;
}) {
  const [crono] = useState(() => new Cronometro(montarSequencia(treino)));
  const [e, setE] = useState(() => crono.estado());
  const [rodando, setRodando] = useState(false);
  const [parar, setParar] = useState(false);
  const [som, setSom] = useState(sinais.opcoes.som);
  const [voz, setVoz] = useState(sinais.opcoes.voz);
  const mem = useRef(novaMemoriaSinais());

  useEffect(() => {
    const quadro = () => {
      const agora = crono.estado();
      const s = sinalDoQuadro(
        agora,
        crono.rodando(),
        treino,
        mem.current,
        document.visibilityState === 'visible',
      );
      if (s?.tipo === 'troca' && corrida)
        sinais.tocar({ ...s, frase: s.frase.replace('Descanso', 'Trote ou caminhada') });
      else sinais.tocar(s);
      if (agora.concluido && crono.rodando()) {
        crono.pausar();
        sinais.manterTelaAcesa(false);
      }
      setRodando(crono.rodando());
      setE(agora);
    };
    crono.iniciar();
    sinais.manterTelaAcesa(true);
    const id = setInterval(quadro, 100);
    return () => {
      clearInterval(id);
      crono.pausar();
      sinais.manterTelaAcesa(false);
      sinais.calar();
    };
  }, [crono, sinais, treino, corrida]);

  function alternar() {
    if (crono.rodando()) {
      crono.pausar();
      sinais.calar();
      sinais.manterTelaAcesa(false);
    } else {
      sinais.reativarSom();
      crono.iniciar();
      sinais.manterTelaAcesa(true);
    }
    setRodando(crono.rodando());
  }

  if (e.concluido)
    return (
      <div className="ap-timer ap-timer--fim">
        <h1 className="ap-titulo">Treino concluído! 🎉</h1>
        <p className="ap-suave">Tempo de treino: {mmss(crono.tempoTreinado() / 1000)}</p>
        {aoRegistrar ? <Botao onClick={aoRegistrar}>Marcar treino como feito</Botao> : null}
        <Botao variante="secundario" onClick={aoSair}>
          Voltar ao timer
        </Botao>
      </div>
    );

  const f = e.fase!;
  const bloco = treino.blocos[f.bloco];
  return (
    <div className={`ap-timer ap-timer--${f.tipo}`}>
      <p className="ap-timer__topo">
        {treino.nome} · falta {mmss(Math.ceil(e.restanteTotal / 1000))}
      </p>
      <span className="ap-al-barra" aria-hidden="true">
        <span style={{ width: `${e.progresso * 100}%` }} />
      </span>
      <h1 className="ap-timer__fase" aria-live="polite">
        {nomeDaFase(f, corrida)}
      </h1>
      <p className="ap-timer__tempo" role="timer" aria-label="Tempo da etapa">
        {mmss(e.segundoTela)}
      </p>
      <p className="ap-timer__info">
        {bloco && bloco.passagens > 1 ? `${bloco.nome}: ${f.passagem} de ${bloco.passagens}` : ' '}
      </p>
      <p className="ap-timer__info">{f.proximo ? `Próximo: ${f.proximo}` : ' '}</p>
      <Botao className="ap-timer__pausa" onClick={alternar}>
        {rodando ? 'Pausar' : 'Continuar'}
      </Botao>
      <div className="ap-linha-botoes">
        <Botao variante="secundario" onClick={() => crono.voltar()}>
          ⏮ Voltar
        </Botao>
        <Botao variante="secundario" onClick={() => crono.pular()}>
          Pular ⏭
        </Botao>
      </div>
      <div className="ap-linha-botoes">
        <Botao
          variante="secundario"
          aria-pressed={som}
          onClick={() => {
            sinais.mudarOpcao('som', !som);
            setSom(!som);
          }}
        >
          Som: {som ? 'ligado' : 'desligado'}
        </Botao>
        <Botao
          variante="secundario"
          aria-pressed={voz}
          onClick={() => {
            sinais.mudarOpcao('voz', !voz);
            setVoz(!voz);
          }}
        >
          Voz: {voz ? 'ligada' : 'desligada'}
        </Botao>
      </div>
      {parar ? (
        <div className="ap-linha-botoes" role="group" aria-label="Parar o timer?">
          <Botao variante="perigo" onClick={aoSair}>
            Sim, parar
          </Botao>
          <Botao variante="secundario" onClick={() => setParar(false)}>
            Não parar
          </Botao>
        </div>
      ) : (
        <Botao variante="secundario" onClick={() => setParar(true)}>
          Parar
        </Botao>
      )}
    </div>
  );
}
