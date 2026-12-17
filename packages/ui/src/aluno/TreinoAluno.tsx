/**
 * Tela de treino do aluno: abas no topo (Semana de treino, Corrida, Dados e resumo, Ciclo completo)
 * e, na semana, só os dias com treino. Mostra o mínimo: exercício, séries × repetições e pausa.
 * Fica em packages/ui para o instrutor usar a mesma tela em "Ver como o aluno vê".
 */
import { useState } from 'react';
import {
  descansoDoPar,
  adesao,
  dataNoCiclo,
  diasComTreino,
  exerciciosDoDia,
  fimDoCiclo,
  formatarData,
  formatarNumero,
  linkVideo,
  passosDaCorrida,
  semanaDoCiclo,
  segundaDaSemana,
  somarDias,
  textoPausa,
  type Avaliacao,
  type DiaDaSemana,
  type Ficha,
  type MapaVideos,
  type Registro,
  timerDaCorrida,
  timersDoDia,
} from '@apice/core';
import { treinoDoDia, type Plano, type TreinoCorrida, type TreinoDoDia } from '@apice/motor';
import { Botao, Cartao } from '../componentes';
import { Abas } from '../navegacao';

export interface DadosTreinoAluno {
  nome: string;
  ficha: Ficha | null;
  registros: Pick<Registro, 'data' | 'tipo'>[];
  avaliacoes: Pick<Avaliacao, 'data' | 'peso'>[];
  videos: MapaVideos;
}

type Aba = 'semana' | 'corrida' | 'dados' | 'ciclo';

/** Começar o treino do dia (o instrutor, em "Ver como o aluno vê", não passa). */
export type AoComecar = (data: string, tipo: 'forca' | 'corrida') => void;
export type AoTimer = (data: string) => void;

export function TreinoAluno({
  dados,
  hoje,
  aoComecar,
  aoTimer,
}: {
  dados: DadosTreinoAluno;
  hoje: string;
  aoComecar?: AoComecar;
  /** Abre o timer já preenchido com o treino do dia. */
  aoTimer?: AoTimer;
}) {
  const [aba, setAba] = useState<Aba>('semana');
  const plano = dados.ficha?.plano;
  const primeiroNome = dados.nome.split(' ')[0];

  if (!plano?.inicio) {
    return (
      <>
        <p className="ap-al-ola">Olá, {primeiroNome}</p>
        <Cartao titulo="Seu treino">
          <p className="ap-suave">
            O seu professor ainda está montando o seu treino. Assim que ficar pronto, ele aparece
            aqui.
          </p>
        </Cartao>
      </>
    );
  }

  const dataBase = dataNoCiclo(plano, hoje);
  const tHoje = treinoDoDia(plano, dataBase);
  const fase = tHoje?.faseForca?.nome || tHoje?.prog?.fase || tHoje?.fase || '';
  const temCorrida = !!plano.corrida && plano.corrida.modo !== 'pausado';
  const abas: [Aba, string][] = [
    ['semana', 'Semana de treino'],
    ...(temCorrida ? [['corrida', 'Corrida'] as [Aba, string]] : []),
    ['dados', 'Dados e resumo'],
    ['ciclo', 'Ciclo completo'],
  ];

  return (
    <>
      <p className="ap-al-ola">Olá, {primeiroNome}</p>
      <h1 className="ap-al-semana">
        {hoje < plano.inicio
          ? `Seu treino começa em ${formatarData(plano.inicio)}`
          : hoje > fimDoCiclo(plano)
            ? 'Ciclo concluído'
            : `Semana ${semanaDoCiclo(plano, dataBase)} de ${plano.semanas}${fase ? ' · ' + fase : ''}`}
      </h1>
      <Abas rotulo="Partes do treino" abas={abas} atual={aba} aoMudar={setAba} />
      <div role="tabpanel" aria-label={abas.find(([v]) => v === aba)?.[1]}>
        {aba === 'semana' ? (
          <SemanaDeTreino
            plano={plano}
            hoje={hoje}
            videos={dados.videos}
            aoComecar={aoComecar}
            aoTimer={aoTimer}
          />
        ) : null}
        {aba === 'corrida' ? (
          <CorridaPeriodizada plano={plano} hoje={hoje} aoComecar={aoComecar} aoTimer={aoTimer} />
        ) : null}
        {aba === 'dados' ? <DadosResumo dados={dados} plano={plano} hoje={hoje} /> : null}
        {aba === 'ciclo' ? <CicloCompleto plano={plano} hoje={hoje} /> : null}
      </div>
    </>
  );
}

