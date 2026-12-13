// Fotos das telas para a página de apresentação (dados fictícios do banco de teste).
// Só roda quando pedido: FOTOS=1 npx playwright test apresentacao
// As fotos vão para scripts/apresentacao/ e entram no site em scripts/montar-site.mjs.
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { bancoDoInstrutor, ID_A1, INSTRUTOR, RPCS_INSTRUTOR } from './dados-teste';
import { entrarComo, ligarSupabaseFalso } from './supabase-falso';

const PASTA = path.resolve('scripts', 'apresentacao');
const BRUNA = { id: '00000000-0000-4000-8000-0000000000b1', email: 'bruna@teste.invalid' };

test.skip(!process.env.FOTOS, 'só para gerar as fotos da apresentação');
test.use({ colorScheme: 'dark', deviceScaleFactor: 2 });

const foto = (page: Page, nome: string) =>
  page.screenshot({ path: path.join(PASTA, nome + '.jpg'), type: 'jpeg', quality: 78 });

test('foto: aba Hoje do instrutor', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-04T10:00:00'));
  await entrarComo(page, INSTRUTOR);
  await ligarSupabaseFalso(page, bancoDoInstrutor(), RPCS_INSTRUTOR);
  await page.goto('/instrutor/');
  await expect(page.getByRole('heading', { name: 'Olá, Paulo' })).toBeVisible();
  await page.waitForTimeout(400);
  await foto(page, 'instrutor-hoje');
});

test('foto: treino do dia do aluno', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
  await entrarComo(page, BRUNA);
  const b = bancoDoInstrutor();
  b.alunos.find((a) => a.id === ID_A1)!.user_id = BRUNA.id;
  await ligarSupabaseFalso(page, b, { meu_perfil: () => 'aluno' });
  await page.goto('/aluno/#/');
  await expect(page.getByRole('heading', { name: /^Treino C/ })).toBeVisible();
  await page.waitForTimeout(400);
  await foto(page, 'aluno-treino');
});

test('foto: ficha do aluno no instrutor', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-04T10:00:00'));
  await entrarComo(page, INSTRUTOR);
  await ligarSupabaseFalso(page, bancoDoInstrutor(), RPCS_INSTRUTOR);
  await page.goto('/instrutor/#/alunos');
  await expect(page.getByRole('heading', { name: 'Alunos' })).toBeVisible();
  await page.waitForTimeout(400);
  await foto(page, 'instrutor-alunos');
});
