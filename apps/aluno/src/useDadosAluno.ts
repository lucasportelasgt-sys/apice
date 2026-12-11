/**
 * Tudo o que as telas do aluno precisam (cadastro, ficha, treinos feitos, recados, avaliações
 * e vídeos). Uma cópia fica no celular: o app abre na hora e funciona sem internet.
 */
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import {
  ehErroDeRede,
  guardarCopia,
  lerCopia,
  type AnamneseRegistro,
  type Comentario,
  type Registro,
} from '@apice/core';
import { mensagemDeErro, useSessao, type DadosTreinoAluno } from '@apice/ui';
import {
  anamneseAberta,
  meuCadastro,
  meusComentarios,
  meusRegistros,
  minhaFicha,
  minhasAvaliacoes,
  videosDoProfessor,
} from './dados';
import { juntarComLocais } from './fila';

export interface DadosDoAluno extends DadosTreinoAluno {
  alunoId: string;
  registros: Registro[];
  comentarios: Comentario[];
  anamnese: AnamneseRegistro | null;
}

interface Estado {
  uid: string;
  dados: DadosDoAluno;
  /** true = não deu para atualizar (sem internet); é a cópia do celular. */
  semInternet: boolean;
}

let guardado: Estado | null = null;
const ouvintes = new Set<() => void>();

function publicar(novo: Estado) {
  guardado = novo;
  ouvintes.forEach((f) => f());
}
const ouvir = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};
const atual = () => guardado;

async function carregar(uid: string): Promise<DadosDoAluno> {
  const eu = await meuCadastro(uid);
  const [anamnese, ficha, doServidor, comentarios, avaliacoes, videos] = await Promise.all([
    anamneseAberta(eu.id),
    minhaFicha(eu.id),
    meusRegistros(eu.id),
    meusComentarios(),
    minhasAvaliacoes(eu.id),
    videosDoProfessor(eu.instrutor_id),
  ]);
  const registros = await juntarComLocais(doServidor, eu.id);
  return {
    alunoId: eu.id,
    nome: eu.nome,
    anamnese,
    ficha,
    registros,
    comentarios,
    avaliacoes,
    videos,
  };
}

/** A cópia do celular, com os treinos feitos sem internet. */
async function daCopia(uid: string): Promise<DadosDoAluno | null> {
  const c = lerCopia<DadosDoAluno>('dados:' + uid);
  if (!c?.alunoId) return null;
  return { ...c, registros: await juntarComLocais(c.registros, c.alunoId) };
}

export function useDadosAluno() {
  const { sessao } = useSessao();
  const uid = sessao?.user.id ?? null;
  const estado = useSyncExternalStore(ouvir, atual);
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);
  const meu = estado && estado.uid === uid ? estado : null;

  useEffect(() => {
    if (!uid) return;
    let vivo = true;
    (async () => {
      // Primeiro a cópia (abre na hora), depois o que está no servidor.
      if (guardado?.uid !== uid) {
        const copia = await daCopia(uid);
        if (copia && guardado?.uid !== uid)
          publicar({ uid, dados: copia, semInternet: !navigator.onLine });
      }
      try {
        const dados = await carregar(uid);
        guardarCopia('dados:' + uid, dados);
        if (!vivo) return;
        publicar({ uid, dados, semInternet: false });
        setErro(null);
      } catch (e) {
        if (!vivo) return;
        if (guardado?.uid === uid && ehErroDeRede(e)) publicar({ ...guardado, semInternet: true });
        else setErro(mensagemDeErro(e));
      }
    })();
    return () => {
      vivo = false;
    };
  }, [uid, versao]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  // A internet voltou: atualiza.
  useEffect(() => {
    window.addEventListener('online', recarregar);
    return () => window.removeEventListener('online', recarregar);
  }, [recarregar]);

  return { dados: meu?.dados ?? null, semInternet: meu?.semInternet ?? false, erro, recarregar };
}

/** Quantos recados do professor o aluno ainda não leu (número no rodapé). */
export function useRecadosNovos(): number {
  const estado = useSyncExternalStore(ouvir, atual);
  return estado?.dados.comentarios.filter((c) => !c.lido_em).length ?? 0;
}

/** Marca na tela que o recado foi lido (o banco já foi avisado). */
export function recadoLido(id: string) {
  if (!guardado) return;
  const { dados } = guardado;
  publicar({
    ...guardado,
    dados: {
      ...dados,
      comentarios: dados.comentarios.map((c) =>
        c.id === id ? { ...c, lido_em: new Date().toISOString() } : c,
      ),
    },
  });
}
