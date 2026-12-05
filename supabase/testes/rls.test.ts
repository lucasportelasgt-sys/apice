// Aplica as migrações num Postgres local (PGlite) e roda os testes de supabase/testes.
// O rls.sql também pode ser rodado no SQL Editor do Supabase; os outros arquivos são só locais.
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

/** Arquivo de teste → quantas verificações tem, no mínimo. */
const ARQUIVOS = {
  'rls.sql': { nome: 'regras de acesso (RLS) e gatilhos', minimo: 31 },
  // O Storage é imitado em supabase-falso.sql.
  'storage.sql': { nome: 'Storage: logo do instrutor', minimo: 13 },
  'convite.sql': { nome: 'convite do aluno', minimo: 14 },
} as const;

const resultados: Record<string, Linha[]> = {};

beforeAll(async () => {
  const db = new PGlite();
  await db.exec(ler('testes/supabase-falso.sql'));
  const migracoes = fs
    .readdirSync(path.join(raiz, 'migrations'))
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const m of migracoes) await db.exec(ler(path.join('migrations', m)));
  for (const arq of Object.keys(ARQUIVOS)) {
    const r = await db.exec(ler(path.join('testes', arq)));
    resultados[arq] = r[r.length - 1].rows as unknown as Linha[];
  }
  await db.close();
}, 60_000);

for (const [arq, { nome, minimo }] of Object.entries(ARQUIVOS)) {
  describe(nome, () => {
    it('rodou as verificações', () => {
      expect(resultados[arq].length).toBeGreaterThanOrEqual(minimo);
    });
    it('todas passaram', () => {
      const falhas = resultados[arq]
        .filter((l) => l.n > 0 && !l.ok)
        .map((l) => `${l.teste} (${l.detalhe ?? ''})`);
      expect(falhas).toEqual([]);
    });
  });
}
