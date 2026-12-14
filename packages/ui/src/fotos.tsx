import { useEffect, useId, useMemo, useState } from 'react';
import {
  ANGULOS,
  FALTA_FOTOS,
  LADO_MAXIMO_FOTO,
  abrirFoto,
  apagarFoto,
  enviarFoto,
  formatarData,
  listarFotos,
  type Angulo,
  type Foto,
} from '@apice/core';
import { Botao, Campo, Carregando, Mensagem } from './componentes';
import { Marcacao, Selecao } from './formulario';
import { JanelaConfirmar } from './janela';

/**
 * Reduz a foto para no máximo 1280 px e grava em JPEG. Isso também tira os dados escondidos
 * do arquivo (como a localização do GPS), que ficam só na foto original do celular.
 */
export async function reduzirFoto(arquivo: Blob, lado = LADO_MAXIMO_FOTO): Promise<Blob> {
  const img = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  const escala = Math.min(1, lado / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * escala);
  c.height = Math.round(img.height * escala);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
  if (!blob) throw new Error('Não deu para preparar a foto. Tente outra.');
  return blob;
}

const chaveAutorizacao = (alunoId: string) => 'apice-fotos-autorizado:' + alunoId;
function lerAutorizacao(alunoId: string): boolean {
  try {
    return localStorage.getItem(chaveAutorizacao(alunoId)) === 'sim';
  } catch {
    return false;
  }
}

/** Mostra a foto baixada com o login (o bucket é privado). */
function Imagem({ foto, alt }: { foto: Foto; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    let vivo = true;
    let criada: string | null = null;
    abrirFoto(foto.caminho)
      .then((u) => {
        criada = u;
        if (vivo) setUrl(u);
        else URL.revokeObjectURL(u);
      })
      .catch(() => vivo && setErro(true));
    return () => {
      vivo = false;
      if (criada) URL.revokeObjectURL(criada);
    };
  }, [foto.caminho]);
  if (erro) return <span className="ap-foto__vazia">Não abriu</span>;
  if (!url) return <span className="ap-foto__vazia" aria-label="Carregando a foto" />;
  return <img src={url} alt={alt} />;
}

const textoFoto = (f: Foto) => `${ANGULOS[f.angulo]}, ${formatarData(f.data)}`;

/**
 * Fotos de evolução: enviar (com a autorização), ver por data, comparar antes e depois e apagar.
 * Usado no app do aluno (Evolução → Fotos) e no do instrutor (página do aluno).
 */
