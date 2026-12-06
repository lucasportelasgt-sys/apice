// Gera os ícones dos apps (PNG) a partir do logo Ápice, desenhado em SVG.
// Fundo grafite em toda a área (o celular arredonda os cantos sozinho), o "A" sem traço
// em degradê e o acento amarelo. Usa o Chromium do Playwright, que já vem nos testes.
//
// Uso: node scripts/gerar-icones.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** `escala` < 1 deixa margem em volta do desenho (ícone "maskable" do Android). */
const svg = (escala) => {
  const m = (56 * (1 - escala)) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56" width="100%" height="100%">
  <defs><linearGradient id="g" x1="0" y1="1" x2="1" y2="0">
    <stop offset="0" stop-color="#E8432E"/><stop offset="1" stop-color="#FF8A1E"/></linearGradient></defs>
  <rect width="56" height="56" fill="#1C1C22"/>
  <g transform="translate(${m} ${m}) scale(${escala})">
    <path d="M14 42 L28 20 L42 42" fill="none" stroke="url(#g)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M32 14 L39 9" stroke="#FFC23A" stroke-width="5" stroke-linecap="round"/>
  </g></svg>`;
};

const icones = [
  ['icone-192.png', 192, 1],
  ['icone-512.png', 512, 1],
  ['icone-maskable-512.png', 512, 0.78],
  ['apple-touch-icon.png', 180, 0.95],
  ['favicon-32.png', 32, 1.15],
];

const navegador = await chromium.launch();
const pagina = await navegador.newPage();
for (const [nome, lado, escala] of icones) {
  await pagina.setViewportSize({ width: lado, height: lado });
  await pagina.setContent(
    `<body style="margin:0;width:${lado}px;height:${lado}px">${svg(escala)}</body>`,
  );
  const png = await pagina.screenshot({ clip: { x: 0, y: 0, width: lado, height: lado } });
  for (const app of ['instrutor', 'aluno']) {
    const pasta = path.join(raiz, 'apps', app, 'public', 'icones');
    fs.mkdirSync(pasta, { recursive: true });
    fs.writeFileSync(path.join(pasta, nome), png);
  }
}
await navegador.close();
console.log('Ícones gerados em apps/instrutor/public/icones e apps/aluno/public/icones.');