// ---------------- Semana e dias ----------------

/** Semana mostrada e dia escolhido, com o filtro de quais dias aparecem. */
function useSemana(plano: Plano, hoje: string, filtro: (d: DiaDaSemana) => boolean) {
  const [ref, setRef] = useState(() => dataNoCiclo(plano, hoje));
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const dias = diasComTreino(plano, ref).filter(filtro);
  const padrao =
    dias.find((d) => d.data === hoje) ?? dias.find((d) => d.data > hoje) ?? dias[0] ?? null;
  const dia = dias.find((d) => d.data === escolhido) ?? padrao;
  const seg = segundaDaSemana(ref);
  const anterior = somarDias(seg, -1) >= plano.inicio;
  const proxima = somarDias(seg, 7) <= fimDoCiclo(plano);
  const mudar = (n: number) => {
    setRef(somarDias(seg, n * 7));
    setEscolhido(null);
  };
  return {
    dias,
    dia,
    setEscolhido,
    seg,
    semana: semanaDoCiclo(plano, seg),
    anterior,
    proxima,
    mudar,
  };
}

function ChipsDosDias({
  s,
  hoje,
  rotulo,
}: {
  s: ReturnType<typeof useSemana>;
  hoje: string;
  rotulo: string;
}) {
  return (
    <div className="ap-al-dias">
      <div className="ap-al-dias__semana">
        <button
          type="button"
          className="ap-botao-icone"
          aria-label="Semana anterior"
          disabled={!s.anterior}
          onClick={() => s.mudar(-1)}
        >
          ‹
        </button>
        <span>
          Semana {s.semana} · {formatarData(s.seg).slice(0, 5)} a{' '}
          {formatarData(somarDias(s.seg, 6)).slice(0, 5)}
        </span>
        <button
          type="button"
          className="ap-botao-icone"
          aria-label="Próxima semana"
          disabled={!s.proxima}
          onClick={() => s.mudar(1)}
        >
          ›
        </button>
      </div>
      <div className="ap-al-dias__lista" role="group" aria-label={`${rotulo}, semana ${s.semana}`}>
        {s.dias.map((d) => (
          <button
            key={d.data}
            type="button"
            className={`ap-al-dia${d.data === s.dia?.data ? ' ap-al-dia--ativo' : ''}${d.data === hoje ? ' ap-al-dia--hoje' : ''}`}
            aria-pressed={d.data === s.dia?.data}
            aria-label={`${d.curto} ${d.numero}${d.data === hoje ? ', hoje' : ''}`}
            onClick={() => s.setEscolhido(d.data)}
          >
            <span>{d.curto}</span>
            <b>{d.numero}</b>
          </button>
        ))}
        {!s.dias.length ? <p className="ap-suave ap-pequeno">Sem treino nesta semana.</p> : null}
      </div>
    </div>
  );
}

function SemanaDeTreino({
  plano,
  hoje,
  videos,
  aoComecar,
  aoTimer,
}: {
  plano: Plano;
  hoje: string;
  videos: MapaVideos;
  aoComecar?: AoComecar;
  aoTimer?: AoTimer;
}) {
  const s = useSemana(plano, hoje, () => true);
  return (
    <>
      <ChipsDosDias s={s} hoje={hoje} rotulo="Dias com treino" />
      {s.dia ? (
        <TreinoDoDiaAluno
          plano={plano}
          t={s.dia.t}
          hoje={hoje}
          videos={videos}
          aoComecar={aoComecar}
          aoTimer={aoTimer}
        />
      ) : null}
    </>
  );
}

