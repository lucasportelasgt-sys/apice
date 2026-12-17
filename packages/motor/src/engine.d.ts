/**
 * Tipos do motor de prescrição (engine.js).
 * Feitos a partir de `exemplo-plano.json`, `exemplo-treino-do-dia.json` e do código do motor.
 * Os objetos têm `[campo: string]: unknown` onde o motor pode acrescentar campos conforme o caso,
 * para que um campo novo do motor não quebre os apps.
 */

// ---------------- Básicos ----------------
export type DataISO = string; // 'AAAA-MM-DD'
export type DiaSemana = 'Seg' | 'Ter' | 'Qua' | 'Qui' | 'Sex' | 'Sáb' | 'Dom';
export type RegiaoDor =
  'lombar' | 'joelho' | 'ombro' | 'quadril' | 'punho' | 'tornozelo' | 'cervical';
export type Objetivo =
  | 'hipertrofia'
  | 'forca'
  | 'emagrecimento'
  | 'condicionamento'
  | 'funcional'
  | 'saude'
  | 'autonomia';
export type CodigoMusculo = 'pe' | 'co' | 'om' | 'bi' | 'tr' | 'qu' | 'po' | 'gl' | 'pa' | 'ab';
/** 'P' principal, 'A' acessório, 'C' core. */
export type Papel = 'P' | 'A' | 'C';

// ---------------- Entrada: anamnese ----------------
export interface DorAnamnese {
  /** 1 leve (até 3/10), 2 moderada (4–6/10), 3 forte (7/10 ou mais, recente ou após trauma). */
  sev?: 1 | 2 | 3;
  int?: number;
  aguda?: boolean;
  [campo: string]: unknown;
}

/** Campos do formulário do app atual (funções s1 a s6 de referencia/app-atual/app.js). */
export interface Anamnese {
  nome?: string;
  nascimento?: DataISO;
  sexo?: 'M' | 'F';
  peso?: number | string;
  altura?: number | string;
  experiencia?: 'nunca' | 'menos6' | '6a24' | 'mais24';
  parado?: unknown;
  atividade?: unknown;
  objetivo?: Objetivo;
  dias?: number | string;
  duracao?: number | string;
  /** true = igual ao motor original, sem os exercícios a mais quando sobra tempo (usado nos testes). */
  semExerciciosExtras?: boolean;
  /**
   * Ids dos exercícios da ficha anterior (reavaliação). Os principais (papel 'P') saem iguais,
   * para comparar a carga; os acessórios (papel 'A') dão preferência a opções seguras que o aluno ainda não fez.
   * Sem a lista (ou com lista vazia), o plano sai igual ao de sempre.
   */
  exerciciosAnteriores?: string[];
  /** Ápice (macrociclo): fase em que este mesociclo começa. Sem ela, a ficha começa na adaptação anatômica. */
  faseInicial?: 'aa' | 'hip' | 'fm' | 'pot' | 'man';
  /** Ápice (macrociclo): ciclos já feitos, como `proximaFase(...).ciclos` devolve. */
  macroAnterior?: CicloMacro[];
  local?: 'academia' | 'casa' | 'peso_corporal' | 'ar_livre';
  equip?: string[];
  /**
   * 'auto' (padrão), 'tradicional', 'biset', 'circuito' ou 'funcional'.
   * Ápice: no 'auto', a musculação tradicional de adultos sem condição especial vira biset
   * com sessões de 45 min ou menos e no local 'casa'.
   */
  metodo?: 'auto' | 'tradicional' | 'biset' | 'circuito' | 'funcional' | string;
  /**
   * Ápice: técnicas de intensidade (drop-set e rest-pause) na última série de um acessório em máquina ou cabo.
   * 'auto' (padrão): só hipertrofia, intermediário ou avançado. 'sim': qualquer objetivo, com as mesmas exclusões.
   */
  tecnicas?: 'auto' | 'sim' | 'nao';
  /**
   * Ápice: cadência controlada ("Desça em 3 s"). 'auto' (padrão): iniciantes no 1º bloco, dor de 1 a 6/10 na
   * região do exercício e a adaptação anatômica. 'sim': todos os exercícios de força aptos. 'nao': nunca.
   */
  cadencia?: 'auto' | 'sim' | 'nao';
  hiit?: unknown;
  semanas?: number | string;
  inicio?: DataISO;
  modalidade?: 'musculacao' | 'corrida' | 'ambos';
  estrutura?: 'auto' | 'repetir' | 'variar';
  periodizacao?: 'auto' | 'ondulatoria' | 'fases';
  mobilidade?: boolean;
  corridaDias?: number | string;
  corridaKm?: number | string;
  provaDist?: string | number;
  provaTempo?: string;
  provaAlvo?: string | number;
  provaData?: DataISO;
  parq?: unknown[];
  condicoes?: Record<string, unknown>;
  dores?: Partial<Record<RegiaoDor, DorAnamnese>>;
  paS?: number | string;
  paD?: number | string;
  fcRep?: number | string;
  betabloqueador?: boolean;
  insulina?: boolean;
  estado?: 'nenhum' | 'gestante' | 'posparto';
  testes?: Record<string, unknown>;
  rm?: Record<string, unknown>;
  [campo: string]: unknown;
}

