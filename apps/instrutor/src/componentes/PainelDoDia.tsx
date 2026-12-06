import { useState } from 'react';
import { Link } from 'react-router';
import {
  NOME_ALERTA,
  faltasRecentes,
  formatarData,
  ordenarAlertas,
  situacaoPagamento,
  somarDias,
  textoRegistro,
  type Alerta,
  type Aluno,
  type Comentario,
  type Ficha,
  type Pagamento,
  type Registro,
} from '@apice/core';
import { Botao, Cartao, mensagemDeErro, useAviso } from '@apice/ui';
import { resolverAlerta } from '../dados/painel';
import { ComentariosDoRegistro } from './Comentarios';

/** Quantos dias de treinos registrados aparecem no painel (hoje e os 2 anteriores). */
export const DIAS_DE_REGISTROS = 3;

function nomeDoDia(data: string, hoje: string) {
  if (data === hoje) return 'Hoje';
  if (data === somarDias(hoje, -1)) return 'Ontem';
  return formatarData(data);
}

/**
 * Topo da tela Hoje: quem treinou, quem faltou, alertas de dor e esforço alto,
 * pagamentos atrasados e os treinos recentes para comentar.
 */
export function PainelDoDia({
  hoje,
  alunos,
  fichas,
  registros,
  pagamentos,
  alertas,
  comentarios,
  aoMudarAlertas,
  aoMudarComentarios,
}: {
  hoje: string;
  alunos: Aluno[];
  fichas: Ficha[];
  registros: Registro[];
  pagamentos: Pagamento[];
  alertas: Alerta[];
  comentarios: Comentario[];
  aoMudarAlertas: (a: Alerta[]) => void;
  aoMudarComentarios: (c: Comentario[]) => void;
}) {
  const avisar = useAviso();
  const [resolvendo, setResolvendo] = useState<string | null>(null);
  const nome = new Map(alunos.map((a) => [a.id, a.nome]));
  const ativos = alunos.filter((a) => a.status !== 'inativo');

  const treinaram = ativos.filter((a) =>
    registros.some((r) => r.aluno_id === a.id && r.data === hoje),
  );
  const faltaram = ativos
    .map((a) => {
      const f = fichas.find((x) => x.aluno_id === a.id);
      if (!f) return null;
      const falta = faltasRecentes(
        f.plano,
        registros.filter((r) => r.ficha_id === f.id),
        hoje,
      );
      return falta ? { aluno: a, ficha: f, ...falta } : null;
    })
    .filter((x) => x !== null)
    .sort((a, b) => b.faltas - a.faltas);
  const atrasados = ativos.filter(
    (a) =>
      situacaoPagamento(
        a.financeiro,
        pagamentos.filter((p) => p.aluno_id === a.id),
        hoje,
      )?.classe === 'atrasado',
  );
  const abertos = ordenarAlertas(alertas);
  const desde = somarDias(hoje, -(DIAS_DE_REGISTROS - 1));
  const recentes = registros
    .filter((r) => r.data >= desde && r.data <= hoje)
    .sort((a, b) =>
      a.data === b.data ? (a.criado_em < b.criado_em ? 1 : -1) : a.data < b.data ? 1 : -1,
    );

  async function resolver(id: string) {
    setResolvendo(id);
    try {
      await resolverAlerta(id);
      aoMudarAlertas(alertas.filter((a) => a.id !== id));
      avisar('Alerta resolvido.', 'sucesso');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setResolvendo(null);
  }

  return (
    <Cartao titulo="Painel do dia">
      <div className="ap-numeros" aria-label="Resumo do dia">
        <div className="ap-numero">
          <span className="ap-numero__rotulo">Treinaram</span>
          <b className="ap-numero__valor">{treinaram.length}</b>
        </div>
        <div className={`ap-numero${faltaram.length ? ' ap-numero--aviso' : ''}`}>
          <span className="ap-numero__rotulo">Com faltas</span>
          <b className="ap-numero__valor">{faltaram.length}</b>
        </div>
        <div className={`ap-numero${abertos.length ? ' ap-numero--perigo' : ''}`}>
          <span className="ap-numero__rotulo">Alertas</span>
          <b className="ap-numero__valor">{abertos.length}</b>
        </div>
      </div>
      {atrasados.length ? (
        <p className="ap-chips">
          <span className="ap-chip ap-chip--perigo">
            {atrasados.length} pagamento{atrasados.length === 1 ? '' : 's'} atrasado
            {atrasados.length === 1 ? '' : 's'}
          </span>
        </p>
      ) : null}

      {abertos.length ? (
        <section aria-label="Alertas">
          <h3 className="ap-rotulo">Alertas</h3>
          <ul className="ap-lista-simples" aria-label="Alertas abertos">
            {abertos.map((a) => (
              <li key={a.id} className="ap-comentario">
                <span>
                  <span className={`ap-chip ${a.destaque ? 'ap-chip--perigo' : 'ap-chip--aviso'}`}>
                    {NOME_ALERTA[a.tipo]}
                    {a.destaque ? ' forte' : ''}
                  </span>{' '}
                  <Link className="ap-link-toque" to={`/alunos/${a.aluno_id}`}>
                    <b>{nome.get(a.aluno_id) ?? 'Aluno'}</b>
                  </Link>
                  {a.detalhe ? ` · ${a.detalhe}` : ''}
                </span>
                <Botao
                  variante="secundario"
                  className="ap-botao--curto"
                  aria-label={`Resolver alerta de ${nome.get(a.aluno_id) ?? 'aluno'}: ${a.detalhe ?? NOME_ALERTA[a.tipo]}`}
                  disabled={resolvendo === a.id}
                  onClick={() => resolver(a.id)}
                >
                  Resolver
                </Botao>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {faltaram.length ? (
        <details className="ap-detalhes" aria-label="Faltas">
          <summary>Faltaram nos últimos 7 dias ({faltaram.length})</summary>
          <ul className="ap-lista-simples" aria-label="Alunos com faltas">
            {faltaram.map((f) => (
              <li key={f.aluno.id}>
                <Link className="ap-link-toque" to={`/fichas/${f.ficha.id}`}>
                  <b>{f.aluno.nome}</b>
                </Link>
                : {f.faltas} de {f.previstos} treino{f.previstos === 1 ? '' : 's'} sem registro ·{' '}
                {f.ultimo
                  ? `último registro em ${formatarData(f.ultimo)}`
                  : 'nenhum registro ainda'}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {atrasados.length ? (
        <details className="ap-detalhes" aria-label="Pagamentos atrasados">
          <summary>Pagamento atrasado ({atrasados.length})</summary>
          <p>
            {atrasados.map((a, i) => (
              <span key={a.id}>
                {i ? ', ' : ''}
                <Link className="ap-link-toque" to={`/alunos/${a.id}`}>
                  {a.nome}
                </Link>
              </span>
            ))}
            .
          </p>
        </details>
      ) : null}

      <details className="ap-detalhes" aria-label="Treinos registrados" open={recentes.length > 0}>
        <summary>Treinos registrados: hoje e 2 dias antes ({recentes.length})</summary>
        {recentes.length ? (
          <>
            <ul className="ap-lista-simples" aria-label="Treinos recentes">
              {recentes.map((r) => {
                const doRegistro = comentarios.filter((c) => c.registro_id === r.id);
                return (
                  <li
                    key={r.id}
                    className="ap-registro-painel"
                    aria-label={`${nome.get(r.aluno_id)} · ${textoRegistro(r)}`}
                  >
                    <span>
                      <b>{nome.get(r.aluno_id) ?? 'Aluno'}</b> · {nomeDoDia(r.data, hoje)} ·{' '}
                      {textoRegistro(r)}
                      {r.dor?.length
                        ? ' · dor: ' +
                          r.dor.map((d) => `${d.regiao} ${d.intensidade}/10`).join(', ')
                        : ''}
                      {r.nota ? ` · "${r.nota}"` : ''}
                    </span>
                    <ComentariosDoRegistro
                      registroId={r.id}
                      comentarios={doRegistro}
                      aoMudar={(lista) =>
                        aoMudarComentarios([
                          ...comentarios.filter((c) => c.registro_id !== r.id),
                          ...lista,
                        ])
                      }
                    />
                  </li>
                );
              })}
            </ul>
            <p className="ap-pequeno ap-suave">
              O aluno vai ver os comentários no app dele quando a tela de histórico ficar pronta
              (Fase 2). Aqui já aparece se ele leu.
            </p>
          </>
        ) : (
          <p className="ap-suave">Nenhum treino registrado nesses dias.</p>
        )}
      </details>
    </Cartao>
  );
}
