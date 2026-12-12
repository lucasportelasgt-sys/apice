/**
 * Peças do cadastro e da entrada: campo de senha com "mostrar", formulário de entrar
 * (senha ou código no e-mail) e a linha de etapas do cadastro do aluno.
 */
import { useId, useState, type FormEvent, type InputHTMLAttributes } from 'react';
import { entrarComCodigo, entrarComEmail, pedirCodigoEmail, pedirNovaSenha } from '@apice/core';
import { Botao, Campo, Mensagem } from './componentes';

const OLHO = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const OLHO_FECHADO = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 3l18 18M10.6 5.1A10.5 10.5 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7c1.8 0 3.4-.5 4.7-1.3M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </svg>
);

/** Campo de senha com o botão de olho para mostrar ou esconder o que foi digitado. */
export function CampoSenha({
  rotulo,
  ajuda,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  rotulo: string;
  ajuda?: React.ReactNode;
}) {
  const id = useId();
  const [ver, setVer] = useState(false);
  return (
    <div className="ap-campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className="ap-senha">
        <input id={id} type={ver ? 'text' : 'password'} {...props} />
        <button
          type="button"
          className="ap-botao-icone"
          aria-label={ver ? `Esconder ${rotulo.toLowerCase()}` : `Mostrar ${rotulo.toLowerCase()}`}
          aria-pressed={ver}
          onClick={() => setVer(!ver)}
        >
          {ver ? OLHO_FECHADO : OLHO}
        </button>
      </div>
      {ajuda}
    </div>
  );
}

/** Entrar com senha ou com um código de 6 números enviado ao e-mail. */
export function FormEntrar({
  voltarPara,
  textoBotao = 'Entrar',
}: {
  /** Para onde o link do e-mail volta (a página atual do app). */
  voltarPara: string;
  textoBotao?: string;
}) {
  const [modo, setModo] = useState<'senha' | 'codigo'>('senha');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [codigo, setCodigo] = useState('');
  const [codigoEnviado, setCodigoEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [esqueci, setEsqueci] = useState(false);

  async function rodar(fn: () => Promise<unknown>) {
    setErro(null);
    setEnviando(true);
    try {
      await fn();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não deu certo. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (modo === 'senha') return rodar(() => entrarComEmail(email.trim(), senha));
    if (!codigoEnviado)
      return rodar(async () => {
        await pedirCodigoEmail(email.trim(), voltarPara);
        setCodigoEnviado(true);
      });
    return rodar(() => entrarComCodigo(email.trim(), codigo));
  }

  function trocar(m: 'senha' | 'codigo') {
    setModo(m);
    setErro(null);
  }

  if (esqueci)
    return (
      <EsqueciSenha
        emailInicial={email}
        voltarPara={voltarPara}
        aoVoltar={(e) => {
          setEmail(e);
          setEsqueci(false);
          setErro(null);
        }}
      />
    );

  const pronto =
    !!email &&
    (modo === 'senha' ? !!senha : !codigoEnviado || codigo.replace(/\D/g, '').length === 6);
  const rotuloBotao = enviando
    ? 'Aguarde…'
    : modo === 'codigo' && !codigoEnviado
      ? 'Enviar código'
      : textoBotao;

  return (
    <>
      <div className="ap-seg" role="group" aria-label="Como entrar">
        {(
          [
            ['senha', 'Com senha'],
            ['codigo', 'Com código no e-mail'],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            className={`ap-seg__opcao${modo === v ? ' ap-seg__opcao--marcada' : ''}`}
            aria-pressed={modo === v}
            onClick={() => trocar(v)}
          >
            {l}
          </button>
        ))}
      </div>
      <form className="ap-form" onSubmit={enviar} noValidate aria-label="Entrar">
        <Campo
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setCodigoEnviado(false);
          }}
        />
        {modo === 'senha' ? (
          <CampoSenha
            rotulo="Senha"
            autoComplete="current-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            ajuda={
              <button type="button" className="ap-link-toque" onClick={() => setEsqueci(true)}>
                Esqueci minha senha
              </button>
            }
          />
        ) : codigoEnviado ? (
          <>
            <Campo
              rotulo="Código de 6 números"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
            />
            <p className="ap-pequeno ap-suave">
              Enviamos o código para <b>{email.trim()}</b>. Veja também a caixa de spam.
            </p>
            <Botao
              variante="secundario"
              disabled={enviando}
              onClick={() =>
                rodar(async () => {
                  await pedirCodigoEmail(email.trim(), voltarPara);
                  setCodigo('');
                })
              }
            >
              Mandar outro código
            </Botao>
          </>
        ) : (
          <p className="ap-pequeno ap-suave">
            Sem senha: mandamos um código para o seu e-mail. Serve também se você esqueceu a senha.
          </p>
        )}
        {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
        <Botao type="submit" disabled={enviando || !pronto}>
          {rotuloBotao}
        </Botao>
      </form>
    </>
  );
}

/** Pede o link para criar uma senha nova. */
function EsqueciSenha({
  emailInicial,
  voltarPara,
  aoVoltar,
}: {
  emailInicial: string;
  voltarPara: string;
  aoVoltar: (email: string) => void;
}) {
  const [email, setEmail] = useState(emailInicial);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await pedirNovaSenha(email.trim(), voltarPara);
      setEnviado(true);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não deu certo. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="ap-form" onSubmit={enviar} noValidate aria-label="Esqueci minha senha">
      <h2 className="ap-subtitulo">Esqueci minha senha</h2>
      {enviado ? (
        <Mensagem tipo="sucesso">
          Se existir uma conta com <b>{email.trim()}</b>, mandamos um link para criar a senha nova.
          Abra o link <b>neste mesmo aparelho e navegador</b>. Veja também a caixa de spam.
        </Mensagem>
      ) : (
        <p className="ap-pequeno ap-suave">
          Digite o seu e-mail. Mandamos um link para você criar uma senha nova.
        </p>
      )}
      <Campo
        rotulo="E-mail"
        type="email"
        autoComplete="email"
        inputMode="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setEnviado(false);
        }}
      />
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      <Botao type="submit" disabled={enviando || !email.trim()}>
        {enviando ? 'Aguarde…' : enviado ? 'Mandar de novo' : 'Mandar link'}
      </Botao>
      <Botao variante="secundario" onClick={() => aoVoltar(email)}>
        Voltar para entrar
      </Botao>
    </form>
  );
}

export const ETAPAS_CADASTRO = ['Conta', 'Termo', 'Anamnese', 'Instalar'] as const;

/** Linha "1 Conta · 2 Termo · 3 Anamnese · 4 Instalar", com a etapa atual em destaque. */
export function EtapasCadastro({ atual }: { atual: number }) {
  return (
    <ol className="ap-etapas" aria-label="Etapas do cadastro">
      {ETAPAS_CADASTRO.map((e, i) => (
        <li
          key={e}
          className={`ap-etapas__item${i === atual ? ' ap-etapas__item--atual' : ''}${i < atual ? ' ap-etapas__item--feita' : ''}`}
          aria-current={i === atual ? 'step' : undefined}
        >
          <span className="ap-etapas__n">{i < atual ? '✓' : i + 1}</span>
          {e}
        </li>
      ))}
    </ol>
  );
}
