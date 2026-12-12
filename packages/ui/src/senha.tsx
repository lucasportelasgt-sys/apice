/**
 * Senha: criar uma nova pelo link do "Esqueci minha senha", alterar ou criar no Perfil,
 * e sair dos outros aparelhos.
 */
import { useState, type FormEvent } from 'react';
import { sairDosOutrosAparelhos, temSenha, trocarSenha } from '@apice/core';
import { CampoSenha } from './cadastro';
import { Botao, Cartao, Mensagem, Pagina } from './componentes';
import { JanelaConfirmar } from './janela';
import { useSessao } from './sessao';

const MINIMO = 8;

/** Senha atual (quando a conta já tem), a nova e a repetição. */
export function FormSenha({
  pedirAtual,
  textoBotao,
  aoSalvar,
  aoCancelar,
}: {
  pedirAtual: boolean;
  textoBotao: string;
  aoSalvar: () => void;
  aoCancelar?: () => void;
}) {
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [repetir, setRepetir] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (nova.length < MINIMO)
      return setErro(`A senha nova precisa ter pelo menos ${MINIMO} letras ou números.`);
    if (nova !== repetir) return setErro('As duas senhas novas não são iguais. Digite de novo.');
    if (pedirAtual && atual === nova)
      return setErro('A senha nova precisa ser diferente da atual.');
    setEnviando(true);
    try {
      await trocarSenha(nova, pedirAtual ? atual : undefined);
      aoSalvar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não deu certo. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="ap-form" onSubmit={enviar} noValidate aria-label={textoBotao}>
      {pedirAtual ? (
        <CampoSenha
          rotulo="Senha atual"
          autoComplete="current-password"
          value={atual}
          onChange={(e) => setAtual(e.target.value)}
        />
      ) : null}
      <CampoSenha
        rotulo="Senha nova"
        autoComplete="new-password"
        value={nova}
        onChange={(e) => setNova(e.target.value)}
        ajuda={<p className="ap-pequeno ap-suave">Pelo menos {MINIMO} letras ou números.</p>}
      />
      <CampoSenha
        rotulo="Repita a senha nova"
        autoComplete="new-password"
        value={repetir}
        onChange={(e) => setRepetir(e.target.value)}
      />
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      <Botao type="submit" disabled={enviando || !nova || !repetir || (pedirAtual && !atual)}>
        {enviando ? 'Aguarde…' : textoBotao}
      </Botao>
      {aoCancelar ? (
        <Botao variante="secundario" onClick={aoCancelar} disabled={enviando}>
          Cancelar
        </Botao>
      ) : null}
    </form>
  );
}

/** Aparece quando a pessoa volta pelo link do "Esqueci minha senha". */
export function TelaNovaSenha({ titulo }: { titulo: string }) {
  const { sessao, terminarNovaSenha } = useSessao();
  const [pronto, setPronto] = useState(false);
  return (
    <Pagina titulo={titulo}>
      <h1 className="ap-titulo">Criar nova senha</h1>
      {sessao?.user.email ? (
        <p className="ap-suave">
          Conta: <b>{sessao.user.email}</b>
        </p>
      ) : null}
      {pronto ? (
        <>
          <Mensagem tipo="sucesso">
            Senha nova salva. Da próxima vez, entre com ela. Os outros aparelhos foram
            desconectados.
          </Mensagem>
          <p />
          <Botao onClick={terminarNovaSenha}>Continuar</Botao>
        </>
      ) : (
        <>
          <FormSenha
            pedirAtual={false}
            textoBotao="Salvar nova senha"
            aoSalvar={() => setPronto(true)}
          />
          <p />
          <Botao variante="secundario" onClick={terminarNovaSenha}>
            Agora não
          </Botao>
        </>
      )}
    </Pagina>
  );
}

/** Perfil: alterar (ou criar) a senha e sair dos outros aparelhos. */
export function CartaoSenha() {
  const { sessao } = useSessao();
  const tem = sessao ? temSenha(sessao.user) : true;
  const [aberto, setAberto] = useState(false);
  const [recado, setRecado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);

  async function sairDosOutros() {
    setConfirmar(false);
    setErro(null);
    try {
      await sairDosOutrosAparelhos();
      setRecado('Pronto: os outros aparelhos vão pedir para entrar de novo.');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não deu certo. Tente de novo.');
    }
  }

  return (
    <Cartao titulo="Senha e acesso">
      {recado ? <Mensagem tipo="sucesso">{recado}</Mensagem> : null}
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      {aberto ? (
        <>
          <FormSenha
            pedirAtual={tem}
            textoBotao={tem ? 'Salvar senha nova' : 'Criar senha'}
            aoSalvar={() => {
              setAberto(false);
              setRecado(
                tem
                  ? 'Senha alterada. Os outros aparelhos foram desconectados.'
                  : 'Senha criada. Agora você também pode entrar com e-mail e senha.',
              );
            }}
            aoCancelar={() => setAberto(false)}
          />
          {tem ? (
            <p className="ap-pequeno ap-suave">
              Esqueceu a senha atual? Toque em Sair e use “Esqueci minha senha” na tela de entrar.
            </p>
          ) : null}
        </>
      ) : (
        <>
          {!tem ? (
            <p className="ap-pequeno ap-suave">
              Você entra pelo Google ou pelo código no e-mail. Se quiser, crie uma senha para entrar
              também com e-mail e senha.
            </p>
          ) : null}
          <div className="ap-linha-botoes">
            <Botao
              variante="secundario"
              onClick={() => {
                setAberto(true);
                setRecado(null);
                setErro(null);
              }}
            >
              {tem ? 'Alterar senha' : 'Criar senha'}
            </Botao>
            <Botao variante="secundario" onClick={() => setConfirmar(true)}>
              Sair dos outros aparelhos
            </Botao>
          </div>
        </>
      )}
      <JanelaConfirmar
        aberta={confirmar}
        titulo="Sair dos outros aparelhos?"
        textoConfirmar="Desconectar os outros"
        aoConfirmar={sairDosOutros}
        aoFechar={() => setConfirmar(false)}
      >
        <p>
          Os outros celulares e computadores em que você entrou nesta conta vão pedir para entrar de
          novo (pode levar até 1 hora). Este aparelho continua conectado.
        </p>
      </JanelaConfirmar>
    </Cartao>
  );
}
