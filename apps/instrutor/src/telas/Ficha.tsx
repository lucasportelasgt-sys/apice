import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  NOME_APP,
  adesao,
  formatarData,
  hojeISO,
  somarDias,
  textoRegistro,
  type Aluno,
  type Avaliacao,
  type Comentario,
  type Ficha as TFicha,
  type Registro,
} from '@apice/core';
import {
  EXI,
  analisar,
  herdarExtras,
  montarItem,
  soltarPares,
  treinoDoDia,
  type Item,
  type Plano,
} from '@apice/motor';
import {
  Abas,
  Botao,
  Cartao,
  Conteudo,
  Janela,
  JanelaConfirmar,
  Mensagem,
  TEXTO_SITUACAO,
  TreinoAluno,
  mensagemDeErro,
  useAutoSalvar,
  useAviso,
  useCarregar,
} from '@apice/ui';
import {
  excluirFicha,
  listarAvaliacoes,
  listarComentarios,
  listarRegistrosDaFicha,
  listarVideos,
  meuPerfilInstrutor,
  obterAluno,
  obterFicha,
  salvarEdicaoFicha,
  tornarAtiva,
  type MapaVideos,
} from '../dados';
import { ComentariosDoRegistro } from '../componentes/Comentarios';
import {
  Aerobio,
  Alertas,
  Condicionamento,
  Corrida,
  Diastase,
  Extras,
  FasesForca,
  Mobilidade,
  Progressao,
  Regras,
  Resumo,
  Seguranca,
  Semana,
  Volume,
} from '../ficha/Secoes';
import { SessaoFicha, type AcoesItem } from '../ficha/Sessao';
import { JanelaRegistro } from '../componentes/JanelaRegistro';
import { JanelaResumo } from '../componentes/JanelaResumo';
import { JanelaSalvarModelo, JanelaUsarModelo } from '../componentes/JanelasModelo';
import {
  JanelaCalendario,
  JanelaImagens,
  JanelaPdf,
  JanelaTexto,
} from '../componentes/JanelasExportar';
import { identidadeDoPerfil, type Identidade } from '../exportar/identidade';
import { extrasLigados, fimDaFicha, resumoDias, type ExtrasLigados } from '../ficha/textos';

/** Quantos registros recentes aparecem no Acompanhamento da ficha (com comentários). */
const REGISTROS_NA_FICHA = 5;

export function Ficha() {
  const { id = '' } = useParams();
  const carga = useCarregar(async () => {
    const ficha = await obterFicha(id);
    const [aluno, registros, videos, perfil, avaliacoes] = await Promise.all([
      obterAluno(ficha.aluno_id),
      listarRegistrosDaFicha(id),
      listarVideos(),
      meuPerfilInstrutor(),
      listarAvaliacoes(ficha.aluno_id),
    ]);
    const comentarios = await listarComentarios(
      registros.slice(0, REGISTROS_NA_FICHA).map((r) => r.id),
    );
    return {
      ficha,
      aluno,
      registros,
      videos,
      avaliacoes,
      comentarios,
      identidade: identidadeDoPerfil(perfil),
    };
  }, [id]);
  return (
    <Conteudo carga={carga}>
      {(d) => (
        <TelaFicha
          key={d.ficha.id}
          {...d}
          aoMudarFicha={(f) => carga.setDados((x) => (x ? { ...x, ficha: f } : x))}
        />
      )}
    </Conteudo>
  );
}

