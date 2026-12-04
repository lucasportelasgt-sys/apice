import { expect, test, type Page } from '@playwright/test';

/** Nada pode passar da largura da tela, e os botões precisam ter pelo menos 44 px. */
async function conferirCelular(page: Page) {
  const larguras = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    window.innerWidth,
  ]);
  expect(larguras[0], 'rolagem para o lado').toBeLessThanOrEqual(larguras[1]);
  const pequenos = await page.evaluate(() =>
    [...document.querySelectorAll('button, a[href], input')]
      .filter((el) => (el as HTMLElement).offsetParent !== null)
      .map((el) => ({ el: el.outerHTML.slice(0, 60), h: el.getBoundingClientRect().height }))
      .filter((x) => x.h < 44),
  );
  expect(pequenos, 'alvos de toque menores que 44 px').toEqual([]);
}

test('Ápice Instrutor abre e pede login', async ({ page }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto('/instrutor/');
  await expect(page).toHaveTitle('Ápice Instrutor');
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  await expect(page.getByLabel('E-mail')).toBeVisible();
  await expect(page.getByLabel('Senha')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible();
  // Campo com 16 px: o iPhone não dá zoom ao tocar
  expect(await page.getByLabel('E-mail').evaluate((el) => getComputedStyle(el).fontSize)).toBe(
    '16px',
  );
  await conferirCelular(page);
  expect(erros).toEqual([]);
});

test('Ápice Aluno abre e pede login', async ({ page }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto('/aluno/');
  await expect(page).toHaveTitle('Ápice Aluno');
  await expect(page.getByText('Entre para ver o seu treino.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeDisabled();
  await page.getByLabel('E-mail').fill('aluno@teste.invalid');
  await page.getByLabel('Senha').fill('qualquer');
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeEnabled();
  await conferirCelular(page);
  expect(erros).toEqual([]);
});

test('Timer avulso abre igual ao original', async ({ page }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto('/timer/');
  await expect(page).toHaveTitle('Forja Timer');
  await expect(page.getByRole('tab', { name: 'Meus treinos' })).toBeVisible();
  await expect(page.getByText('Tabata').first()).toBeVisible();
  expect(erros).toEqual([]);
});

test('Testes internos do timer original passam', async ({ page }) => {
  await page.goto('/timer/testes.html');
  await expect(page.locator('#resumo')).toContainText('testes passaram');
});

test('Página inicial leva aos três apps', async ({ page }) => {
  await page.goto('/');
  for (const nome of ['Sou aluno', 'Sou instrutor', 'Timer']) {
    await expect(page.getByRole('link', { name: nome })).toBeVisible();
  }
  await conferirCelular(page);
});
