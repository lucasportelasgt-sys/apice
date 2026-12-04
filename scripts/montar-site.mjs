// Junta os 3 apps numa pasta só ("site/") para publicar no GitHub Pages:
//   site/instrutor/  site/aluno/  site/timer/  e uma página inicial simples.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(raiz, 'site');
fs.rmSync(site, { recursive: true, force: true });
fs.mkdirSync(site, { recursive: true });

for (const app of ['instrutor', 'aluno', 'timer']) {
  const dist = path.join(raiz, 'apps', app, 'dist');
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    console.error(`Falta apps/${app}/dist: rode "npm run build" antes.`);
    process.exit(1);
  }
  fs.cpSync(dist, path.join(site, app), { recursive: true });
}

// Página inicial provisória (a de apresentação vem na Fase 4).
fs.writeFileSync(
  path.join(site, 'index.html'),
  `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Ápice</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #121A2F; color: #EEF2FA; margin: 0;
           min-height: 100dvh; display: grid; place-items: center; }
    main { max-width: 420px; padding: 24px; text-align: center; }
    h1 { font-size: 40px; margin: 0 0 8px; } p { color: #AEB8CF; }
    a { display: block; margin: 12px 0; padding: 14px; border-radius: 12px; background: #8AAEFF;
        color: #0B1226; font-weight: 700; text-decoration: none; min-height: 44px; }
    a:focus-visible { outline: 3px solid #A9C4FF; outline-offset: 2px; }
  </style>
</head>
<body>
  <main>
    <h1>▲ Ápice</h1>
    <p>Treino personalizado de musculação e corrida.</p>
    <a href="./aluno/">Sou aluno</a>
    <a href="./instrutor/">Sou instrutor</a>
    <a href="./timer/">Timer</a>
  </main>
</body>
</html>
`,
);
// Sem isto o GitHub Pages ignora pastas que começam com "_".
fs.writeFileSync(path.join(site, '.nojekyll'), '');
console.log('Site montado em site/: instrutor, aluno, timer.');
