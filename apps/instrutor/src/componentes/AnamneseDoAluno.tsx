import { useState } from 'react';
import { useNavigate } from 'react-router';
import { formatarData, type Aluno, type AnamneseRegistro, type Consentimento } from '@apice/core';
import { Botao, mensagemDeErro, useAviso } from '@apice/ui';
import {
  cancelarPedidoAnamnese,
  pedirAnamnese,
  separarAnamneses,
  textoPedidoAnamnese,
} from '../dados/anamneses';
import { linkAppAluno } from '../dados/convites';
import { linkWhats, numeroWhats } from '../util';

/** Cartão "Anamnese pelo aluno": pede, avisa pelo WhatsApp e mostra o que está pendente de revisão. */
export function AnamneseDoAluno({
  aluno,
  anamneses,
  consentimentos,
  aoMudar,
}: {
  aluno: Aluno;
  anamneses: AnamneseRegistro[];
  consentimentos: Consentimento[];
  aoMudar: (a: AnamneseRegistro[]) => void;
}) {
  const avisar = useAviso();
  const navegar = useNavigate();
  const [ocupado, setOcupado] = useState(false);
  const { pedido, atual } = separarAnamneses(anamneses);
  const nome = aluno.nome.split(' ')[0];
  const termo = consentimentos[0];
  const aRevisar = atual && atual.status === 'pendente' && atual.preenchida_por === 'aluno';

  async function pedir() {
    setOcupado(true);
    try {
      const novo = await pedirAnamnese(aluno, atual);
      aoMudar([novo, ...anamneses]);
      avisar(`Pedido criado. Avise ${nome} pelo WhatsApp.`, 'sucesso');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setOcupado(false);
  }

  async function cancelar(id: string) {
    setOcupado(true);
    try {
      await cancelarPedidoAnamnese(id);
      aoMudar(anamneses.filter((a) => a.id !== id));
      avisar('Pedido cancelado.');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setOcupado(false);
  }

  const linhaTermo = termo ? (
    <p className="ap-pequeno ap-suave">
      Termo de dados (LGPD) versão {termo.termo_versao} aceito em {formatarData(termo.aceito_em)}.
    </p>
  ) : null;

  const revisar = aRevisar ? (
    <>
      <p>
        <span className="ap-chip ap-chip--aviso">pendente de revisão</span> {nome} enviou a anamnese
        em {formatarData(atual.atualizado_em)}.
      </p>
      <Botao onClick={() => navegar(`/alunos/${aluno.id}/anamnese`)}>Revisar anamnese</Botao>
    </>
  ) : null;

  if (!aluno.user_id)
    return (
      <>
        {revisar}
        <p className="ap-pequeno ap-suave">
          Quando {nome} criar a conta pelo convite, você pode pedir que ele mesmo preencha a
          anamnese no app.
        </p>
      </>
    );

  if (pedido) {
    const texto = textoPedidoAnamnese({ aluno: aluno.nome, link: linkAppAluno('/anamnese') });
    return (
      <>
        {revisar}
        <p className="ap-pequeno">
          <span className="ap-chip">pedido enviado</span> em {formatarData(pedido.criada_em)}.{' '}
          Esperando {nome} preencher e enviar. Quando chegar, aparece aqui para você revisar.
        </p>
        <div className="ap-linha-botoes">
          {numeroWhats(aluno.telefone) ? (
            <a
              className="ap-botao ap-botao--secundario"
              href={linkWhats(aluno.telefone, texto)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Avisar pelo WhatsApp
            </a>
          ) : null}
          <Botao variante="secundario" onClick={() => cancelar(pedido.id)} disabled={ocupado}>
            Cancelar pedido
          </Botao>
        </div>
        {linhaTermo}
      </>
    );
  }

  return (
    <>
      {revisar}
      <p className="ap-pequeno">
        {nome} preenche a anamnese e o PAR-Q no próprio celular, depois de aceitar o termo de uso
        dos dados. {atual ? 'Vai com as respostas da última anamnese, para conferir.' : ''}
      </p>
      <Botao variante={aRevisar ? 'secundario' : 'principal'} onClick={pedir} disabled={ocupado}>
        {ocupado ? 'Enviando…' : 'Pedir anamnese ao aluno'}
      </Botao>
      {linhaTermo}
    </>
  );
}
