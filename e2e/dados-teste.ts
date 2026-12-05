/**
 * Dados FICTÍCIOS para os testes de tela. Nunca coloque dados reais de alunos aqui.
 */
import { gerar } from '@apice/motor';
import { formDeExemplo } from '../packages/core/src/anamnese';
import type { BancoFalso, FuncaoRpc } from './supabase-falso';

export const INSTRUTOR = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'instrutor@teste.invalid',
};

export function bancoDoInstrutor(): BancoFalso {
  return {
    instrutores: [
      {
        id: INSTRUTOR.id,
        nome: 'Paulo Teste',
        nome_marca: 'Paulo Treinos',
        whatsapp: '11999990000',
        cref: null,
        logo_url: null,
        criado_em: '2026-01-01T00:00:00Z',
      },
    ],
    alunos: [
      aluno('a1', 'Bruna Fictícia', 'F'),
      aluno('a2', 'Carlos Fictício', 'M'),
      aluno('a3', 'Dora Exemplo', 'F', { status: 'pausado' }),
    ],
    fichas: [fichaAtiva(ID_A1)],
    registros: [],
    avaliacoes: [
      avaliacao('av1', '2026-09-01', 70, 82, { flexoes: 12, prancha: 40 }),
      avaliacao('av2', '2026-11-01', 68.5, 79, { flexoes: 16, prancha: 55 }),
    ],
    anamneses: [],
    pagamentos: [],
    alertas: [],
    comentarios: [],
    convites: [],
    consentimentos: [],
    modelos: [],
    videos_exercicios: [],
  };
}

export const RPCS_INSTRUTOR: Record<string, FuncaoRpc> = {
  meu_perfil: () => 'instrutor',
};

function aluno(n: string, nome: string, sexo: 'M' | 'F', extra: Record<string, unknown> = {}) {
  return {
    id: `00000000-0000-4000-8000-0000000000${n}`,
    instrutor_id: INSTRUTOR.id,
    user_id: null,
    nome,
    nascimento: '1990-05-10',
    sexo,
    telefone: '11988887777',
    email: null,
    status: 'ativo',
    perfis: [],
    financeiro: {},
    extras: {},
    criado_em: '2026-01-01T00:00:00Z',
    ...extra,
  };
}

export const ID_A1 = '00000000-0000-4000-8000-0000000000a1';
export const ID_FICHA_A1 = '00000000-0000-4000-8000-0000000000f1';

/** Ficha gerada pelo motor de verdade, com a anamnese de exemplo 1 do app atual. */
function fichaAtiva(alunoId: string) {
  const anamnese = {
    ...formDeExemplo('ex1', '2026-11-30'),
    nome: 'Bruna Fictícia',
    sexo: 'F' as const,
  };
  const { plano } = gerar(anamnese);
  return {
    id: ID_FICHA_A1,
    aluno_id: alunoId,
    instrutor_id: INSTRUTOR.id,
    criada_em: '2026-11-30T10:00:00Z',
    inicio: plano.inicio,
    semanas: plano.semanas,
    ativa: true,
    anamnese,
    plano,
    extras: {},
    atualizado_em: '2026-11-30T10:00:00Z',
  };
}

function avaliacao(
  id: string,
  data: string,
  peso: number,
  cintura: number,
  testes: Record<string, number>,
) {
  return {
    id,
    aluno_id: ID_A1,
    data,
    peso,
    cintura,
    pa_s: 120,
    pa_d: 80,
    fc_rep: 60,
    testes,
    rm: {},
    criado_em: data,
  };
}
