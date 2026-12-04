import { useState, type FormEvent } from 'react';
import { entrarComEmail, entrarComGoogle } from '@apice/core';
import { Botao, Campo, Mensagem, Pagina } from './componentes';

/** Tela de entrada: e-mail e senha, ou Google. */
export function TelaLogin({ titulo, subtitulo }: { titulo: string; subtitulo?: string }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrarComEmail(email.trim(), senha);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setEnviando(false);
    }
  }

  async function google() {
    setErro(null);
    try {
      // Volta para esta mesma página (sem o "#..."), onde o app termina o login.
      await entrarComGoogle(window.location.origin + window.location.pathname);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível entrar com o Google.');
    }
  }

  return (
    <Pagina titulo={titulo}>
      <h1 className="ap-titulo">Entrar</h1>
      {subtitulo ? <p className="ap-suave">{subtitulo}</p> : null}
      <form className="ap-form" onSubmit={entrar} noValidate>
        <Campo
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Campo
          rotulo="Senha"
          type="password"
          autoComplete="current-password"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
        <Botao type="submit" disabled={enviando || !email || !senha}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </Botao>
      </form>
      <div className="ap-ou" aria-hidden="true">
        ou
      </div>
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
