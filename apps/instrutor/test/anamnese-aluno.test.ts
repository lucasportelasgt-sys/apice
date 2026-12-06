import { describe, expect, it } from 'vitest';
import type { Aluno, AnamneseRegistro } from '@apice/core';
import { formInicial, separarAnamneses, textoPedidoAnamnese } from '../src/dados/anamneses';
import { linkAppAluno } from '../src/dados/convites';

const aluno = {
  id: 'a',
  nome: 'Aluna Teste',
  telefone: '11999990000',
  nascimento: '1990-02-03',
  sexo: 'F',
} as Aluno;

function an(status: AnamneseRegistro['status'], dados = {}): AnamneseRegistro {
  return {
    id: status,
    aluno_id: 'a',
    preenchida_por: status === 'revisada' ? 'instrutor' : 'aluno',
    dados,
    parq: null,
    status,
    criada_em: '2026-12-01T00:00:00Z',
    atualizado_em: '2026-12-01T00:00:00Z',
    revisada_em: null,
  };
}

describe('anamnese pelo aluno', () => {
  it('separa o pedido em aberto da anamnese que o instrutor usa', () => {
    expect(separarAnamneses([an('rascunho'), an('revisada')])).toMatchObject({
      pedido: { id: 'rascunho' },
      atual: { id: 'revisada' },
    });
    expect(separarAnamneses([an('pendente'), an('revisada')])).toMatchObject({
      pedido: null,
      atual: { id: 'pendente' },
    });
    expect(separarAnamneses([])).toEqual({ pedido: null, atual: null });
  });

  it('o pedido vai preenchido com a última anamnese ou com o cadastro', () => {
    const doCadastro = formInicial(aluno, null);
    expect(doCadastro).toMatchObject({ nome: 'Aluna Teste', sexo: 'F', nascimento: '1990-02-03' });
    expect(doCadastro.parq).toBeDefined();
    expect(formInicial(aluno, an('revisada', { peso: 61, objetivo: 'saude' }))).toMatchObject({
      peso: 61,
      objetivo: 'saude',
    });
  });

  it('mensagem do WhatsApp leva o link da tela da anamnese no app do aluno', () => {
    const link = linkAppAluno(
      '/anamnese',
      'https://lucasportelasgt-sys.github.io/apice/instrutor/#/alunos/1',
    );
    expect(link).toBe('https://lucasportelasgt-sys.github.io/apice/aluno/#/anamnese');
    const t = textoPedidoAnamnese({ aluno: 'Aluna Teste', link });
    expect(t).toContain('Olá, Aluna!');
    expect(t).toContain(link);
  });
});
