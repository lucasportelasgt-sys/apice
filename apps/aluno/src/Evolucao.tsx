import { useMemo, useState } from 'react';
import {
  adesao,
  calendarioDoCiclo,
  esforcoPorDia,
  formatarData,
  formatarKm,
  formatarNumero,
  formatarRitmo,
  hojeISO,
  kmPorSemana,
  maiorCarga,
  relogio,
  ritmosDeCorrida,
  seriesDeCarga,
  type Comentario,
  type EstadoDoDia,
  type ItemFeito,
  type Registro,
} from '@apice/core';
import { DOR_REGIOES, EXI } from '@apice/motor';
import {
  Abas,
  Botao,
  Carregando,
  Cartao,
  FotosEvolucao,
  GraficoLinha,
  Mensagem,
  mensagemDeErro,
  Selecao,
} from '@apice/ui';
import { marcarComentarioLido } from './dados';
import { AvisoSemInternet, Estrutura } from './Estrutura';
import { recadoLido, useDadosAluno, type DadosDoAluno } from './useDadosAluno';

const nomeDoItem = (i: ItemFeito) => (typeof i.nome === 'string' && i.nome) || EXI[i.id]?.n || i.id;

const nomeDaRegiao = (r: string) => (DOR_REGIOES as Record<string, string>)[r] ?? r;

function tituloDoRegistro(r: Registro): string {
  if (r.tipo === 'corrida') return 'Corrida';
  if (r.tipo === 'mob') return 'Mobilidade';
  return r.letra ? `Treino ${r.letra}` : 'Musculação';
}

/** Evolução do aluno: recados do professor, calendário do ciclo, gráficos e treinos feitos. */
export function Evolucao() {
  const { dados, erro, semInternet } = useDadosAluno();
  const [aba, setAba] = useState<'historico' | 'graficos' | 'fotos'>('historico');
  return (
    <Estrutura>
      <h1 className="ap-titulo">Evolução</h1>
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      {semInternet ? <AvisoSemInternet /> : null}
      {!dados && !erro ? <Carregando /> : null}
      {dados ? (
        <>
          <RecadosNovos dados={dados} />
          <Abas
            rotulo="Partes da evolução"
            abas={[
              ['historico', 'Histórico'],
              ['graficos', 'Gráficos'],
              ['fotos', 'Fotos'],
            ]}
            atual={aba}
            aoMudar={setAba}
          />
          <div
            role="tabpanel"
            aria-label={
              aba === 'historico' ? 'Histórico' : aba === 'graficos' ? 'Gráficos' : 'Fotos'
            }
          >
            {aba === 'historico' ? <Historico dados={dados} /> : null}
            {aba === 'graficos' ? <Graficos dados={dados} /> : null}
            {aba === 'fotos' ? (
              semInternet ? (
                <Mensagem>As fotos precisam de internet.</Mensagem>
              ) : (
                <Cartao titulo="Fotos de evolução">
                  <FotosEvolucao alunoId={dados.alunoId} hoje={hojeISO()} quem="aluno" />
                </Cartao>
              )
            ) : null}
          </div>
        </>
      ) : null}
    </Estrutura>
  );
}

