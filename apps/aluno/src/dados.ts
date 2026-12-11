/**
 * O que o app do aluno lê e grava no banco. As regras de acesso (RLS) garantem que o aluno
 * só vê os próprios dados e só grava dados de saúde depois de aceitar o termo.
 */
import {
  ehErroDeRede,
  normalizarAnamnese,
  supabase,
  type AnamneseRegistro,
  type Avaliacao,
  type Comentario,
  type Ficha,
  type FormAnamnese,
  type MapaVideos,
  type Registro,
  type VideoExercicio,
  type Termo,
} from '@apice/core';

interface Resposta<T> {
  data: T | null;
  error: { message: string } | null;
}

function checar<T>(r: Resposta<T>, oQue: string): T {
  if (r.error) {
    const m = r.error.message;
    if (ehErroDeRede(r.error))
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
  whatsapp: string | null;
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
    await supabase()
      .from('instrutores')
      .select('nome, nome_marca, cref, whatsapp')
      .eq('id', id)
      .limit(1),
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
  // Avisa o celular do professor. Se falhar, a anamnese já está enviada.
  supabase()
    .functions.invoke('avisos', { body: { acao: 'anamnese' } })
    .catch(() => {});
  return aviso ?? null;
}

/** A ficha ativa do aluno (o treino que vale agora), ou null se o professor ainda não montou. */
export async function minhaFicha(alunoId: string): Promise<Ficha | null> {
  const r = checar(
    await supabase().from('fichas').select('*').eq('aluno_id', alunoId).eq('ativa', true).limit(1),
    'carregar o seu treino',
  ) as Ficha[];
  return r[0] ?? null;
}

export async function meusRegistros(alunoId: string): Promise<Registro[]> {
  return checar(
    await supabase()
      .from('registros')
      .select('*')
      .eq('aluno_id', alunoId)
      .order('data', { ascending: false }),
    'carregar os seus treinos feitos',
  ) as Registro[];
}

export async function minhasAvaliacoes(alunoId: string): Promise<Avaliacao[]> {
  return checar(
    await supabase()
      .from('avaliacoes')
      .select('*')
      .eq('aluno_id', alunoId)
      .order('data', { ascending: true }),
    'carregar as suas avaliações',
  ) as Avaliacao[];
}

/** Os vídeos que o professor gravou ({ id do exercício: link }). */
export async function videosDoProfessor(instrutorId: string): Promise<MapaVideos> {
  const l = checar(
    await supabase().from('videos_exercicios').select('*').eq('instrutor_id', instrutorId),
    'carregar os vídeos dos exercícios',
  ) as VideoExercicio[];
  return Object.fromEntries(l.map((v) => [v.exercicio_id, v.url]));
}

/** Os recados do professor nos treinos do aluno (do mais novo para o mais antigo). */
export async function meusComentarios(): Promise<Comentario[]> {
  return checar(
    await supabase().from('comentarios').select('*').order('criado_em', { ascending: false }),
    'carregar os recados do professor',
  ) as Comentario[];
}

export async function marcarComentarioLido(id: string): Promise<void> {
  checar(
    await supabase().rpc('marcar_comentario_lido', { p_comentario: id }),
    'marcar o recado como lido',
  );
}

/** Todos os dados do aluno que o app guarda, para ele baixar (LGPD). */
export async function exportarMeusDados(alunoId: string): Promise<unknown> {
  const buscar = async (tabela: string, coluna: string) =>
    checar(await supabase().from(tabela).select('*').eq(coluna, alunoId), 'juntar os seus dados');
  const tabelas: Record<string, unknown> = {};
  // Do cadastro vai só o que é do aluno (não as anotações internas do professor).
  tabelas.cadastro = checar(
    await supabase()
      .from('alunos')
      .select('nome, nascimento, sexo, telefone, email, perfis, criado_em')
      .eq('id', alunoId),
    'juntar os seus dados',
  );
  for (const t of [
    'consentimentos',
    'anamneses',
    'avaliacoes',
    'fichas',
    'registros',
    'pagamentos',
  ])
    tabelas[t] = await buscar(t, 'aluno_id');
  // Só existem depois da migração do Mercado Pago.
  for (const t of ['assinaturas', 'cobrancas_pix']) {
    const r = await supabase().from(t).select('*').eq('aluno_id', alunoId);
    if (!r.error) tabelas[t] = r.data;
    else if (!['42P01', 'PGRST205'].includes(r.error.code)) checar(r, 'juntar os seus dados');
  }
  tabelas.comentarios = await meusComentarios();
  return { app: 'Ápice', exportado_em: new Date().toISOString(), dados: tabelas };
}