export function FotosEvolucao({
  alunoId,
  hoje,
  quem,
}: {
  alunoId: string;
  hoje: string;
  quem: 'aluno' | 'instrutor';
}) {
  const [fotos, setFotos] = useState<Foto[] | 'falta' | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [autorizado, setAutorizado] = useState(() => lerAutorizacao(alunoId));
  const [angulo, setAngulo] = useState<Angulo>('frente');
  const [data, setData] = useState(hoje);
  const [enviando, setEnviando] = useState(false);
  const [apagar, setApagar] = useState<Foto | null>(null);
  const idArquivo = useId();

  useEffect(() => {
    let vivo = true;
    listarFotos(alunoId)
      .then((l) => vivo && setFotos(l))
      .catch((e: Error) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
  }, [alunoId]);

  const lista = useMemo(() => (Array.isArray(fotos) ? fotos : []), [fotos]);
  const datas = useMemo(() => [...new Set(lista.map((f) => f.data))], [lista]);

  function autorizar(sim: boolean) {
    setAutorizado(sim);
    try {
      if (sim) localStorage.setItem(chaveAutorizacao(alunoId), 'sim');
      else localStorage.removeItem(chaveAutorizacao(alunoId));
    } catch {
      /* navegação privada: vale só nesta tela */
    }
  }

  async function aoEscolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro(null);
    setAviso(null);
    setEnviando(true);
    try {
      const jpeg = await reduzirFoto(arquivo);
      const nova = await enviarFoto(alunoId, jpeg, angulo, data || hoje);
      setFotos((l) =>
        [nova, ...(Array.isArray(l) ? l : [])].sort((a, b) => (a.data < b.data ? 1 : -1)),
      );
      setAviso('Foto guardada.');
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  async function confirmarApagar() {
    if (!apagar) return;
    const f = apagar;
    setApagar(null);
    try {
      await apagarFoto(f);
      setFotos((l) => (Array.isArray(l) ? l.filter((x) => x.id !== f.id) : l));
      setAviso('Foto apagada.');
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  if (fotos === null && !erro) return <Carregando texto="Carregando as fotos…" />;
  if (fotos === 'falta')
    return (
      <Mensagem>
        {quem === 'instrutor'
          ? FALTA_FOTOS
          : 'As fotos de evolução ainda não estão ativas. Avise o seu professor.'}
      </Mensagem>
    );

  return (
    <div className="ap-fotos">
      <p className="ap-pequeno ap-suave">
        {quem === 'aluno'
          ? 'As fotos ficam guardadas só para você e o seu professor. Ninguém mais vê, e você pode apagar quando quiser.'
          : 'As fotos ficam guardadas só para você e este aluno. O aluno pode apagar quando quiser.'}
      </p>
      <Marcacao
        checked={autorizado}
        onChange={(e) => autorizar(e.target.checked)}
        rotulo={
          quem === 'aluno'
            ? 'Autorizo guardar as minhas fotos de evolução no app.'
            : 'O aluno autorizou as fotos de evolução (de preferência por escrito).'
        }
      />
      {autorizado ? (
        <div className="ap-fotos__envio">
          <Selecao
            rotulo="Ângulo"
            value={angulo}
            onChange={(e) => setAngulo(e.target.value as Angulo)}
            opcoes={Object.entries(ANGULOS).map(([valor, rotulo]) => ({ valor, rotulo }))}
          />
          <Campo
            rotulo="Data da foto"
            type="date"
            value={data}
            max={hoje}
            onChange={(e) => setData(e.target.value)}
          />
          <label
            htmlFor={idArquivo}
            className={`ap-botao ap-botao--principal${enviando ? ' ap-botao--ocupado' : ''}`}
            aria-disabled={enviando}
          >
            {enviando ? 'Enviando…' : 'Tirar ou escolher foto'}
          </label>
          <input
            id={idArquivo}
            hidden
            type="file"
            accept="image/*"
            disabled={enviando}
            onChange={(e) => {
              void aoEscolher(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <p className="ap-pequeno ap-suave">
            Dica: mesma luz, mesma roupa e mesma distância em todas as fotos, de frente, de lado e
            de costas.
          </p>
        </div>
      ) : null}
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      {aviso ? <Mensagem tipo="sucesso">{aviso}</Mensagem> : null}

      {datas.length >= 2 ? <Comparar fotos={lista} datas={datas} /> : null}

      {datas.length ? (
        datas.map((d) => (
          <div key={d} className="ap-fotos__dia">
            <h3 className="ap-pequeno">{formatarData(d)}</h3>
            <ul className="ap-fotos__grade" aria-label={`Fotos de ${formatarData(d)}`}>
              {lista
                .filter((f) => f.data === d)
                .map((f) => (
                  <li key={f.id} className="ap-foto">
                    <Imagem foto={f} alt={'Foto: ' + textoFoto(f)} />
                    <span className="ap-pequeno">{ANGULOS[f.angulo]}</span>
                    <Botao
                      variante="secundario"
                      aria-label={'Apagar a foto ' + textoFoto(f)}
                      onClick={() => setApagar(f)}
                    >
                      Apagar
                    </Botao>
                  </li>
                ))}
            </ul>
          </div>
        ))
      ) : (
        <p className="ap-suave">Nenhuma foto ainda.</p>
      )}

      <JanelaConfirmar
        aberta={!!apagar}
        titulo="Apagar esta foto?"
        textoConfirmar="Apagar a foto"
        perigo
        aoConfirmar={confirmarApagar}
        aoFechar={() => setApagar(null)}
      >
        <p>{apagar ? textoFoto(apagar) : ''}. A foto sai do app e não tem como recuperar.</p>
      </JanelaConfirmar>
    </div>
  );
}

/** Antes e depois, lado a lado, no mesmo ângulo. */
function Comparar({ fotos, datas }: { fotos: Foto[]; datas: string[] }) {
  const [antes, setAntes] = useState(datas[datas.length - 1]);
  const [depois, setDepois] = useState(datas[0]);
  const [angulo, setAngulo] = useState<Angulo>('frente');
  const achar = (d: string) => fotos.find((f) => f.data === d && f.angulo === angulo) ?? null;
  const fa = achar(antes);
  const fd = achar(depois);
  const opcoes = datas.map((d) => ({ valor: d, rotulo: formatarData(d) }));
  return (
    <div className="ap-fotos__comparar">
      <h3 className="ap-pequeno">Antes e depois</h3>
      <div className="ap-fotos__escolha">
        <Selecao
          rotulo="Antes"
          value={antes}
          onChange={(e) => setAntes(e.target.value)}
          opcoes={opcoes}
        />
        <Selecao
          rotulo="Depois"
          value={depois}
          onChange={(e) => setDepois(e.target.value)}
          opcoes={opcoes}
        />
        <Selecao
          rotulo="Ângulo da comparação"
          value={angulo}
          onChange={(e) => setAngulo(e.target.value as Angulo)}
          opcoes={Object.entries(ANGULOS).map(([valor, rotulo]) => ({ valor, rotulo }))}
        />
      </div>
      <div className="ap-fotos__lado-a-lado">
        {[fa, fd].map((f, i) => (
          <figure key={i} className="ap-foto">
            {f ? (
              <Imagem foto={f} alt={(i ? 'Depois: ' : 'Antes: ') + textoFoto(f)} />
            ) : (
              <span className="ap-foto__vazia">Sem foto deste ângulo</span>
            )}
            <figcaption className="ap-pequeno">
              {i ? 'Depois' : 'Antes'} · {formatarData(i ? depois : antes)}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
