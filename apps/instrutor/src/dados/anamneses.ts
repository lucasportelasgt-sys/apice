import {
  avaliacaoDoForm,
  formVazio,
  type Consentimento,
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

// ---------------- Anamnese preenchida pelo aluno (etapa 1.15) ----------------

/** Anamnese inicial: a gravada (completada com os campos novos) ou uma em branco com o cadastro. */
export function formInicial(aluno: Aluno, an: AnamneseRegistro | null): FormAnamnese {
  if (an) return { ...formVazio(), ...an.dados };
  return {
    ...formVazio(),
    nome: aluno.nome,
    telefone: aluno.telefone ?? '',
    nascimento: aluno.nascimento ?? '',
    sexo: (aluno.sexo ?? '') as 'M',
  };
}

/** Todas as anamneses do aluno, da mais recente para a mais antiga. */
export async function listarAnamneses(alunoId: string): Promise<AnamneseRegistro[]> {
  return checar(
    await supabase()
      .from('anamneses')
      .select('*')
      .eq('aluno_id', alunoId)
      .order('atualizado_em', { ascending: false }),
    'carregar as anamneses',
  ) as AnamneseRegistro[];
}

/**
 * Separa o pedido em aberto (o aluno ainda está preenchendo) da anamnese que o instrutor usa.
 * O instrutor não edita o rascunho do aluno, para um não apagar o que o outro escreveu.
 */
export function separarAnamneses(lista: AnamneseRegistro[]): {
  pedido: AnamneseRegistro | null;
  atual: AnamneseRegistro | null;
} {
  return {
    pedido: lista.find((a) => a.status === 'rascunho') ?? null,
    atual: lista.find((a) => a.status !== 'rascunho') ?? null,
  };
}

/**
 * Pede ao aluno que preencha a anamnese no app dele. Vai preenchida com a última anamnese
 * (ou com o cadastro), para o aluno só conferir e atualizar.
 */
/** Quem já enviou a anamnese e espera a revisão (ids dos alunos). */
export async function alunosComAnamneseEnviada(): Promise<string[]> {
  const r = checar(
    await supabase()
      .from('anamneses')
      .select('aluno_id')
      .eq('preenchida_por', 'aluno')
      .eq('status', 'pendente'),
    'ver as anamneses enviadas',
  ) as { aluno_id: string }[];
  return r.map((a) => a.aluno_id);
}

export async function pedirAnamnese(
  aluno: Aluno,
  base: AnamneseRegistro | null,
): Promise<AnamneseRegistro> {
  const dados = formInicial(aluno, base);
  return checar(
    await supabase()
      .from('anamneses')
      .insert({
        aluno_id: aluno.id,
        preenchida_por: 'aluno',
        status: 'rascunho',
        dados,
        parq: Array.isArray(dados.parq) ? dados.parq : null,
      })
      .select('*')
      .single(),
    'pedir a anamnese',
  );
}

/** Cancela o pedido que o aluno ainda não enviou. */
export async function cancelarPedidoAnamnese(id: string): Promise<void> {
  checar(
    await supabase().from('anamneses').delete().eq('id', id).eq('status', 'rascunho'),
    'cancelar o pedido',
  );
}

/** O instrutor revisou a anamnese que o aluno enviou. */
export async function marcarRevisada(id: string): Promise<AnamneseRegistro> {
  return checar(
    await supabase()
      .from('anamneses')
      .update({ status: 'revisada', revisada_em: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single(),
    'marcar a anamnese como revisada',
  );
}

/** Termos que o aluno aceitou (o mais recente primeiro). */
export async function listarConsentimentos(alunoId: string): Promise<Consentimento[]> {
  return checar(
    await supabase()
      .from('consentimentos')
      .select('*')
      .eq('aluno_id', alunoId)
      .order('aceito_em', { ascending: false }),
    'carregar o aceite do termo',
  );
}

/** Mensagem para o WhatsApp avisando o aluno do pedido. */
export function textoPedidoAnamnese(op: { aluno: string; link: string }): string {
  const nome = op.aluno.trim().split(/\s+/)[0] || op.aluno;
  return (
    `Olá, ${nome}! Preciso que você preencha a sua anamnese (saúde, rotina e objetivo) para eu montar o seu treino.\n\n` +
    `Abra o app e toque em "Preencher anamnese": ${op.link}\n\n` +
    `Leva uns 10 minutos e salva sozinho: dá para parar e continuar depois.`
  );
}
