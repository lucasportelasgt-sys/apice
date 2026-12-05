/**
 * Dados FICTÍCIOS para os testes de tela. Nunca coloque dados reais de alunos aqui.
 */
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
    fichas: [],
    registros: [],
    avaliacoes: [],
    anamneses: [],
    pagamentos: [],
    alertas: [],
    comentarios: [],
    convites: [],
    modelos: [],
    videos_exercicios: [],
  };
}

export const RPCS_INSTRUTOR: Record<string, FuncaoRpc> = {
  meu_perfil: () => 'instrutor',
};

function aluno(n: string, nome: string, sexo: 'M' | 'F', extra: Record<string, unknown> = {}) {
  return {
    id: `00000000-0000-4000-8000-0000000000${n.replace('a', 'a0')}`,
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
