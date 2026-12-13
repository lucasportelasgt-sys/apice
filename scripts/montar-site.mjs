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
    a.discreto { background: none; color: #A9C4FF; font-weight: 400; text-decoration: underline; }
  </style>
</head>
<body>
  <main>
    <h1>▲ Ápice</h1>
    <p>Treino personalizado de musculação e corrida.</p>
    <a href="./aluno/">Sou aluno</a>
    <a href="./instrutor/">Sou instrutor</a>
    <a href="./timer/">Timer</a>
    <p><a class="discreto" href="./privacidade/">Política de privacidade</a></p>
  </main>
</body>
</html>
`,
);
// Páginas de texto: Política de privacidade (o Google pede o link dela para liberar o
// "Entrar com Google") e Termos de uso. A fonte fica em docs/legal/.
for (const [pasta, arquivo] of [
  ['privacidade', 'politica-de-privacidade.md'],
  ['termos', 'termos-de-uso.md'],
]) {
  fs.mkdirSync(path.join(site, pasta), { recursive: true });
  fs.writeFileSync(
    path.join(site, pasta, 'index.html'),
    paginaDeTexto(fs.readFileSync(path.join(raiz, 'docs', 'legal', arquivo), 'utf8')),
  );
}

/** Converte o Markdown simples da política (títulos ##, listas com -, negrito e links) em HTML. */
export function paginaDeTexto(md) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const linha = (s) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\[(.+?)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
  const html = [];
  let titulo = 'Ápice';
  let lista = false;
  // O que vem depois deste marcador (notas para o advogado) não vai para o site.
  const publico = md.split('<!-- fim da página pública -->')[0];
  for (const bruta of publico.split(/\r?\n/)) {
    const l = bruta.trim();
    if (lista && !l.startsWith('- ')) {
      html.push('</ul>');
      lista = false;
    }
    if (!l) continue;
    if (l.startsWith('## ')) {
      if (!html.length) {
        titulo = l.slice(3);
        html.push(`<h1>${linha(titulo)}</h1>`);
      } else html.push(`<h2>${linha(l.slice(3))}</h2>`);
    } else if (l.startsWith('- ') || /^\d+\. /.test(l)) {
      if (!lista) html.push('<ul>');
      lista = true;
      html.push(`<li>${linha(l.replace(/^(- |\d+\. )/, ''))}</li>`);
    } else html.push(`<p>${linha(l)}</p>`);
  }
  if (lista) html.push('</ul>');
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(titulo)}</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #121A2F; color: #EEF2FA; margin: 0; line-height: 1.55; }
    main { max-width: 680px; margin: 0 auto; padding: 24px 16px 48px; }
    h1 { font-size: 28px; } h2 { font-size: 20px; margin-top: 28px; } p, li { color: #D5DCEA; }
    a { color: #A9C4FF; } a:focus-visible { outline: 3px solid #A9C4FF; outline-offset: 2px; }
  </style>
</head>
<body>
  <main>
    ${html.join('\n    ')}
    <p><a href="../">Voltar ao Ápice</a></p>
  </main>
</body>
</html>
`;
}

// Sem isto o GitHub Pages ignora pastas que começam com "_".
fs.writeFileSync(path.join(site, '.nojekyll'), '');
console.log('Site montado em site/: instrutor, aluno, timer.');
