// Aplica as migrações num Postgres local (PGlite) e roda supabase/testes/rls.sql.
// O mesmo rls.sql pode ser rodado no SQL Editor do Supabase.
import { describe, expect, it, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const raiz = path.resolve(__dirname, '..');
const ler = (p: string) => fs.readFileSync(path.join(raiz, p), 'utf8');

interface Linha {
  n: number;
  teste: string;
  ok: boolean;
  detalhe: string | null;
}

let linhas: Linha[] = [];
let linhasStorage: Linha[] = [];

beforeAll(async () => {
  const db = new PGlite();
  await db.exec(ler('testes/supabase-falso.sql'));
  const migracoes = fs
    .readdirSync(path.join(raiz, 'migrations'))
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const m of migracoes) await db.exec(ler(path.join('migrations', m)));
  const resultados = await db.exec(ler('testes/rls.sql'));
  linhas = resultados[resultados.length - 1].rows as unknown as Linha[];
  // Só local: o Storage é imitado em supabase-falso.sql.
  const rStorage = await db.exec(ler('testes/storage.sql'));
  linhasStorage = rStorage[rStorage.length - 1].rows as unknown as Linha[];
  await db.close();
}, 60_000);

describe('regras de acesso (RLS) e gatilhos', () => {
  it('rodou as verificações', () => {
    expect(linhas.length).toBeGreaterThan(30);
  });
  it('todas passaram', () => {
    const falhas = linhas
      .filter((l) => l.n > 0 && !l.ok)
      .map((l) => `${l.teste} (${l.detalhe ?? ''})`);
    expect(falhas).toEqual([]);
  });
});

describe('Storage: logo do instrutor', () => {
  it('rodou as verificações', () => {
    expect(linhasStorage.length).toBeGreaterThanOrEqual(12);
  });
  it('todas passaram', () => {
    const falhas = linhasStorage.filter((l) => !l.ok).map((l) => `${l.teste} (${l.detalhe ?? ''})`);
    expect(falhas).toEqual([]);
  });
});
