import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { blocosDoTermo } from '../src/termo';

describe('blocosDoTermo', () => {
  it('separa títulos, parágrafos e listas', () => {
    expect(
      blocosDoTermo('## Título\n\nUm parágrafo\nem duas linhas.\n\n- item 1\n- item 2\r\n\r\nFim.'),
    ).toEqual([
      { tipo: 'titulo', texto: 'Título' },
      { tipo: 'paragrafo', texto: 'Um parágrafo em duas linhas.' },
      { tipo: 'lista', itens: ['item 1', 'item 2'] },
      { tipo: 'paragrafo', texto: 'Fim.' },
    ]);
  });

  it('lê o termo v0.1 inteiro, com as seções da LGPD', () => {
    const texto = fs.readFileSync(path.resolve(__dirname, '../../../docs/termo-v0.1.md'), 'utf8');
    const blocos = blocosDoTermo(texto);
    const titulos = blocos.filter((b) => b.tipo === 'titulo').map((b) => b.texto);
    expect(titulos).toEqual([
      'Termo de consentimento: uso dos seus dados no Ápice',
      'Quem cuida dos seus dados',
      'Quais dados guardamos',
      'Para que usamos',
      'Quem pode ver',
      'Por quanto tempo',
      'Os seus direitos',
      'Importante',
      'Consentimento',
    ]);
    expect(blocos.some((b) => b.tipo === 'paragrafo' && b.texto.includes('#'))).toBe(false);
  });
});