// ---------------- Plano (a ficha) ----------------
export interface Alerta {
  nivel: string;
  texto: string;
  ref?: string;
}

export interface Regra {
  texto: string;
  /** Seção da Base Científica, por exemplo "Seção 5". */
  ref: string;
}

export interface Tecnica {
  tipo: 'drop' | 'restpause';
  /** "Última série: drop-set (−25% e continue)". */
  texto: string;
  /** Como fazer, em uma frase. */
  como: string;
  /** "só nas semanas de progressão e pico". */
  quando: string;
}

export interface Cadencia {
  /** "Desça em 3 s" ou "Desça em 3 s, sem dor". */
  texto: string;
  motivo: 'dor' | 'escolha' | 'iniciante' | 'adaptacao';
  /** Semanas do ciclo em que vale; sem o campo, vale o ciclo todo. */
  semanas?: number[];
  /** Semanas de força máxima (Bompa) em que o texto vira "Desça controlado". */
  fm?: number[];
}

export interface Item {
  id: string;
  nome: string;
  /** Padrão de movimento (ver PADROES). */
  p: string;
  papel: Papel;
  series: number;
  /** Texto: "6–10", "30–45 s", "10 lentas + 10 rápidas"… */
  reps: string;
  /** Texto: "RIR 2–3", "Apoio por perto"… */
  esforco: string;
  /** Segundos. */
  pausa: number;
  pct: number | null;
  kg: number | null;
  dica: string;
  /** Músculos principais. */
  m: CodigoMusculo[];
  /** Músculos secundários. */
  s: CodigoMusculo[];
  /** Cuidado por região de dor, quando houver. */
  cuidado?: string;
  /**
   * Ápice (biset): posição no par, "A1", "A2", "B1"… O 1 vem logo antes do 2 no bloco.
   * No 1, `pausa` é só a troca de aparelho (15 s); no 2, é o descanso depois do par.
   */
  par?: string;
  /** Biset: a pausa do exercício fora do par (volta a valer se o par for desfeito). */
  pausaSolo?: number;
  /** Ápice: técnica de intensidade da última série (só nas semanas de progressão e pico; ver tecnicaNaSemana). */
  tecnica?: Tecnica;
  /** Ápice: cadência controlada (ver cadenciaNoDia). */
  cadencia?: Cadencia;
  [campo: string]: unknown;
}

export type TipoBloco = 'forca' | 'circuito' | 'potencia' | 'core' | 'diastase';

export interface Bloco {
  tipo: TipoBloco | string;
  titulo: string;
  itens: Item[];
  /** Só no circuito. */
  voltas?: number;
  /** Só no circuito: segundos por estação. */
  estacaoSeg?: number;
  /** Só no circuito: segundos para trocar de estação. */
  transSeg?: number;
  /** Só no circuito: segundos entre voltas. */
  pausaVoltaSeg?: number;
  [campo: string]: unknown;
}

export interface Cardio {
  tipo: string;
  nome: string;
  min: string;
  intensidade: string;
}

export interface Sessao {
  tipo: string;
  nome: string;
  zona: string | null;
  blocos: Bloco[];
  padroes: string[];
  /** 'A', 'B', 'C'… */
  letra: string;
  cor: string;
  titulo: string;
  aquecimento: string[];
  voltaCalma: string[];
  cardio: Cardio | null;
  minutos: number;
  /** Só no AB repetido. */
  repeticao?: string;
  /** Só na periodização por fases. */
  notaFases?: string;
  [campo: string]: unknown;
}

export interface Rotulo {
  rotulo: string;
  nome: string;
  cor: string;
}

export interface DiaModelo {
  dia: DiaSemana;
  treino: Rotulo | null;
  corrida?: Rotulo & { papel: string };
  mob?: boolean;
}

