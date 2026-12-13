// Revisão automática do código dos apps (etapa 1.18): o que vai para o celular nunca leva
// chave secreta, e toda tabela que os apps consultam tem RLS ligado nas migrações.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(__dirname, '..', '..');

function arquivos(pasta: string): string[] {
  const r: string[] = [];
  for (const e of fs.readdirSync(pasta, { withFileTypes: true })) {
    if (['node_modules', 'dist', 'test'].includes(e.name)) continue;
    const p = path.join(pasta, e.name);
    if (e.isDirectory()) r.push(...arquivos(p));
    else if (/\.(ts|tsx|js|mjs)$/.test(e.name)) r.push(p);
  }
  return r;
}

/** Código que vai para o navegador: os apps e os pacotes que eles usam. */
const codigoDosApps = [
  ...['instrutor', 'aluno'].map((a) => path.join(raiz, 'apps', a, 'src')),
  ...['core', 'ui', 'motor', 'timer-core'].map((p) => path.join(raiz, 'packages', p, 'src')),
].flatMap(arquivos);

const ler = (p: string) => fs.readFileSync(p, 'utf8');
const relativo = (p: string) => path.relative(raiz, p).replace(/\\/g, '/');

describe('código dos apps', () => {
  it('encontrou os arquivos', () => {
    expect(codigoDosApps.length).toBeGreaterThan(50);
  });

  it('não usa chave secreta (service role) nem variáveis além da URL e da chave pública', () => {
    const problemas: string[] = [];
    for (const p of codigoDosApps) {
      const t = ler(p);
      if (/service[_-]?role|sb_secret_|SERVICE_ROLE/i.test(t)) problemas.push(relativo(p));
      for (const m of t.matchAll(/import\.meta\.env\.(VITE_[A-Z0-9_]+)/g))
        if (!['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'].includes(m[1]))
          problemas.push(`${relativo(p)}: ${m[1]}`);
    }
    expect(problemas).toEqual([]);
  });

  it('toda tabela que os apps consultam tem RLS ligado nas migrações', () => {
    const migracoes = fs
      .readdirSync(path.join(raiz, 'supabase', 'migrations'))
      .map((f) => ler(path.join(raiz, 'supabase', 'migrations', f)))
      .join('\n');
    const comRls = new Set(
      [...migracoes.matchAll(/alter table public\.(\w+)\s+enable row level security/g)].map(
        (m) => m[1],
      ),
    );
    const usadas = new Set<string>();
    for (const p of codigoDosApps)
      for (const m of ler(p).matchAll(/\.from\('(\w+)'\)/g)) usadas.add(m[1]);
    usadas.delete('logos'); // bucket do Storage (regras em 20261205000100_logos.sql)
    expect(usadas.size).toBeGreaterThan(10);
    expect([...usadas].filter((t) => !comRls.has(t))).toEqual([]);
  });

  it('o app do instrutor só abre para quem tem perfil de instrutor', () => {
    const app = ler(path.join(raiz, 'apps', 'instrutor', 'src', 'App.tsx'));
    expect(app).toMatch(/perfil !== 'instrutor'/);
  });
});

it('o arquivo dos avisos é o mesmo nos dois apps', () => {
  const ler = (app: string) =>
    fs
      .readFileSync(path.join(raiz, 'apps', app, 'public', 'aviso-sw.js'), 'utf8')
      .replace(/\r\n/g, '\n');
  expect(ler('aluno')).toBe(ler('instrutor'));
});
