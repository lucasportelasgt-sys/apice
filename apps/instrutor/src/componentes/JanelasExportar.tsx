import { useEffect, useState } from 'react';
import { formatarData } from '@apice/core';
import type { Plano } from '@apice/motor';
import { AreaTexto, Botao, Janela, Marcacao, Selecao, mensagemDeErro, useAviso } from '@apice/ui';
import type { MapaVideos } from '../dados/videos';
import { fimDaFicha, type ExtrasLigados } from '../ficha/textos';
import { csvAgenda, mesesDoCiclo } from '../exportar/agenda';
import { baixarArquivo, compartilharArquivo, podeCompartilhar } from '../exportar/arquivo';
import { linkWhats, opcoesTexto, slug, telWhats, textoFicha } from '../exportar/texto';
import type { FolhaImagem } from '../exportar/imagens';
import { carregarLogo } from '../exportar/identidade';

interface Base {
  plano: Plano;
  marca: string;
  /** Nome, CREF e WhatsApp do instrutor. */
  assinatura?: string;
  logoUrl?: string | null;
  extrasOn: ExtrasLigados;
  videos: MapaVideos;
  aoFechar: () => void;
}

/** PDF A4: escolhe dicas e vídeos, gera e baixa (a biblioteca só carrega aqui). */
export function JanelaPdf({ plano, marca, assinatura, logoUrl, extrasOn, videos, aoFechar }: Base) {
  const avisar = useAviso();
  const [dicas, setDicas] = useState(true);
  const [video, setVideo] = useState(true);
  const [gerando, setGerando] = useState(false);

  async function gerar() {
    setGerando(true);
    try {
      const { montarPdfFicha } = await import('../exportar/pdfFicha');
      const logo = await carregarLogo(logoUrl);
      const doc = montarPdfFicha(plano, {
        marca,
        assinatura,
        logo,
        extrasOn,
        videos,
        dicas,
        video,
      });
      const nome = `Ficha_${slug(plano.aluno)}_${plano.inicio}.pdf`;
      baixarArquivo(nome, doc.output('blob'));
      avisar('PDF pronto: ' + nome, 'sucesso');
      aoFechar();
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
      setGerando(false);
    }
  }

  return (
    <Janela
      aberta
      titulo="PDF A4 para imprimir"
      aoFechar={aoFechar}
      rodape={
        <Botao onClick={gerar} disabled={gerando}>
          {gerando ? 'Gerando…' : 'Gerar PDF'}
        </Botao>
      }
    >
      <p>
        A ficha completa do ciclo, com as sessões em cores, a progressão semanal e as orientações
        extras ligadas.
      </p>
      <Marcacao
        rotulo="Incluir dicas de execução abaixo de cada exercício"
        checked={dicas}
        onChange={(e) => setDicas(e.target.checked)}
      />
      <Marcacao
        rotulo="Incluir link do vídeo de cada exercício (toque no PDF para abrir; usa o seu vídeo da Biblioteca quando houver, senão uma busca no YouTube)"
        checked={video}
        onChange={(e) => setVideo(e.target.checked)}
      />
    </Janela>
  );
}

/** Texto para o WhatsApp: escolhe o que enviar, edita, copia ou abre a conversa do aluno. */
export function JanelaTexto({
  plano,
  marca,
  assinatura,
  extrasOn,
  videos,
  telefone,
  aoFechar,
}: Base & { telefone: string | null | undefined }) {
  const avisar = useAviso();
  const montar = (q: string) => textoFicha(plano, q, { marca, extrasOn, videos, assinatura });
  const [qual, setQual] = useState('todas');
  const [texto, setTexto] = useState(() => montar('todas'));
  const tel = telWhats(telefone);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      avisar('Texto copiado.', 'sucesso');
    } catch {
      avisar('Não deu para copiar: selecione o texto e use Copiar do seu aparelho.', 'erro');
    }
  }

  return (
    <Janela
      aberta
      titulo="Texto para WhatsApp"
      aoFechar={aoFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={copiar}>
            Copiar texto
          </Botao>
          <a
            className="ap-botao ap-botao--principal"
            href={linkWhats(tel, texto)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir no WhatsApp
          </a>
        </>
      }
    >
      <Selecao
        rotulo="O que enviar"
        value={qual}
        onChange={(e) => {
          setQual(e.target.value);
          setTexto(montar(e.target.value));
        }}
        opcoes={opcoesTexto(plano).map((o) => ({ valor: o.valor, rotulo: o.nome }))}
      />
      <AreaTexto
        rotulo="Texto (pode editar antes de copiar)"
        rows={12}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      <p className="ap-suave ap-pequeno">
        {tel
          ? `O botão abre a conversa com ${telefone}.`
          : 'Sem telefone na anamnese: o WhatsApp vai pedir o contato.'}{' '}
        Textos longos podem ser cortados pelo link; nesse caso, copie e cole.
      </p>
    </Janela>
  );
}

interface Pronta {
  folha: FolhaImagem;
  blob: Blob;
  url: string;
}

