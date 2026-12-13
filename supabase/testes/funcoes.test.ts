// O arquivo que vai para o Supabase precisa estar igual à fonte (senão a função publicada fica velha).
import fs from 'node:fs';
import { expect, it } from 'vitest';
// @ts-expect-error script em JavaScript, sem tipos
import { FUNCOES, destino, montar } from '../montar-funcoes.mjs';

it.each(FUNCOES as string[])('functions/%s/index.ts está em dia com a fonte', async (nome) => {
  const gerado = await montar(nome);
  const atual = fs.readFileSync(destino(nome), 'utf8').replace(/\r\n/g, '\n');
  expect(atual === gerado, 'Rode "npm run funcoes -w supabase" e faça o commit.').toBe(true);
  expect(gerado).toContain('function treinoDoDia');
  expect(gerado).not.toMatch(/^import /m); // nada de fora: dá para colar no painel
});
