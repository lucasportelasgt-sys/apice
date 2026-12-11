import { expect, test } from '@playwright/test';
import { conferirCelular } from './ajuda';

test('Ápice Instrutor abre e pede login', async ({ page }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto('/instrutor/');
  await expect(page).toHaveTitle('Ápice Instrutor');
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  await expect(page.getByLabel('E-mail')).toBeVisible();
  await expect(page.getByLabel('Senha', { exact: true })).toBeVisible();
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
  await page.getByLabel('Senha', { exact: true }).fill('qualquer');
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

for (const app of ['instrutor', 'aluno']) {
  test(`${app}: mostra por que o login com Google não deu certo`, async ({ page }) => {
    const erro = 'error=server_error&error_description=Unable+to+exchange+external+code%3A+x';
    await page.goto(`/${app}/?${erro}#${erro}`);
    await expect(page.getByText('código G1')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible();
    expect(page.url()).not.toContain('error');
    // Recarregar não repete o aviso.
    await page.reload();
    await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible();
    await expect(page.getByText('código G1')).toHaveCount(0);

    await page.goto(`/${app}/?code=codigo-sem-par`);
    await expect(page.getByText('código G6')).toBeVisible();
  });
}

test('Convite: o erro do Google aparece e o convite não se perde', async ({ page }) => {
  await page.goto('/aluno/?convite=convite0123456789&error=access_denied#error=access_denied');
  await expect(page.getByText('Você recebeu um convite')).toBeVisible();
  await expect(page.getByText('código G4')).toBeVisible();
});
