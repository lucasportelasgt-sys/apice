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

test('Página de apresentação: apps, fotos, termos e privacidade', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('musculação e corrida');
  for (const nome of [
    'Sou aluno',
    'Sou instrutor',
    'Timer grátis',
    'Termos de uso',
    'Política de privacidade',
  ]) {
    await expect(page.getByRole('link', { name: nome })).toBeVisible();
  }
  const fotos = page.getByRole('img', { name: /^Tela do Ápice/ });
  await expect(fotos).toHaveCount(3);
  for (const foto of await fotos.all()) {
    await foto.scrollIntoViewIfNeeded();
    await expect
      .poll(() => foto.evaluate((i) => (i as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
  const email = page.getByRole('link', { name: 'Enviar e-mail' });
  await expect(email).toHaveAttribute('href', /^mailto:apicefitnessapp@gmail\.com\?subject=/);
  await expect(page.getByText('apicefitnessapp@gmail.com')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Contato' })).toBeVisible();
  await conferirCelular(page);
  await page.getByRole('link', { name: 'Termos de uso' }).click();
  await expect(page.getByRole('heading', { name: 'Termos de uso do Ápice' })).toBeVisible();
  await expect(page.getByText('advogado')).toHaveCount(0);
  await page.goto('/privacidade/');
  await expect(
    page.getByRole('heading', { name: 'Política de privacidade do Ápice' }),
  ).toBeVisible();
  await expect(page.getByText('Entrar com Google').first()).toBeVisible();
  await expect(page.getByText('advogado')).toHaveCount(0);
});

test('Guia "Como o Ápice monta o seu treino"', async ({ page }) => {
  await page.goto('/como-funciona/');
  await expect(
    page.getByRole('heading', { name: 'Como o Ápice monta o seu treino' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'O que é RIR?' })).toBeVisible();
  for (const nome of [/desça em 3 s/, /drop-set e rest-pause/, /A1 e A2/])
    await expect(page.getByRole('heading', { name: nome })).toBeVisible();
  await expect(page.getByText('Hipertrofia').first()).toBeVisible();
  // A nota para quem mantém a página fica fora do site.
  await expect(page.getByText('engine.js')).toHaveCount(0);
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

test('Base científica: página pública, conferida e legível no celular', async ({ page }) => {
  await page.goto('/base-cientifica/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ápice: base científica');
  await expect(
    page.getByRole('heading', { name: '15. Dores e lesões por região e intensidade' }),
  ).toBeVisible();
  expect(await page.locator('tbody tr').count()).toBeGreaterThan(150);
  await expect(page.getByText('Kassiano W et al.')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Conferência das referências (13/12/2026)' }),
  ).toBeVisible();
  await expect(page.getByText('Portela')).toHaveCount(0);
  await conferirCelular(page);
});
