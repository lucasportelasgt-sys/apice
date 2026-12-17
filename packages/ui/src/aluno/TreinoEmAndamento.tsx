/**
 * Treino em andamento: relógio do treino, séries com a última vez e a carga sugerida,
 * descanso que conta sozinho ao marcar a série, vídeo dentro do app, "Avisar o professor"
 * e, no fim, o resumo com o esforço (PSE) em carinhas. O progresso fica guardado no celular
 * até salvar, então fechar o app no meio não perde nada.
 */
import { useEffect, useState } from 'react';
import {
  descansoDoPar,
  AVISOS_PRONTOS,
  ESCALA_PSE,
  TEXTO_ESTADO,
  formatarNumero,
  itensDoAndamento,
  lerNumero,
  linkVideo,
  montarAndamento,
  notaDoTreino,
  passosDaCorrida,
  relogio,
  resumoAndamento,
  segundosDe,
  textoPausa,
  textoUltimaVez,
  videoParaEmbutir,
  type AvisoAluno,
  type Dor,
  type EstadoSync,
  type ExercicioAndamento,
  type ItemFeito,
  type MapaVideos,
  type Registro,
} from '@apice/core';
import { DOR_REGIOES, type Plano, type TreinoDoDia } from '@apice/motor';
import { Botao, Mensagem } from '../componentes';
import { Janela, JanelaConfirmar } from '../janela';

export interface TreinoParaSalvar {
  itens: ItemFeito[];
  pse: number | null;
  nota: string | null;
  tempo: number | null;
  km: number | null;
  dor: Dor[];
}

interface Progresso {
  inicio: number;
  /** Hora em que o relógio foi pausado; vazio = andando. */
  pausado?: number | null;
  ex: ExercicioAndamento[];
  avisos: AvisoAluno[];
  dor: Dor[];
}

function lerProgresso(chave: string): Progresso | null {
  try {
    const v = localStorage.getItem(chave);
    return v ? (JSON.parse(v) as Progresso) : null;
  } catch {
    return null;
  }
}

/** Segundos desde `inicio` (parados em `pausado`), atualizados a cada segundo. */
function useSegundos(inicio: number | null, pausado: number | null) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (inicio == null || pausado != null) return;
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [inicio, pausado]);
  return inicio == null ? 0 : Math.max(0, Math.round(((pausado ?? agora) - inicio) / 1000));
}

