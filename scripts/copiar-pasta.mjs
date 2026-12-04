// Copia uma pasta inteira (usado no "build" do timer, que não precisa compilar nada).
// Uso: node copiar-pasta.mjs <origem> <destino>
import fs from 'node:fs';

const [origem, destino] = process.argv.slice(2);
if (!origem || !destino) {
  console.error('Uso: node copiar-pasta.mjs <origem> <destino>');
  process.exit(1);
}
fs.rmSync(destino, { recursive: true, force: true });
fs.cpSync(origem, destino, { recursive: true });
console.log(`Copiado: ${origem} -> ${destino}`);
