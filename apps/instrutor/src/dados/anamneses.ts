import {
  avaliacaoDoForm,
  type Aluno,
  type AnamneseRegistro,
  type AvaliacaoDoForm,
  type FormAnamnese,
} from '@apice/core';
import { analisar } from '@apice/motor';
import { checar, supabase } from './base';

/**
 * Grava a anamnese que o instrutor está preenchendo.
 * - Sem anamnese: cria uma nova, já revisada (quem preencheu foi o próprio instrutor).
 * - Com anamnese: atualiza os dados (a situação não muda; revisar é outra ação).
 */
export async function salvarAnamnese(
  alunoId: string,
  atual: AnamneseRegistro | null,
  dados: FormAnamnese,
): Promise<AnamneseRegistro> {
  const agora = new Date().toISOString();
  const parq = Array.isArray(dados.parq) ? dados.parq : null;
  if (atual) {
    return checar(
      await supabase()
        .from('anamneses')
        .update({ dados, parq, atualizado_em: agora })
        .eq('id', atual.id)
        .select('*')
        .single(),
      'salvar a anamnese',
    );
  }
  return checar(
    await supabase()
      .from('anamneses')
      .insert({
        aluno_id: alunoId,
        preenchida_por: 'instrutor',
        status: 'revisada',
        dados,
        parq,
        revisada_em: agora,
      })
      .select('*')
      .single(),
    'salvar a anamnese',
  );
}

/** Leva nome, telefone, nascimento, sexo e perfis da anamnese para o cadastro do aluno. */
export async function sincronizarAluno(aluno: Aluno, f: FormAnamnese): Promise<Aluno> {
  let perfis = aluno.perfis;
  try {
    perfis = analisar(structuredClone(f)).perfis;
  } catch {
    /* anamnese incompleta: mantém os perfis */
  }
  const mudanca: Partial<Aluno> = {};
  const nome = String(f.nome ?? '').trim();
  if (nome && nome !== aluno.nome) mudanca.nome = nome;
  const tel = String(f.telefone ?? '').trim() || null;
  if (tel !== aluno.telefone) mudanca.telefone = tel;
  const nasc = /^\d{4}-\d{2}-\d{2}$/.test(String(f.nascimento ?? '')) ? String(f.nascimento) : null;
  if (nasc !== aluno.nascimento) mudanca.nascimento = nasc;
  const sexo = f.sexo === 'M' || f.sexo === 'F' ? f.sexo : null;
  if (sexo !== aluno.sexo) mudanca.sexo = sexo;
  if (JSON.stringify(perfis) !== JSON.stringify(aluno.perfis)) mudanca.perfis = perfis;
  if (!Object.keys(mudanca).length) return aluno;
  return checar(
    await supabase().from('alunos').update(mudanca).eq('id', aluno.id).select('*').single(),
    'atualizar o cadastro do aluno',
  );
}

/** Grava a avaliação física tirada da anamnese (uma por data: a nova substitui). */
export async function salvarAvaliacaoDoForm(
  alunoId: string,
  f: FormAnamnese,
): Promise<AvaliacaoDoForm | null> {
  const av = avaliacaoDoForm(f);
  if (!av) return null;
  checar(
    await supabase().from('avaliacoes').delete().eq('aluno_id', alunoId).eq('data', av.data),
    'atualizar a avaliação',
  );
  checar(
    await supabase().from('avaliacoes').insert({ ...av, aluno_id: alunoId }),
    'salvar a avaliação',
  );
  return av;
}
