import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { formatarDataLonga, hojeISO, NOMES_APPS, sair, type AnamneseRegistro } from '@apice/core';
import { Botao, Carregando, Cartao, Mensagem, Pagina, mensagemDeErro, useSessao } from '@apice/ui';
import { anamneseAberta, meuCadastro } from './dados';

/** Tela mínima da Fase 0. O treino do dia, o registro e o timer chegam na Fase 2. */
export function Inicio({ boasVindas = false }: { boasVindas?: boolean }) {
  const { sessao } = useSessao();
  const [nome, setNome] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [anamnese, setAnamnese] = useState<AnamneseRegistro | null>(null);

  useEffect(() => {
    if (!sessao) return;
    let vivo = true;
    meuCadastro(sessao.user.id)
      .then(async (eu) => {
        const an = await anamneseAberta(eu.id);
        if (!vivo) return;
        setAnamnese(an);
        setNome(eu.nome);
      })
      .catch((e) => {
        if (vivo) setErro(mensagemDeErro(e));
      });
    return () => {
      vivo = false;
    };
  }, [sessao]);

  return (
    <Pagina
      titulo={NOMES_APPS.aluno}
      acoes={
        <Botao variante="secundario" onClick={() => sair()}>
          Sair
        </Botao>
      }
    >
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      {!erro && !nome ? <Carregando /> : null}
      {nome ? (
        <>
          <h1 className="ap-titulo">Olá, {nome.split(' ')[0]}</h1>
          <p className="ap-suave">{formatarDataLonga(hojeISO())}</p>
          {boasVindas ? (
            <Mensagem tipo="sucesso">
              Convite aceito! A sua conta está ligada ao seu professor.
            </Mensagem>
          ) : null}
          {anamnese?.status === 'rascunho' ? (
            <Cartao titulo="Anamnese">
              <p>
                O seu professor pediu que você preencha a anamnese (saúde, rotina e objetivo). Leva
                uns 10 minutos e salva sozinha.
              </p>
              <Link className="ap-botao ap-botao--principal" to="/anamnese">
                Preencher anamnese
              </Link>
            </Cartao>
          ) : null}
          {anamnese?.status === 'pendente' ? (
            <Mensagem>
              Anamnese enviada. O seu professor vai revisar e montar o seu treino.
            </Mensagem>
          ) : null}
          <Cartao titulo="Seu treino">
            <p className="ap-suave">Em breve, o seu treino do dia aparece aqui.</p>
          </Cartao>
        </>
      ) : null}
    </Pagina>
  );
}
