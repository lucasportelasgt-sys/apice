import type { Aluno } from '@apice/core';
import { Cartao, Conteudo, useCarregar } from '@apice/ui';
import { listarAlunos, listarFichasAtivas } from '../dados';

const NOME_STATUS: Record<Aluno['status'], string> = {
  ativo: 'Ativo',
  pausado: 'Pausado',
  inativo: 'Inativo',
};

export function Alunos() {
  const carga = useCarregar(async () => {
    const [alunos, fichas] = await Promise.all([listarAlunos(), listarFichasAtivas()]);
    const comFicha = new Set(fichas.map((f) => f.aluno_id));
    return { alunos, comFicha };
  }, []);

  return (
    <Conteudo carga={carga}>
      {({ alunos, comFicha }) => (
        <>
          <h1 className="ap-titulo">Alunos</h1>
          <Cartao titulo={`Seus alunos (${alunos.length})`}>
            {alunos.length === 0 ? (
              <p className="ap-suave">Nenhum aluno ainda.</p>
            ) : (
              <ul className="ap-lista" aria-label="Lista de alunos">
                {alunos.map((a) => (
                  <li key={a.id}>
                    <span>{a.nome}</span>
                    <span className="ap-etiqueta">
                      {NOME_STATUS[a.status]}
                      {comFicha.has(a.id) ? ' · ficha ativa' : ' · sem ficha'}
                      {a.user_id ? ' · tem conta' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </>
      )}
    </Conteudo>
  );
}
