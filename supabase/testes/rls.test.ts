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
  // Roda depois de supabase/termos/publicar-termo-v0.1.sql (aplicado duas vezes, como se fosse repetido).
  'termo.sql': { nome: 'termo e anamnese pelo aluno', minimo: 16 },
  'link.sql': { nome: 'link público de cadastro', minimo: 23 },
  'pagamento.sql': { nome: 'pagamentos pelo Mercado Pago', minimo: 16 },
  'avisos.sql': { nome: 'avisos no celular', minimo: 7 },
  'lembretes.sql': { nome: 'lembrete de treino', minimo: 8 },
  'feedback.sql': { nome: 'reportar problema', minimo: 14 },
  'seguranca.sql': { nome: 'revisão de segurança (conta do aluno só pelo convite)', minimo: 6 },
  'fotos.sql': { nome: 'fotos de evolução (privadas, só o aluno e o professor)', minimo: 21 },
  'painel.sql': { nome: 'painel do dia e comentários', minimo: 14 },
  'dois_instrutores.sql': {
    nome: 'varredura com dois instrutores (todas as tabelas e Storage)',
    minimo: 21,
  },
} as const;

const resultados: Record<string, Linha[]> = {};
let textoPublicado = '';

beforeAll(async () => {
  const db = new PGlite();
  await db.exec(ler('testes/supabase-falso.sql'));
  const migracoes = fs
    .readdirSync(path.join(raiz, 'migrations'))
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const m of migracoes) await db.exec(ler(path.join('migrations', m)));
  // O Lucas aplica à mão: rodar estas duas vezes não pode dar erro.
  await db.exec(ler('migrations/20261211000100_link_publico.sql'));
  await db.exec(ler('migrations/20261211000200_mercado_pago.sql'));
  await db.exec(ler('migrations/20261211000300_avisos.sql'));
  await db.exec(ler('migrations/20261212000100_lembretes.sql'));
  await db.exec(ler('migrations/20261213000100_feedback.sql'));
  await db.exec(ler('migrations/20261213000200_seguranca.sql'));
  await db.exec(ler('migrations/20261213000300_indices.sql'));
  await db.exec(ler('migrations/20261214000100_fotos.sql'));
  await db.exec(ler('termos/publicar-termo-v0.1.sql'));
  await db.exec(ler('termos/publicar-termo-v0.1.sql'));
  const t = await db.query<{ texto: string }>(
    `select texto from public.termos where versao = '0.1'`,
  );
  textoPublicado = t.rows[0]?.texto ?? '';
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

describe('termo v0.1', () => {
  it('o SQL publica o mesmo texto de docs/termo-v0.1.md', () => {
    const doc = fs.readFileSync(path.join(raiz, '..', 'docs', 'termo-v0.1.md'), 'utf8');
    const semCR = (s: string) => s.replace(/\r\n/g, '\n').trim();
    expect(semCR(textoPublicado)).toBe(semCR(doc));
  });
});
