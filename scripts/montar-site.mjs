// Junta os 3 apps numa pasta só ("site/") para publicar no GitHub Pages:
//   site/instrutor/  site/aluno/  site/timer/, a página de apresentação, termos e privacidade.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FOTOS, paginaInicial } from './apresentacao/pagina.mjs';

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

// Página de apresentação (raiz do site), com as fotos das telas e o e-mail de contato.
const pastaApresentacao = path.join(raiz, 'scripts', 'apresentacao');
const contato = JSON.parse(fs.readFileSync(path.join(pastaApresentacao, 'contato.json'), 'utf8'));
fs.writeFileSync(path.join(site, 'index.html'), paginaInicial(contato));
fs.mkdirSync(path.join(site, 'apresentacao'));
for (const { arquivo } of FOTOS)
  fs.copyFileSync(path.join(pastaApresentacao, arquivo), path.join(site, 'apresentacao', arquivo));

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

// Como o app monta o treino: o efeito de cada campo da anamnese e as dúvidas dos alunos.
fs.mkdirSync(path.join(site, 'como-funciona'), { recursive: true });
fs.writeFileSync(
  path.join(site, 'como-funciona', 'index.html'),
  paginaDeTexto(fs.readFileSync(path.join(raiz, 'docs', 'como-funciona-o-treino.md'), 'utf8')),
);

// Base científica do app (versão pública e conferida).
fs.mkdirSync(path.join(site, 'base-cientifica'), { recursive: true });
fs.writeFileSync(
  path.join(site, 'base-cientifica', 'index.html'),
  paginaDeTexto(fs.readFileSync(path.join(raiz, 'docs', 'base-cientifica.md'), 'utf8')),
);

/**
 * Converte Markdown simples em HTML: títulos (#, ##, ###), listas (- e 1.), tabelas,
 * negrito, itálico e links.
 */
export function paginaDeTexto(md) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const linha = (s) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^\\*\w])\*([^*\s][^*]*?)\*/g, '$1<i>$2</i>')
      .replace(/\\\*/g, '*')
      .replace(/(^|[\s(])_([^_]+?)_(?=[\s.,;:)]|$)/g, '$1<i>$2</i>')
      .replace(/\[(.+?)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" rel="noopener">$1</a>');
  const celulas = (l) =>
    l
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((c) => c.trim());
  const html = [];
  let titulo = 'Ápice';
  let lista = false;
  let tabela = null;
  // O que vem depois deste marcador (notas para o advogado) não vai para o site.
  const publico = md.split('<!-- fim da página pública -->')[0];
  for (const bruta of publico.split(/\r?\n/)) {
    const l = bruta.trim();
    if (lista && !l.startsWith('- ') && !/^\d+\. /.test(l)) {
      html.push('</ul>');
      lista = false;
    }
    if (tabela && !l.startsWith('|')) {
      html.push('</tbody></table></div>');
      tabela = null;
    }
    if (!l) continue;
    if (l.startsWith('|')) {
      const cs = celulas(l);
      if (!tabela) {
        tabela = cs;
        html.push(
          `<div class="tabela"><table><thead><tr>${cs.map((c) => `<th>${linha(c)}</th>`).join('')}</tr></thead><tbody>`,
        );
      } else if (!cs.every((c) => /^:?-+:?$/.test(c))) {
        html.push(
          `<tr>${cs.map((c, i) => `<td data-coluna="${esc(tabela[i] ?? '')}">${linha(c)}</td>`).join('')}</tr>`,
        );
      }
    } else if (l.startsWith('# ') && !html.length) {
      titulo = l.slice(2);
      html.push(`<h1>${linha(titulo)}</h1>`);
    } else if (l.startsWith('### ')) {
      html.push(`<h3>${linha(l.slice(4))}</h3>`);
    } else if (l.startsWith('## ')) {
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
  if (tabela) html.push('</tbody></table></div>');
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(titulo)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; background: #121A2F; color: #EEF2FA; margin: 0; line-height: 1.55; }
    main { max-width: 680px; margin: 0 auto; padding: 24px 16px 48px; }
    h1 { font-size: 28px; } h2 { font-size: 20px; margin-top: 28px; } p, li { color: #D5DCEA; }
    h3 { font-size: 17px; margin-top: 20px; }
    a { color: #A9C4FF; } a:focus-visible { outline: 3px solid #A9C4FF; outline-offset: 2px; }
    a { overflow-wrap: anywhere; display: inline-flex; align-items: center; min-height: 44px; }
    .tabela { margin: 12px 0 20px; }
    table { border-collapse: collapse; width: 100%; font-size: 15px; }
    th, td { text-align: left; vertical-align: top; padding: 8px; border-bottom: 1px solid #2C3A5C; color: #D5DCEA; }
    th { color: #EEF2FA; }
    /* No celular, cada linha da tabela vira um cartão, sem rolagem para o lado. */
    @media (max-width: 700px) {
      thead { display: none; }
      table, tbody, tr, td { display: block; width: 100%; }
      tr { border: 1px solid #2C3A5C; border-radius: 12px; padding: 4px 0; margin-bottom: 10px; }
      td { border: 0; padding: 4px 12px; }
      td::before { content: attr(data-coluna); display: block; font-size: 13px; color: #9AA7C2; }
    }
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
