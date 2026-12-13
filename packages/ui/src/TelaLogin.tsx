import { useState } from 'react';
import { entrarComGoogle, mensagemVoltaLogin } from '@apice/core';
import { FormEntrar } from './cadastro';
import { Botao, Mensagem, Pagina } from './componentes';

/** Tela de entrada: senha ou código no e-mail, ou Google. */
export function TelaLogin({ titulo, subtitulo }: { titulo: string; subtitulo?: string }) {
  const [erro, setErro] = useState<string | null>(mensagemVoltaLogin);
  // Volta para esta mesma página (sem o "#..."), onde o app termina o login.
  const voltar = window.location.origin + window.location.pathname;

  async function google() {
    setErro(null);
    try {
      await entrarComGoogle(voltar);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível entrar com o Google.');
    }
  }

  return (
    <Pagina titulo={titulo}>
      <h1 className="ap-titulo">Entrar</h1>
      {subtitulo ? <p className="ap-suave">{subtitulo}</p> : null}
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      <FormEntrar voltarPara={voltar} />
      <div className="ap-ou" aria-hidden="true">
        ou
      </div>
      <Botao variante="secundario" onClick={google}>
        Entrar com Google
      </Botao>
      <p className="ap-pequeno ap-suave">
        Ao entrar, você concorda com os{' '}
        <a className="ap-link-toque" href="../termos/">
          Termos de uso
        </a>{' '}
        e a{' '}
        <a className="ap-link-toque" href="../privacidade/">
          Política de privacidade
        </a>
        .
      </p>
    </Pagina>
  );
}

/** Aparece quando falta o .env com os dados do Supabase. */
export function AvisoConfiguracao({ titulo }: { titulo: string }) {
  return (
    <Pagina titulo={titulo}>
      <Mensagem tipo="erro">
        O app ainda não está ligado ao banco de dados. Preencha o arquivo <code>.env</code> com os
        dados do Supabase (veja <code>docs/supabase.md</code>) e abra de novo.
      </Mensagem>
    </Pagina>
  );
}