function Acompanhamento({
  ficha,
  registros,
  comentarios,
  aoMudarComentarios,
  aoRegistrar,
  aoColar,
}: {
  ficha: TFicha;
  registros: Registro[];
  comentarios: Comentario[];
  aoMudarComentarios: (c: Comentario[]) => void;
  aoRegistrar: () => void;
  aoColar: () => void;
}) {
  const hoje = hojeISO();
  const ad = adesao(ficha.plano, registros, somarDias(hoje, -1));
  const t = treinoDoDia(ficha.plano, hoje);
  return (
    <Cartao titulo="Acompanhamento">
      <p>
        {t ? (
          <>
            Hoje: <b>semana {t.semana}</b>
            {t.fase ? ' · ' + t.fase : ''} ·{' '}
            {[
              t.forca ? `treino ${t.forca.letra}${t.forca.volume ? ' (dia de volume)' : ''}` : '',
              t.corrida ? `corrida ${t.corrida.titulo.toLowerCase()}` : '',
              t.mob ? 'mobilidade' : '',
              t.descanso ? 'descanso' : '',
            ]
              .filter(Boolean)
              .join(' + ')}
            .
          </>
        ) : (
          'Fora do período do ciclo.'
        )}
        {ad ? (
          <>
            {' '}
            Adesão até ontem: <b>{ad.pct}%</b> ({ad.feitos} de {ad.previstos} sessões).
          </>
        ) : null}
      </p>
      {registros.length ? (
        <ul className="ap-lista-simples" aria-label="Últimos registros">
          {registros.slice(0, REGISTROS_NA_FICHA).map((r) => (
            <li key={r.id} className="ap-registro-painel">
              <span>
                <b>{formatarData(r.data)}</b> · {textoRegistro(r)}
                {r.nota ? ' · ' + r.nota : ''}
              </span>
              <ComentariosDoRegistro
                registroId={r.id}
                comentarios={comentarios.filter((c) => c.registro_id === r.id)}
                aoMudar={(lista) =>
                  aoMudarComentarios([
                    ...comentarios.filter((c) => c.registro_id !== r.id),
                    ...lista,
                  ])
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="ap-suave">
          Nenhum treino registrado ainda. Ao registrar, cada exercício passa a mostrar a carga da
          última vez e a sugestão para a próxima.
        </p>
      )}
      <div className="ap-linha-botoes">
        <Botao onClick={aoRegistrar}>Registrar treino</Botao>
        <Botao variante="secundario" onClick={aoColar}>
          Colar resumo do aluno
        </Botao>
      </div>
    </Cartao>
  );
}

type AbaFicha = 'resumo' | 'treinos' | 'corrida' | 'exportar';
const ABAS_FICHA: [AbaFicha, string][] = [
  ['resumo', 'Resumo'],
  ['treinos', 'Treinos'],
  ['corrida', 'Corrida'],
  ['exportar', 'Exportar'],
];

function TelaFicha({
  ficha,
  aluno,
  registros: registrosIniciais,
  comentarios: comentariosIniciais,
  videos,
  avaliacoes,
  identidade,
  aoMudarFicha,
}: {
  ficha: TFicha;
  aluno: Aluno;
  registros: Registro[];
  comentarios: Comentario[];
  videos: MapaVideos;
  avaliacoes: Avaliacao[];
  identidade: Identidade;
  aoMudarFicha: (f: TFicha) => void;
}) {
  const { marca, assinatura, logoUrl } = identidade;
  const avisar = useAviso();
  const navegar = useNavigate();
  const [plano, setPlano] = useState<Plano>(ficha.plano);
  const [extras, setExtras] = useState<Record<string, unknown>>(ficha.extras ?? {});
  const [editando, setEditando] = useState(false);
  const [aba, setAba] = useState<AbaFicha>('resumo');
  const [excluindo, setExcluindo] = useState(false);
  const [registros, setRegistros] = useState(registrosIniciais);
  const [comentarios, setComentarios] = useState(comentariosIniciais);
  const [janela, setJanela] = useState<
    | 'registro'
    | 'resumo'
    | 'pdf'
    | 'texto'
    | 'imagens'
    | 'calendario'
    | 'salvar-modelo'
    | 'usar-modelo'
    | 'aluno'
    | null
  >(null);
  const ctx = useMemo(() => {
    try {
      return analisar(structuredClone(ficha.anamnese));
    } catch {
      return null;
    }
  }, [ficha.anamnese]);
  const edicao = useMemo(() => ({ plano, extras }), [plano, extras]);
  const auto = useAutoSalvar(edicao, (v) => salvarEdicaoFicha(ficha.id, v.plano, v.extras), {
    atraso: 800,
  });
  const ligados = extrasLigados(extras);

  function mudarSessao(si: number, fn: (s: Plano['sessoes'][number]) => void) {
    setPlano((p) => {
      const n = structuredClone(p);
      fn(n.sessoes[si]);
      return n;
    });
  }
  const acoesDe = (si: number): AcoesItem => ({
    mudar: (bi, ii, m) => mudarSessao(si, (s) => Object.assign(s.blocos[bi].itens[ii], m)),
    trocar: (bi, ii, novoId) =>
      mudarSessao(si, (s) => {
        const b = s.blocos[bi];
        const it = b.itens[ii];
        if (!ctx || !EXI[novoId]) return;
        const novo: Item = montarItem(EXI[novoId], it.papel, ctx, 1, s.zona);
        novo.series = it.series;
        if (b.tipo === 'circuito') {
          novo.reps = it.reps;
          novo.pausa = it.pausa;
          novo.esforco = it.esforco;
        }
        b.itens[ii] = herdarExtras(novo, it, plano, ctx);
        soltarPares(b.itens);
      }),
    remover: (bi, ii) => {
      if (plano.sessoes[si].blocos[bi].itens.length <= 1) {
        avisar('Cada bloco precisa de pelo menos um exercício.', 'erro');
        return;
      }
      mudarSessao(si, (s) => {
        s.blocos[bi].itens.splice(ii, 1);
        soltarPares(s.blocos[bi].itens);
      });
    },
  });

  async function ativar() {
    try {
      await tornarAtiva(ficha);
      aoMudarFicha({ ...ficha, ativa: true });
      avisar('Esta agora é a ficha atual.', 'sucesso');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
  }
  async function excluir() {
    try {
      await excluirFicha(ficha.id);
      avisar('Ficha excluída.', 'sucesso');
      navegar(`/alunos/${aluno.id}`);
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
  }

  const pl = plano;
  return (
    <>
      <p>
        <Link to={`/alunos/${aluno.id}`} className="ap-voltar">
          ← {aluno.nome}
        </Link>
      </p>
      <section className="ap-ficha-topo">
        <div className="ap-ficha-topo__faixa">
          <span className="ap-pequeno">{NOME_APP}</span>
          <h1>{pl.aluno || aluno.nome}</h1>
          <p className="ap-ficha-topo__linha">
            {[
              pl.objetivoNome,
              pl.nivelNome,
              resumoDias(pl),
              `${pl.semanas} semanas`,
              pl.modalidade !== 'corrida' ? pl.localNome : '',
            ]
              .filter(Boolean)
              .map((t) => (
                <span key={t}>{t}</span>
              ))}
          </p>
          <p className="ap-ficha-topo__linha">
            <span>Início {formatarData(pl.inicio)}</span>
            <span>Fim {formatarData(fimDaFicha(pl))}</span>
            {pl.extras?.reavaliacao ? (
              <span>Reavaliação {formatarData(pl.extras.reavaliacao.data)}</span>
            ) : null}
            {pl.idade != null ? <span>{pl.idade} anos</span> : null}
            {pl.imc ? <span>IMC {String(pl.imc).replace('.', ',')}</span> : null}
          </p>
        </div>
        <div className="ap-ficha-topo__corpo">
          {pl.perfis.length ? (
            <p className="ap-chips">
              {pl.perfis.map((p) => (
                <span key={p} className="ap-chip">
                  {p}
                </span>
              ))}
            </p>
          ) : null}
          <p className="ap-chips">
            {ficha.ativa ? (
              <span className="ap-chip ap-chip--destaque">Ficha atual</span>
            ) : (
              <span className="ap-chip">Ficha do histórico</span>
            )}
            <span className="ap-chip" role="status">
              {TEXTO_SITUACAO[auto.situacao] || 'As edições salvam sozinhas'}
            </span>
          </p>
          {!pl.bloqueado && pl.sessoes.length ? (
            <div className="ap-linha-botoes">
              <Botao
                variante={editando ? 'principal' : 'secundario'}
                aria-pressed={editando}
                onClick={() => {
                  if (!editando) setAba('treinos');
                  setEditando(!editando);
                }}
              >
                {editando ? 'Concluir edição' : 'Editar treinos'}
              </Botao>
              <Botao variante="secundario" onClick={() => setJanela('aluno')}>
                Ver como o aluno vê
              </Botao>
            </div>
          ) : null}
        </div>
      </section>
      {auto.erro ? <Mensagem tipo="erro">{auto.erro}</Mensagem> : null}
      <Alertas plano={pl} />
      {pl.bloqueado ? (
        <Cartao titulo="Ficha não gerada">
          <p>
            A triagem encontrou uma situação que impede a prescrição agora. Encaminhe o aluno
            conforme o alerta acima e gere a ficha depois da liberação.
          </p>
        </Cartao>
      ) : null}
      <Abas<AbaFicha> rotulo="Partes da ficha" abas={ABAS_FICHA} atual={aba} aoMudar={setAba} />
      {aba === 'resumo' ? (
        <>
          {!pl.bloqueado ? (
            <>
              <Seguranca plano={pl} />
              <Resumo plano={pl} />
              <Semana plano={pl} />
              <Acompanhamento
                ficha={{ ...ficha, plano: pl }}
                registros={registros}
                comentarios={comentarios}
                aoMudarComentarios={setComentarios}
                aoRegistrar={() => setJanela('registro')}
                aoColar={() => setJanela('resumo')}
              />
            </>
          ) : null}
          <Extras
            plano={pl}
            ligados={ligados}
            aoMudar={(l: ExtrasLigados) => setExtras((x) => ({ ...x, extras_on: l }))}
          />
          <Regras plano={pl} />
        </>
      ) : null}
      {aba === 'treinos' && !pl.bloqueado ? (
        <>
          <Volume plano={pl} />
          {pl.sessoes.map((s, si) => (
            <SessaoFicha
              key={s.letra + si}
              s={s}
              editando={editando}
              ctx={ctx}
              videos={videos}
              registros={registros}
              acoes={acoesDe(si)}
            />
          ))}
          {!pl.sessoes.length ? <p className="ap-suave">Esta ficha não tem musculação.</p> : null}
          <FasesForca plano={pl} />
          <Diastase plano={pl} />
          <Mobilidade plano={pl} />
          <Progressao plano={pl} />
        </>
      ) : null}
      {aba === 'corrida' && !pl.bloqueado ? (
        <>
          {!pl.corrida ? <p className="ap-suave">Esta ficha não tem corrida.</p> : null}
          <Corrida plano={pl} />
          <Aerobio plano={pl} />
          <Condicionamento plano={pl} />
        </>
      ) : null}
      {aba === 'exportar' ? (
        <>
          {!pl.bloqueado ? (
            <Cartao titulo="Enviar e imprimir">
              <div className="ap-linha-botoes" aria-label="Enviar e imprimir">
                <Botao variante="secundario" onClick={() => setJanela('pdf')}>
                  PDF A4
                </Botao>
                <Botao variante="secundario" onClick={() => setJanela('calendario')}>
                  Calendário
                </Botao>
                <Botao variante="secundario" onClick={() => setJanela('imagens')}>
                  Imagens
                </Botao>
                <Botao variante="secundario" onClick={() => setJanela('texto')}>
                  Texto WhatsApp
                </Botao>
              </div>
            </Cartao>
          ) : null}
          {!pl.bloqueado && pl.sessoes.length ? (
            <Cartao titulo="Modelos">
              <div className="ap-linha-botoes">
                <Botao variante="secundario" onClick={() => setJanela('salvar-modelo')}>
                  Salvar como modelo
                </Botao>
                {ctx ? (
                  <Botao variante="secundario" onClick={() => setJanela('usar-modelo')}>
                    Usar modelo
                  </Botao>
                ) : null}
              </div>
            </Cartao>
          ) : null}
          <Cartao titulo="Esta ficha">
            <div className="ap-linha-botoes">
              {!ficha.ativa ? (
                <Botao variante="secundario" onClick={ativar}>
                  Tornar a ficha atual
                </Botao>
              ) : null}
              <Botao variante="perigo" onClick={() => setExcluindo(true)}>
                Excluir esta ficha
              </Botao>
            </div>
          </Cartao>
        </>
      ) : null}
      <Janela aberta={janela === 'aluno'} titulo="Como o aluno vê" aoFechar={() => setJanela(null)}>
        {janela === 'aluno' ? (
          <div className="ap-al-previa">
            <p className="ap-pequeno ap-suave">
              Só para ver: é a tela de treino do app do aluno, com as edições de agora.
            </p>
            <TreinoAluno
              dados={{
                nome: aluno.nome,
                ficha: { ...ficha, plano: pl },
                registros,
                avaliacoes,
                videos,
              }}
              hoje={hojeISO()}
            />
          </div>
        ) : null}
      </Janela>
      {janela === 'registro' ? (
        <JanelaRegistro
          aluno={aluno}
          ficha={{ ...ficha, plano: pl }}
          registros={registros}
          dataInicial={hojeISO()}
          aoFechar={() => setJanela(null)}
          aoMudar={setRegistros}
        />
      ) : null}
      {janela === 'resumo' ? (
        <JanelaResumo
          aluno={aluno}
          ficha={{ ...ficha, plano: pl }}
          registros={registros}
          aoFechar={() => setJanela(null)}
          aoMudar={setRegistros}
        />
      ) : null}
      {janela === 'pdf' ? (
        <JanelaPdf
          plano={pl}
          marca={marca}
          assinatura={assinatura}
          logoUrl={logoUrl}
          extrasOn={ligados}
          videos={videos}
          aoFechar={() => setJanela(null)}
        />
      ) : null}
      {janela === 'texto' ? (
        <JanelaTexto
          plano={pl}
          marca={marca}
          assinatura={assinatura}
          logoUrl={logoUrl}
          extrasOn={ligados}
          videos={videos}
          telefone={String(ficha.anamnese?.telefone || '') || aluno.telefone}
          aoFechar={() => setJanela(null)}
        />
      ) : null}
      {janela === 'salvar-modelo' ? (
        <JanelaSalvarModelo plano={pl} aoFechar={() => setJanela(null)} />
      ) : null}
      {janela === 'usar-modelo' && ctx ? (
        <JanelaUsarModelo
          plano={pl}
          ctx={ctx}
          aoAplicar={(novo) => {
            setEditando(false);
            setPlano(novo);
          }}
          aoFechar={() => setJanela(null)}
        />
      ) : null}
      {janela === 'calendario' ? (
        <JanelaCalendario
          plano={pl}
          marca={marca}
          assinatura={assinatura}
          logoUrl={logoUrl}
          videos={videos}
          aoFechar={() => setJanela(null)}
        />
      ) : null}
      {janela === 'imagens' ? (
        <JanelaImagens plano={pl} marca={marca} aoFechar={() => setJanela(null)} />
      ) : null}
      <JanelaConfirmar
        aberta={excluindo}
        titulo="Excluir ficha?"
        textoConfirmar="Excluir para sempre"
        perigo
        aoConfirmar={excluir}
        aoFechar={() => setExcluindo(false)}
      >
        <p>
          Isto apaga a ficha de {formatarData(ficha.criada_em)} e{' '}
          <b>todos os treinos registrados nela</b>. Não tem como desfazer.
        </p>
      </JanelaConfirmar>
    </>
  );
}
