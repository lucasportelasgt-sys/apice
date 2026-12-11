/**
 * Tipos das tabelas do banco (supabase/migrations). Mantenha igual às migrações.
 * Datas sem hora: 'AAAA-MM-DD'. Datas com hora: texto ISO (timestamptz).
 */
import type { Anamnese, Plano } from '@apice/motor';

export type Perfil = 'instrutor' | 'aluno';

export interface Instrutor {
  id: string;
  nome: string;
  nome_marca: string | null;
  whatsapp: string | null;
  cref: string | null;
  logo_url: string | null;
  /** Recebe pelo Mercado Pago (não vem antes da migração 20261211000200). */
  mp_ativo?: boolean;
  criado_em: string;
}

export interface Financeiro {
  /** pagante, familia, proprio ou cortesia (só o pagante tem vencimento). */
  tipo?: TipoFinanceiro | null;
  plano?: string | null;
  valor?: number | null;
  dia_vencimento?: number | null;
}

export type TipoFinanceiro = 'pagante' | 'familia' | 'proprio' | 'cortesia';

export interface Aluno {
  id: string;
  instrutor_id: string;
  user_id: string | null;
  nome: string;
  nascimento: string | null;
  sexo: 'M' | 'F' | null;
  telefone: string | null;
  email: string | null;
  status: 'pendente' | 'ativo' | 'pausado' | 'inativo';
  perfis: string[];
  financeiro: Financeiro;
  extras: Record<string, unknown>;
  criado_em: string;
}

export interface Convite {
  token: string;
  instrutor_id: string;
  aluno_id: string;
  email: string | null;
  criado_em: string;
  expira_em: string;
  usado_em: string | null;
  usado_por: string | null;
}

/** Link público de cadastro do instrutor (um por instrutor). */
export interface LinkPublico {
  instrutor_id: string;
  codigo: string;
  ativo: boolean;
  criado_em: string;
}

export interface Termo {
  versao: string;
  texto: string;
  publicado_em: string;
}

export interface Consentimento {
  aluno_id: string;
  termo_versao: string;
  aceito_em: string;
  aceito_por: string | null;
}

export interface AnamneseRegistro {
  id: string;
  aluno_id: string;
  preenchida_por: 'aluno' | 'instrutor';
  dados: Anamnese;
  parq: unknown;
  status: 'rascunho' | 'pendente' | 'revisada';
  criada_em: string;
  atualizado_em: string;
  revisada_em: string | null;
}

export interface Avaliacao {
  id: string;
  aluno_id: string;
  data: string;
  peso: number | null;
  cintura: number | null;
  pa_s: number | null;
  pa_d: number | null;
  fc_rep: number | null;
  testes: Record<string, unknown>;
  rm: Record<string, unknown>;
  criado_em: string;
}

export interface Ficha {
  id: string;
  aluno_id: string;
  instrutor_id: string;
  criada_em: string;
  inicio: string;
  semanas: number;
  ativa: boolean;
  anamnese: Anamnese;
  plano: Plano;
  extras: Record<string, unknown>;
  atualizado_em: string;
}

export interface SerieFeita {
  kg?: number | null;
  reps?: number | null;
  rir?: number | null;
}

export interface ItemFeito {
  /** id do exercício no motor */
  id: string;
  series?: SerieFeita[];
  feito?: boolean;
  [campo: string]: unknown;
}

export interface Dor {
  regiao: string;
  /** 0 a 10 */
  intensidade: number;
  exercicio_id?: string;
  obs?: string;
}

export interface Registro {
  id: string;
  ficha_id: string;
  aluno_id: string;
  data: string;
  tipo: 'forca' | 'corrida' | 'mob';
  letra: string | null;
  itens: ItemFeito[];
  pse: number | null;
  nota: string | null;
  km: number | null;
  /** segundos */
  tempo: number | null;
  dor: Dor[] | null;
  origem: 'aluno' | 'instrutor' | 'strava';
  criado_em: string;
  atualizado_em: string;
}

export interface Comentario {
  id: string;
  registro_id: string;
  autor_id: string;
  texto: string;
  criado_em: string;
  lido_em: string | null;
}

export interface Alerta {
  id: string;
  instrutor_id: string;
  aluno_id: string;
  tipo: 'dor' | 'pse_alto' | 'faltas';
  registro_id: string | null;
  detalhe: string | null;
  destaque: boolean;
  criado_em: string;
  resolvido_em: string | null;
}

export interface Pagamento {
  id: string;
  aluno_id: string;
  /** 'AAAA-MM' */
  referencia: string;
  valor: number;
  pago_em: string;
  metodo: 'pix' | 'dinheiro' | 'cartao' | 'outro';
  /** Número no Mercado Pago (vazio no que o instrutor registra à mão). */
  mp_id?: string | null;
  criado_em: string;
}

export type Modalidade = 'musculacao' | 'corrida' | 'combo';

/** Preço por mês de uma modalidade (tabela `planos`). */
export interface PlanoPreco {
  instrutor_id: string;
  modalidade: Modalidade;
  valor: number;
  ativo: boolean;
}

/** Assinatura no cartão. Só a função "mercado-pago" grava. */
export interface Assinatura {
  id: string;
  aluno_id: string;
  instrutor_id: string;
  plano: string;
  valor: number;
  status: 'pendente' | 'ativa' | 'pausada' | 'cancelada';
  proxima_cobranca: string | null;
  criado_em: string;
}

export interface Modelo {
  id: string;
  instrutor_id: string;
  nome: string;
  plano: Plano;
  criado_em: string;
}

export interface VideoExercicio {
  instrutor_id: string;
  exercicio_id: string;
  url: string;
}

/** Dor de 7/10 ou mais: aparece em destaque e o app sugere parar o exercício. */
export const DOR_FORTE = 7;
/** PSE a partir do qual o instrutor recebe alerta. */
export const PSE_ALTO = 9;