export interface LinhaProgressao {
  semana: number;
  fase: string;
  series: string;
  rir: string;
  aerobio: string;
  nota: string;
}

export type CodigoFaseForca = 'aa' | 'hip' | 'for' | 'pot' | 'del' | string;

export interface CicloMacro {
  ciclo: number;
  /** Nomes das fases feitas no ciclo, sem o deload. */
  fases: string[];
}

export interface ProximaFase {
  fase: 'hip' | 'fm' | 'pot' | 'man';
  nome: string;
  ultima: string;
  ultimaNome: string;
  /** Número do ciclo que a próxima ficha vai ser. */
  ciclo: number;
  /** true quando o macrociclo anterior terminou e um novo começa na hipertrofia. */
  novoMacro: boolean;
  motivo: string;
  /** Ciclos já feitos, para passar em macroAnterior. */
  ciclos: CicloMacro[];
}

export interface FaseForca {
  nome: string;
  repsP: string;
  repsA: string;
  rir: string;
  series: string;
  pausa: string;
  foco: string;
}

export interface BlocoFaseForca extends FaseForca {
  fase: CodigoFaseForca;
  de: number;
  ate: number;
}

// ---------------- Corrida ----------------
export interface Ritmo {
  /** 'E', 'M', 'T', 'I', 'R'… */
  k: string;
  nome: string;
  /** "6:44/km"… */
  ritmo: string;
  uso: string;
}

export interface TreinoCorrida {
  /** Índice do dia na semana (0 = segunda). */
  i: number;
  dia: DiaSemana;
  /** 'E' leve, 'L' longão, 'T' limiar, 'I' intervalado, 'R' repetição… */
  tipo: string;
  titulo: string;
  /** Texto de cada parte: "5 km em ritmo E (7:27–6:44/km)". */
  partes: string[];
  km: number;
  min: number;
  [campo: string]: unknown;
}

export interface SemanaCorrida {
  semana: number;
  fase: string;
  faseNome: string;
  volume: string;
  longao: string;
  recuperacao: boolean;
  nota: string;
  treinos: TreinoCorrida[];
  totalKm: number;
  totalMin: number;
}

export interface PlanoCorrida {
  modo: 'completo' | 'leve' | 'pausado' | string;
  motivo: string;
  dias: number;
  kmSemana: number;
  vdot: number | null;
  fonte: string;
  ritmos: Ritmo[];
  previsoes: { dist: string; tempo: string }[];
  fases: { fase: string; nome: string; foco: string; de: number; ate: number }[];
  semanas: SemanaCorrida[];
  sessoesPorFase: Record<string, { papel: string; titulo: string; desc: string }[]>;
  papeis: string[];
  limites: string[];
  notas: string[];
  alvo: unknown;
  semanaProva: number | null;
  corridaCaminhada: boolean;
  volumeEstimado: boolean;
  det: Record<string, unknown>;
  [campo: string]: unknown;
}

export interface SegurancaRegiao {
  regiao: RegiaoDor;
  nome: string;
  int: number;
  aguda: boolean;
  sev: 1 | 2 | 3;
  sevNome: string;
  orientacao: string;
  removidos: string[];
  totalRemovidos: number;
  priorizados: string[];
}

export interface Mobilidade {
  titulo: string;
  duracao: string;
  nota: string;
  itens: { nome: string; dose: string }[];
}

export interface Extras {
  habitos: string[];
  alerta: string[];
  reavaliacao: { data: DataISO; testes: string[] };
  [campo: string]: unknown;
}

export interface Plano {
  versao: number;
  geradoEm: string;
  aluno: string;
  idade: number;
  sexo: string;
  objetivo: Objetivo;
  objetivoNome: string;
  nivel: string;
  nivelNome: string;
  local: string;
  localNome: string;
  dias: number;
  duracao: number;
  semanas: number;
  inicio: DataISO;
  perfis: string[];
  alertas: Alerta[];
  regras: Regra[];
  bloqueado: boolean;
  pendente: boolean;
  imc: number;
  fcMax: number;
  zonaMod: number[];
  zonaVig: number[];
  zonaMetodo: string;
  rm: Record<string, unknown>;
  modalidade: string;
  metodo: string;
  /** Ápice: semanas do ciclo em que as técnicas de intensidade valem (só quando a ficha tem alguma). */
  tecnicas?: { semanas: number[] };
  sessoes: Sessao[];
  condicionamento: unknown[];
  aerobio: Record<string, unknown>;
  parametros: Record<string, string>;
  semana: DiaModelo[];
  corrida?: PlanoCorrida;
  progressao: LinhaProgressao[];
  volume: Partial<Record<CodigoMusculo, number>>;
  /** Só no AB repetido. */
  rotacao?: { treinos: number; porSemana: number; alterna: boolean };
  /** Só na periodização por fases. */
  fasesForca?: BlocoFaseForca[];
  /** Ápice (macrociclo): ciclos feitos até esta ficha e a fase sugerida para a próxima. Só com fases e sem semExerciciosExtras. */
  macro?: { ciclos: CicloMacro[]; proxima: { fase: string; nome: string } };
  mobilidade?: Mobilidade;
  volumeAlvo: number[];
  extras: Extras;
  usaPct: boolean;
  seguranca: SegurancaRegiao[];
  trocasPadrao?: unknown[];
  diastase?: Record<string, unknown>;
  [campo: string]: unknown;
}

