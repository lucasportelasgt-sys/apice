import { useState, type FormEvent } from 'react';
import { ehErroDeRede, sair, supabase } from '@apice/core';
import { Botao, Campo, EtapasCadastro, Mensagem, Pagina, useSessao } from '@apice/ui';

/** Logado e vindo do link público: diz o nome e o WhatsApp e vira aluno (pendente) do professor. */
export function CadastroPeloLink({
  titulo,
  codigo,
  aoAceitar,
  aoDesistir,
}: {
  titulo: string;
  codigo: string;
  aoAceitar: () => void;
  aoDesistir: () => void;
}) {
  const { sessao } = useSessao();
  // Quem entra com o Google já traz o nome.
  const [nome, setNome] = useState(() => String(sessao?.user.user_metadata?.full_name ?? ''));
  const [telefone, setTelefone] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (nome.trim().length < 2) return setErro('Escreva o seu nome.');
    const numeros = telefone.replace(/\D/g, '');
    if (numeros.length < 10 || numeros.length > 13)
      return setErro('Escreva o seu WhatsApp com o DDD.');
    setErro(null);
    setEnviando(true);
    const { error } = await supabase().rpc('entrar_pelo_link', {
      p_codigo: codigo,
      p_nome: nome.trim(),
      p_telefone: telefone.trim(),
    });
    // "Já está ligada": o primeiro envio chegou e a resposta se perdeu no caminho.
    if (!error || /já está ligada/.test(error.message)) return aoAceitar();
    setErro(
      ehErroDeRede(error) ? 'Sem internet. Confira a conexão e tente de novo.' : error.message,
    );
    setEnviando(false);
  }

  return (
    <Pagina titulo={titulo}>
      <EtapasCadastro atual={0} />
      <h1 className="ap-titulo">Como o professor fala com você?</h1>
      <form className="ap-form" onSubmit={enviar} noValidate aria-label="Seus dados">
        <Campo
          rotulo="Nome completo"
          autoComplete="name"
          maxLength={120}
          required
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
        <Campo
          rotulo="WhatsApp (com DDD)"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="(11) 99999-0000"
          maxLength={30}
          required
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
        />
        {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
        <Botao type="submit" disabled={enviando}>
          {enviando ? 'Aguarde…' : 'Continuar'}
        </Botao>
      </form>
      <p className="ap-pequeno ap-suave">
        Só o seu professor vê estes dados.{' '}
        <a className="ap-link-toque" href="../privacidade/">
          Política de privacidade
        </a>
      </p>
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
