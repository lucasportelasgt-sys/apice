/**
 * Termo de consentimento (LGPD). O texto fica na tabela `termos` (veja docs/termo-v0.1.md)
 * num formato simples: "## " é título, "- " é item de lista e linha em branco separa parágrafos.
 */

export type BlocoTermo =
  | { tipo: 'titulo'; texto: string }
  | { tipo: 'paragrafo'; texto: string }
  | { tipo: 'lista'; itens: string[] };

/** Quebra o texto do termo em títulos, parágrafos e listas, para mostrar na tela. */
export function blocosDoTermo(texto: string): BlocoTermo[] {
  const blocos: BlocoTermo[] = [];
  for (const parte of texto.replace(/\r\n/g, '\n').split(/\n\s*\n/)) {
    const linhas = parte
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (!linhas.length) continue;
    if (linhas.every((l) => l.startsWith('- '))) {
      blocos.push({ tipo: 'lista', itens: linhas.map((l) => l.slice(2).trim()) });
    } else if (linhas.length === 1 && linhas[0].startsWith('#')) {
      blocos.push({ tipo: 'titulo', texto: linhas[0].replace(/^#+\s*/, '') });
    } else {
      blocos.push({ tipo: 'paragrafo', texto: linhas.join(' ') });
    }
  }
  return blocos;
}
