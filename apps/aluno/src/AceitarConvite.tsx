import { useEffect, useRef, useState } from 'react';
import { sair, supabase } from '@apice/core';
import { Botao, Carregando, Mensagem, Pagina } from '@apice/ui';

/** Traduz o erro do banco (as mensagens de aceitar_convite já vêm em português). */
function mensagemDoErro(e: { message?: string } | null): string {
  const m = e?.message ?? '';
  if (/fetch|network/i.test(m)) return 'Sem internet. Confira a conexão e tente de novo.';
  return m || 'Não foi possível aceitar o convite.';
}

/** Logado e com convite guardado: liga a conta ao cadastro de aluno (uma vez só). */
export function AceitarConvite({
  titulo,
  token,
  aoAceitar,
  aoDesistir,
}: {
  titulo: string;
  token: string;
  aoAceitar: () => void;
  aoDesistir: () => void;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const feito = useRef(-1);

  useEffect(() => {
    if (feito.current === tentativa) return; // o React em modo de teste roda duas vezes
    feito.current = tentativa;
    supabase()
      .rpc('aceitar_convite', { p_token: token })
      .then(({ error }) => {
        if (error) setErro(mensagemDoErro(error));
        else aoAceitar();
      });
  }, [token, tentativa, aoAceitar]);

  if (!erro)
    return (
      <Pagina titulo={titulo}>
        <Carregando texto="Aceitando o convite…" />
      </Pagina>
    );

  const semInternet = erro.startsWith('Sem internet');
  return (
    <Pagina titulo={titulo}>
      <h1 className="ap-titulo">Convite não aceito</h1>
      <Mensagem tipo="erro">{erro}</Mensagem>
      <p />
      {semInternet ? (
        <Botao
          onClick={() => {
            setErro(null);
            setTentativa((t) => t + 1);
          }}
        >
          Tentar de novo
        </Botao>
      ) : (
        <p className="ap-suave">Peça um novo link ao seu professor.</p>
      )}
      <Botao
        variante="secundario"
        onClick={async () => {
          aoDesistir();
          await sair();
        }}
      >
        Sair
      </Botao>
    </Pagina>
  );
}
