/**
 * Anamnese: os mesmos campos do app atual (referencia/app-atual/app.js, formVazio).
 * É esse objeto que vai para o motor (`gerar`), para `anamneses.dados` e para `fichas.anamnese`.
 * Usado pelo app do instrutor e pelo app do aluno.
 */
import { rm1, type Anamnese } from '@apice/motor';
import { hojeISO } from './formato';

/** Formulário da anamnese. Tudo opcional para aceitar o que já está gravado. */
export type FormAnamnese = Anamnese & {
  idade?: number | string;
  telefone?: string;
  profissao?: string;
  cintura?: number | string;
  liberacaoMedica?: boolean;
  queda12m?: boolean;
  obsSaude?: string;
  medicacoes?: string;
  cirurgias?: string;
  sono?: number | string;
  estresse?: string;
  gosta?: string;
  evitar?: string;
  /** Prova, evento ou prazo do objetivo (texto livre). */
  prazo?: string;
  /** Dias da semana em que a pessoa pode treinar: 'Seg', 'Ter'… */
  diasPreferidos?: string[];
  horario?: string;
  tempoCorrida?: string;
  /**
   * Fase do macrociclo em que a ficha nova começa: 'auto' continua a ficha anterior,
   * 'inicio' recomeça da adaptação anatômica; as outras escolhem a fase.
   */
  macroFase?: 'auto' | 'inicio' | 'hip' | 'fm' | 'pot' | 'man';
};

/** Anamnese em branco, igual a `formVazio()` do app atual. */
export function formVazio(hoje: string = hojeISO()): FormAnamnese {
  return {
    nome: '',
    nascimento: '',
    idade: '',
    sexo: '' as 'M',
    telefone: '',
    profissao: '',
    peso: '',
    altura: '',
    cintura: '',
    fcRep: '',
    paS: '',
    paD: '',
    condicoes: {},
    betabloqueador: false,
    insulina: false,
    medicacoes: '',
    parq: [false, false, false, false, false, false, false],
    liberacaoMedica: false,
    queda12m: false,
    obsSaude: '',
    estado: 'nenhum',
    gestSemanas: '',
    gestTreinava: 'nao',
    gestLiberada: false,
    gestAbs: [],
    gestRel: [],
    ppSemanas: '',
    ppTipo: 'vaginal',
    ppRevisao: false,
    ppSintomas: [],
    ppDiastase: 'nao',
    ppLinhaAlba: '',
    ppDiastaseEtapa: 'auto',
    ppAmamenta: false,
    dores: {},
    cirurgias: '',
    experiencia: 'nunca',
    parado: 'treinando',
    atividade: 'nao',
    sono: '',
    estresse: 'medio',
    gosta: '',
    evitar: '',
    objetivo: 'saude',
    metodo: 'auto',
    tecnicas: 'auto',
    cadencia: 'auto',
    dias: 3,
    duracao: 60,
    local: 'academia',
    equip: [],
    semanas: 8,
    inicio: hoje,
    hiit: 'auto',
    modalidade: 'musculacao',
    estrutura: 'auto',
    periodizacao: 'auto',
    macroFase: 'auto',
    mobilidade: false,
    corridaDias: 3,
    corridaKm: '',
    provaDist: '',
    provaTempo: '',
    provaAlvo: '',
    provaData: '',
    testes: {},
    rm: {},
  };
}

