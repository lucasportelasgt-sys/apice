import { useMemo, useState } from 'react';
import { EQ_NOMES, EX, LOCAIS, PADROES, temEq, type Exercicio } from '@apice/motor';
import {
  Botao,
  Campo,
  Cartao,
  Conteudo,
  Grade,
  Janela,
  Selecao,
  mensagemDeErro,
  useAviso,
  useCarregar,
} from '@apice/ui';
import { linkVideo, listarVideos, salvarVideo, type MapaVideos } from '../dados';
import { REFERENCIAS } from '../biblioteca/referencias';
import { URL_BASE_CIENTIFICA } from '../ficha/textos';

/** Sem acento e em minúsculas, para a busca. */
const simples = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const equipamentoTxt = (e: Exercicio) =>
  e.eq
    ? e.eq
        .split('|')
        .map((x) =>
          x
            .split('+')
            .map((y) => EQ_NOMES[y] || y)
            .join(' + '),
        )
        .join(' ou ')
    : 'peso do corpo';

export function Biblioteca() {
  const carga = useCarregar(() => listarVideos(), []);
  return (
    <>
      <h1 className="ap-titulo">Biblioteca de exercícios</h1>
      <Cartao titulo="Base científica completa">
        <p>
          Documento com 19 seções e mais de 120 referências fichadas: livros, diretrizes,
          meta-análises, protocolos de testes e as regras que o motor aplica.
        </p>
        <a
          className="ap-botao ap-botao--principal"
          href={URL_BASE_CIENTIFICA}
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir o documento
        </a>
      </Cartao>
      <Cartao titulo="Referências principais">
        <p className="ap-suave ap-pequeno">
          A = diretriz ou meta-análise · B = ensaio clínico · C = livro ou consenso de especialistas
        </p>
        {REFERENCIAS.map((g) => (
          <details key={g.grupo} className="ap-refs">
            <summary>
              {g.grupo} ({g.itens.length})
            </summary>
            <ul className="ap-lista-simples">
              {g.itens.map((r) => (
                <li key={r.url + r.titulo}>
                  <span className={`ap-nivel ap-nivel--${r.nivel}`}>{r.nivel}</span>{' '}
                  <a href={r.url} target="_blank" rel="noopener noreferrer">
                    {r.titulo}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </Cartao>
      <Conteudo carga={carga}>
        {(videos) => <Exercicios videos={videos} aoMudar={(m) => carga.setDados(() => m)} />}
      </Conteudo>
    </>
  );
}

function Exercicios({ videos, aoMudar }: { videos: MapaVideos; aoMudar: (m: MapaVideos) => void }) {
  const [local, setLocal] = useState('academia');
  const [padrao, setPadrao] = useState('');
  const [busca, setBusca] = useState('');
  const [editando, setEditando] = useState<Exercicio | null>(null);
  const padroes = useMemo(() => Array.from(new Set(EX.map((e) => e.p))), []);

  const lista = useMemo(() => {
    const l = LOCAIS[local];
    const eq = new Set(l.base.concat(local === 'casa' || local === 'ar_livre' ? l.opcoes : []));
    const b = simples(busca.trim());
    return EX.filter(
      (e) => (!padrao || e.p === padrao) && temEq(e, eq) && (!b || simples(e.n).includes(b)),
    );
  }, [local, padrao, busca]);

  return (
    <Cartao titulo="Exercícios">
      <p className="ap-suave ap-pequeno">
        Cole o link do seu vídeo em cada exercício: ele entra no PDF, no calendário e no texto do
        WhatsApp no lugar da busca do YouTube.
      </p>
      <Grade>
        <Selecao
          rotulo="Local"
          value={local}
          onChange={(e) => setLocal(e.target.value)}
          opcoes={Object.entries(LOCAIS).map(([k, l]) => ({ valor: k, rotulo: l.nome }))}
        />
        <Selecao
          rotulo="Padrão de movimento"
          value={padrao}
          onChange={(e) => setPadrao(e.target.value)}
          opcoes={[
            { valor: '', rotulo: 'Todos' },
            ...padroes.map((p) => ({ valor: p, rotulo: PADROES[p] || p })),
          ]}
        />
      </Grade>
      <Campo
        rotulo="Buscar pelo nome"
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      <p role="status">
        {lista.length} exercício(s) · {Object.keys(videos).length} com o seu vídeo
      </p>
      <ul className="ap-lista ap-lib" aria-label="Exercícios da biblioteca">
        {lista.map((e) => {
          const v = linkVideo(videos, e.id, e.n);
          return (
            <li key={e.id} aria-label={e.n}>
              <div>
                <b>{e.n}</b>
                <span className="ap-pequeno ap-suave ap-bloco">
                  {PADROES[e.p] || e.p} · nível {e.lv} · {equipamentoTxt(e)}
                </span>
                <span className="ap-pequeno ap-bloco">{e.d}</span>
                <span className="ap-linha-botoes">
                  <a
                    className="ap-chip ap-ref"
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {v.meu ? 'Meu vídeo' : 'Ver vídeos'}
                  </a>
                  <Botao
                    variante="secundario"
                    className="ap-botao--curto"
                    onClick={() => setEditando(e)}
                  >
                    {v.meu ? 'Trocar meu vídeo' : 'Adicionar meu vídeo'}
                  </Botao>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      {editando ? (
        <JanelaVideo
          exercicio={editando}
          atual={videos[editando.id] ?? ''}
          aoFechar={() => setEditando(null)}
          aoSalvar={(url) => {
            const m = { ...videos };
            if (url) m[editando.id] = url;
            else delete m[editando.id];
            aoMudar(m);
          }}
        />
      ) : null}
    </Cartao>
  );
}

function JanelaVideo({
  exercicio,
  atual,
  aoFechar,
  aoSalvar,
}: {
  exercicio: Exercicio;
  atual: string;
  aoFechar: () => void;
  aoSalvar: (url: string) => void;
}) {
  const avisar = useAviso();
  const [url, setUrl] = useState(atual);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function gravar(novo: string) {
    if (novo && !/^https:\/\/\S+$/i.test(novo)) {
      setErro('Use um link completo começando com https://');
      return;
    }
    setSalvando(true);
    try {
      await salvarVideo(exercicio.id, novo);
      aoSalvar(novo);
      avisar(novo ? 'Vídeo salvo.' : 'Vídeo removido.', 'sucesso');
      aoFechar();
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
      setSalvando(false);
    }
  }

  return (
    <Janela
      aberta
      titulo={`Meu vídeo · ${exercicio.n}`}
      aoFechar={aoFechar}
      rodape={
        <>
          {atual ? (
            <Botao variante="secundario" onClick={() => gravar('')} disabled={salvando}>
              Remover
            </Botao>
          ) : null}
          <Botao onClick={() => gravar(url.trim())} disabled={salvando}>
            Salvar
          </Botao>
        </>
      }
    >
      <p className="ap-pequeno">
        Cole o link do seu vídeo (YouTube, Instagram, Google Drive…). Ele substitui a busca do
        YouTube no botão &quot;Vídeo&quot; das fichas e entra no texto do WhatsApp.
      </p>
      <Campo
        rotulo="Link do vídeo"
        type="url"
        inputMode="url"
        placeholder="https://"
        value={url}
        erro={erro}
        onChange={(e) => {
          setUrl(e.target.value);
          setErro(null);
        }}
      />
    </Janela>
  );
}
