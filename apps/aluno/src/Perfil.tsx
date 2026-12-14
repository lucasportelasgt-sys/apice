import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { hojeISO, sair } from '@apice/core';
import {
  Botao,
  Cartao,
  CartaoInstalar,
  CartaoReportar,
  CartaoSenha,
  Mensagem,
  SeletorTema,
  mensagemDeErro,
  useSessao,
} from '@apice/ui';
import { exportarMeusDados, meuCadastro, meuInstrutor, type MeuInstrutor } from './dados';
import { Estrutura } from './Estrutura';
import { CartaoLembrete } from './CartaoLembrete';

export function Perfil() {
  const { sessao } = useSessao();
  const [nome, setNome] = useState('');
  const [alunoId, setAlunoId] = useState('');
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
        setAlunoId(eu.id);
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
      <Cartao titulo="Pagamento">
        <p className="ap-pequeno ap-suave">
          Pix, assinatura no cartão, cancelamento e pagamentos feitos.
        </p>
        <Link className="ap-botao ap-botao--secundario" to="/pagamento">
          Abrir pagamento
        </Link>
      </Cartao>
      <Cartao titulo="Como funciona o treino">
        <p className="ap-pequeno ap-suave">
          Por que o treino é assim: séries, carga, semana leve, HIIT e as dúvidas mais comuns.
        </p>
        <a className="ap-botao ap-botao--secundario" href="../como-funciona/">
          Ler o guia
        </a>
      </Cartao>
      {alunoId ? <CartaoLembrete alunoId={alunoId} /> : null}
      <CartaoSenha />
      <Cartao titulo="Aparência">
        <SeletorTema />
      </Cartao>
      <CartaoInstalar titulo="Instalar o app" />
      {alunoId ? <MeusDados alunoId={alunoId} nome={nome} prof={prof} /> : null}
      <CartaoReportar versao={__VERSAO_APP__} paraQuem="o seu professor" />
      <Botao variante="secundario" onClick={() => sair()}>
        Sair
      </Botao>
    </Estrutura>
  );
}

/** LGPD: baixar uma cópia dos dados e pedir a exclusão ao professor. */
function MeusDados({
  alunoId,
  nome,
  prof,
}: {
  alunoId: string;
  nome: string;
  prof: MeuInstrutor | null;
}) {
  const [aviso, setAviso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [juntando, setJuntando] = useState(false);

  async function baixar() {
    setJuntando(true);
    setErro(null);
    setAviso(null);
    try {
      const dados = await exportarMeusDados(alunoId);
      const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `meus-dados-apice-${hojeISO()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setAviso('Arquivo baixado. Ele tem dados de saúde: guarde em lugar seguro.');
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
    setJuntando(false);
  }

  const numero = numeroWhats(prof?.whatsapp);
  const pedido = `Olá! Aqui é ${nome}. Peço a exclusão dos meus dados e da minha conta no Ápice (LGPD). Pode me confirmar quando estiver feito?`;
  return (
    <Cartao titulo="Meus dados">
      <p className="ap-pequeno ap-suave">
        Você pode ter uma cópia de tudo o que está guardado sobre você, ou pedir que seja apagado.
      </p>
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      {aviso ? <Mensagem tipo="sucesso">{aviso}</Mensagem> : null}
      <Botao variante="secundario" onClick={baixar} disabled={juntando}>
        {juntando ? 'Juntando…' : 'Baixar meus dados'}
      </Botao>
      {numero ? (
        <p>
          <a
            className="ap-link-toque"
            href={`https://wa.me/${numero}?text=${encodeURIComponent(pedido)}`}
            target="_blank"
            rel="noreferrer"
          >
            Pedir a exclusão ao professor (WhatsApp)
          </a>
        </p>
      ) : (
        <p className="ap-pequeno">Para apagar os seus dados, fale com o seu professor.</p>
      )}
      <p>
        <a className="ap-link-toque" href="../privacidade/">
          Política de privacidade
        </a>
      </p>
    </Cartao>
  );
}

/** Telefone brasileiro para o wa.me (55 + DDD + número), ou null. */
function numeroWhats(telefone: string | null | undefined): string | null {
  let n = String(telefone || '').replace(/\D/g, '');
  if (n.length === 10 || n.length === 11) n = '55' + n;
  return /^55\d{10,11}$/.test(n) ? n : null;
}