function Marcas({ t, hoje }: { t: TreinoDoDia; hoje: string }) {
  if (t.data !== hoje && !t.deload && !t.reavaliacao) return null;
  return (
    <div className="ap-chips">
      {t.data === hoje ? <span className="ap-chip ap-chip--destaque">Hoje</span> : null}
      {t.deload ? <span className="ap-chip ap-chip--sucesso">Semana leve</span> : null}
      {t.reavaliacao ? <span className="ap-chip ap-chip--aviso">Reavaliação</span> : null}
    </div>
  );
}

function TreinoDoDiaAluno({
  plano,
  t,
  hoje,
  videos,
  aoComecar,
  aoTimer,
}: {
  plano: Plano;
  t: TreinoDoDia;
  hoje: string;
  videos: MapaVideos;
  aoComecar?: AoComecar;
  aoTimer?: AoTimer;
}) {
  // Só dá para começar o treino de hoje ou de um dia que passou (treino atrasado).
  const pode = !!aoComecar && t.data <= hoje;
  const ex = exerciciosDoDia(plano, t);
  const timers = aoTimer ? timersDoDia(plano, t) : [];
  const timerDe = (tipo: 'forca' | 'corrida') =>
    timers.some((x) => x.tipo === tipo) ? () => aoTimer!(t.data) : undefined;
  return (
    <>
      {t.forca ? (
        <section className="ap-al-treino" style={{ borderLeftColor: t.forca.cor }}>
          <Marcas t={t} hoje={hoje} />
          <h2 className="ap-al-treino__titulo">
            Treino {t.forca.letra} · {t.forca.nome}
          </h2>
          <p className="ap-suave ap-pequeno">
            {ex.length} exercícios · cerca de {plano.duracao} min
          </p>
          {ex.some((e) => e.par) ? (
            <p className="ap-pequeno">
              Biset: faça os exercícios do par (A1 e A2) um seguido do outro e descanse só depois do
              par.
            </p>
          ) : null}
          <ul className="ap-al-exs">
            {ex.map((e, i) => {
              const v = linkVideo(videos, e.item.id, e.item.nome);
              return (
                <li key={e.item.id + i}>
                  <details className="ap-al-ex">
                    <summary>
                      <span className="ap-al-ex__nome">
                        {e.par ? <strong className="ap-al-par">{e.par} · </strong> : null}
                        {e.item.nome}
                      </span>
                      <span className="ap-al-ex__presc">
                        {e.circuito ? `${e.series} voltas × ${e.reps}` : `${e.series} × ${e.reps}`}
                        {e.cadencia ? ` · ${e.cadencia}` : ''}
                        {e.par
                          ? ` · ${descansoDoPar(e.par, textoPausa(e.pausa))}`
                          : e.pausa
                            ? ` · ${textoPausa(e.pausa)}`
                            : ''}
                      </span>
                      {e.tecnica ? <span className="ap-al-ex__presc">{e.tecnica}</span> : null}
                    </summary>
                    <div className="ap-al-ex__mais">
                      {e.tecnicaComo ? <p className="ap-pequeno">{e.tecnicaComo}</p> : null}
                      {e.item.esforco ? (
                        <p className="ap-pequeno">Esforço: {e.item.esforco}</p>
                      ) : null}
                      {e.item.dica ? <p className="ap-pequeno">{e.item.dica}</p> : null}
                      {e.item.cuidado ? (
                        <p className="ap-pequeno ap-perigo">Cuidado: {e.item.cuidado}</p>
                      ) : null}
                      <a className="ap-link-toque" href={v.url} target="_blank" rel="noreferrer">
                        {v.meu ? 'Ver o vídeo do professor' : 'Ver como faz (YouTube)'}
                      </a>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
          {pode ? (
            <Botao className="ap-al-comecar" onClick={() => aoComecar!(t.data, 'forca')}>
              ▶ Começar treino
            </Botao>
          ) : null}
          <BotaoTimer aoTocar={timerDe('forca')} />
        </section>
      ) : null}
      {t.corrida ? (
        <CorridaDoDia
          c={t.corrida}
          marcas={!t.forca ? <Marcas t={t} hoje={hoje} /> : null}
          aoComecar={pode ? () => aoComecar!(t.data, 'corrida') : undefined}
          aoTimer={timerDe('corrida')}
        />
      ) : null}
      {t.cond ? (
        <section className="ap-al-treino" style={{ borderLeftColor: t.cond.cor }}>
          {!t.forca && !t.corrida ? <Marcas t={t} hoje={hoje} /> : null}
          <h2 className="ap-al-treino__titulo">Condicionamento · {t.cond.nome}</h2>
          <p className="ap-suave ap-pequeno">Siga o condicionamento combinado com o professor.</p>
        </section>
      ) : null}
      {t.mob ? (
        <section className="ap-al-treino">
          {!t.forca && !t.corrida && !t.cond ? <Marcas t={t} hoje={hoje} /> : null}
          <h2 className="ap-al-treino__titulo">{plano.mobilidade?.titulo || 'Mobilidade'}</h2>
          <p className="ap-suave ap-pequeno">
            {[plano.mobilidade?.duracao, plano.mobilidade?.nota].filter(Boolean).join(' · ') ||
              'Mobilidade leve, sem dor.'}
          </p>
        </section>
      ) : null}
    </>
  );
}

function CorridaDoDia({
  c,
  marcas,
  aoComecar,
  aoTimer,
}: {
  c: TreinoCorrida;
  marcas?: React.ReactNode;
  aoComecar?: () => void;
  aoTimer?: () => void;
}) {
  const passos = passosDaCorrida(c.partes);
  const total = [
    c.min ? `cerca de ${c.min} min` : '',
    c.km ? `${formatarNumero(c.km)} km no total` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <section className="ap-al-treino ap-al-treino--corrida">
      {marcas}
      <h2 className="ap-al-treino__titulo">{c.titulo}</h2>
      {total ? (
        <p className="ap-suave ap-pequeno">{total[0].toUpperCase() + total.slice(1)}</p>
      ) : null}
      <ol className="ap-al-passos">
        {passos.map((p) => (
          <li key={p.titulo}>
            <b>{p.titulo}</b>
            <span>{p.texto}</span>
          </li>
        ))}
      </ol>
      {aoComecar ? (
        <Botao className="ap-al-comecar" onClick={aoComecar}>
          ▶ Começar corrida
        </Botao>
      ) : null}
      <BotaoTimer aoTocar={aoTimer} />
    </section>
  );
}

function BotaoTimer({ aoTocar }: { aoTocar?: () => void }) {
  return aoTocar ? (
    <Botao variante="secundario" className="ap-al-comecar" onClick={aoTocar}>
      Abrir no timer
    </Botao>
  ) : null;
}

// ---------------- Corrida ----------------

function CorridaPeriodizada({
  plano,
  hoje,
  aoComecar,
  aoTimer,
}: {
  plano: Plano;
  hoje: string;
  aoComecar?: AoComecar;
  aoTimer?: AoTimer;
}) {
  const s = useSemana(plano, hoje, (d) => !!d.t.corrida);
  const c = plano.corrida!;
  const sem = c.semanas[s.semana - 1];
  return (
    <>
      <ChipsDosDias s={s} hoje={hoje} rotulo="Dias de corrida" />
      {s.dia?.t.corrida ? (
        <CorridaDoDia
          c={s.dia.t.corrida}
          marcas={<Marcas t={s.dia.t} hoje={hoje} />}
          aoComecar={
            aoComecar && s.dia.data <= hoje ? () => aoComecar(s.dia!.data, 'corrida') : undefined
          }
          aoTimer={
            aoTimer && timerDaCorrida(s.dia.t.corrida) ? () => aoTimer(s.dia!.data) : undefined
          }
        />
      ) : null}
      {sem ? (
        <Cartao titulo={`Semana ${s.semana}: ${sem.faseNome}`}>
          {sem.volume || sem.longao ? (
            <p className="ap-pequeno">
              {[sem.volume && `Volume: ${sem.volume}`, sem.longao && `Longão: ${sem.longao}`]
                .filter(Boolean)
                .join(' · ')}
            </p>
          ) : null}
          {sem.nota ? <p className="ap-pequeno ap-suave">{sem.nota}</p> : null}
        </Cartao>
      ) : null}
      {c.ritmos?.length ? <Ritmos plano={plano} /> : null}
    </>
  );
}

/** Lista de zonas: nome e valor na mesma linha, o uso embaixo. */
function Zonas({ titulo, linhas }: { titulo: string; linhas: [string, string, string][] }) {
  return (
    <Cartao titulo={titulo}>
      <ul className="ap-al-zonas">
        {linhas.map(([nome, valor, uso]) => (
          <li key={nome}>
            <b>{nome}</b>
            <span>{valor}</span>
            {uso ? <small className="ap-suave">{uso}</small> : null}
          </li>
        ))}
      </ul>
    </Cartao>
  );
}

function Ritmos({ plano }: { plano: Plano }) {
  return (
    <Zonas
      titulo="Seus ritmos de corrida"
      linhas={plano.corrida!.ritmos.map((r) => [r.nome, r.ritmo, r.uso])}
    />
  );
}

// ---------------- Dados e resumo ----------------

function DadosResumo({
  dados,
  plano,
  hoje,
}: {
  dados: DadosTreinoAluno;
  plano: Plano;
  hoje: string;
}) {
  const fim = fimDoCiclo(plano);
  const ad = hoje >= plano.inicio ? adesao(plano, dados.registros, hoje > fim ? fim : hoje) : null;
  const pesos = [...dados.avaliacoes]
    .filter((a) => a.peso != null)
    .sort((a, b) => a.data.localeCompare(b.data));
  const peso = pesos.at(-1);
  const dif = pesos.length > 1 ? Number(peso!.peso) - Number(pesos[0].peso) : null;
  const an = (dados.ficha?.anamnese ?? {}) as Record<string, unknown>;
  const cuidados = [
    ...plano.alertas.map((a) => a.texto),
    ...(plano.seguranca ?? []).map((r) => `${r.nome}: ${r.orientacao}`),
  ];
  const sinais = plano.extras?.alerta ?? [];

  return (
    <>
      <Cartao titulo="Seu objetivo">
        <p className="ap-al-destaque">{plano.objetivoNome}</p>
        {an.provaData ? (
          <p className="ap-pequeno ap-suave">Prova: {formatarData(String(an.provaData))}</p>
        ) : null}
      </Cartao>
      <div className="ap-al-numeros">
        <div className="ap-cartao">
          <span className="ap-pequeno ap-suave">Treinos feitos</span>
          <b className="ap-al-destaque">{ad ? `${ad.feitos} de ${ad.previstos}` : '—'}</b>
          {ad ? (
            <span
              className="ap-al-barra"
              role="img"
              aria-label={`${ad.pct}% dos treinos previstos até hoje`}
            >
              <span style={{ width: `${Math.min(100, ad.pct)}%` }} />
            </span>
          ) : null}
        </div>
        <div className="ap-cartao">
          <span className="ap-pequeno ap-suave">Peso</span>
          <b className="ap-al-destaque">{peso ? `${formatarNumero(Number(peso.peso))} kg` : '—'}</b>
          {dif != null && dif !== 0 ? (
            <span className="ap-pequeno ap-suave">
              {dif > 0 ? '+' : '−'}
              {formatarNumero(Math.abs(dif))} kg desde {formatarData(pesos[0].data)}
            </span>
          ) : null}
        </div>
      </div>
      {plano.corrida?.ritmos?.length ? (
        <Ritmos plano={plano} />
      ) : plano.zonaMod?.length === 2 ? (
        <Zonas
          titulo="Seus batimentos no aeróbio"
          linhas={[
            ['Moderado', `${plano.zonaMod[0]}–${plano.zonaMod[1]} bpm`, 'dá para conversar'],
            ...(plano.zonaVig?.length === 2
              ? [
                  ['Forte', `${plano.zonaVig[0]}–${plano.zonaVig[1]} bpm`, 'só frases curtas'] as [
                    string,
                    string,
                    string,
                  ],
                ]
              : []),
          ]}
        />
      ) : null}
      <details className="ap-detalhes ap-cartao ap-al-detalhes">
        <summary>Minha anamnese</summary>
        <ul className="ap-lista-simples">
          <li>Idade: {plano.idade} anos</li>
          {an.peso ? <li>Peso na anamnese: {formatarNumero(Number(an.peso))} kg</li> : null}
          <li>Nível: {plano.nivelNome}</li>
          <li>
            Treinos: {plano.dias} por semana, cerca de {plano.duracao} min
          </li>
          <li>Local: {plano.localNome}</li>
        </ul>
      </details>
      <details className="ap-detalhes ap-cartao ap-al-detalhes">
        <summary>Cuidados do professor</summary>
        {cuidados.length ? (
          <ul className="ap-lista-simples">
            {cuidados.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        ) : (
          <p className="ap-pequeno ap-suave">Nenhum cuidado especial no seu plano.</p>
        )}
        {sinais.length ? (
          <>
            <p className="ap-pequeno">
              <b>Pare e avise o professor se sentir:</b>
            </p>
            <ul className="ap-lista-simples">
              {sinais.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </>
        ) : null}
      </details>
    </>
  );
}

// ---------------- Ciclo completo ----------------

function CicloCompleto({ plano, hoje }: { plano: Plano; hoje: string }) {
  const atual = hoje < plano.inicio ? 0 : semanaDoCiclo(plano, dataNoCiclo(plano, hoje));
  const reav = plano.extras?.reavaliacao?.data;
  return (
    <>
      <p className="ap-pequeno ap-suave">
        De {formatarData(plano.inicio)} a {formatarData(fimDoCiclo(plano))}
        {reav ? ` · reavaliação em ${formatarData(reav)}` : ''}
      </p>
      <ol className="ap-al-ciclo">
        {plano.progressao.map((p) => {
          const t = treinoDoDia(plano, somarDias(plano.inicio, (p.semana - 1) * 7));
          const fase = t?.faseForca?.nome || p.fase;
          const corrida = plano.corrida?.semanas[p.semana - 1];
          return (
            <li
              key={p.semana}
              className={`ap-al-ciclo__sem${p.semana === atual ? ' ap-al-ciclo__sem--atual' : ''}${p.semana < atual ? ' ap-al-ciclo__sem--feita' : ''}`}
              aria-current={p.semana === atual ? 'step' : undefined}
            >
              <span className="ap-al-ciclo__n">{p.semana}</span>
              <div>
                <b>
                  {fase}
                  {p.semana === atual ? ' · esta semana' : ''}
                </b>
                {p.nota ? <p className="ap-pequeno ap-suave">{p.nota}</p> : null}
                {corrida ? (
                  <p className="ap-pequeno ap-suave">
                    Corrida: {corrida.faseNome}
                    {corrida.volume ? ` · ${corrida.volume}` : ''}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
