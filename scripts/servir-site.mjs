// Servidor simples da pasta site/ (para o Playwright e para conferir o build no computador).
// Uso: node scripts/servir-site.mjs [porta]   ->  http://localhost:4321/
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const porta = Number(process.argv[2] || 4321);
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.md': 'text/plain; charset=utf-8',
};

http
  .createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let arquivo = path.normalize(path.join(raiz, url));
    if (!arquivo.startsWith(raiz)) {
      res.writeHead(403).end();
      return;
    }
    if (fs.existsSync(arquivo) && fs.statSync(arquivo).isDirectory()) {
      if (!url.endsWith('/')) {
        res.writeHead(301, { Location: url + '/' }).end();
        return;
      }
      arquivo = path.join(arquivo, 'index.html');
    }
    if (!fs.existsSync(arquivo)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Não encontrado');
      return;
    }
    res.writeHead(200, {
      'Content-Type': TIPOS[path.extname(arquivo)] || 'application/octet-stream',
    });
    fs.createReadStream(arquivo).pipe(res);
  })
  .listen(porta, () => console.log(`Site em http://localhost:${porta}/`));
