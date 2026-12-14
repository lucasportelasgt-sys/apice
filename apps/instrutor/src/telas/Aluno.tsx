import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { formatarData, hojeISO } from '@apice/core';
import {
  Botao,
  Cartao,
  Conteudo,
  FotosEvolucao,
  JanelaConfirmar,
  mensagemDeErro,
  useAviso,
  useCarregar,
} from '@apice/ui';
import {
  excluirAluno,
  listarAnamneses,
  listarAvaliacoes,
  listarConsentimentos,
  listarConvites,
  listarFichasDoAluno,
  listarPagamentos,
  listarRegistrosDoAluno,
  meuPerfilInstrutor,
  obterAluno,
} from '../dados';
import { Financeiro } from '../componentes/Financeiro';
import { Graficos } from '../componentes/Graficos';
import { Avatar } from '../componentes/Avatar';
import { FormAluno } from '../componentes/FormAluno';
import { PaginaDoAluno } from '../componentes/PaginaDoAluno';
import { BotaoAceitar } from '../componentes/LinkPublico';
import { ConviteDoAluno } from '../componentes/ConviteDoAluno';
import { AnamneseDoAluno } from '../componentes/AnamneseDoAluno';
import { RelatorioDoAluno } from '../componentes/RelatorioDoAluno';
import { RolarSePedido } from '../componentes/RelatoriosDoMes';
import { identidadeDoPerfil } from '../exportar/identidade';
import { TabelaEvolucao } from '../componentes/TabelaEvolucao';
import { objetivoDaFicha } from './Alunos';
import { idadeDe } from '../util';