/** Contexto calculado da anamnese: nível, perfis, bloqueios, dores e flags. */
export interface Contexto {
  objetivo: Objetivo;
  nivel: string;
  nv: number;
  perfis: string[];
  alertas: Alerta[];
  dores: Partial<Record<RegiaoDor, DorAnamnese & { max?: number }>>;
  local: string;
  /** Ids de exerciciosAnteriores (vazio quando a anamnese não traz a lista). */
  anteriores: Set<string>;
  [campo: string]: unknown;
}

// ---------------- Treino do dia ----------------
export interface ForcaDoDia {
  letra: string;
  nome: string;
  cor: string;
  /** Índice da sessão em plano.sessoes. */
  sessao: number;
  /** 1ª, 2ª… vez deste treino na semana do ciclo. */
  vez: number;
  /** 2ª vez no AB repetido = dia de volume. */
  volume: boolean;
}

export interface TreinoDoDia {
  data: DataISO;
  semana: number;
  dia: DiaSemana;
  forca: ForcaDoDia | null;
  /** Dia de condicionamento (rótulo C1, C2…). */
  cond: Rotulo | null;
  corrida: TreinoCorrida | null;
  mob: boolean;
  fase: string | null;
  faseForca: BlocoFaseForca | null;
  prog: LinhaProgressao | null;
  faseCorrida: string | null;
  deload: boolean;
  reavaliacao: boolean;
  descanso: boolean;
}

// ---------------- Carga ----------------
export interface UltimoRegistro {
  kg?: number | string;
  /** Repetições feitas, por exemplo "10, 9, 8". */
  reps?: string;
  rir?: number | string | null;
}

export interface SugestaoCarga {
  tipo: 'sobe' | 'mantem' | 'desce';
  kg?: number | null;
  texto: string;
}

// ---------------- Biblioteca ----------------
export interface Exercicio {
  id: string;
  /** Nome. */
  n: string;
  /** Padrão de movimento. */
  p: string;
  m: CodigoMusculo[];
  s: CodigoMusculo[];
  /** Equipamentos aceitos, separados por "|"; vazio = sem equipamento. */
  eq: string;
  /** Nível (1 a 3). */
  lv: number;
  /** Flags de segurança (axial, valsalva, impacto…). */
  f: string[];
  /** Dica. */
  d: string;
  /** Unidade: 'r' repetições, 's' segundos, 'm' metros, 'p' passos. */
  u: 'r' | 's' | 'm' | 'p';
  pr: number;
  reg: boolean;
}