/** Exemplos do app atual (`EXEMPLOS`), úteis para testar e demonstrar. */
export const EXEMPLOS_ANAMNESE: { id: string; titulo: string; a: Partial<FormAnamnese> }[] = [
  {
    id: 'ex1',
    titulo: 'Hipertrofia, 4 dias, academia',
    a: {
      nome: 'Rafael (exemplo)',
      idade: 28,
      sexo: 'M',
      peso: 78,
      altura: 178,
      cintura: 84,
      fcRep: 62,
      paS: 122,
      paD: 78,
      experiencia: '6a24',
      objetivo: 'hipertrofia',
      dias: 4,
      duracao: 60,
      local: 'academia',
      semanas: 8,
      rm: { agachamento: { carga: 80, reps: 6 }, supino: { carga: 70, reps: 5 } },
      testes: { flexoes: 32, prancha: 95 },
    },
  },
  {
    id: 'ex2',
    titulo: 'Gestante de 24 semanas, já treinava',
    a: {
      nome: 'Ana (exemplo)',
      idade: 31,
      sexo: 'F',
      estado: 'gestante',
      gestSemanas: 24,
      gestTreinava: 'sim',
      gestLiberada: true,
      peso: 68,
      altura: 165,
      experiencia: '6a24',
      objetivo: 'saude',
      dias: 4,
      duracao: 45,
      local: 'academia',
      semanas: 6,
    },
  },
  {
    id: 'ex3',
    titulo: 'Idoso com risco de queda e hipertensão',
    a: {
      nome: 'Sr. José (exemplo)',
      idade: 72,
      sexo: 'M',
      peso: 74,
      altura: 168,
      paS: 136,
      paD: 82,
      condicoes: { hipertensao: true, osteoporose: true },
      parq: [true, false, false, false, true, false, false],
      liberacaoMedica: true,
      queda12m: true,
      testes: { tug: 13.5, sts30: 9, preensao: 24 },
      experiencia: 'nunca',
      objetivo: 'autonomia',
      dias: 3,
      duracao: 50,
      local: 'academia',
      semanas: 12,
    },
  },
  {
    id: 'ex4',
    titulo: 'Obesidade, diabetes e dor no joelho',
    a: {
      nome: 'Marcos (exemplo)',
      idade: 46,
      sexo: 'M',
      peso: 118,
      altura: 175,
      cintura: 118,
      fcRep: 80,
      paS: 148,
      paD: 94,
      condicoes: { hipertensao: true, diabetes2: true },
      parq: [true, false, false, true, true, false, false],
      dores: { joelho: { on: true, int: 4 } },
      experiencia: 'nunca',
      objetivo: 'emagrecimento',
      dias: 5,
      duracao: 60,
      local: 'academia',
      semanas: 8,
    },
  },
  {
    id: 'ex5',
    titulo: 'Pós-parto de 8 semanas com diástase, em casa',
    a: {
      nome: 'Carla (exemplo)',
      idade: 33,
      sexo: 'F',
      estado: 'posparto',
      ppSemanas: 8,
      ppTipo: 'cesarea',
      ppRevisao: true,
      ppDiastase: 'sim',
      ppLinhaAlba: 'macia',
      testes: { dra_acima: 3, dra_umbigo: 3, dra_abaixo: 2 },
      ppAmamenta: true,
      peso: 70,
      altura: 163,
      experiencia: 'menos6',
      objetivo: 'emagrecimento',
      dias: 3,
      duracao: 45,
      local: 'casa',
      equip: ['elastico', 'halter'],
      semanas: 8,
    },
  },
];

/** Igual a `formDeExemplo()` do app atual. */
export function formDeExemplo(id: string, hoje: string = hojeISO()): FormAnamnese {
  const ex = EXEMPLOS_ANAMNESE.find((e) => e.id === id);
  if (!ex) throw new Error(`Exemplo ${id} não existe.`);
  const f = { ...formVazio(hoje), ...structuredClone(ex.a) };
  f.inicio = hoje;
  f.parq = f.parq || [false, false, false, false, false, false, false];
  return f;
}

/** Igual a `num()` do app atual: aceita vírgula; devolve null se não for número. */
export function num(v: unknown): number | null {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/**
 * Pressão arterial digitada em cmHg ("11 por 7", como se fala no Brasil) vira mmHg (110/70).
 * Só converte valores pequenos demais para mmHg (3 a 30). Devolve o valor e se converteu.
 */
export function pressaoEmMmHg(v: unknown): { valor: unknown; convertido: boolean } {
  const n = num(v);
  if (n != null && n >= 3 && n <= 30) return { valor: Math.round(n * 10), convertido: true };
  return { valor: v, convertido: false };
}

/**
 * Prepara a anamnese do formulário para gravar: converte a pressão em cmHg.
 * Devolve uma cópia e o aviso para mostrar na tela ("entendi 110/70 mmHg").
 */
export function normalizarAnamnese(f: FormAnamnese): { form: FormAnamnese; aviso: string | null } {
  const s = pressaoEmMmHg(f.paS);
  const d = pressaoEmMmHg(f.paD);
  if (!s.convertido && !d.convertido) return { form: f, aviso: null };
  const form = { ...f, paS: s.valor as number, paD: d.valor as number };
  return {
    form,
    aviso: `Pressão em cmHg convertida: entendi ${form.paS || '?'}/${form.paD || '?'} mmHg.`,
  };
}

/** Avaliação física tirada da anamnese (igual a `avaliacaoDoForm()`), no formato da tabela. */
export interface AvaliacaoDoForm {
  data: string;
  peso: number | null;
  cintura: number | null;
  pa_s: number | null;
  pa_d: number | null;
  fc_rep: number | null;
  testes: Record<string, number>;
  rm: Record<string, number>;
}

export function avaliacaoDoForm(f: FormAnamnese, hoje: string = hojeISO()): AvaliacaoDoForm | null {
  const av: AvaliacaoDoForm = {
    data: f.inicio || hoje,
    peso: num(f.peso),
    cintura: num(f.cintura),
    pa_s: num(pressaoEmMmHg(f.paS).valor),
    pa_d: num(pressaoEmMmHg(f.paD).valor),
    fc_rep: num(f.fcRep),
    testes: {},
    rm: {},
  };
  for (const [k, v] of Object.entries(f.testes || {})) {
    const n = num(v);
    if (n != null) av.testes[k] = n;
  }
  for (const [k, r] of Object.entries(f.rm || {})) {
    const x = r as { carga?: unknown; reps?: unknown } | null;
    const e = rm1(x?.carga as number, x?.reps as number);
    if (e) av.rm[k] = e;
  }
  const tem =
    av.peso || av.cintura || av.pa_s || Object.keys(av.testes).length || Object.keys(av.rm).length;
  return tem ? av : null;
}
