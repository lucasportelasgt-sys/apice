// Tira fotos das telas no tamanho de celular (para conferir o visual).
// Uso: node scripts/servir-site.mjs & node e2e/fotos.mjs <pasta-destino>
import { chromium } from '@playwright/test';
import path from 'node:path';

const destino = process.argv[2] || 'test-results';
const navegador = await chromium.launch();
for (const tema of ['light', 'dark']) {
  const pagina = await navegador.newPage({
    viewport: { width: 390, height: 844 },
    colorScheme: tema,
  });
  for (const app of ['instrutor', 'aluno']) {
    await pagina.goto(`http://localhost:4321/${app}/`);
    await pagina.getByRole('heading', { name: 'Entrar' }).waitFor();
    await pagina.screenshot({ path: path.join(destino, `${app}-${tema}.png`) });
  }
  await pagina.close();
}
await navegador.close();
console.log('Fotos em', destino);
