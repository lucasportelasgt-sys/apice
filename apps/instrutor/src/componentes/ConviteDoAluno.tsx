import { useState } from 'react';
import { formatarData, type Aluno, type Convite } from '@apice/core';
import { Botao, mensagemDeErro, useAviso } from '@apice/ui';
import {
  NOME_SITUACAO,
  criarConvite,
  linkConvite,
  situacaoConvite,
  textoConvite,
} from '../dados/convites';
import { linkWhats, numeroWhats } from '../util';

/** Cartão "App do aluno": gera o convite, manda pelo WhatsApp e mostra a situação. */
export function ConviteDoAluno({
  aluno,
  convites,
  marca,
  aoMudar,
}: {
  aluno: Aluno;
  convites: Convite[];
  marca: string;
  aoMudar: (c: Convite[]) => void;
}) {
  const avisar = useAviso();
  const [gerando, setGerando] = useState(false);
  const ultimo = convites[0];
  const valendo = ultimo && situacaoConvite(ultimo) === 'enviado' ? ultimo : null;

  async function gerar() {
    setGerando(true);
    try {
      const novo = await criarConvite(aluno.id);
      const agora = new Date().toISOString();
      aoMudar([
        novo,
        ...convites.map((c) => (situacaoConvite(c) === 'enviado' ? { ...c, expira_em: agora } : c)),
      ]);
      avisar('Convite gerado. Agora é só enviar para o aluno.', 'sucesso');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setGerando(false);
  }

  if (aluno.user_id)
    return (
      <p>
        <span className="ap-chip ap-chip--destaque">conta ligada</span> {aluno.nome.split(' ')[0]}{' '}
        já usa o Ápice Aluno com a própria conta
        {convites.find((c) => c.usado_em)
          ? ` (desde ${formatarData(convites.find((c) => c.usado_em)!.usado_em)})`
          : ''}
        .
      </p>
    );

  const link = valendo ? linkConvite(valendo.token) : '';
  const texto = valendo
    ? textoConvite({ aluno: aluno.nome, marca, link, expira: valendo.expira_em })
    : '';

  return (
    <>
      {valendo ? (
        <>
          <p className="ap-pequeno">
            Convite <b>enviado</b>, vale até <b>{formatarData(valendo.expira_em)}</b>. Quando o
            aluno criar a conta pelo link, ele aparece aqui como aceito.
          </p>
          <p className="ap-quebra ap-pequeno" aria-label="Link do convite">
            {link}
          </p>
          <div className="ap-linha-botoes">
            {numeroWhats(aluno.telefone) ? (
              <a
                className="ap-botao ap-botao--principal"
                href={linkWhats(aluno.telefone, texto)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Enviar convite pelo WhatsApp
              </a>
            ) : null}
            <Botao
              variante="secundario"
              onClick={() =>
                navigator.clipboard
                  ?.writeText(texto)
                  .then(() => avisar('Mensagem com o link copiada.'))
                  .catch(() => avisar('Não deu para copiar. Segure o link para copiar.', 'erro'))
              }
            >
              Copiar mensagem
            </Botao>
            <Botao variante="secundario" onClick={gerar} disabled={gerando}>
              Gerar novo link
            </Botao>
          </div>
          {!numeroWhats(aluno.telefone) ? (
            <p className="ap-pequeno ap-suave">
              Cadastre o telefone do aluno (Editar dados) para enviar direto pelo WhatsApp.
            </p>
          ) : null}
        </>
      ) : (
        <>
          <p className="ap-pequeno">
            Com o convite, {aluno.nome.split(' ')[0]} cria a conta no Ápice Aluno e passa a ver os
            treinos no celular. O link vale 7 dias e só pode ser usado uma vez.
            {ultimo ? ' O último convite expirou.' : ''}
          </p>
          <Botao onClick={gerar} disabled={gerando}>
            {gerando ? 'Gerando…' : 'Gerar convite'}
          </Botao>
        </>
      )}
      {convites.length ? (
        <details className="ap-detalhes">
          <summary>Convites anteriores ({convites.length})</summary>
          <ul className="ap-lista ap-pequeno" aria-label="Convites do aluno">
            {convites.map((c) => (
              <li key={c.token}>
                Gerado em {formatarData(c.criado_em)} · {NOME_SITUACAO[situacaoConvite(c)]}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}