/** Tudo de um aluno: fichas, avaliações, evolução, financeiro e página. */
export function Aluno() {
  const { id = '' } = useParams();
  const navegar = useNavigate();
  const avisar = useAviso();
  const [editando, setEditando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const carga = useCarregar(async () => {
    const [
      aluno,
      fichas,
      avaliacoes,
      pagamentos,
      registros,
      convites,
      perfil,
      anamneses,
      consentimentos,
    ] = await Promise.all([
      obterAluno(id),
      listarFichasDoAluno(id),
      listarAvaliacoes(id),
      listarPagamentos(id),
      listarRegistrosDoAluno(id),
      listarConvites(id),
      meuPerfilInstrutor(),
      listarAnamneses(id),
      listarConsentimentos(id),
    ]);
    const { marca, assinatura, logoUrl } = identidadeDoPerfil(perfil);
    return {
      aluno,
      fichas,
      avaliacoes,
      pagamentos,
      registros,
      convites,
      marca,
      assinatura,
      logoUrl,
      anamneses,
      consentimentos,
    };
  }, [id]);

  async function excluir() {
    try {
      await excluirAluno(id);
      avisar('Aluno excluído.', 'sucesso');
      navegar('/alunos');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
  }

  return (
    <Conteudo carga={carga}>
      {({
        aluno,
        fichas,
        avaliacoes,
        pagamentos,
        registros,
        convites,
        marca,
        assinatura,
        logoUrl,
        anamneses,
        consentimentos,
      }) => {
        const atual = fichas.find((f) => f.ativa);
        const idade = idadeDe(aluno.nascimento);
        return (
          <>
            <p>
              <Link to="/alunos" className="ap-voltar">
                ← Alunos
              </Link>
            </p>
            <div className="ap-cabecalho-aluno">
              <Avatar id={aluno.id} nome={aluno.nome} />
              <div>
                <h1 className="ap-titulo">{aluno.nome}</h1>
                <p className="ap-etiqueta">
                  {[idade != null ? `${idade} anos` : null, objetivoDaFicha(atual), aluno.telefone]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>
            {aluno.perfis.length ? (
              <p className="ap-chips">
                {aluno.perfis.map((p) => (
                  <span key={p} className="ap-chip">
                    {p}
                  </span>
                ))}
              </p>
            ) : null}

            {aluno.status === 'pendente' ? (
              <Cartao titulo="Novo aluno pelo link">
                <p className="ap-pequeno">
                  {aluno.nome} se cadastrou pelo seu link. Se não for seu aluno, use "Excluir aluno"
                  no fim da tela.
                </p>
                <BotaoAceitar
                  aluno={aluno}
                  aoMudar={(a) => carga.setDados((d) => (d ? { ...d, aluno: a } : d))}
                />
              </Cartao>
            ) : null}

            <div className="ap-linha-botoes">
              {atual ? (
                <Botao onClick={() => navegar(`/fichas/${atual.id}`)}>Abrir ficha atual</Botao>
              ) : null}
              <Botao
                variante={atual ? 'secundario' : 'principal'}
                onClick={() => navegar(`/alunos/${aluno.id}/anamnese`)}
              >
                Anamnese e nova ficha
              </Botao>
              <Botao variante="secundario" onClick={() => setEditando(true)}>
                Editar dados
              </Botao>
            </div>
            <p />

            <Cartao titulo="Fichas">
              {fichas.length === 0 ? (
                <p className="ap-suave">Nenhuma ficha ainda.</p>
              ) : (
                <ul className="ap-lista" aria-label="Fichas do aluno">
                  {fichas.map((f) => (
                    <li key={f.id}>
                      <span>
                        <b>{formatarData(f.criada_em)}</b> · {f.plano.objetivoNome} · {f.semanas}{' '}
                        semanas · {f.plano.dias}x/semana
                        {f.ativa ? <span className="ap-chip ap-chip--destaque">atual</span> : null}
                      </span>
                      <Link
                        className="ap-botao ap-botao--secundario ap-botao--curto"
                        to={`/fichas/${f.id}`}
                      >
                        Abrir
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Cartao>

            <Cartao titulo="Evolução">
              <Graficos avaliacoes={avaliacoes} fichas={fichas} registros={registros} />
              <TabelaEvolucao avaliacoes={avaliacoes} />
            </Cartao>

            <Cartao titulo="Fotos de evolução">
              <FotosEvolucao alunoId={aluno.id} hoje={hojeISO()} quem="instrutor" />
            </Cartao>

            <Cartao titulo="Relatório mensal">
              <RolarSePedido />
              <RelatorioDoAluno
                aluno={aluno}
                fichas={fichas}
                registros={registros}
                avaliacoes={avaliacoes}
                marca={marca}
                assinatura={assinatura}
                logoUrl={logoUrl}
              />
            </Cartao>

            <Cartao titulo="Financeiro">
              <Financeiro
                aluno={aluno}
                pagamentos={pagamentos}
                aoMudarAluno={(al) => carga.setDados((d) => (d ? { ...d, aluno: al } : d))}
                aoMudarPagamentos={(p) => carga.setDados((d) => (d ? { ...d, pagamentos: p } : d))}
              />
            </Cartao>

            <Cartao titulo="App do aluno (convite)">
              <ConviteDoAluno
                aluno={aluno}
                convites={convites}
                marca={marca}
                aoMudar={(c) => carga.setDados((d) => (d ? { ...d, convites: c } : d))}
              />
            </Cartao>

            <Cartao titulo="Anamnese pelo aluno">
              <AnamneseDoAluno
                aluno={aluno}
                anamneses={anamneses}
                consentimentos={consentimentos}
                aoMudar={(a) => carga.setDados((d) => (d ? { ...d, anamneses: a } : d))}
              />
            </Cartao>

            <Cartao titulo="Página do aluno">
              <PaginaDoAluno
                aluno={aluno}
                aoMudar={(a) => carga.setDados((d) => (d ? { ...d, aluno: a } : d))}
              />
            </Cartao>

            <Botao variante="perigo" onClick={() => setExcluindo(true)}>
              Excluir aluno
            </Botao>

            {editando ? (
              <FormAluno
                aberta
                aluno={aluno}
                aoFechar={() => setEditando(false)}
                aoSalvar={(a) => {
                  setEditando(false);
                  carga.setDados((d) => (d ? { ...d, aluno: a } : d));
                }}
              />
            ) : null}
            <JanelaConfirmar
              aberta={excluindo}
              titulo="Excluir aluno?"
              textoConfirmar="Excluir para sempre"
              perigo
              aoConfirmar={excluir}
              aoFechar={() => setExcluindo(false)}
            >
              <p>
                Isto apaga <b>{aluno.nome}</b> e tudo dele: fichas, registros, avaliações,
                pagamentos e anamneses. <b>Não tem como desfazer.</b>
              </p>
              <p className="ap-suave">
                Se quiser só parar de ver, mude a situação para Inativo em Editar dados.
              </p>
            </JanelaConfirmar>
          </>
        );
      }}
    </Conteudo>
  );
}
