import { expect, test } from '@playwright/test';
import { conferirCelular, vigiarErros } from './ajuda';
import { bancoDoInstrutor, INSTRUTOR, RPCS_INSTRUTOR } from './dados-teste';
import { entrarComo, ligarSupabaseFalso } from './supabase-falso';

test.beforeEach(async ({ page }) => {
  await entrarComo(page, INSTRUTOR);
  await ligarSupabaseFalso(page, bancoDoInstrutor(), RPCS_INSTRUTOR);
});

test('Instrutor logado navega pelas abas', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/');
  await expect(page.getByRole('heading', { name: 'Olá, Paulo' })).toBeVisible();
  await conferirCelular(page);

  const nav = page.getByRole('navigation', { name: 'Navegação principal' });
  await nav.getByRole('link', { name: 'Alunos' }).click();
  await expect(
    page.getByRole('list', { name: 'Lista de alunos' }).getByRole('listitem'),
  ).toHaveCount(3);
  await conferirCelular(page);

  for (const aba of ['Biblioteca', 'Modelos', 'Perfil']) {
    await nav.getByRole('link', { name: aba }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await conferirCelular(page);
  }
  await nav.getByRole('link', { name: 'Hoje' }).click();
  await expect(page.getByRole('heading', { name: 'Olá, Paulo' })).toBeVisible();
  expect(erros).toEqual([]);
});
