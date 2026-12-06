/**
 * O que o app do aluno lê e grava no banco. As regras de acesso (RLS) garantem que o aluno
 * só vê os próprios dados e só grava dados de saúde depois de aceitar o termo.
 */
import {
  normalizarAnamnese,
  supabase,
  type AnamneseRegistro,
  type FormAnamnese,
  type Termo,
} from '@apice/core';

interface Resposta<T> {
  data: T | null;
  error: { message: string } | null;
}

function checar<T>(r: Resposta<T>, oQue: string): T {
  if (r.error) {
    const m = r.error.message;
    if (/fetch|network/i.test(m))
      throw new Error(`Sem internet: não deu para ${oQue}. Tente de novo.`);
    if (/row-level security|42501|permission/i.test(m))
      throw new Error(`Sem permissão para ${oQue}. Aceite o termo antes de continuar.`);
    throw new Error(`Não deu para ${oQue}: ${m}`);
  }
  return r.data as T;
}

export interface MeuCadastro {
  id: string;
  nome: string;
  instrutor_id: string;
}

export interface MeuInstrutor {
  nome: string;
  nome_marca: string | null;
  cref: string | null;
}

export async function meuCadastro(uid: string): Promise<MeuCadastro> {
  const r = checar(
    await supabase().from('alunos').select('id, nome, instrutor_id').eq('user_id', uid).limit(1),
    'carregar os seus dados',
  ) as MeuCadastro[];
  if (!r[0]) throw new Error('A sua conta ainda não está ligada a um professor.');
  return r[0];
}

export async function meuInstrutor(id: string): Promise<MeuInstrutor | null> {
  const r = checar(
    await supabase().from('instrutores').select('nome, nome_marca, cref').eq('id', id).limit(1),
    'carregar os dados do seu professor',
  ) as MeuInstrutor[];
  return r[0] ?? null;
}

/** A anamnese que o professor pediu e ainda não revisou (rascunho ou já enviada), ou null. */
export async function anamneseAberta(alunoId: string): Promise<AnamneseRegistro | null> {
  const r = checar(
    await supabase()
      .from('anamneses')
      .select('*')
      .eq('aluno_id', alunoId)
      .eq('preenchida_por', 'aluno')
      .in('status', ['rascunho', 'pendente'])
      .order('atualizado_em', { ascending: false })
      .limit(1),
    'carregar a anamnese',
  ) as AnamneseRegistro[];
  return r[0] ?? null;
}

/** A versão mais recente do termo (a que vale), ou null se ainda não foi publicada. */
export async function termoAtual(): Promise<Termo | null> {
  const r = checar(
    await supabase()
      .from('termos')
      .select('*')
      .order('publicado_em', { ascending: false })
      .limit(1),
    'carregar o termo',
  ) as Termo[];
  return r[0] ?? null;
}

export async function aceitouTermo(alunoId: string, versao: string): Promise<boolean> {
  const r = checar(
    await supabase()
      .from('consentimentos')
      .select('termo_versao')
      .eq('aluno_id', alunoId)
      .eq('termo_versao', versao),
    'conferir o aceite do termo',
  ) as unknown[];
  return r.length > 0;
}

export async function aceitarTermo(alunoId: string, versao: string, uid: string): Promise<void> {
  checar(
    await supabase()
      .from('consentimentos')
      .insert({ aluno_id: alunoId, termo_versao: versao, aceito_por: uid }),
    'registrar o aceite do termo',
  );
}

const parqDe = (f: FormAnamnese) => (Array.isArray(f.parq) ? f.parq : null);

/** Salva as respostas (sozinho, enquanto o aluno preenche). */
export async function salvarRespostas(id: string, dados: FormAnamnese): Promise<void> {
  checar(
    await supabase()
      .from('anamneses')
      .update({ dados, parq: parqDe(dados) })
      .eq('id', id),
    'salvar as respostas',
  );
}

/** Envia ao professor: a anamnese fica "pendente de revisão". Devolve o aviso da pressão, se houver. */
export async function enviarAnamnese(id: string, form: FormAnamnese): Promise<string | null> {
  const { form: dados, aviso } = normalizarAnamnese(form);
  checar(
    await supabase()
      .from('anamneses')
      .update({ dados, parq: parqDe(dados), status: 'pendente' })
      .eq('id', id),
    'enviar a anamnese',
  );
  return aviso ?? null;
}