/** Recados que o aluno ainda não leu. "Entendi" avisa o professor que foi lido. */
function RecadosNovos({ dados }: { dados: DadosDoAluno }) {
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<string | null>(null);
  const novos = dados.comentarios.filter((c) => !c.lido_em);
  if (!novos.length) return null;
  const doRegistro = (c: Comentario) => dados.registros.find((r) => r.id === c.registro_id);

  async function entendi(id: string) {
    setEnviando(id);
    setErro(null);
    try {
      await marcarComentarioLido(id);
      recadoLido(id);
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
    setEnviando(null);
  }

  return (
    <Cartao titulo="Recados do professor">
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      {novos.map((c) => {
        const r = doRegistro(c);
        return (
          <div key={c.id} className="ap-comentario">
            {r ? (
              <p className="ap-pequeno ap-suave">
                {tituloDoRegistro(r)} de {formatarData(r.data)}
              </p>
            ) : null}
            <p className="ap-quebra">{c.texto}</p>
            <Botao variante="secundario" disabled={enviando === c.id} onClick={() => entendi(c.id)}>
              Entendi
            </Botao>
          </div>
        );
      })}
    </Cartao>
  );
}

const TEXTO_DIA: Record<EstadoDoDia, string> = {
  feito: 'treino feito',
  faltou: 'treino não registrado',
  hoje: 'treino de hoje',
  previsto: 'treino previsto',
  livre: 'sem treino',
  fora: 'fora do ciclo',
};
const MARCA_DIA: Record<EstadoDoDia, string> = {
  feito: '✓',
  faltou: '–',
  hoje: '•',
  previsto: '',
  livre: '',
  fora: '',
};

function Historico({ dados }: { dados: DadosDoAluno }) {
  const hoje = hojeISO();
  const [quantos, setQuantos] = useState(10);
  const plano = dados.ficha?.plano;
  const daFicha = dados.registros.filter((r) => r.ficha_id === dados.ficha?.id);
  const ad = plano ? adesao(plano, daFicha, hoje) : null;
  return (
    <>
      {plano ? (
        <Cartao titulo="Seu ciclo">
          {ad ? (
            <p>
              <b>
                {ad.feitos} de {ad.previstos}
              </b>{' '}
              treinos feitos ({ad.pct}%)
            </p>
          ) : null}
          <div className="ap-ev-cal">
            <div className="ap-ev-cal__linha ap-ev-cal__linha--cab" aria-hidden="true">
              {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>
            {calendarioDoCiclo(plano, daFicha, hoje).map((sem) => (
              <div key={sem[0].data} className="ap-ev-cal__linha">
                {sem.map((d) => (
                  <span
                    key={d.data}
                    role="img"
                    className={`ap-ev-cal__dia ap-ev-cal__dia--${d.estado}`}
                    aria-label={`${formatarData(d.data)}: ${TEXTO_DIA[d.estado]}`}
                  >
                    <small>{Number(d.data.slice(8))}</small>
                    {MARCA_DIA[d.estado]}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <p className="ap-pequeno ap-suave">✓ feito · – não registrado · cinza: previsto</p>
        </Cartao>
      ) : null}
      <Cartao titulo="Treinos feitos">
        {dados.registros.length ? null : (
          <p className="ap-suave">Os treinos que você registrar aparecem aqui.</p>
        )}
        {dados.registros.slice(0, quantos).map((r) => (
          <TreinoFeito
            key={r.id}
            r={r}
            comentarios={dados.comentarios.filter((c) => c.registro_id === r.id)}
          />
        ))}
        {dados.registros.length > quantos ? (
          <Botao variante="secundario" onClick={() => setQuantos(quantos + 20)}>
            Ver mais
          </Botao>
        ) : null}
      </Cartao>
    </>
  );
}

function TreinoFeito({ r, comentarios }: { r: Registro; comentarios: Comentario[] }) {
  const numeros =
    r.tipo === 'corrida'
      ? [
          r.km ? formatarKm(Number(r.km)) : '',
          r.tempo ? relogio(r.tempo) : '',
          r.km && r.tempo ? formatarRitmo(r.tempo, Number(r.km)) : '',
        ]
      : [r.tempo ? `${Math.round(r.tempo / 60)} min` : ''];
  const resumo = [...numeros, r.pse != null ? `esforço ${formatarNumero(Number(r.pse), 0)}` : '']
    .filter(Boolean)
    .join(' · ');
  return (
    <details className="ap-al-ex ap-ev-treino">
      <summary>
        <span className="ap-al-ex__nome">
          {tituloDoRegistro(r)} · {formatarData(r.data)}
          {comentarios.length ? ' 💬' : ''}
        </span>
        <span className="ap-al-ex__presc">{resumo}</span>
      </summary>
      <div className="ap-al-ex__mais">
        {(r.itens ?? []).length ? (
          <ul className="ap-lista-simples ap-pequeno">
            {r.itens.map((i, n) => {
              const kg = maiorCarga(i);
              return (
                <li key={i.id + n}>
                  {nomeDoItem(i)}
                  {kg ? `: ${formatarNumero(kg, kg % 1 ? 1 : 0)} kg` : ''}
                  {i.reps ? ` × ${String(i.reps)}` : ''}
                </li>
              );
            })}
          </ul>
        ) : null}
        {(Array.isArray(r.dor) ? r.dor : []).map((d, n) => (
          <p key={n} className="ap-perigo">
            Dor: {nomeDaRegiao(d.regiao)} ({d.intensidade}/10)
          </p>
        ))}
        {r.nota ? <p className="ap-quebra">Seu recado: {r.nota}</p> : null}
        {comentarios.map((c) => (
          <p key={c.id} className="ap-comentario ap-quebra">
            <b>Professor:</b> {c.texto}
          </p>
        ))}
        {!r.itens?.length && !r.nota && !r.dor?.length && !comentarios.length ? (
          <p className="ap-suave">Sem detalhes registrados.</p>
        ) : null}
      </div>
    </details>
  );
}

function Graficos({ dados }: { dados: DadosDoAluno }) {
  const hoje = hojeISO();
  const g = useMemo(() => {
    // Todos os exercícios com carga anotada: o mais treinado primeiro.
    const cargas = Object.entries(seriesDeCarga(dados.registros, nomeDoItem)).sort(
      (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'pt-BR'),
    );
    return {
      cargas,
      ritmo: ritmosDeCorrida(dados.registros),
      pse: esforcoPorDia(dados.registros),
      km: kmPorSemana(dados.registros, hoje),
      peso: dados.avaliacoes
        .filter((a) => a.peso != null)
        .map((a) => ({ x: a.data, y: Number(a.peso) }))
        .sort((a, b) => a.x.localeCompare(b.x)),
    };
  }, [dados, hoje]);
  const maxKm = Math.max(...g.km.map((s) => s.km));
  const vazio =
    !g.cargas.length && g.ritmo.length < 2 && g.pse.length < 2 && g.peso.length < 2 && maxKm === 0;
  if (vazio)
    return (
      <Cartao>
        <p className="ap-suave">
          Os gráficos aparecem depois de dois ou três treinos registrados. Anote a carga e o esforço
          para ver a sua evolução.
        </p>
      </Cartao>
    );
  return (
    <>
      {maxKm > 0 ? (
        <Cartao titulo="Quilômetros por semana">
          <ul className="ap-ev-km">
            {g.km.map((s) => (
              <li key={s.semana}>
                <span className="ap-pequeno">{formatarData(s.semana).slice(0, 5)}</span>
                <span className="ap-al-barra" aria-hidden="true">
                  <span style={{ width: `${(s.km / maxKm) * 100}%` }} />
                </span>
                <span className="ap-num">{formatarKm(s.km)}</span>
              </li>
            ))}
          </ul>
        </Cartao>
      ) : null}
      {g.cargas.length ? <CargaPorExercicio series={g.cargas} /> : null}
      <div className="ap-graficos">
        <GraficoLinha
          titulo="Ritmo da corrida"
          unidade="/km"
          direcao={-1}
          pontos={g.ritmo}
          formatar={relogio}
        />
        <GraficoLinha titulo="Esforço (PSE)" unidade="" direcao={0} pontos={g.pse} />
        <GraficoLinha titulo="Peso" unidade="kg" direcao={0} pontos={g.peso} />
      </div>
    </>
  );
}

type Pontos = { x: string; y: number }[];

const kg = (v: number) => `${formatarNumero(v, v % 1 ? 1 : 0)} kg`;

/** Histórico de carga de um exercício à escolha: gráfico, recorde e última vez. */
function CargaPorExercicio({ series }: { series: [string, Pontos][] }) {
  const [nome, setNome] = useState(series[0][0]);
  const [titulo, pontos] = series.find(([n]) => n === nome) ?? series[0];
  // Recorde: a maior carga; se repetiu, vale a primeira vez que chegou nela.
  const recorde = pontos.reduce((m, p) => (p.y > m.y ? p : m));
  const ultima = pontos[pontos.length - 1];
  return (
    <Cartao titulo="Carga por exercício">
      <Selecao
        rotulo="Exercício"
        value={titulo}
        onChange={(e) => setNome(e.target.value)}
        opcoes={series.map(([n, p]) => ({
          valor: n,
          rotulo: `${n} (${p.length} ${p.length === 1 ? 'treino' : 'treinos'})`,
        }))}
      />
      <p>
        Recorde: <b className="ap-num">{kg(recorde.y)}</b> em {formatarData(recorde.x)}
      </p>
      {ultima !== recorde ? (
        <p className="ap-suave">
          Última vez: {kg(ultima.y)} em {formatarData(ultima.x)}
        </p>
      ) : null}
      {pontos.length >= 2 ? (
        <GraficoLinha titulo={titulo} unidade="kg" direcao={1} pontos={pontos} />
      ) : (
        <p className="ap-suave">
          O gráfico aparece a partir do segundo treino com a carga anotada.
        </p>
      )}
    </Cartao>
  );
}