/** Imagens das sessões: uma por treino e uma por semana de corrida. */
export function JanelaImagens({ plano, marca, aoFechar }: Omit<Base, 'extrasOn' | 'videos'>) {
  const avisar = useAviso();
  const [prontas, setProntas] = useState<Pronta[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    const urls: string[] = [];
    (async () => {
      try {
        const { desenharFolha, folhasDaFicha } = await import('../exportar/imagens');
        const lista: Pronta[] = [];
        for (const folha of folhasDaFicha(plano)) {
          const blob = await desenharFolha(folha, plano, marca);
          const url = URL.createObjectURL(blob);
          urls.push(url);
          lista.push({ folha, blob, url });
        }
        if (vivo) setProntas(lista);
      } catch (e) {
        if (vivo) setErro(mensagemDeErro(e));
      }
    })();
    return () => {
      vivo = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [plano, marca]);

  const nomeArquivo = (f: FolhaImagem) => `${slug(plano.aluno)}_${f.arquivo}.png`;

  async function compartilhar(p: Pronta) {
    const ok = await compartilharArquivo(nomeArquivo(p.folha), p.blob);
    if (!ok) avisar('Compartilhamento cancelado.', 'info');
  }

  return (
    <Janela aberta titulo="Imagens para WhatsApp" aoFechar={aoFechar}>
      <p className="ap-suave ap-pequeno">
        Uma imagem por treino, no formato do celular. Toque em Compartilhar para mandar direto pelo
        WhatsApp, ou baixe para enviar depois.
      </p>
      {erro ? (
        <p role="alert">{erro}</p>
      ) : !prontas ? (
        <p>Desenhando…</p>
      ) : !prontas.length ? (
        <p>Esta ficha não tem sessões para desenhar.</p>
      ) : (
        <ul className="ap-imagens" aria-label="Imagens das sessões">
          {prontas.map((p) => (
            <li key={p.folha.arquivo}>
              <img src={p.url} alt={`Imagem do ${p.folha.titulo}`} />
              <div className="ap-acoes">
                {podeCompartilhar(nomeArquivo(p.folha), p.blob) ? (
                  <Botao onClick={() => compartilhar(p)}>Compartilhar</Botao>
                ) : null}
                <Botao
                  variante="secundario"
                  onClick={() => baixarArquivo(nomeArquivo(p.folha), p.blob)}
                >
                  Baixar {p.folha.titulo.split(' — ')[0]}
                </Botao>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Janela>
  );
}

/** Calendário do ciclo em PDF (um mês por folha) e o arquivo para o Google Agenda. */
export function JanelaCalendario({
  plano,
  marca,
  assinatura,
  logoUrl,
  videos,
  aoFechar,
}: Omit<Base, 'extrasOn'>) {
  const avisar = useAviso();
  const [detalhes, setDetalhes] = useState(true);
  const [gerando, setGerando] = useState(false);
  const meses = mesesDoCiclo(plano);

  async function gerarPdf() {
    setGerando(true);
    try {
      const { montarCalendarioPdf } = await import('../exportar/calendario');
      const logo = await carregarLogo(logoUrl);
      const doc = montarCalendarioPdf(plano, { marca, assinatura, logo, videos, detalhes });
      const nome = `Calendario_${slug(plano.aluno)}_${plano.inicio}.pdf`;
      baixarArquivo(nome, doc.output('blob'));
      avisar('Calendário pronto: ' + nome, 'sucesso');
      aoFechar();
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
      setGerando(false);
    }
  }

  function gerarCsv() {
    const { csv, n } = csvAgenda(plano, videos);
    baixarArquivo(
      `Agenda_${slug(plano.aluno)}_${plano.inicio}.csv`,
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    );
    avisar(`${n} treinos no arquivo. Importe pelo Google Agenda no computador.`, 'sucesso');
  }

  return (
    <Janela
      aberta
      titulo="Calendário do ciclo"
      aoFechar={aoFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={gerarCsv}>
            Arquivo para o Google Agenda
          </Botao>
          <Botao onClick={gerarPdf} disabled={gerando}>
            {gerando ? 'Gerando…' : 'Gerar calendário em PDF'}
          </Botao>
        </>
      }
    >
      <p>
        {meses.length} folha(s) A4 deitada(s), um mês por folha, de {formatarData(plano.inicio)} a{' '}
        {formatarData(fimDaFicha(plano))}. Cada dia traz o treino com séries e repetições da semana,
        a corrida com distância e ritmo, os feriados nacionais e um quadrado &quot;feito&quot; com
        espaço para a carga e o PSE.
      </p>
      <Marcacao
        rotulo="Incluir no final uma folha de cada treino com colunas para anotar a carga de cada semana"
        checked={detalhes}
        onChange={(e) => setDetalhes(e.target.checked)}
      />
      <p className="ap-suave ap-pequeno">
        O arquivo para o Google Agenda (.csv) cria um evento de dia inteiro para cada treino do
        ciclo. A importação é feita no Google Agenda pelo computador: Configurações → Importar e
        exportar → Importar → escolha o arquivo e a agenda.
      </p>
    </Janela>
  );
}