export function TreinoEmAndamento({
  plano,
  t,
  tipo,
  registros,
  videos,
  chave,
  aoSalvar,
  aoSair,
}: {
  plano: Plano;
  t: TreinoDoDia;
  tipo: 'forca' | 'corrida';
  registros: Pick<Registro, 'data' | 'tipo' | 'itens'>[];
  videos: MapaVideos;
  /** Onde o progresso fica guardado no celular. */
  chave: string;
  /** Grava (no celular e, com internet, no servidor) e diz como ficou. */
  aoSalvar: (r: TreinoParaSalvar) => Promise<EstadoSync>;
  aoSair: () => void;
}) {
  const [p, setP] = useState<Progresso>(
    () =>
      lerProgresso(chave) ?? {
        inicio: Date.now(),
        ex: tipo === 'forca' ? montarAndamento(plano, t, registros) : [],
        avisos: [],
        dor: [],
      },
  );
  const [etapa, setEtapa] = useState<'treino' | 'fim' | 'salvo'>('treino');
  const [descanso, setDescanso] = useState<{ ate: number; total: number } | null>(null);
  const [video, setVideo] = useState<{ nome: string; url: string } | null>(null);
  const [avisar, setAvisar] = useState(false);
  const [recado, setRecado] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoSync | null>(null);
  const [zerar, setZerar] = useState(false);
  const pausado = p.pausado ?? null;
  const segundos = useSegundos(etapa === 'treino' ? p.inicio : null, pausado);
  const [tempoFinal, setTempoFinal] = useState(0);

  useEffect(() => {
    if (etapa === 'salvo') return;
    try {
      localStorage.setItem(chave, JSON.stringify(p));
    } catch {
      /* sem espaço: segue só na memória */
    }
  }, [chave, p, etapa]);

  /** Ao continuar, o começo anda o tanto que ficou pausado. */
  const alternarPausa = () =>
    setP((v) =>
      v.pausado == null
        ? { ...v, pausado: Date.now() }
        : { ...v, inicio: v.inicio + Date.now() - v.pausado, pausado: null },
    );
  function zerarTempo() {
    const agora = Date.now();
    setP((v) => ({ ...v, inicio: agora, pausado: v.pausado == null ? null : agora }));
    setZerar(false);
  }

  const mudarSerie = (i: number, j: number, campo: Partial<ExercicioAndamento['series'][0]>) =>
    setP((v) => ({
      ...v,
      ex: v.ex.map((e, a) =>
        a !== i ? e : { ...e, series: e.series.map((s, b) => (b === j ? { ...s, ...campo } : s)) },
      ),
    }));

  function marcar(i: number, j: number) {
    const e = p.ex[i];
    const feita = !e.series[j].feita;
    mudarSerie(i, j, { feita });
    if (feita && e.pausa) setDescanso({ ate: Date.now() + e.pausa * 1000, total: e.pausa });
  }

  const juntarTreino = (extra: Partial<TreinoParaSalvar> = {}): TreinoParaSalvar => ({
    itens: itensDoAndamento(p.ex),
    pse: null,
    nota: notaDoTreino('', p.avisos),
    tempo: segundos || null,
    km: null,
    dor: p.dor,
    ...extra,
  });

  async function enviarAviso(aviso: AvisoAluno | null, dor: Dor | null) {
    const novo = {
      ...p,
      avisos: aviso ? [...p.avisos, aviso] : p.avisos,
      dor: dor ? [...p.dor, dor] : p.dor,
    };
    setP(novo);
    setAvisar(false);
    const e = await aoSalvar({
      ...juntarTreino(),
      nota: notaDoTreino('', novo.avisos),
      dor: novo.dor,
    });
    setRecado(
      e === 'enviado'
        ? 'Aviso enviado ao professor.'
        : 'Aviso salvo no celular. Vai para o professor quando tiver internet.',
    );
  }

  if (etapa !== 'treino')
    return (
      <Fim
        tipo={tipo}
        t={t}
        tempo={tempoFinal}
        resumo={resumoAndamento(p.ex, registros, t.data)}
        estado={estado}
        salvo={etapa === 'salvo'}
        aoVoltar={() => setEtapa('treino')}
        aoSair={aoSair}
        aoSalvar={async (pse, texto, km, tempo) => {
          const e = await aoSalvar(
            juntarTreino({ pse, nota: notaDoTreino(texto, p.avisos), km, tempo }),
          );
          setEstado(e);
          setEtapa('salvo');
          try {
            localStorage.removeItem(chave);
          } catch {
            /* nada */
          }
        }}
      />
    );

  const titulo =
    tipo === 'forca' && t.forca
      ? `Treino ${t.forca.letra} · ${t.forca.nome}`
      : (t.corrida?.titulo ?? 'Corrida');

  return (
    <div className="ap-al-andamento">
      <div className="ap-al-andamento__topo">
        <h1 className="ap-al-treino__titulo">{titulo}</h1>
        <Botao variante="secundario" onClick={() => setAvisar(true)}>
          Avisar o professor
        </Botao>
      </div>
      <div className="ap-al-tempo">
        <span
          className={`ap-al-relogio${pausado != null ? ' ap-al-relogio--pausado' : ''}`}
          aria-label={`Tempo de treino ${relogio(segundos)}${pausado != null ? ', pausado' : ''}`}
        >
          {relogio(segundos)}
        </span>
        <Botao variante="secundario" className="ap-botao--curto" onClick={alternarPausa}>
          {pausado != null ? '▶ Continuar' : '⏸ Pausar'}
        </Botao>
        <Botao
          variante="secundario"
          className="ap-botao--curto"
          aria-label="Zerar o tempo"
          onClick={() => setZerar(true)}
        >
          ↺ Zerar
        </Botao>
      </div>
      {recado ? <Mensagem tipo="sucesso">{recado}</Mensagem> : null}

      {tipo === 'corrida' && t.corrida ? (
        <ol className="ap-al-passos ap-al-treino">
          {passosDaCorrida(t.corrida.partes).map((s) => (
            <li key={s.titulo}>
              <b>{s.titulo}</b>
              <span>{s.texto}</span>
            </li>
          ))}
        </ol>
      ) : null}

      {p.ex.map((e, i) => {
        const v = linkVideo(videos, e.id, e.nome);
        const ultima = textoUltimaVez(e.ultima);
        return (
          <section key={e.id + i} className="ap-al-treino ap-al-exa" aria-label={e.nome}>
            <div className="ap-al-exa__cab">
              <h2 className="ap-al-exa__nome">
                {e.par ? `${e.par} · ` : ''}
                {e.nome}
              </h2>
              <button
                type="button"
                className="ap-botao-icone"
                aria-label={`Ver vídeo de ${e.nome}`}
                onClick={() => setVideo({ nome: e.nome, url: v.url })}
              >
                ▶
              </button>
            </div>
            <p className="ap-pequeno ap-suave">
              Meta: {e.series.length} × {e.alvo}
              {e.cadencia ? ` · ${e.cadencia}` : ''}
              {e.par
                ? ` · ${descansoDoPar(e.par, textoPausa(e.pausa))}`
                : e.pausa
                  ? ` · descanso ${textoPausa(e.pausa)}`
                  : ''}
            </p>
            {e.tecnica ? (
              <p className="ap-pequeno">
                <strong>{e.tecnica}</strong>
                {e.tecnicaComo ? ` ${e.tecnicaComo}` : ''}
              </p>
            ) : null}
            {ultima ? (
              <p className="ap-pequeno">
                Última vez: {ultima}
                {e.sugestao ? <span className="ap-suave"> · {e.sugestao.texto}</span> : null}
              </p>
            ) : null}
            <div className="ap-al-series" role="table" aria-label={`Séries de ${e.nome}`}>
              <div role="row" className="ap-al-serie ap-al-serie--cab">
                <span role="columnheader">Série</span>
                <span role="columnheader">kg</span>
                <span role="columnheader">Reps</span>
                <span role="columnheader">Feito</span>
              </div>
              {e.series.map((s, j) => (
                <div
                  role="row"
                  key={j}
                  className={`ap-al-serie${s.feita ? ' ap-al-serie--feita' : ''}`}
                >
                  <span role="cell">{j + 1}</span>
                  <span role="cell">
                    <input
                      aria-label={`Carga da série ${j + 1} de ${e.nome} (kg)`}
                      inputMode="decimal"
                      value={s.kg}
                      onChange={(ev) => mudarSerie(i, j, { kg: ev.target.value })}
                    />
                  </span>
                  <span role="cell">
                    <input
                      aria-label={`Repetições da série ${j + 1} de ${e.nome}`}
                      inputMode="numeric"
                      placeholder={e.alvo}
                      value={s.reps}
                      onChange={(ev) => mudarSerie(i, j, { reps: ev.target.value })}
                    />
                  </span>
                  <span role="cell">
                    <button
                      type="button"
                      className="ap-al-check"
                      aria-pressed={s.feita}
                      aria-label={`Série ${j + 1} de ${e.nome} feita`}
                      onClick={() => marcar(i, j)}
                    >
                      ✓
                    </button>
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="ap-link-toque"
              onClick={() =>
                setP((x) => ({
                  ...x,
                  ex: x.ex.map((y, a) =>
                    a !== i
                      ? y
                      : {
                          ...y,
                          series: [
                            ...y.series,
                            { kg: y.series.at(-1)?.kg ?? '', reps: '', feita: false },
                          ],
                        },
                  ),
                }))
              }
            >
              + Adicionar série
            </button>
          </section>
        );
      })}

      <div className="ap-al-andamento__fim">
        <Botao
          onClick={() => {
            setTempoFinal(segundos);
            setDescanso(null);
            setEtapa('fim');
          }}
        >
          Finalizar treino
        </Botao>
        <Botao variante="secundario" onClick={aoSair}>
          Voltar sem finalizar
        </Botao>
      </div>

      {descanso ? <Descanso d={descanso} aoTerminar={() => setDescanso(null)} /> : null}

      <Janela aberta={!!video} titulo={video?.nome ?? 'Vídeo'} aoFechar={() => setVideo(null)}>
        {video ? <Video url={video.url} nome={video.nome} /> : null}
      </Janela>
      <JanelaConfirmar
        aberta={zerar}
        titulo="Zerar o tempo?"
        textoConfirmar="Zerar"
        aoConfirmar={zerarTempo}
        aoFechar={() => setZerar(false)}
      >
        <p>O relógio volta para 00:00. As séries que você marcou continuam.</p>
      </JanelaConfirmar>
      <Janela aberta={avisar} titulo="Avisar o professor" aoFechar={() => setAvisar(false)}>
        {avisar ? <Avisar exercicios={p.ex.map((e) => e.nome)} aoEnviar={enviarAviso} /> : null}
      </Janela>
    </div>
  );
}

function Descanso({
  d,
  aoTerminar,
}: {
  d: { ate: number; total: number };
  aoTerminar: () => void;
}) {
  const [agora, setAgora] = useState(() => Date.now());
  const falta = Math.max(0, Math.ceil((d.ate - agora) / 1000));
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (falta > 0) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate?.(300);
    aoTerminar();
  }, [falta, aoTerminar]);
  return (
    <div className="ap-al-descanso" role="status" aria-live="polite">
      <span>
        Descanso <b>{relogio(falta)}</b>
      </span>
      <span className="ap-al-descanso__barra" aria-hidden="true">
        <span style={{ width: `${(falta / d.total) * 100}%` }} />
      </span>
      <button type="button" className="ap-botao ap-botao--secundario" onClick={aoTerminar}>
        Pular
      </button>
    </div>
  );
}

function Video({ url, nome }: { url: string; nome: string }) {
  const embutir = videoParaEmbutir(url);
  if (embutir)
    return (
      <div className="ap-al-video">
        <iframe
          src={embutir}
          title={`Vídeo: ${nome}`}
          allow="encrypted-media; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  return (
    <>
      <p>Este vídeo abre fora do app.</p>
      <a className="ap-botao ap-botao--principal" href={url} target="_blank" rel="noreferrer">
        Abrir o vídeo
      </a>
    </>
  );
}

function Avisar({
  exercicios,
  aoEnviar,
}: {
  exercicios: string[];
  aoEnviar: (aviso: AvisoAluno | null, dor: Dor | null) => Promise<void>;
}) {
  const [exercicio, setExercicio] = useState('');
  const [opcao, setOpcao] = useState<string>('');
  const [regiao, setRegiao] = useState('');
  const [nota, setNota] = useState<number | null>(null);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const dor = opcao === 'dor';
  const outro = opcao === 'outro';
  const pronto = dor ? !!regiao && nota != null : outro ? !!texto.trim() : !!opcao;

  async function enviar() {
    setEnviando(true);
    const nomeRegiao = DOR_REGIOES[regiao as keyof typeof DOR_REGIOES] ?? regiao;
    try {
      if (dor)
        await aoEnviar(
          {
            exercicio,
            texto: `Senti dor (${nomeRegiao}, ${nota}/10)${texto.trim() ? ': ' + texto.trim() : ''}`,
          },
          {
            regiao,
            intensidade: nota!,
            ...(texto.trim() ? { obs: texto.trim() } : {}),
          },
        );
      else await aoEnviar({ exercicio, texto: outro ? texto.trim() : opcao }, null);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="ap-form">
      <div className="ap-campo">
        <label htmlFor="aviso-ex">Sobre</label>
        <select id="aviso-ex" value={exercicio} onChange={(e) => setExercicio(e.target.value)}>
          <option value="">O treino todo</option>
          {exercicios.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <div className="ap-al-opcoes" role="group" aria-label="O que aconteceu">
        {[['dor', 'Senti dor'], ...AVISOS_PRONTOS.map((a) => [a, a]), ['outro', 'Escrever']].map(
          ([v, l]) => (
            <button
              key={v}
              type="button"
              className={`ap-seg__opcao${opcao === v ? ' ap-seg__opcao--marcada' : ''}`}
              aria-pressed={opcao === v}
              onClick={() => setOpcao(v)}
            >
              {l}
            </button>
          ),
        )}
      </div>
      {dor ? (
        <>
          <div className="ap-campo">
            <label htmlFor="aviso-regiao">Onde dói?</label>
            <select id="aviso-regiao" value={regiao} onChange={(e) => setRegiao(e.target.value)}>
              <option value="">Escolha</option>
              {Object.entries(DOR_REGIOES).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
              <option value="outra">Outro lugar</option>
            </select>
          </div>
          <div className="ap-campo">
            <span className="ap-rotulo" id="aviso-nota">
              Quanto dói? (0 = nada, 10 = a pior dor)
            </span>
            <div className="ap-al-notas" role="radiogroup" aria-labelledby="aviso-nota">
              {Array.from({ length: 11 }, (_, n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={nota === n}
                  className={`ap-seg__opcao${nota === n ? ' ap-seg__opcao--marcada' : ''}`}
                  onClick={() => setNota(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          {nota != null && nota >= 7 ? (
            <Mensagem tipo="erro">
              Dor forte: pare este exercício agora. O professor recebe o aviso com destaque.
            </Mensagem>
          ) : null}
        </>
      ) : null}
      {dor || outro ? (
        <div className="ap-campo">
          <label htmlFor="aviso-texto">{dor ? 'Quer contar mais? (opcional)' : 'Seu recado'}</label>
          <textarea
            id="aviso-texto"
            rows={3}
            maxLength={500}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </div>
      ) : null}
      <Botao disabled={!pronto || enviando} onClick={enviar}>
        {enviando ? 'Enviando…' : 'Enviar aviso'}
      </Botao>
    </div>
  );
}

function Fim({
  tipo,
  t,
  tempo,
  resumo,
  estado,
  salvo,
  aoVoltar,
  aoSair,
  aoSalvar,
}: {
  tipo: 'forca' | 'corrida';
  t: TreinoDoDia;
  tempo: number;
  resumo: ReturnType<typeof resumoAndamento>;
  estado: EstadoSync | null;
  salvo: boolean;
  aoVoltar: () => void;
  aoSair: () => void;
  aoSalvar: (
    pse: number | null,
    texto: string,
    km: number | null,
    tempo: number | null,
  ) => Promise<void>;
}) {
  const [pse, setPse] = useState<number | null>(null);
  const [texto, setTexto] = useState('');
  const [km, setKm] = useState(t.corrida?.km ? formatarNumero(t.corrida.km) : '');
  const [tempoTxt, setTempoTxt] = useState(relogio(tempo));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (salvo)
    return (
      <div className="ap-al-andamento">
        <h1 className="ap-titulo">Treino salvo!</h1>
        <Mensagem tipo="sucesso">
          {estado ? TEXTO_ESTADO[estado] : 'Salvo'}
          {estado === 'pendente' ? '. Vai para o professor quando tiver internet.' : '.'}
        </Mensagem>
        <p />
        <Botao onClick={aoSair}>Voltar ao início</Botao>
      </div>
    );

  const escolhido = ESCALA_PSE.find((x) => x.n === pse);
  return (
    <div className="ap-al-andamento">
      <h1 className="ap-titulo">Fim do treino</h1>
      <div className="ap-al-numeros">
        <div className="ap-cartao">
          <span className="ap-pequeno ap-suave">Tempo</span>
          <b className="ap-al-destaque">{relogio(tempo)}</b>
        </div>
        {tipo === 'forca' ? (
          <div className="ap-cartao">
            <span className="ap-pequeno ap-suave">Séries feitas</span>
            <b className="ap-al-destaque">
              {resumo.seriesFeitas} de {resumo.seriesTotal}
            </b>
          </div>
        ) : null}
      </div>
      {resumo.recordes.map((r) => (
        <p key={r} className="ap-al-recorde">
          🏆 Recorde de carga: {r}
        </p>
      ))}
      {tipo === 'corrida' ? (
        <div className="ap-grade">
          <div className="ap-campo">
            <label htmlFor="fim-km">Distância (km)</label>
            <input
              id="fim-km"
              inputMode="decimal"
              value={km}
              onChange={(e) => setKm(e.target.value)}
            />
          </div>
          <div className="ap-campo">
            <label htmlFor="fim-tempo">Tempo (min:seg)</label>
            <input
              id="fim-tempo"
              inputMode="numeric"
              value={tempoTxt}
              onChange={(e) => setTempoTxt(e.target.value)}
            />
          </div>
        </div>
      ) : null}
      <div className="ap-campo">
        <span className="ap-rotulo" id="fim-pse">
          Quanto esforço foi o treino?
        </span>
        <div className="ap-al-pse" role="radiogroup" aria-labelledby="fim-pse">
          {ESCALA_PSE.map((x) => (
            <button
              key={x.n}
              type="button"
              role="radio"
              aria-checked={pse === x.n}
              aria-label={`${x.n}: ${x.texto}`}
              className={`ap-al-pse__op${pse === x.n ? ' ap-al-pse__op--marcada' : ''}`}
              onClick={() => setPse(x.n)}
            >
              <span aria-hidden="true">{x.rosto}</span>
              <b>{x.n}</b>
            </button>
          ))}
        </div>
        <p className="ap-pequeno ap-suave" aria-live="polite">
          {escolhido
            ? `${escolhido.n} · ${escolhido.texto}`
            : '0 = nada cansativo, 10 = o máximo que você aguenta'}
        </p>
      </div>
      <div className="ap-campo">
        <label htmlFor="fim-recado">Recado para o professor (opcional)</label>
        <textarea
          id="fim-recado"
          rows={3}
          maxLength={1000}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      </div>
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      <Botao
        disabled={salvando || pse == null}
        onClick={async () => {
          setSalvando(true);
          setErro(null);
          try {
            await aoSalvar(
              pse,
              texto,
              tipo === 'corrida' ? lerNumero(km) : null,
              tipo === 'corrida' ? segundosDe(tempoTxt) : tempo || null,
            );
          } catch (e) {
            setErro(e instanceof Error ? e.message : 'Não deu para salvar. Tente de novo.');
          } finally {
            setSalvando(false);
          }
        }}
      >
        {salvando ? 'Salvando…' : 'Salvar treino'}
      </Botao>
      <Botao variante="secundario" onClick={aoVoltar}>
        Voltar ao treino
      </Botao>
    </div>
  );
}
