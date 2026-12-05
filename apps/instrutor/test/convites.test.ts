import { describe, expect, it } from 'vitest';
import type { Convite } from '@apice/core';
import { linkConvite, situacaoConvite, textoConvite } from '../src/dados/convites';

const base: Convite = {
  token: 'abc',
  instrutor_id: 'i',
  aluno_id: 'a',
  email: null,
  criado_em: '2026-12-01T10:00:00Z',
  expira_em: '2026-12-08T10:00:00Z',
  usado_em: null,
  usado_por: null,
};

describe('convite do aluno', () => {
  it('link aponta para o Ápice Aluno ao lado do instrutor', () => {
    expect(
      linkConvite('abc', 'https://lucasportelasgt-sys.github.io/apice/instrutor/#/alunos/1'),
    ).toBe('https://lucasportelasgt-sys.github.io/apice/aluno/#/convite/abc');
    expect(linkConvite('xyz', 'http://localhost:4173/instrutor/index.html?x=1')).toBe(
      'http://localhost:4173/aluno/#/convite/xyz',
    );
  });

  it('situação: enviado, expirado ou aceito', () => {
    const agora = new Date('2026-12-05T00:00:00Z');
    expect(situacaoConvite(base, agora)).toBe('enviado');
    expect(situacaoConvite(base, new Date('2026-12-09T00:00:00Z'))).toBe('expirado');
    expect(situacaoConvite({ ...base, usado_em: '2026-12-02T00:00:00Z' }, agora)).toBe('aceito');
  });

  it('texto do WhatsApp com o link e a validade', () => {
    const t = textoConvite({
      aluno: 'Bruna Fictícia',
      marca: 'Paulo Treinos',
      link: 'https://x/aluno/#/convite/abc',
      expira: '2026-12-08T10:00:00Z',
    });
    expect(t).toMatch(/^Olá, Bruna!/);
    expect(t).toContain('https://x/aluno/#/convite/abc');
    expect(t).toContain('08/12/2026');
  });
});
