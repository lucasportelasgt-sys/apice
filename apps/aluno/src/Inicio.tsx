import { Link, useNavigate } from 'react-router';
import { hojeISO } from '@apice/core';
import {
  CartaoInstalar,
  Carregando,
  Cartao,
  EtapasCadastro,
  Mensagem,
  TreinoAluno,
} from '@apice/ui';
import { AvisoSemInternet, Estrutura } from './Estrutura';
import { ResumoSemana } from './ResumoSemana';
import { AvisoPagamento } from './TelaPagamento';
import { useDadosAluno } from './useDadosAluno';

/** Início do aluno: avisos da anamnese e a tela de treino (semana, corrida, dados e ciclo). */
export function Inicio({ boasVindas = false }: { boasVindas?: boolean }) {
  const { dados, erro, semInternet } = useDadosAluno();
  const ir = useNavigate();
  const anamnese = dados?.anamnese;

  return (
    <Estrutura>
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      {!erro && !dados ? <Carregando /> : null}
      {semInternet ? <AvisoSemInternet /> : null}
      {boasVindas ? (
        <>
          <Mensagem tipo="sucesso">Pronto! A sua conta está ligada ao seu professor.</Mensagem>
          {dados && anamnese?.status !== 'rascunho' ? (
            <>
              <EtapasCadastro atual={3} />
              <CartaoInstalar />
            </>
          ) : null}
        </>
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
      <AvisoPagamento />
      {dados ? (
        <TreinoAluno
          dados={dados}
          hoje={hojeISO()}
          aoComecar={(data, tipo) => ir(`/treino/${data}/${tipo}`)}
          aoTimer={(data) => ir(`/timer?dia=${data}`)}
        />
      ) : null}
      {dados?.ficha ? (
        <ResumoSemana plano={dados.ficha.plano} registros={dados.registros} hoje={hojeISO()} />
      ) : null}
    </Estrutura>
  );
}
