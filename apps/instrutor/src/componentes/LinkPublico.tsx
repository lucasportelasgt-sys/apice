import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { formatarData, type Aluno, type Instrutor, type LinkPublico } from '@apice/core';
import { Botao, Campo, Cartao, Conteudo, mensagemDeErro, useAviso, useCarregar } from '@apice/ui';
import { atualizarAluno } from '../dados';
import { codigoDoTexto, linkPublico, meuLink, salvarLink } from '../dados/link';

/** Perfil: cria, copia, muda e desliga o link público de cadastro. */
export function CartaoLinkPublico({ perfil }: { perfil: Instrutor }) {
  const carga = useCarregar(async () => ({ link: await meuLink() }), []);
  return (
    <Cartao titulo="Link para novos alunos">
      <p className="ap-pequeno">
        Um link só, para a bio do Instagram. Quem se cadastra por ele aparece na aba Hoje para você
        aceitar.
      </p>
      <Conteudo carga={carga}>
        {({ link }) => (
          <FormLink
            perfil={perfil}
            link={link}
            aoMudar={(l) => carga.setDados(() => ({ link: l }))}
          />
        )}
      </Conteudo>
    </Cartao>
  );
}

function FormLink({
  perfil,
  link,
  aoMudar,
}: {
  perfil: Instrutor;
  link: LinkPublico | null;
  aoMudar: (l: LinkPublico) => void;
}) {
  const avisar = useAviso();
  const [codigo, setCodigo] = useState(
    link?.codigo ?? codigoDoTexto(perfil.nome_marca || perfil.nome),
  );
  const [editando, setEditando] = useState(!link);
  const [salvando, setSalvando] = useState(false);

  async function salvar(novo: string, ativo: boolean, texto: string) {
    setSalvando(true);
    try {
      aoMudar(await salvarLink(novo, ativo));
      setCodigo(novo);
      setEditando(false);
      avisar(texto, 'sucesso');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setSalvando(false);
  }

  if (editando)
    return (
      <form
        aria-label="Link para novos alunos"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          salvar(codigoDoTexto(codigo), link?.ativo ?? true, 'Link salvo.');
        }}
      >
        <Campo
          rotulo="Final do link"
          value={codigo}
          maxLength={40}
          autoCapitalize="none"
          autoComplete="off"
          onChange={(e) => setCodigo(e.target.value)}
        />
        <p className="ap-quebra ap-pequeno ap-suave">{linkPublico(codigoDoTexto(codigo))}</p>
        {link ? (
          <p className="ap-pequeno">Se você mudar o final, o link antigo para de funcionar.</p>
        ) : null}
        <div className="ap-linha-botoes">
          <Botao type="submit" disabled={salvando}>
            {link ? 'Salvar link' : 'Criar link'}
          </Botao>
          {link ? (
            <Botao
              variante="secundario"
              onClick={() => {
                setCodigo(link.codigo);
                setEditando(false);
              }}
            >
              Cancelar
            </Botao>
          ) : null}
        </div>
      </form>
    );

  const endereco = linkPublico(link!.codigo);
  return (
    <>
      <p className="ap-quebra" aria-label="Seu link">
        {endereco}
      </p>
      {link!.ativo ? null : (
        <p>
          <span className="ap-chip ap-chip--aviso">desligado</span> Ninguém consegue se cadastrar
          por ele.
        </p>
      )}
      <div className="ap-linha-botoes">
        <Botao
          onClick={() =>
            navigator.clipboard
              ?.writeText(endereco)
              .then(() => avisar('Link copiado.', 'sucesso'))
              .catch(() => avisar('Não deu para copiar. Segure o link para copiar.', 'erro'))
          }
        >
          Copiar link
        </Botao>
        <Botao variante="secundario" onClick={() => setEditando(true)}>
          Mudar o final
        </Botao>
        <Botao
          variante="secundario"
          disabled={salvando}
          onClick={() =>
            salvar(link!.codigo, !link!.ativo, link!.ativo ? 'Link desligado.' : 'Link ligado.')
          }
        >
          {link!.ativo ? 'Desligar' : 'Ligar de novo'}
        </Botao>
      </div>
    </>
  );
}

/** Botão que aceita um aluno pendente. */
export function BotaoAceitar({ aluno, aoMudar }: { aluno: Aluno; aoMudar: (a: Aluno) => void }) {
  const avisar = useAviso();
  const [salvando, setSalvando] = useState(false);
  return (
    <Botao
      className="ap-botao--curto"
      aria-label={`Aceitar ${aluno.nome}`}
      disabled={salvando}
      onClick={async () => {
        setSalvando(true);
        try {
          aoMudar(await atualizarAluno(aluno.id, { status: 'ativo' }));
          avisar(`${aluno.nome} agora é seu aluno.`, 'sucesso');
        } catch (e) {
          avisar(mensagemDeErro(e), 'erro');
          setSalvando(false);
        }
      }}
    >
      Aceitar
    </Botao>
  );
}

/** Hoje: quem se cadastrou pelo link e espera o aceite. */
export function NovosAlunos({
  alunos,
  enviaram,
  aoMudar,
}: {
  alunos: Aluno[];
  /** Quem já enviou a anamnese (vem primeiro: só falta aceitar). */
  enviaram: string[];
  aoMudar: (a: Aluno) => void;
}) {
  const pronto = (a: Aluno) => enviaram.includes(a.id);
  const novos = alunos
    .filter((a) => a.status === 'pendente')
    .sort((a, b) => Number(pronto(b)) - Number(pronto(a)));
  if (!novos.length) return null;
  return (
    <Cartao titulo={`Novos alunos pelo link (${novos.length})`}>
      <ul className="ap-lista" aria-label="Novos alunos pelo link">
        {novos.map((a) => (
          <li key={a.id}>
            <span>
              <b>{a.nome}</b>
              <span className="ap-bloco ap-pequeno ap-suave">
                {[a.telefone, `desde ${formatarData(a.criado_em)}`].filter(Boolean).join(' · ')}
              </span>
              <span className={`ap-chip ${pronto(a) ? 'ap-chip--sucesso' : ''}`}>
                {pronto(a) ? 'Anamnese enviada: só falta aceitar' : 'Ainda preenchendo a anamnese'}
              </span>
            </span>
            <span className="ap-linha-botoes">
              <BotaoAceitar aluno={a} aoMudar={aoMudar} />
              <Link
                className="ap-botao ap-botao--secundario ap-botao--curto"
                to={`/alunos/${a.id}`}
                aria-label={`Ver ${a.nome}`}
              >
                Ver
              </Link>
            </span>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}
