import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { hojeISO, type AnamneseRegistro } from '@apice/core';
import {
  Carregando,
  Cartao,
  Mensagem,
  TreinoAluno,
  mensagemDeErro,
  useSessao,
  type DadosTreinoAluno,
} from '@apice/ui';
import {
  anamneseAberta,
  meuCadastro,
  meusRegistros,
  minhaFicha,
  minhasAvaliacoes,
  videosDoProfessor,
} from './dados';
import { Estrutura } from './Estrutura';

/** Início do aluno: avisos da anamnese e a tela de treino (semana, corrida, dados e ciclo). */
export function Inicio({ boasVindas = false }: { boasVindas?: boolean }) {
  const { sessao } = useSessao();
  const [dados, setDados] = useState<DadosTreinoAluno | null>(null);
  const [anamnese, setAnamnese] = useState<AnamneseRegistro | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!sessao) return;
    let vivo = true;
    meuCadastro(sessao.user.id)
      .then(async (eu) => {
        const [an, ficha, registros, avaliacoes, videos] = await Promise.all([
          anamneseAberta(eu.id),
          minhaFicha(eu.id),
          meusRegistros(eu.id),
          minhasAvaliacoes(eu.id),
          videosDoProfessor(eu.instrutor_id),
        ]);
        if (!vivo) return;
        setAnamnese(an);
        setDados({ nome: eu.nome, ficha, registros, avaliacoes, videos });
      })
      .catch((e) => {
        if (vivo) setErro(mensagemDeErro(e));
      });
    return () => {
      vivo = false;
    };
  }, [sessao]);

  return (
    <Estrutura>
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      {!erro && !dados ? <Carregando /> : null}
      {boasVindas ? (
        <Mensagem tipo="sucesso">
          Convite aceito! A sua conta está ligada ao seu professor.
        </Mensagem>
      ) : null}
      {anamnese?.status === 'rascunho' ? (
        <Cartao titulo="Anamnese">
          <p>
            O seu professor pediu que você preencha a anamnese (saúde, rotina e objetivo). Leva uns
            10 minutos e salva sozinha.
          </p>
          <Link className="ap-botao ap-botao--principal" to="/anamnese">
            Preencher anamnese
          </Link>
        </Cartao>
      ) : null}
      {anamnese?.status === 'pendente' ? (
        <Mensagem>Anamnese enviada. O seu professor vai revisar e montar o seu treino.</Mensagem>
      ) : null}
      {dados ? <TreinoAluno dados={dados} hoje={hojeISO()} /> : null}
    </Estrutura>
  );
}
