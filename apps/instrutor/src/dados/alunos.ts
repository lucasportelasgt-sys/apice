import type { Aluno, AnamneseRegistro, Avaliacao, Ficha } from '@apice/core';
import { apagarArquivosDasFotos } from '@apice/core';
import { checar, meuId, supabase } from './base';

export async function listarAlunos(): Promise<Aluno[]> {
  return checar(await supabase().from('alunos').select('*').order('nome'), 'carregar os alunos');
}

export async function obterAluno(id: string): Promise<Aluno> {
  return checar(
    await supabase().from('alunos').select('*').eq('id', id).single(),
    'carregar o aluno',
  );
}

export type DadosAluno = Pick<Aluno, 'nome' | 'telefone' | 'nascimento' | 'sexo' | 'email'> &
  Partial<Pick<Aluno, 'status' | 'perfis' | 'financeiro' | 'extras'>>;

export async function criarAluno(dados: DadosAluno): Promise<Aluno> {
  const instrutor_id = await meuId();
  return checar(
    await supabase()
      .from('alunos')
      .insert({ ...dados, instrutor_id })
      .select('*')
      .single(),
    'cadastrar o aluno',
  );
}

export async function atualizarAluno(id: string, mudanca: Partial<DadosAluno>): Promise<Aluno> {
  return checar(
    await supabase().from('alunos').update(mudanca).eq('id', id).select('*').single(),
    'salvar o aluno',
  );
}

/** Apaga o aluno e TUDO dele (fichas, registros, avaliações...). Não tem volta. */
export async function excluirAluno(id: string): Promise<void> {
  // Os arquivos das fotos não saem sozinhos com o aluno: apaga antes.
  await apagarArquivosDasFotos(id).catch(() => {});
  checar(await supabase().from('alunos').delete().eq('id', id), 'excluir o aluno');
}

/** Fichas ativas de todos os alunos (uma por aluno). */
export async function listarFichasAtivas(): Promise<Ficha[]> {
  return checar(
    await supabase().from('fichas').select('*').eq('ativa', true),
    'carregar as fichas',
  );
}

export async function listarFichasDoAluno(alunoId: string): Promise<Ficha[]> {
  return checar(
    await supabase()
      .from('fichas')
      .select('*')
      .eq('aluno_id', alunoId)
      .order('criada_em', { ascending: false }),
    'carregar as fichas',
  );
}

export async function listarAvaliacoes(alunoId: string): Promise<Avaliacao[]> {
  return checar(
    await supabase()
      .from('avaliacoes')
      .select('*')
      .eq('aluno_id', alunoId)
      .order('data', { ascending: true }),
    'carregar as avaliações',
  );
}

/** A anamnese mais recente do aluno (qualquer situação), ou null. */
export async function ultimaAnamnese(alunoId: string): Promise<AnamneseRegistro | null> {
  const lista = checar(
    await supabase()
      .from('anamneses')
      .select('*')
      .eq('aluno_id', alunoId)
      .order('atualizado_em', { ascending: false })
      .limit(1),
    'carregar a anamnese',
  ) as AnamneseRegistro[];
  return lista[0] ?? null;
}
