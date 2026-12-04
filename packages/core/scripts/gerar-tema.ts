// Gera src/tema/tema.css a partir de src/tema/tokens.ts.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gerarCss } from '../src/tema/tokens';

const destino = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/tema/tema.css');
fs.writeFileSync(destino, gerarCss());
console.log('Tema gerado:', destino);
