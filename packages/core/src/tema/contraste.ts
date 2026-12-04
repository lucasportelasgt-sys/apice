/** Contraste entre duas cores pela fórmula da WCAG 2.1 (1 a 21). Texto normal precisa de 4,5 ou mais. */
function luminancia(hex: string): number {
  const n = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contraste(cor1: string, cor2: string): number {
  const [a, b] = [luminancia(cor1), luminancia(cor2)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
