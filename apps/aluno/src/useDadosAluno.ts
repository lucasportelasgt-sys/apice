/**
 * Tudo o que as telas do aluno precisam (cadastro, ficha, treinos feitos, avaliações e
 * vídeos), carregado uma vez e guardado enquanto o app está aberto.
 */
import { useCallback, useEffect, useState } from 'react';
import type { AnamneseRegistro, Registro } from '@apice/core';
import { mensagemDeErro, useSessao, type DadosTreinoAluno } from '@apice/ui';
import {
  anamneseAberta,
  meuCadastro,
  meusRegistros,
  minhaFicha,
  minhasAvaliacoes,
  videosDoProfessor,
} from './dados';
import { juntarComLocais } from './fila';

export interface DadosDoAluno extends DadosTreinoAluno {
  alunoId: string;
  registros: Registro[];
  anamnese: AnamneseRegistro | null;
}

let guardado: { uid: string; dados: DadosDoAluno } | null = null;

async function carregar(uid: string): Promise<DadosDoAluno> {
  const eu = await meuCadastro(uid);
  const [anamnese, ficha, doServidor, avaliacoes, videos] = await Promise.all([
    anamneseAberta(eu.id),
    minhaFicha(eu.id),
    meusRegistros(eu.id),
    minhasAvaliacoes(eu.id),
    videosDoProfessor(eu.instrutor_id),
  ]);
  const registros = await juntarComLocais(doServidor);
  return { alunoId: eu.id, nome: eu.nome, anamnese, ficha, registros, avaliacoes, videos };
}

export function useDadosAluno() {
  const { sessao } = useSessao();
  const uid = sessao?.user.id ?? null;
  const [dados, setDados] = useState<DadosDoAluno | null>(
    guardado && guardado.uid === uid ? guardado.dados : null,
  );
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    if (!uid) return;
    let vivo = true;
    carregar(uid)
      .then((d) => {
        guardado = { uid, dados: d };
        if (vivo) setDados(d);
      })
      .catch((e) => {
        if (vivo) setErro(mensagemDeErro(e));
      });
    return () => {
      vivo = false;
    };
  }, [uid, versao]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return { dados, erro, recarregar };
}
