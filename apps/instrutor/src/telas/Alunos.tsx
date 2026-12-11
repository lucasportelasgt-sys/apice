import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { formatarData, type Aluno, type Ficha } from '@apice/core';
import { OBJETIVOS, type Objetivo } from '@apice/motor';
import { Botao, Conteudo, useCarregar } from '@apice/ui';
import { listarAlunos, listarFichasAtivas, listarPagamentos } from '../dados';
import { EtiquetaPagamento } from '../componentes/Financeiro';
import { Avatar } from '../componentes/Avatar';
import { FormAluno } from '../componentes/FormAluno';
import { idadeDe } from '../util';

const NOME_STATUS: Record<Aluno['status'], string> = {
  pendente: 'Esperando você aceitar',
  ativo: 'Ativo',
  pausado: 'Pausado',
  inativo: 'Inativo',
};

export function objetivoDaFicha(f?: Ficha): string | null {
  if (!f) return null;
  const o = (f.anamnese?.objetivo ?? f.plano?.objetivo) as Objetivo | undefined;
  return o ? (OBJETIVOS[o] ?? null) : null;
}

const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function Alunos() {
  const navegar = useNavigate();
  const [busca, setBusca] = useState('');
  const [novo, setNovo] = useState(false);
  const carga = useCarregar(async () => {
    const [alunos, fichas, pagamentos] = await Promise.all([
      listarAlunos(),
      listarFichasAtivas(),
      listarPagamentos(),
    ]);
    return { alunos, fichas: new Map(fichas.map((f) => [f.aluno_id, f])), pagamentos };
  }, []);

  const filtrados = useMemo(() => {
    const b = semAcento(busca.trim());
    const l = carga.dados?.alunos ?? [];
    return (b ? l.filter((a) => semAcento(a.nome).includes(b)) : l)
      .slice()
      .sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'));
  }, [busca, carga.dados]);

  return (
    <>
      <div className="ap-cabecalho">
        <h1 className="ap-titulo">Alunos</h1>
        <Botao onClick={() => setNovo(true)}>+ Novo aluno</Botao>
      </div>
      <Conteudo carga={carga}>
        {({ alunos, fichas, pagamentos }) => (
          <>
            <p className="ap-suave">{alunos.length} aluno(s) cadastrado(s)</p>
            <div className="ap-campo">
              <label htmlFor="busca-aluno" className="ap-so-leitor">
                Buscar aluno
              </label>
              <input
                id="busca-aluno"
                type="search"
                placeholder="Buscar aluno pelo nome"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
            {filtrados.length === 0 ? (
              <p className="ap-suave">
                {busca ? 'Nenhum aluno com esse nome.' : 'Nenhum aluno ainda. Toque em Novo aluno.'}
              </p>
            ) : (
              <ul className="ap-cartoes" aria-label="Lista de alunos">
                {filtrados.map((a) => {
                  const f = fichas.get(a.id);
                  const idade = idadeDe(a.nascimento);
                  const obj = objetivoDaFicha(f);
                  return (
                    <li key={a.id} className="ap-aluno">
                      <Link to={`/alunos/${a.id}`} className="ap-aluno__abrir">
                        <Avatar id={a.id} nome={a.nome} />
                        <span className="ap-aluno__texto">
                          <span className="ap-aluno__nome">{a.nome}</span>
                          <span className="ap-etiqueta">
                            {[
                              idade != null ? `${idade} anos` : null,
                              obj ?? 'Sem ficha',
                              f ? `ficha de ${formatarData(f.criada_em)}` : null,
                              a.status !== 'ativo' ? NOME_STATUS[a.status] : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                          <span className="ap-chips">
                            {a.perfis.slice(0, 4).map((p) => (
                              <span key={p} className="ap-chip">
                                {p}
                              </span>
                            ))}
                            <EtiquetaPagamento
                              aluno={a}
                              pagamentos={pagamentos.filter((p) => p.aluno_id === a.id)}
                            />
                          </span>
                        </span>
                      </Link>
                      {f ? (
                        <Botao
                          variante="secundario"
                          className="ap-aluno__acao"
                          onClick={() => navegar(`/fichas/${f.id}`)}
                          aria-label={`Ficha atual de ${a.nome}`}
                        >
                          Ficha atual
                        </Botao>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </Conteudo>
      {novo ? (
        <FormAluno
          aberta
          aoFechar={() => setNovo(false)}
          aoSalvar={(a) => {
            setNovo(false);
            navegar(`/alunos/${a.id}`);
          }}
        />
      ) : null}
    </>
  );
}
