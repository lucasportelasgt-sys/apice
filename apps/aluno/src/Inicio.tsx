import { useEffect, useState } from 'react';
import { formatarDataLonga, hojeISO, NOMES_APPS, sair, supabase } from '@apice/core';
import { Botao, Carregando, Cartao, Mensagem, Pagina, useSessao } from '@apice/ui';

/** Tela mínima da Fase 0. O treino do dia, o registro e o timer chegam na Fase 2. */
export function Inicio({ boasVindas = false }: { boasVindas?: boolean }) {
  const { sessao } = useSessao();
  const [nome, setNome] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!sessao) return;
    let vivo = true;
    supabase()
      .from('alunos')
      .select('nome')
      .eq('user_id', sessao.user.id)
      .single()
      .then(({ data, error }) => {
        if (!vivo) return;
        if (error) setErro('Não foi possível carregar os seus dados. Confira a internet.');
        else setNome(data.nome);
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
          <Cartao titulo="Seu treino">
            <p className="ap-suave">Em breve, o seu treino do dia aparece aqui.</p>
          </Cartao>
        </>
      ) : null}
    </Pagina>
  );
}
