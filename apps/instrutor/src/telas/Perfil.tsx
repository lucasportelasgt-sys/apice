import { useRef, useState, type FormEvent } from 'react';
import { sair, type Instrutor } from '@apice/core';
import {
  Botao,
  Campo,
  Cartao,
  CartaoInstalar,
  CartaoReportar,
  CartaoSenha,
  Conteudo,
  mensagemDeErro,
  SeletorTema,
  useAviso,
  useCarregar,
} from '@apice/ui';
import {
  enviarLogo,
  meuPerfilInstrutor,
  montarBackup,
  nomeArquivoBackup,
  removerLogo,
  resumoBackup,
  salvarPerfil,
} from '../dados';
import { CartaoLinkPublico } from '../componentes/LinkPublico';
import { CartaoAvisos } from '../componentes/Avisos';
import { CartaoProblemas } from '../componentes/Problemas';
import { CartaoMercadoPago } from '../componentes/MercadoPago';
import { baixarArquivo } from '../exportar/arquivo';
import { identidadeDoPerfil, prepararLogo } from '../exportar/identidade';

export function Perfil() {
  const perfil = useCarregar(() => meuPerfilInstrutor(), []);
  return (
    <>
      <h1 className="ap-titulo">Perfil</h1>
      <Conteudo carga={perfil}>
        {(p) => (
          <>
            <CartaoDados perfil={p} aoMudar={(n) => perfil.setDados(() => n)} />
            <CartaoLogo perfil={p} aoMudar={(n) => perfil.setDados(() => n)} />
            <CartaoLinkPublico perfil={p} />
            <CartaoAvisos />
            <CartaoMercadoPago perfil={p} aoMudar={(n) => perfil.setDados(() => n)} />
          </>
        )}
      </Conteudo>
      <Cartao titulo="Como funciona o treino">
        <p className="ap-pequeno ap-suave">
          O que cada campo da anamnese muda na ficha. O aluno vê o mesmo guia no Perfil dele.
        </p>
        <a className="ap-botao ap-botao--secundario" href="../como-funciona/">
          Ler o guia
        </a>
      </Cartao>
      <CartaoSenha />
      <Cartao titulo="Aparência">
        <SeletorTema />
      </Cartao>
      <CartaoInstalar titulo="Instalar o app" />
      <CartaoBackup />
      <CartaoProblemas />
      <CartaoReportar versao={__VERSAO_APP__} paraQuem="quem cuida do Ápice" />
      <Botao variante="secundario" onClick={() => sair()}>
        Sair
      </Botao>
      <p className="ap-suave ap-pequeno">Versão do app: {__VERSAO_APP__}</p>
    </>
  );
}

interface PropsPerfil {
  perfil: Instrutor;
  aoMudar: (p: Instrutor) => void;
}

function CartaoDados({ perfil, aoMudar }: PropsPerfil) {
  const avisar = useAviso();
  const [nome, setNome] = useState(perfil.nome);
  const [marca, setMarca] = useState(perfil.nome_marca ?? '');
  const [whatsapp, setWhatsapp] = useState(perfil.whatsapp ?? '');
  const [cref, setCref] = useState(perfil.cref ?? '');
  const [salvando, setSalvando] = useState(false);
  const previa = identidadeDoPerfil({ ...perfil, nome, nome_marca: marca, whatsapp, cref });

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      aoMudar(await salvarPerfil({ nome, nome_marca: marca, whatsapp, cref }));
      avisar('Perfil salvo.', 'sucesso');
    } catch (err) {
      avisar(mensagemDeErro(err), 'erro');
    }
    setSalvando(false);
  }

  return (
    <Cartao titulo="Seus dados">
      <form onSubmit={salvar} aria-label="Seus dados">
        <Campo
          rotulo="Seu nome"
          value={nome}
          maxLength={120}
          required
          autoComplete="name"
          onChange={(e) => setNome(e.target.value)}
        />
        <Campo
          rotulo="Nome da marca (opcional)"
          value={marca}
          maxLength={120}
          placeholder="Ex.: Paulo Treinos"
          onChange={(e) => setMarca(e.target.value)}
        />
        <Campo
          rotulo="WhatsApp (com DDD)"
          value={whatsapp}
          maxLength={30}
          inputMode="tel"
          autoComplete="tel"
          placeholder="(11) 99999-0000"
          onChange={(e) => setWhatsapp(e.target.value)}
        />
        <Campo
          rotulo="CREF (opcional)"
          value={cref}
          maxLength={30}
          placeholder="000000-G/UF"
          onChange={(e) => setCref(e.target.value)}
        />
        <p className="ap-pequeno ap-suave">
          Nos PDFs e nas mensagens aparece: <b>{previa.marca}</b>
          {previa.assinatura ? <> · {previa.assinatura}</> : null}
        </p>
        <Botao type="submit" disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar dados'}
        </Botao>
      </form>
    </Cartao>
  );
}

