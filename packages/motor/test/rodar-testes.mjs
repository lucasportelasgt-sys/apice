// Roda os 4 testes originais do motor (test_*.cjs), um de cada vez.
// Mostra só o resumo de cada um; com --detalhes, mostra tudo o que eles imprimem.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pasta = path.dirname(fileURLToPath(import.meta.url));
const detalhes = process.argv.includes('--detalhes');
const testes = ['test_engine.cjs', 'test_dra.cjs', 'test_corrida.cjs', 'test_dores.cjs'];
let falhou = false;

for (const t of testes) {
  const r = spawnSync(process.execPath, [path.join(pasta, t)], { encoding: 'utf8' });
  const saida = (r.stdout || '') + (r.stderr || '');
  const linhas = saida.trim().split('\n');
  const ok = r.status === 0;
  if (!ok) falhou = true;
  console.log(`${ok ? '✔' : '✘'} ${t}  ${ok ? '' : `(saiu com código ${r.status})`}`);
  if (detalhes || !ok) console.log(saida);
  else {
    const resumo = linhas.filter((l) => /verificações ok|^FALHA:/.test(l));
    console.log('   ' + (resumo.length ? resumo.join('\n   ') : `${linhas.length} linhas de saída, sem erro`));
  }
}
process.exit(falhou ? 1 : 0);
