import { useEffect, useState, type FormEvent } from 'react';
import { criarConta, entrarComGoogle, mensagemVoltaLogin, supabase } from '@apice/core';
import {
  Botao,
  Campo,
  CampoSenha,
  Carregando,
  EtapasCadastro,
  FormEntrar,
  Mensagem,
  Pagina,
} from '@apice/ui';
import { codigoDoLink, enderecoDeVolta } from './convite';

const SENHA_MINIMA = 8;

interface Professor {
  nome: string;
  nome_marca: string | null;
  logo_url: string | null;
}

/** Quem abriu o convite (ou o link público) sem estar logado: cria a conta ou entra. */
export function TelaConvite({
  titulo,
  token,
  aoDesistir,
}: {
  titulo: string;
  token: string;
  aoDesistir: () => void;
}) {
  const codigo = codigoDoLink(token);
  const [prof, setProf] = useState<Professor | null | undefined>();
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [modo, setModo] = useState<'criar' | 'entrar'>('criar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [aviso] = useState(mensagemVoltaLogin);
  const [enviando, setEnviando] = useState(false);
  const [confirmar, setConfirmar] = useState<string | null>(null);

  // Link público: de qual professor é?
  useEffect(() => {
    if (!codigo) return;
    let vivo = true;
    supabase()
      .rpc('ver_link_publico', { p_codigo: codigo })
      .then(({ data, error }) => {
        if (!vivo) return;
        setFalhou(!!error);
        if (!error) setProf((data as Professor[])[0] ?? null);
      });
    return () => {
      vivo = false;
    };
  }, [codigo, tentativa]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (senha.length < SENHA_MINIMA) {
      setErro(`A senha precisa ter pelo menos ${SENHA_MINIMA} letras ou números.`);
      return;
    }
    if (senha !== senha2) {
      setErro('As duas senhas não são iguais. Digite a mesma senha nos dois campos.');
      return;
    }
    setEnviando(true);
    try {
      const r = await criarConta(email.trim(), senha, enderecoDeVolta(token));
      if (r.precisaConfirmar) setConfirmar(email.trim());
      // Com a sessão aberta, o app aceita o convite sozinho.
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não deu certo. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  async function google() {
    setErro(null);
    try {
      await entrarComGoogle(enderecoDeVolta(token));
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível entrar com o Google.');
    }
  }

  if (confirmar)
    return (
      <Pagina titulo={titulo}>
        <h1 className="ap-titulo">Confirme o seu e-mail</h1>
        <Mensagem>
          Enviamos um e-mail para <b>{confirmar}</b>. Abra e toque no link de confirmação: o app
          abre e continua o cadastro. (Veja também a caixa de spam.)
        </Mensagem>
        <p className="ap-pequeno ap-suave">
          Se o link abrir em outro navegador e pedir para entrar, use o mesmo e-mail e senha.
        </p>
        <Botao
          variante="secundario"
          onClick={() => {
            setConfirmar(null);
            setModo('entrar');
          }}
        >
          Já confirmei: entrar
        </Botao>
      </Pagina>
    );

  if (codigo && !prof)
    return (
      <Pagina titulo={titulo}>
        {falhou ? (
          <>
            <Mensagem tipo="erro">
              Não deu para abrir o cadastro. Confira a internet e tente de novo.
            </Mensagem>
            <Botao
              onClick={() => {
                setFalhou(false);
                setTentativa((t) => t + 1);
              }}
            >
              Tentar de novo
            </Botao>
          </>
        ) : prof === null ? (
          <Mensagem tipo="erro">
            Este link de cadastro não está mais valendo. Peça um novo ao seu professor.
          </Mensagem>
        ) : (
          <Carregando />
        )}
        {falhou || prof === null ? (
          <Botao variante="secundario" onClick={aoDesistir}>
            Já sou aluno: entrar
          </Botao>
        ) : null}
      </Pagina>
    );

  return (
    <Pagina titulo={titulo}>
      <EtapasCadastro atual={0} />
      {prof ? (
        <>
          {prof.logo_url ? <img className="ap-logo-previa" src={prof.logo_url} alt="" /> : null}
          <h1 className="ap-titulo">Treine com {prof.nome_marca || prof.nome}</h1>
          <p className="ap-suave">
            {prof.nome_marca ? `Professor: ${prof.nome}. ` : ''}
            Crie a sua conta, responda a anamnese e receba o seu treino no celular.
          </p>
          {/Instagram|FBAN|FBAV/.test(navigator.userAgent) ? (
            <Mensagem>
              Para entrar com o Google, abra esta página no navegador: toque nos três pontinhos e em{' '}
              <b>Abrir no navegador</b>.
            </Mensagem>
          ) : null}
        </>
      ) : (
        <>
          <h1 className="ap-titulo">Você recebeu um convite</h1>
          <p className="ap-suave">
            O seu professor convidou você para acompanhar os treinos no {titulo}.{' '}
            {modo === 'criar'
              ? 'Crie a sua conta para aceitar.'
              : 'Entre com a sua conta para aceitar.'}
          </p>
        </>
      )}
      {aviso ? <Mensagem tipo="erro">{aviso}</Mensagem> : null}
      {/* No link público o Google vem primeiro: não depende de e-mail de confirmação. */}
      {codigo ? (
        <>
          <Botao onClick={google}>Continuar com Google</Botao>
          <div className="ap-ou" aria-hidden="true">
            ou com e-mail
          </div>
        </>
      ) : null}
      <div className="ap-linha-botoes" role="group" aria-label="Tenho ou não conta">
        <Botao
          variante={modo === 'criar' ? 'principal' : 'secundario'}
          aria-pressed={modo === 'criar'}
          onClick={() => setModo('criar')}
        >
          Criar conta
        </Botao>
        <Botao
          variante={modo === 'entrar' ? 'principal' : 'secundario'}
          aria-pressed={modo === 'entrar'}
          onClick={() => setModo('entrar')}
        >
          Já tenho conta
        </Botao>
      </div>
      {modo === 'entrar' ? (
        <FormEntrar
          voltarPara={enderecoDeVolta(token)}
          textoBotao={codigo ? 'Entrar' : 'Entrar e aceitar'}
        />
      ) : (
        <form className="ap-form" onSubmit={enviar} noValidate aria-label="Criar conta">
          <Campo
            rotulo="E-mail"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <CampoSenha
            rotulo={`Crie uma senha (mínimo ${SENHA_MINIMA})`}
            autoComplete="new-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
          <CampoSenha
            rotulo="Confirme a senha"
            autoComplete="new-password"
            required
            value={senha2}
            aria-invalid={!!senha2 && senha2 !== senha}
            onChange={(e) => setSenha2(e.target.value)}
            ajuda={
              senha2 ? (
                senha2 === senha ? (
                  <p className="ap-campo__ok">✓ As senhas são iguais</p>
                ) : (
                  <p className="ap-campo__erro">As senhas ainda não são iguais</p>
                )
              ) : null
            }
          />
          {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
          <Botao type="submit" disabled={enviando || !email || !senha || !senha2}>
            {enviando ? 'Aguarde…' : codigo ? 'Criar minha conta' : 'Criar conta e aceitar'}
          </Botao>
        </form>
      )}
      {codigo ? null : (
        <>
          <div className="ap-ou" aria-hidden="true">
            ou
          </div>
          <Botao variante="secundario" onClick={google}>
            Continuar com Google
          </Botao>
        </>
      )}
    </Pagina>
  );
}