// ---------------- Funções ----------------
export function gerar(anamnese: Anamnese): { plano: Plano; ctx: Contexto };
export function analisar(anamnese: Anamnese): Contexto;
export function treinoDoDia(plano: Plano, data: DataISO): TreinoDoDia | null;
/** Ápice: a técnica de intensidade vale neste dia? (semanas de progressão e pico; nunca na 1ª, no deload, na AA nem na potência) */
export function tecnicaNaSemana(dia: TreinoDoDia | null): boolean;
/** Ápice: o texto da cadência do item no dia, ou null quando não vale. */
export function cadenciaNoDia(item: Item, dia: TreinoDoDia | null): string | null;
/** Ápice: recalcula técnicas e cadência para este aluno e desfaz o biset de quem não pode (muda o plano). */
export function ajustarParaAluno(plano: Plano, ctx: Contexto): void;
/** Ápice: exercício trocado pelo instrutor; passa o par, a técnica e a cadência que continuam valendo. */
export function herdarExtras(novo: Item, antigo: Item, plano: Plano, ctx: Contexto): Item;
/** Ápice: desfaz os pares sem parceiro ao lado (ou todos) e devolve a pausa normal (muda os itens). */
export function soltarPares(itens: Item[], todos?: boolean): void;
export const TECNICAS: Record<'drop' | 'restpause', { texto: string; como: string }>;
export function sugestaoCarga(
  item: Pick<Item, 'reps'> & { nome?: string },
  ultimo: UltimoRegistro | null | undefined,
): SugestaoCarga | null;
export function permitido(exercicio: Exercicio, ctx: Contexto, relaxar?: boolean): boolean;
/** ids dos exercícios que podem substituir `exId` com segurança. */
export function substitutos(exId: string, ctx: Contexto, limite?: number): string[];
export function montarItem(
  exercicio: Exercicio,
  papel: Papel,
  ctx: Contexto,
  nSessoes: number,
  zona?: string | null,
): Item;
export function volumeSemanal(
  sessoes: Sessao[],
  pesos?: number[] | null,
): Partial<Record<CodigoMusculo, number>>;
export function planoCorrida(anamnese: Anamnese, ctx: Contexto): PlanoCorrida | null;
export function detalharCorrida(c: PlanoCorrida, semana: DiaModelo[]): void;
export function vdotDe(metros: number, minutos: number): number | null;
export function tempoPrevisto(vdot: number, metros: number): number;
export function lerTempo(texto: string): number | null;
export function fasesForca(ctx: Contexto): { blocos: BlocoFaseForca[]; semanas: CodigoFaseForca[] };
export function usarFasesForca(ctx: Contexto): boolean;
/** Ápice (macrociclo): a fase em que a próxima ficha começa, ou null se a anterior não usava fases. */
export function proximaFase(
  planoAnterior: unknown,
  anamnese?: { objetivo?: string } | null,
): ProximaFase | null;
export function estruturaRepetida(seq: string[], ctx: Contexto): unknown;
export function sessaoMobilidade(ctx: Contexto): Mobilidade;
export function segurancaDores(ctx: Contexto): SegurancaRegiao[];
export function feriados(ano: number): Record<DataISO, string>;
export function lerResumoAluno(texto: string, plano: Plano): unknown;
export function cargaEm(exercicio: Exercicio, regiao: RegiaoDor): number;
export function nomeExercicio(exercicio: Exercicio, ctx?: Contexto | null): string;
export function permitidosPorPadrao(ctx: Contexto, padroes: string[]): Record<string, string[]>;
export function rm1(carga: number, reps: number): number;
export function calcIdade(anamnese: Anamnese): number | null;
export function temEq(exercicio: Exercicio, equipamentos: Set<string>): boolean;

// ---------------- Dados ----------------
export const EX: Exercicio[];
export const EXI: Record<string, Exercicio>;
export const CARDIO: { id: string; n: string; eq: string; imp: number; [campo: string]: unknown }[];
export const LOCAIS: Record<string, { nome: string; base: string[]; opcoes: string[] }>;
export const EQ_NOMES: Record<string, string>;
export const MUSCULOS: Record<CodigoMusculo, string>;
export const PADROES: Record<string, string>;
export const OBJETIVOS: Record<Objetivo, string>;
export const GEST_ABSOLUTAS: [string, string][];
export const GEST_RELATIVAS: [string, string][];
export const PARQ: string[];
export const DOR_REGIOES: Record<RegiaoDor, string>;
export const NIVEL_NOME: Record<string, string>;
export const TEMPLATES: Record<string, { nome: string; slots: unknown[] }>;
export const DIAS_SEM: DiaSemana[];
export const FASES_FORCA: Record<string, FaseForca>;
export const DRA_ETAPAS: {
  n: number;
  nome: string;
  objetivo: string;
  criterio: string;
  [campo: string]: unknown;
}[];
export const CARGA: Partial<Record<RegiaoDor, Record<string, number>>>;
export const SEV: Record<1 | 2 | 3, { nome: string; max: number; orient: string }>;

declare const PTP: {
  gerar: typeof gerar;
  analisar: typeof analisar;
  treinoDoDia: typeof treinoDoDia;
  tecnicaNaSemana: typeof tecnicaNaSemana;
  cadenciaNoDia: typeof cadenciaNoDia;
  ajustarParaAluno: typeof ajustarParaAluno;
  herdarExtras: typeof herdarExtras;
  soltarPares: typeof soltarPares;
  TECNICAS: typeof TECNICAS;
  sugestaoCarga: typeof sugestaoCarga;
  [nome: string]: unknown;
};
export default PTP;
