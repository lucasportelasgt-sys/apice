import { useEffect, useState } from 'react';
import { NOMES_APPS, sair, supabase, type Aluno, type Instrutor } from '@apice/core';
import { Botao, Carregando, Cartao, Mensagem, Pagina, useSessao } from '@apice/ui';

type AlunoLista = Pick<Aluno, 'id' | 'nome' | 'status' | 'user_id'> & {
  fichas: { ativa: boolean }[];
};

const NOME_STATUS: Record<Aluno['status'], string> = {
  ativo: 'Ativo',
  pausado: 'Pausado',
  inativo: 'Inativo',
};

export function Inicio() {
  const { sessao } = useSessao();
  const [instrutor, setInstrutor] = useState<Pick<Instrutor, 'nome'> | null>(null);
  const [alunos, setAlunos] = useState<AlunoLista[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!sessao) return;
    let vivo = true;
    (async () => {
      const [inst, lista] = await Promise.all([
        supabase().from('instrutores').select('nome').eq('id', sessao.user.id).single(),
        supabase().from('alunos').select('id, nome, status, user_id, fichas(ativa)').order('nome'),
      ]);
      if (!vivo) return;
      if (inst.error || lista.error) {
        setErro('Não foi possível carregar os dados. Confira a internet e tente de novo.');
        return;
      }
      setInstrutor(inst.data);
      setAlunos(lista.data as AlunoLista[]);
    })();
    return () => {
      vivo = false;
    };
  }, [sessao]);

  const primeiroNome = instrutor?.nome.split(' ')[0];

  return (
    <Pagina
      titulo={NOMES_APPS.instrutor}
      acoes={
        <Botao variante="secundario" onClick={() => sair()}>
          Sair
        </Botao>
      }
    >
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      {!erro && !alunos ? <Carregando /> : null}
      {alunos ? (
        <>
          <h1 className="ap-titulo">Olá, {primeiroNome}</h1>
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
                      {a.fichas.some((f) => f.ativa) ? ' · ficha ativa' : ' · sem ficha'}
                      {a.user_id ? ' · tem conta' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </>
      ) : null}
    </Pagina>
  );
}
