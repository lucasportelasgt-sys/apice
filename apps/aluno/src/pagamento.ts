/** O que o aluno precisa saber para pagar o professor pelo app. */
import {
  ehErroDeRede,
  supabase,
  type Aluno,
  type Assinatura,
  type Pagamento,
  type PlanoPreco,
} from '@apice/core';

export interface DadosPagamento {
  aluno: Pick<Aluno, 'id' | 'status' | 'financeiro' | 'instrutor_id'>;
  precos: PlanoPreco[];
  /** A assinatura que vale agora (não cancelada). */
  assinatura: Assinatura | null;
  /** Há um Pix gerado que ainda não foi pago. */
  pixAberto: boolean;
  pagamentos: Pagamento[];
}

interface Resposta {
  data: unknown;
  error: { message: string } | null;
}
function ler<T>(r: Resposta): T {
  if (r.error)
    throw new Error(
      ehErroDeRede(r.error)
        ? 'Sem internet: não deu para carregar o pagamento.'
        : `Não deu para carregar o pagamento: ${r.error.message}`,
    );
  return r.data as T;
}

/** null = o professor não recebe pelo app (ou ainda não aceitou o aluno). */
export async function dadosPagamento(uid: string): Promise<DadosPagamento | null> {
  const sb = supabase();
  const [aluno] = ler<DadosPagamento['aluno'][]>(
    await sb
      .from('alunos')
      .select('id, status, financeiro, instrutor_id')
      .eq('user_id', uid)
      .limit(1),
  );
  if (!aluno || aluno.status === 'pendente') return null;
  const prof = await sb.from('instrutores').select('mp_ativo').eq('id', aluno.instrutor_id);
  // 42703: a migração do Mercado Pago ainda não foi aplicada.
  if (prof.error?.code === '42703') return null;
  if (!ler<{ mp_ativo: boolean | null }[]>(prof)[0]?.mp_ativo) return null;
  const [precos, assinaturas, pix, pagamentos] = await Promise.all([
    sb.from('planos').select('*').eq('ativo', true),
    sb.from('assinaturas').select('*').eq('aluno_id', aluno.id).neq('status', 'cancelada'),
    sb.from('cobrancas_pix').select('id').eq('aluno_id', aluno.id).eq('status', 'pendente'),
    sb
      .from('pagamentos')
      .select('*')
      .eq('aluno_id', aluno.id)
      .order('referencia', { ascending: false }),
  ]);
  return {
    aluno,
    precos: ler<PlanoPreco[]>(precos),
    assinatura: ler<Assinatura[]>(assinaturas)[0] ?? null,
    pixAberto: ler<unknown[]>(pix).length > 0,
    pagamentos: ler<Pagamento[]>(pagamentos),
  };
}

/** Família, cortesia etc. não pagam. */
export const isento = (d: DadosPagamento) =>
  !!d.aluno.financeiro?.tipo && d.aluno.financeiro.tipo !== 'pagante';
