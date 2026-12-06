import { useEffect, useState } from 'react';
import { sair } from '@apice/core';
import {
  Botao,
  Cartao,
  CartaoInstalar,
  Mensagem,
  SeletorTema,
  mensagemDeErro,
  useSessao,
} from '@apice/ui';
import { meuCadastro, meuInstrutor, type MeuInstrutor } from './dados';
import { Estrutura } from './Estrutura';

export function Perfil() {
  const { sessao } = useSessao();
  const [nome, setNome] = useState('');
  const [prof, setProf] = useState<MeuInstrutor | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!sessao) return;
    let vivo = true;
    meuCadastro(sessao.user.id)
      .then(async (eu) => {
        const p = await meuInstrutor(eu.instrutor_id);
        if (!vivo) return;
        setNome(eu.nome);
        setProf(p);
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
      <h1 className="ap-titulo">Perfil</h1>
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      <Cartao titulo="Você">
        <p>{nome || '…'}</p>
        <p className="ap-pequeno ap-suave">{sessao?.user.email}</p>
      </Cartao>
      {prof ? (
        <Cartao titulo="Seu professor">
          <p>
            {prof.nome}
            {prof.nome_marca ? ` (${prof.nome_marca})` : ''}
          </p>
          {prof.cref ? <p className="ap-pequeno ap-suave">CREF {prof.cref}</p> : null}
        </Cartao>
      ) : null}
      <Cartao titulo="Aparência">
        <SeletorTema />
      </Cartao>
      <CartaoInstalar titulo="Instalar o app" />
      <Botao variante="secundario" onClick={() => sair()}>
        Sair
      </Botao>
    </Estrutura>
  );
}
