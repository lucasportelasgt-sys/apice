import { expect, test, type Page } from '@playwright/test';
import { gerar } from '@apice/motor';
import { formDeExemplo } from '../packages/core/src/anamnese';
import { conferirCelular, vigiarErros } from './ajuda';
import { bancoDoInstrutor, ID_A1, ID_FICHA_A1, INSTRUTOR } from './dados-teste';
import { entrarComo, ligarSupabaseFalso, type BancoFalso } from './supabase-falso';

/** Conta (fictícia) da aluna Bruna, que já tem ficha ativa (exemplo 1: Seg, Ter, Qui e Sex). */
const BRUNA = { id: '00000000-0000-4000-8000-0000000000b1', email: 'bruna@teste.invalid' };

function bancoDaBruna(): BancoFalso {
  const b = bancoDoInstrutor();
  b.alunos.find((a) => a.id === ID_A1)!.user_id = BRUNA.id;
  b.registros = [
    {
      id: '00000000-0000-4000-8000-0000000000r1',
      ficha_id: ID_FICHA_A1,
      aluno_id: ID_A1,
      data: '2026-11-30',
      tipo: 'forca',
      letra: 'A',
      itens: [],
      pse: 7,
      nota: null,
      km: null,
      tempo: null,
      dor: null,
      criado_em: '2026-11-30T19:00:00Z',
    },
  ];
  b.videos_exercicios = [
    { instrutor_id: INSTRUTOR.id, exercicio_id: 'supino_barra', url: 'https://youtu.be/teste' },
  ];
  return b;
}

async function abrir(page: Page, banco: BancoFalso, quando = '2026-12-03T10:00:00') {
  await page.clock.setFixedTime(new Date(quando)); // quinta-feira da semana 1
  await entrarComo(page, BRUNA);
  await ligarSupabaseFalso(page, banco, { meu_perfil: () => 'aluno' });
  await page.goto('/aluno/#/');
}

test('Treino do aluno: só os dias com treino, abrindo no de hoje', async ({ page }) => {
  const erros = vigiarErros(page);
  await abrir(page, bancoDaBruna());

  await expect(page.getByText('Olá, Bruna')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Semana 1 de 8 · Adaptação' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Corrida' })).toHaveCount(0); // plano sem corrida

  const dias = page.getByRole('group', { name: 'Dias com treino, semana 1' });
  await expect(dias.getByRole('button')).toHaveText(['Seg30', 'Ter1', 'Qui3', 'Sex4']);
  await expect(dias.getByRole('button', { name: 'Qui 3, hoje' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('heading', { name: /^Treino C/ })).toBeVisible();
  await expect(page.getByText('Hoje', { exact: true })).toBeVisible();
  await conferirCelular(page);

  // Segunda: treino A, com as séries da semana 1 (uma a menos que a base)
  await dias.getByRole('button', { name: 'Seg 30' }).click();
  await expect(page.getByRole('heading', { name: /^Treino A/ })).toBeVisible();
  const supino = page.locator('summary', { hasText: 'Supino reto com barra' });
  await expect(supino).toContainText('3 × 6–8 · 2 min');
  await supino.click();
  await expect(page.getByRole('link', { name: 'Ver o vídeo do professor' })).toHaveAttribute(
    'href',
    'https://youtu.be/teste',
  );
  await conferirCelular(page);

  // Outra semana
  await expect(page.getByRole('button', { name: 'Semana anterior' })).toBeDisabled();
  await page.getByRole('button', { name: 'Próxima semana' }).click();
  await expect(page.getByRole('group', { name: 'Dias com treino, semana 2' })).toBeVisible();

  // Dados e resumo
  await page.getByRole('tab', { name: 'Dados e resumo' }).click();
  await expect(page.getByText('1 de 3')).toBeVisible(); // seg, ter e qui previstos; 1 feito
  await expect(page.getByText('68,5 kg')).toBeVisible();
  await page.getByText('Cuidados do professor').click();
  await page.getByText('Minha anamnese').click();
  await expect(page.getByText('Treinos: 4 por semana')).toBeVisible();
  await conferirCelular(page);

  // Ciclo completo: a semana atual em destaque
  await page.getByRole('tab', { name: 'Ciclo completo' }).click();
  await expect(page.locator('[aria-current="step"]')).toContainText('esta semana');
  await expect(page.locator('.ap-al-ciclo__sem')).toHaveCount(8);
  await conferirCelular(page);

  // Rodapé: Perfil com o professor, o tema e Sair; Timer em breve
  await page.getByRole('link', { name: 'Perfil' }).click();
  await expect(page.getByText('Paulo Teste (Paulo Treinos)')).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Tema' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sair' })).toBeVisible();
  await conferirCelular(page);
  await page.getByRole('link', { name: 'Timer' }).click();
  await expect(page.getByText(/Em breve/)).toBeVisible();
  await page.getByRole('link', { name: 'Treino' }).click();
  await expect(page.getByRole('heading', { name: /^Semana 1 de 8/ })).toBeVisible();
  expect(erros).toEqual([]);
});

test('Treino do aluno: corrida em aquecer, principal e desacelerar', async ({ page }) => {
  const erros = vigiarErros(page);
  const banco = bancoDaBruna();
  const anamnese = { ...formDeExemplo('ex1', '2026-11-30'), modalidade: 'ambos' as const };
  const { plano } = gerar(anamnese);
  Object.assign(banco.fichas[0], { anamnese, plano, inicio: plano.inicio, semanas: plano.semanas });
  await abrir(page, banco);

  await page.getByRole('tab', { name: 'Corrida' }).click();
  const dias = page.getByRole('group', { name: /^Dias de corrida, semana 1/ });
  await expect(dias.getByRole('button').first()).toBeVisible();
  await dias.getByRole('button').first().click();
  await expect(page.locator('.ap-al-passos li').first()).toBeVisible();
  await expect(page.getByText(/^Semana 1: /)).toBeVisible();
  await conferirCelular(page);
  expect(erros).toEqual([]);
});

test('Treino do aluno: sem ficha, avisa que o professor está montando', async ({ page }) => {
  const banco = bancoDaBruna();
  banco.fichas = [];
  await abrir(page, banco);
  await expect(page.getByText('O seu professor ainda está montando o seu treino')).toBeVisible();
  await conferirCelular(page);
});
