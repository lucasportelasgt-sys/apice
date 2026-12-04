// Gera os ícones PROVISÓRIOS dos apps (PNG), sem programas externos.
// Desenho: um pico de montanha ("ápice") sobre o azul-noite da marca.
// Quando houver o logo oficial, substitua os arquivos em apps/*/public/icones/.
//
// Uso: node scripts/gerar-icones.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FUNDO = [0x12, 0x1a, 0x2f];
const PICO = [0x8a, 0xae, 0xff];
const NEVE = [0xee, 0xf2, 0xfa];

// ---- PNG mínimo ----
const tabelaCrc = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = tabelaCrc[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function bloco(tipo, dados) {
  const t = Buffer.from(tipo, 'ascii');
  const tam = Buffer.alloc(4);
  tam.writeUInt32BE(dados.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, dados])));
  return Buffer.concat([tam, t, dados, crc]);
}
function png(lado, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(lado, 0);
  ihdr.writeUInt32BE(lado, 4);
  ihdr[8] = 8; // bits
  ihdr[9] = 2; // RGB
  const linhas = Buffer.alloc(lado * (lado * 3 + 1));
  for (let y = 0; y < lado; y++) {
    linhas[y * (lado * 3 + 1)] = 0;
    rgb.copy(linhas, y * (lado * 3 + 1) + 1, y * lado * 3, (y + 1) * lado * 3);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr),
    bloco('IDAT', zlib.deflateSync(linhas, { level: 9 })),
    bloco('IEND', Buffer.alloc(0)),
  ]);
}

// ---- Desenho ----
const dentro = (px, py, [a, b, c]) => {
  const s = (p1, p2, p3) => (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]);
  const d1 = s([px, py], a, b),
    d2 = s([px, py], b, c),
    d3 = s([px, py], c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};

function desenhar(lado, escala) {
  // Coordenadas de 0 a 1; `escala` < 1 deixa margem (ícone "maskable").
  const m = (1 - escala) / 2;
  const P = (x, y) => [m + x * escala, m + y * escala];
  const pico = [P(0.5, 0.16), P(0.9, 0.82), P(0.1, 0.82)];
  const neve = [P(0.5, 0.16), P(0.6, 0.34), P(0.4, 0.34)];
  const rgb = Buffer.alloc(lado * lado * 3);
  const AA = 4; // suavização
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      let r = 0,
        g = 0,
        b = 0;
      for (let sy = 0; sy < AA; sy++) {
        for (let sx = 0; sx < AA; sx++) {
          const px = (x + (sx + 0.5) / AA) / lado,
            py = (y + (sy + 0.5) / AA) / lado;
          const cor = dentro(px, py, neve) ? NEVE : dentro(px, py, pico) ? PICO : FUNDO;
          r += cor[0];
          g += cor[1];
          b += cor[2];
        }
      }
      const i = (y * lado + x) * 3;
      rgb[i] = r / (AA * AA);
      rgb[i + 1] = g / (AA * AA);
      rgb[i + 2] = b / (AA * AA);
    }
  }
  return png(lado, rgb);
}

const icones = [
  ['icone-192.png', 192, 0.84],
  ['icone-512.png', 512, 0.84],
  ['icone-maskable-512.png', 512, 0.62],
  ['apple-touch-icon.png', 180, 0.8],
  ['favicon-32.png', 32, 1],
];
for (const app of ['instrutor', 'aluno']) {
  const pasta = path.join(raiz, 'apps', app, 'public', 'icones');
  fs.mkdirSync(pasta, { recursive: true });
  for (const [nome, lado, escala] of icones)
    fs.writeFileSync(path.join(pasta, nome), desenhar(lado, escala));
}
console.log(
  'Ícones provisórios gerados em apps/instrutor/public/icones e apps/aluno/public/icones.',
);
