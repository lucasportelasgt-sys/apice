import { expect, test } from '@playwright/test';
import { conferirCelular, vigiarErros } from './ajuda';
import { bancoDoInstrutor, ID_A1, INSTRUTOR, RPCS_INSTRUTOR } from './dados-teste';
import { entrarComo, ligarSupabaseFalso } from './supabase-falso';

const BRUNA = { id: '00000000-0000-4000-8000-0000000000b1', email: 'bruna@teste.invalid' };

test('Aluno reporta um problema pelo Perfil', async ({ page }) => {
  const erros = vigiarErros(page);
  await entrarComo(page, BRUNA);
  const b = bancoDoInstrutor();
  b.alunos.find((a) => a.id === ID_A1)!.user_id = BRUNA.id;
  const banco = await ligarSupabaseFalso(page, b, { meu_perfil: () => 'aluno' });
  await page.goto('/aluno/#/perfil');
  const cartao = page.locator('.ap-cartao').filter({ hasText: 'Reportar problema' });
  await cartao.getByRole('button', { name: 'Reportar problema' }).click();
  const janela = page.getByRole('dialog', { name: 'Reportar problema' });
  await expect(janela.getByRole('button', { name: 'Enviar' })).toBeDisabled();
  await janela.getByLabel('O que aconteceu?').fill('O cronômetro parou sozinho.');
  await conferirCelular(page);
  await janela.getByRole('button', { name: 'Enviar' }).click();
  await expect(cartao).toContainText('Obrigado! Recebemos o seu relato.');
  expect(banco.feedback).toEqual([
    expect.objectContaining({ texto: 'O cronômetro parou sozinho.', tela: '/perfil' }),
  ]);
  expect(banco.feedback[0].versao).toBeTruthy();
  expect(erros).toEqual([]);
});

test('Instrutor vê os problemas reportados e marca como resolvido', async ({ page }) => {
  const erros = vigiarErros(page);
  await entrarComo(page, INSTRUTOR);
  const b = bancoDoInstrutor();
  const aluna = b.alunos.find((a) => a.id === ID_A1)!;
  aluna.user_id = BRUNA.id;
  b.feedback = [
    {
      id: 'f0000000-0000-4000-8000-000000000001',
      user_id: BRUNA.id,
      instrutor_id: INSTRUTOR.id,
      app: 'aluno',
      texto: 'O vídeo do exercício não abre.',
      tela: '/treino',
      versao: '2026.12.13',
      aparelho: 'Teste',
      resolvido_em: null,
      criado_em: '2026-12-13T12:00:00Z',
    },
  ];
  const banco = await ligarSupabaseFalso(page, b, RPCS_INSTRUTOR);
  await page.goto('/instrutor/#/perfil');
  const cartao = page.locator('.ap-cartao').filter({ hasText: 'Problemas reportados' });
  await expect(cartao).toContainText('O vídeo do exercício não abre.');
  await expect(cartao).toContainText(String(aluna.nome));
  await cartao.getByRole('button', { name: 'Resolvido' }).click();
  await expect(cartao.getByRole('button', { name: 'Reabrir' })).toBeVisible();
  expect(banco.feedback[0].resolvido_em).toBeTruthy();
  await conferirCelular(page);
  expect(erros).toEqual([]);
});
