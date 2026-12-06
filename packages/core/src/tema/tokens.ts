/**
 * Tokens visuais da marca Ápice: a fonte única de cores, fontes, espaços e raios.
 *
 * Cores do logo oficial (dezembro de 2026): grafite #1C1C22, degradê do vermelho #E8432E
 * ao laranja #FF8A1E e o detalhe amarelo #FFC23A. No modo claro o laranja do botão é mais
 * escuro (#C2410C) para o texto branco ter contraste suficiente (WCAG AA).
 *
 * O arquivo tema.css é gerado daqui (não edite o CSS à mão): `npm run tema -w packages/core`.
 */

export interface CoresTema {
  fundo: string;
  superficie: string;
  superficieAlta: string;
  texto: string;
  textoSuave: string;
  borda: string;
  primaria: string;
  sobrePrimaria: string;
  perigo: string;
  sucesso: string;
  aviso: string;
  foco: string;
}

export const cores: { claro: CoresTema; escuro: CoresTema } = {
  claro: {
    fundo: '#F6F5F2',
    superficie: '#FFFFFF',
    superficieAlta: '#ECEAE4',
    texto: '#1C1C22',
    textoSuave: '#55555E',
    borda: '#D6D3CB',
    primaria: '#C2410C',
    sobrePrimaria: '#FFFFFF',
    perigo: '#B3192C',
    sucesso: '#1A7341',
    aviso: '#875800',
    foco: '#C2410C',
  },
  escuro: {
    fundo: '#141418',
    superficie: '#1F1F26',
    superficieAlta: '#2A2A33',
    texto: '#F2F2F4',
    textoSuave: '#A6A6B0',
    borda: '#3A3A45',
    primaria: '#FF8A1E',
    sobrePrimaria: '#1C1C22',
    perigo: '#FF8C96',
    sucesso: '#6FD39B',
    aviso: '#FFC23A',
    foco: '#FFC23A',
  },
};

/** Cores do logo (degradê e detalhe), iguais nos dois temas. */
export const coresMarca = {
  grafite: '#1C1C22',
  vermelho: '#E8432E',
  laranja: '#FF8A1E',
  amarelo: '#FFC23A',
} as const;

/** Cores de cada tipo de treino (iguais ao app atual). */
export const coresTreino = {
  A: '#D7263D',
  B: '#1B5FD1',
  C: '#E0A100',
  corrida: '#0E9AA7',
  mobilidade: '#5B6683',
} as const;

export const fontes = {
  texto: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  numeros: 'ui-monospace, "SF Mono", "Roboto Mono", Menlo, Consolas, monospace',
} as const;

/** Tamanhos de letra em px. `campo` é 16 para o iPhone não dar zoom ao tocar no campo. */
export const tamanhos = {
  pequeno: 14,
  base: 16,
  campo: 16,
  titulo: 22,
  grande: 28,
  enorme: 40,
} as const;

/** Espaços em px. */
export const espacos = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;

/** Raios dos cantos em px. */
export const raios = { s: 8, m: 12, l: 20, pilula: 999 } as const;

/** Área mínima de toque (acessibilidade): 44 px. */
export const TOQUE_MINIMO = 44;

const kebab = (s: string) => s.replace(/[A-Z]/g, (l) => '-' + l.toLowerCase());

function variaveisDeCores(c: CoresTema, recuo: string): string {
  return Object.entries(c)
    .map(([k, v]) => `${recuo}--cor-${kebab(k)}: ${v};`)
    .join('\n');
}

/** Gera o tema.css. */
export function gerarCss(): string {
  const fixas = [
    ...Object.entries(coresTreino).map(([k, v]) => `  --cor-treino-${k.toLowerCase()}: ${v};`),
    ...Object.entries(coresMarca).map(([k, v]) => `  --cor-marca-${k}: ${v};`),
    `  --degrade-marca: linear-gradient(90deg, ${coresMarca.vermelho}, ${coresMarca.laranja});`,
    `  --fonte-texto: ${fontes.texto};`,
    `  --fonte-numeros: ${fontes.numeros};`,
    ...Object.entries(tamanhos).map(([k, v]) => `  --tamanho-${k}: ${v}px;`),
    ...Object.entries(espacos).map(([k, v]) => `  --espaco-${k}: ${v}px;`),
    ...Object.entries(raios).map(([k, v]) => `  --raio-${k}: ${v}px;`),
    `  --toque-minimo: ${TOQUE_MINIMO}px;`,
  ].join('\n');

  return `/* GERADO de packages/core/src/tema/tokens.ts: não edite à mão.
   Para mudar, edite tokens.ts e rode: npm run tema -w packages/core */

:root {
${fixas}
${variaveisDeCores(cores.claro, '  ')}
  color-scheme: light;
}

/* Escuro: segue o celular, a menos que a pessoa escolha "claro" no app. */
@media (prefers-color-scheme: dark) {
  :root:not([data-tema='claro']) {
${variaveisDeCores(cores.escuro, '    ')}
    color-scheme: dark;
  }
}

:root[data-tema='escuro'] {
${variaveisDeCores(cores.escuro, '  ')}
  color-scheme: dark;
}

/* ---------- Base acessível ---------- */
*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
  background: var(--cor-fundo);
  color: var(--cor-texto);
  font-family: var(--fonte-texto);
  font-size: var(--tamanho-base);
  line-height: 1.5;
}

button,
input,
select,
textarea {
  font: inherit;
  color: inherit;
}

input,
select,
textarea {
  font-size: var(--tamanho-campo);
}

button,
[role='button'],
input[type='checkbox'],
input[type='radio'] {
  min-height: var(--toque-minimo);
  min-width: var(--toque-minimo);
}

:focus-visible {
  outline: 3px solid var(--cor-foco);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;
}
