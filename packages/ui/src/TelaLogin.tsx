import { useState } from 'react';
import { entrarComGoogle } from '@apice/core';
import { FormEntrar } from './cadastro';
import { Botao, Mensagem, Pagina } from './componentes';

/** Tela de entrada: senha ou código no e-mail, ou Google. */
export function TelaLogin({ titulo, subtitulo }: { titulo: string; subtitulo?: string }) {
  const [erro, setErro] = useState<string | null>(null);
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
      <FormEntrar voltarPara={voltar} />
      <div className="ap-ou" aria-hidden="true">
        ou
      </div>
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      <Botao variante="secundario" onClick={google}>
        Entrar com Google
      </Botao>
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
