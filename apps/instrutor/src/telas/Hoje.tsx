import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  adesao,
  fimDoCiclo,
  formatarData,
  formatarDataLonga,
  hojeISO,
  situacaoPagamento,
  somarDias,
  type Alerta,
  type Aluno,
  type Comentario,
  type Ficha,
  type Pagamento,
  type Registro,
} from '@apice/core';
import { feriados, treinoDoDia, type Plano, type TreinoDoDia } from '@apice/motor';
import { Botao, Conteudo, useCarregar } from '@apice/ui';
import {
  alunosComAnamneseEnviada,
  conferirPagamentos,
  listarAlertasAbertos,
  listarAlunos,
  listarComentarios,
  listarFichasAtivas,
  listarPagamentos,
  listarRegistrosDasFichas,
  meuPerfilInstrutor,
} from '../dados';
import { Avatar } from '../componentes/Avatar';
import { EtiquetaPagamento } from '../componentes/Financeiro';
import { JanelaRegistro } from '../componentes/JanelaRegistro';
import { NovosAlunos } from '../componentes/LinkPublico';
import { JanelaResumo } from '../componentes/JanelaResumo';
import { RelatoriosDoMes } from '../componentes/RelatoriosDoMes';
import { Reavaliacoes } from '../componentes/Reavaliacoes';
import { DIAS_DE_REGISTROS, PainelDoDia } from '../componentes/PainelDoDia';
import { COR_TREINO_CORRIDA, textoSobre, totalTreino } from '../ficha/textos';

interface Dados {
  nome: string;
  recebePeloApp: boolean;
  /** Alunos que já enviaram a anamnese. */
  enviaram: string[];
  alunos: Aluno[];
  fichas: Ficha[];
  pagamentos: Pagamento[];
  registros: Registro[];
  alertas: Alerta[];
  comentarios: Comentario[];
}

