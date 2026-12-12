import { expect, test } from '@playwright/test';
import { conferirCelular, vigiarErros } from './ajuda';
import { bancoDoInstrutor, INSTRUTOR, RPCS_INSTRUTOR } from './dados-teste';
import { entrarComo, ligarSupabaseFalso, type BancoFalso } from './supabase-falso';

test('Esqueci minha senha: manda o link que volta para o app', async ({ page }) => {
  const erros = vigiarErros(page);
  const banco: BancoFalso = await ligarSupabaseFalso(page, bancoDoInstrutor());
  await page.goto('/aluno/#/');
  await page.getByLabel('Senha', { exact: true }).fill('qualquer');
  await page.getByLabel('E-mail').fill('bruna@teste.invalid');
  await page.getByRole('button', { name: 'Esqueci minha senha' }).click();
  const form = page.getByRole('form', { name: 'Esqueci minha senha' });
  await expect(form.getByLabel('E-mail')).toHaveValue('bruna@teste.invalid');
  await form.getByRole('button', { name: 'Mandar link' }).click();
  await expect(form).toContainText('mandamos um link');
  await conferirCelular(page);
  expect(banco['auth.recover']).toEqual([
    {
      email: 'bruna@teste.invalid',
      redirect_to: expect.stringMatching(/\/aluno\/\?nova-senha=1$/),
    },
  ]);
  await form.getByRole('button', { name: 'Voltar para entrar' }).click();
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  expect(erros).toEqual([]);
});

test('Volta pelo link: cria a senha nova e desconecta os outros aparelhos', async ({ page }) => {
  const erros = vigiarErros(page);
  // O que o Supabase guarda neste navegador ao pedir o link.
  await page.addInitScript(() => {
    localStorage.setItem(
      'sb-teste-e2e-auth-token-code-verifier',
      JSON.stringify('verificador-de-teste/PASSWORD_RECOVERY'),
    );
  });
  const banco = await ligarSupabaseFalso(page, bancoDoInstrutor(), RPCS_INSTRUTOR, {
    usuario: INSTRUTOR,
  });
  await page.goto('/instrutor/?nova-senha=1&code=codigo-de-teste');
  await expect(page.getByRole('heading', { name: 'Criar nova senha' })).toBeVisible();
  await expect(page).not.toHaveURL(/nova-senha/);
  await conferirCelular(page);
  await page.getByRole('textbox', { name: 'Senha nova', exact: true }).fill('senha-nova-123');
  await page.getByRole('textbox', { name: 'Repita a senha nova' }).fill('senha-nova-124');
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(page.getByText('não são iguais')).toBeVisible();
  await page.getByRole('textbox', { name: 'Repita a senha nova' }).fill('senha-nova-123');
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(page.getByText('Senha nova salva')).toBeVisible();
  expect(banco['auth.senha']).toEqual([{ senha: 'senha-nova-123' }]);
  expect(banco['auth.logout']).toEqual([{ scope: 'others' }]);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Olá, Paulo' })).toBeVisible();
  // Recarregar não pede de novo
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Olá, Paulo' })).toBeVisible();
  expect(erros).toEqual([]);
});

test('Perfil: criar senha, alterar com a senha atual e sair dos outros aparelhos', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  await entrarComo(page, INSTRUTOR); // entrou pelo Google: ainda sem senha
  const banco = await ligarSupabaseFalso(page, bancoDoInstrutor(), RPCS_INSTRUTOR, {
    usuario: INSTRUTOR,
    senha: 'senha-antiga-1',
  });
  await page.goto('/instrutor/#/perfil');
  const cartao = page.locator('section, .ap-cartao').filter({ hasText: 'Senha e acesso' }).last();
  await expect(cartao).toContainText('Você entra pelo Google');
  await cartao.getByRole('button', { name: 'Criar senha' }).click();
  await cartao.getByRole('textbox', { name: 'Senha nova', exact: true }).fill('senha-antiga-1');
  await cartao.getByRole('textbox', { name: 'Repita a senha nova' }).fill('senha-antiga-1');
  await conferirCelular(page);
  await cartao.getByRole('button', { name: 'Criar senha' }).click();
  await expect(cartao).toContainText('Senha criada');

  // Agora a conta tem senha: alterar pede a atual
  await cartao.getByRole('button', { name: 'Alterar senha' }).click();
  await cartao.getByRole('textbox', { name: 'Senha atual' }).fill('errada-123');
  await cartao.getByRole('textbox', { name: 'Senha nova', exact: true }).fill('senha-nova-456');
  await cartao.getByRole('textbox', { name: 'Repita a senha nova' }).fill('senha-nova-456');
  await cartao.getByRole('button', { name: 'Salvar senha nova' }).click();
  await expect(cartao).toContainText('A senha atual está errada.');
  await cartao.getByRole('textbox', { name: 'Senha atual' }).fill('senha-antiga-1');
  await cartao.getByRole('button', { name: 'Salvar senha nova' }).click();
  await expect(cartao).toContainText('Senha alterada');
  expect(banco['auth.senha']).toEqual([{ senha: 'senha-antiga-1' }, { senha: 'senha-nova-456' }]);

  await cartao.getByRole('button', { name: 'Sair dos outros aparelhos' }).click();
  await page.getByRole('button', { name: 'Desconectar os outros' }).click();
  await expect(cartao).toContainText('os outros aparelhos vão pedir para entrar de novo');
  expect(banco['auth.logout']).toEqual([
    { scope: 'others' },
    { scope: 'others' },
    { scope: 'others' },
  ]);
  await expect(page.getByRole('heading', { name: 'Perfil' })).toBeVisible();
  expect(erros).toEqual([]);
});