function CartaoLogo({ perfil, aoMudar }: PropsPerfil) {
  const avisar = useAviso();
  const arquivo = useRef<HTMLInputElement>(null);
  const [ocupado, setOcupado] = useState(false);

  async function escolher(f: File | undefined) {
    if (!f) return;
    setOcupado(true);
    try {
      aoMudar(await enviarLogo(await prepararLogo(f)));
      avisar('Logo salvo. Ele já aparece nos próximos PDFs.', 'sucesso');
    } catch (err) {
      avisar(mensagemDeErro(err), 'erro');
    }
    if (arquivo.current) arquivo.current.value = '';
    setOcupado(false);
  }

  async function remover() {
    setOcupado(true);
    try {
      aoMudar(await removerLogo());
      avisar('Logo removido.', 'sucesso');
    } catch (err) {
      avisar(mensagemDeErro(err), 'erro');
    }
    setOcupado(false);
  }

  return (
    <Cartao titulo="Logo">
      {perfil.logo_url ? (
        <img className="ap-logo-previa" src={perfil.logo_url} alt="Seu logo" />
      ) : (
        <p className="ap-suave ap-pequeno">Sem logo. Os PDFs saem só com o nome da marca.</p>
      )}
      <p className="ap-pequeno">
        PNG, JPG ou WEBP. O app reduz para até 512 pixels. Fundo transparente fica melhor.
      </p>
      <input
        ref={arquivo}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        aria-label="Arquivo do logo"
        onChange={(e) => escolher(e.target.files?.[0])}
      />
      <div className="ap-linha-botoes">
        <Botao onClick={() => arquivo.current?.click()} disabled={ocupado}>
          {ocupado ? 'Enviando…' : perfil.logo_url ? 'Trocar logo' : 'Enviar logo'}
        </Botao>
        {perfil.logo_url ? (
          <Botao variante="secundario" onClick={remover} disabled={ocupado}>
            Remover logo
          </Botao>
        ) : null}
      </div>
    </Cartao>
  );
}

function CartaoBackup() {
  const avisar = useAviso();
  const [preparando, setPreparando] = useState(false);

  async function exportar() {
    setPreparando(true);
    try {
      const b = await montarBackup();
      baixarArquivo(
        nomeArquivoBackup(),
        new Blob([JSON.stringify(b, null, 1)], { type: 'application/json' }),
      );
      avisar(
        `Backup com ${resumoBackup(b)}. Guarde em local seguro: tem dados de saúde.`,
        'sucesso',
      );
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setPreparando(false);
  }

  return (
    <Cartao titulo="Backup dos seus dados">
      <p className="ap-pequeno">
        Baixa um arquivo (JSON) com tudo o que está na sua conta: alunos, anamneses, avaliações,
        fichas, treinos registrados, pagamentos, modelos e vídeos.
      </p>
      <p className="ap-pequeno">
        <b>Cuidado:</b> o arquivo tem dados de saúde dos alunos, que a LGPD trata como sensíveis.
        Guarde num lugar só seu (não mande em grupos nem deixe em computador compartilhado).
      </p>
      <Botao onClick={exportar} disabled={preparando}>
        {preparando ? 'Preparando…' : 'Exportar backup'}
      </Botao>
    </Cartao>
  );
}