/** Treino do dia de cada aluno, como a aba Hoje do app atual. */
export function Hoje() {
  const carga = useCarregar(async (): Promise<Dados> => {
    const [perfil, alunos, fichas, pagamentos, alertas, enviaram] = await Promise.all([
      meuPerfilInstrutor(),
      listarAlunos(),
      listarFichasAtivas(),
      listarPagamentos(),
      listarAlertasAbertos(),
      alunosComAnamneseEnviada(),
    ]);
    const registros = await listarRegistrosDasFichas(fichas.map((f) => f.id));
    const desde = somarDias(hojeISO(), -(DIAS_DE_REGISTROS - 1));
    const comentarios = await listarComentarios(
      registros.filter((r) => r.data >= desde).map((r) => r.id),
    );
    return {
      nome: perfil.nome,
      recebePeloApp: !!perfil.mp_ativo,
      enviaram,
      alunos,
      fichas,
      pagamentos,
      registros,
      alertas,
      comentarios,
    };
  }, []);

  // Pergunta ao Mercado Pago o que foi pago. Se falhar, a tela segue com o que já tem.
  const recebe = carga.dados?.recebePeloApp;
  const { setDados } = carga;
  useEffect(() => {
    if (!recebe) return;
    let vivo = true;
    conferirPagamentos()
      .then((conferiu) => (conferiu ? Promise.all([listarPagamentos(), listarAlunos()]) : null))
      .then((r) => {
        if (vivo && r) setDados((x) => (x ? { ...x, pagamentos: r[0], alunos: r[1] } : x));
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [recebe, setDados]);

  return (
    <Conteudo carga={carga}>
      {(d) => <TelaHoje d={d} aoMudar={(m) => carga.setDados((x) => (x ? { ...x, ...m } : x))} />}
    </Conteudo>
  );
}

function LinhasDoDia({ t, plano }: { t: TreinoDoDia; plano: Plano }) {
  const linhas = [];
  if (t.forca) {
    const s = plano.sessoes[t.forca.sessao];
    const principais = s
      ? s.blocos
          .filter((b) => ['forca', 'circuito'].includes(b.tipo))
          .flatMap((b) => b.itens)
          .slice(0, 4)
          .map((it) => it.nome.replace(/\s*\(.*?\)/g, ''))
          .join(' · ')
      : '';
    linhas.push(
      <div key="f" className="ap-h-tr">
        <span
          className="ap-h-tr__t"
          style={{ background: t.forca.cor, color: textoSobre(t.forca.cor) }}
        >
          {t.forca.letra}
        </span>
        <div>
          <b>
            Treino {t.forca.letra} — {t.forca.nome}
          </b>
          {t.forca.volume ? <span className="ap-chip">2ª vez na semana: dia de volume</span> : null}
          <span className="ap-suave ap-pequeno ap-bloco">{principais}</span>
        </div>
      </div>,
    );
  }
  if (t.cond)
    linhas.push(
      <div key="c" className="ap-h-tr">
        <span className="ap-h-tr__t">{t.cond.rotulo}</span>
        <div>
          <b>{t.cond.nome}</b>
        </div>
      </div>,
    );
  if (t.corrida) {
    const cor = COR_TREINO_CORRIDA[t.corrida.tipo] || '#0E9AA7';
    linhas.push(
      <div key="r" className="ap-h-tr">
        <span className="ap-h-tr__t" style={{ background: cor, color: textoSobre(cor) }}>
          {t.corrida.tipo}
        </span>
        <div>
          <b>
            Corrida: {t.corrida.titulo}
            {totalTreino(t.corrida) ? ' · ' + totalTreino(t.corrida) : ''}
          </b>
          <span className="ap-suave ap-pequeno ap-bloco">{t.corrida.partes.join(' · ')}</span>
        </div>
      </div>,
    );
  }
  if (t.mob && plano.mobilidade)
    linhas.push(
      <div key="m" className="ap-h-tr">
        <span className="ap-h-tr__t">Mob</span>
        <div>
          <b>
            {plano.mobilidade.titulo} · {plano.mobilidade.duracao}
          </b>
        </div>
      </div>,
    );
  if (!linhas.length) return <p className="ap-suave">Descanso</p>;
  return <>{linhas}</>;
}

function CartaoAluno({
  aluno,
  ficha,
  registros,
  pagamentos,
  data,
  aoRegistrar,
  aoColar,
}: {
  aluno: Aluno;
  ficha: Ficha;
  registros: Registro[];
  pagamentos: Pagamento[];
  data: string;
  aoRegistrar: () => void;
  aoColar: () => void;
}) {
  const pl = ficha.plano;
  const t = treinoDoDia(pl, data);
  const doDia = registros.filter((r) => r.data === data);
  const ad = adesao(pl, registros, somarDias(hojeISO(), -1));
  const pg = situacaoPagamento(aluno.financeiro, pagamentos, hojeISO());
  return (
    <li className="ap-cartao ap-hoje-al" aria-label={aluno.nome}>
      <Avatar id={aluno.id} nome={aluno.nome} />
      <div className="ap-hoje-al__c">
        <div className="ap-hoje-al__topo">
          <h2>{aluno.nome}</h2>
          <EtiquetaPagamento aluno={aluno} pagamentos={pagamentos} />
        </div>
        {!t ? (
          <p className="ap-pequeno">
            {data < pl.inicio ? (
              <>
                O ciclo começa em <b>{formatarData(pl.inicio)}</b>.
              </>
            ) : (
              <>
                O ciclo terminou em <b>{formatarData(fimDoCiclo(pl))}</b>. Hora de reavaliar e gerar
                a próxima ficha.
              </>
            )}
          </p>
        ) : (
          <>
            <p className="ap-chips">
              <span className="ap-chip">
                Semana {t.semana} de {pl.semanas}
              </span>
              {t.fase ? <span className="ap-chip">{t.fase}</span> : null}
              {t.faseCorrida && t.faseCorrida !== t.fase ? (
                <span className="ap-chip">Corrida: {t.faseCorrida}</span>
              ) : null}
              {t.deload ? <span className="ap-chip ap-chip--aviso">Semana leve</span> : null}
              {t.reavaliacao ? <span className="ap-chip ap-chip--aviso">Reavaliação</span> : null}
            </p>
            <LinhasDoDia t={t} plano={pl} />
          </>
        )}
        {doDia.length || ad ? (
          <p className="ap-chips">
            {doDia.map((r) => (
              <span key={r.id} className="ap-chip ap-chip--sucesso">
                Feito:{' '}
                {r.tipo === 'corrida'
                  ? 'corrida'
                  : r.tipo === 'mob'
                    ? 'mobilidade'
                    : 'treino ' + r.letra}
                {r.pse != null ? ' · PSE ' + r.pse : ''}
              </span>
            ))}
            {ad ? (
              <span className="ap-chip">
                Adesão {ad.pct}% ({ad.feitos}/{ad.previstos})
              </span>
            ) : null}
          </p>
        ) : null}
        <div className="ap-linha-botoes">
          <Botao className="ap-botao--curto" onClick={aoRegistrar}>
            {doDia.length ? 'Registrar outro' : 'Registrar treino'}
          </Botao>
          <Link
            className="ap-botao ap-botao--secundario ap-botao--curto"
            to={`/fichas/${ficha.id}`}
          >
            Abrir ficha
          </Link>
          <Botao variante="secundario" className="ap-botao--curto" onClick={aoColar}>
            Colar resumo
          </Botao>
          {pg && pg.classe !== 'pago' ? (
            <Link
              className="ap-botao ap-botao--secundario ap-botao--curto"
              to={`/alunos/${aluno.id}`}
            >
              Pagamento
            </Link>
          ) : null}
        </div>
      </div>
    </li>
  );
}

function TelaHoje({ d, aoMudar }: { d: Dados; aoMudar: (m: Partial<Dados>) => void }) {
  const aoMudarRegistros = (registros: Registro[]) => aoMudar({ registros });
  const hoje = hojeISO();
  const [data, setData] = useState(hoje);
  const [janela, setJanela] = useState<{ tipo: 'registro' | 'resumo'; alunoId: string } | null>(
    null,
  );

  const ativos = d.alunos.filter((a) => a.status !== 'inativo');
  const fichaDe = new Map(d.fichas.map((f) => [f.aluno_id, f]));
  const pagDe = (id: string) => d.pagamentos.filter((p) => p.aluno_id === id);
  const regsDe = (f: Ficha) => d.registros.filter((r) => r.ficha_id === f.id);
  const com = ativos.filter((a) => fichaDe.has(a.id));
  const sem = ativos.filter((a) => a.status !== 'pendente' && !fichaDe.has(a.id));
  const peso = (a: Aluno) => {
    const t = treinoDoDia(fichaDe.get(a.id)!.plano, data);
    return t && !t.descanso ? 0 : 1;
  };
  const ordem = [...com].sort((a, b) => peso(a) - peso(b));
  const nTreinam = com.filter((a) => peso(a) === 0).length;
  const feriado = feriados(Number(data.slice(0, 4)))[data];
  const ehHoje = data === hoje;

  const alunoJ = janela ? d.alunos.find((a) => a.id === janela.alunoId) : undefined;
  const fichaJ = janela ? fichaDe.get(janela.alunoId) : undefined;
  const mudarRegsDaFicha = (f: Ficha) => (lista: Registro[]) =>
    aoMudarRegistros([...d.registros.filter((r) => r.ficha_id !== f.id), ...lista]);

  return (
    <>
      <h1 className="ap-titulo">Olá, {d.nome.split(' ')[0]}</h1>
      <NovosAlunos
        enviaram={d.enviaram}
        alunos={d.alunos}
        aoMudar={(a) => aoMudar({ alunos: d.alunos.map((x) => (x.id === a.id ? a : x)) })}
      />
      <PainelDoDia
        hoje={hoje}
        alunos={d.alunos}
        fichas={d.fichas}
        registros={d.registros}
        pagamentos={d.pagamentos}
        alertas={d.alertas}
        comentarios={d.comentarios}
        aoMudarAlertas={(alertas) => aoMudar({ alertas })}
        aoMudarComentarios={(comentarios) => aoMudar({ comentarios })}
      />
      <RelatoriosDoMes hoje={hoje} alunos={com.filter((a) => a.status === 'ativo')} />
      <Reavaliacoes hoje={hoje} alunos={com} fichas={d.fichas} />
      <div className="ap-hoje-cab">
        <div>
          <h2 className="ap-subtitulo">
            {ehHoje ? 'Hoje' : 'Dia'}: {formatarDataLonga(data)}
          </h2>
          <p className="ap-suave ap-pequeno">
            {nTreinam} aluno(s) com treino neste dia{feriado ? ' · Feriado: ' + feriado : ''}
          </p>
        </div>
        <div className="ap-linha-botoes">
          <Botao
            variante="secundario"
            className="ap-botao--curto"
            aria-label="Dia anterior"
            onClick={() => setData(somarDias(data, -1))}
          >
            ‹
          </Botao>
          {ehHoje ? null : (
            <Botao variante="secundario" className="ap-botao--curto" onClick={() => setData(hoje)}>
              Hoje
            </Botao>
          )}
          <Botao
            variante="secundario"
            className="ap-botao--curto"
            aria-label="Próximo dia"
            onClick={() => setData(somarDias(data, 1))}
          >
            ›
          </Botao>
        </div>
      </div>
      {ordem.length ? (
        <ul className="ap-hoje-lista" aria-label="Treinos do dia">
          {ordem.map((a) => {
            const f = fichaDe.get(a.id)!;
            return (
              <CartaoAluno
                key={a.id}
                aluno={a}
                ficha={f}
                registros={regsDe(f)}
                pagamentos={pagDe(a.id)}
                data={data}
                aoRegistrar={() => setJanela({ tipo: 'registro', alunoId: a.id })}
                aoColar={() => setJanela({ tipo: 'resumo', alunoId: a.id })}
              />
            );
          })}
        </ul>
      ) : (
        <p className="ap-cartao ap-suave">
          Nenhum aluno com ficha ainda. Gere a ficha na anamnese do aluno: ela passa a aparecer aqui
          todos os dias, com o treino do dia.
        </p>
      )}
      {sem.length ? (
        <p className="ap-suave ap-pequeno">Sem ficha: {sem.map((a) => a.nome).join(', ')}.</p>
      ) : null}

      {janela?.tipo === 'registro' && alunoJ && fichaJ ? (
        <JanelaRegistro
          aluno={alunoJ}
          ficha={fichaJ}
          registros={regsDe(fichaJ)}
          dataInicial={data}
          aoFechar={() => setJanela(null)}
          aoMudar={mudarRegsDaFicha(fichaJ)}
        />
      ) : null}
      {janela?.tipo === 'resumo' && alunoJ && fichaJ ? (
        <JanelaResumo
          aluno={alunoJ}
          ficha={fichaJ}
          registros={regsDe(fichaJ)}
          aoFechar={() => setJanela(null)}
          aoMudar={mudarRegsDaFicha(fichaJ)}
        />
      ) : null}
    </>
  );
}
