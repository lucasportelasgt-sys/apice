import { expect, test } from '@playwright/test';
import { conferirCelular, vigiarErros } from './ajuda';
import { bancoDoInstrutor, INSTRUTOR, RPCS_INSTRUTOR } from './dados-teste';
import { entrarComo, ligarSupabaseFalso, type BancoFalso } from './supabase-falso';

let banco: BancoFalso;
test.beforeEach(async ({ page }) => {
  await entrarComo(page, INSTRUTOR);
  banco = await ligarSupabaseFalso(page, bancoDoInstrutor(), RPCS_INSTRUTOR);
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

test('Alunos: busca, abre o aluno, vê fichas e evolução', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/alunos');
  const lista = page.getByRole('list', { name: 'Lista de alunos' });
  await page.getByLabel('Buscar aluno').fill('carlos');
  await expect(lista.getByRole('listitem')).toHaveCount(1);
  await page.getByLabel('Buscar aluno').fill('');
  await expect(lista.getByRole('button', { name: 'Ficha atual de Bruna Fictícia' })).toBeVisible();

  await lista.getByRole('link', { name: /Bruna Fictícia/ }).click();
  await expect(page.getByRole('heading', { name: 'Bruna Fictícia' })).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Fichas do aluno' }).getByText('atual'),
  ).toBeVisible();
  const tabela = page.getByRole('table');
  await expect(tabela.getByRole('row', { name: /Flexões/ })).toContainText('+4');
  await conferirCelular(page);
  expect(erros).toEqual([]);
});

test('Alunos: cadastra, edita e exclui (com confirmação)', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/alunos');
  await page.getByRole('button', { name: '+ Novo aluno' }).click();
  const janela = page.getByRole('dialog', { name: 'Novo aluno' });
  await janela.getByLabel('Nome').fill('Eva Nova');
  await janela.getByLabel('WhatsApp (com DDD)').fill('11 97777-6666');
  await conferirCelular(page);
  await janela.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('heading', { name: 'Eva Nova' })).toBeVisible();

  await page.getByRole('button', { name: 'Editar dados' }).click();
  const editar = page.getByRole('dialog', { name: 'Editar dados do aluno' });
  await editar.getByLabel('Nome').fill('Eva Nova Silva');
  await editar.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('heading', { name: 'Eva Nova Silva' })).toBeVisible();

  await page.getByRole('button', { name: 'Excluir aluno' }).click();
  const conf = page.getByRole('dialog', { name: 'Excluir aluno?' });
  await expect(conf).toContainText('Não tem como desfazer');
  await conf.getByRole('button', { name: 'Excluir para sempre' }).click();
  await expect(page.getByRole('heading', { name: 'Alunos' })).toBeVisible();
  await expect(page.getByText('Eva Nova Silva')).toHaveCount(0);
  expect(erros).toEqual([]);
});

test('Aluno: gráficos e financeiro manual (configurar, pagar, histórico)', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/alunos/00000000-0000-4000-8000-0000000000a1');
  await expect(page.getByRole('img', { name: /Peso: de 70 para 68,5 kg/ })).toBeVisible();
  await expect(page.getByRole('img', { name: /Flexões: de 12 para 16/ })).toBeVisible();

  await page.getByRole('button', { name: 'Configurar financeiro' }).click();
  const fin = page.getByRole('dialog', { name: 'Financeiro' });
  await fin.getByLabel('Valor (R$)').fill('180,00');
  await fin.getByLabel('Dia do vencimento').fill('10');
  await conferirCelular(page);
  await fin.getByRole('button', { name: 'Salvar' }).click();
  await expect(
    page.getByText(/Aluno pagante · Mensal · R\$\s?180,00 · vence dia 10/),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Registrar pagamento' }).click();
  const pag = page.getByRole('dialog', { name: 'Registrar pagamento' });
  await expect(pag.getByLabel('Valor recebido (R$)')).toHaveValue('180');
  await pag.getByRole('button', { name: 'Registrar' }).click();
  await expect(page.getByText(/Pago em \d{2}\/\d{4}/)).toBeVisible();
  await expect(page.getByRole('list', { name: 'Pagamentos' }).getByRole('listitem')).toHaveCount(1);
  expect(erros).toEqual([]);
});

test('Anamnese: preenche, PAR-Q pede liberação, pressão em cmHg, salva sozinha e com avaliação', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/alunos/00000000-0000-4000-8000-0000000000a2');
  await page.getByRole('button', { name: 'Anamnese e nova ficha' }).click();
  await expect(page.getByRole('heading', { name: 'Anamnese de Carlos Fictício' })).toBeVisible();
  await expect(page.getByLabel('Nome completo')).toHaveValue('Carlos Fictício');

  await page.getByLabel('Peso (kg)').fill('82,5');
  await expect(page.getByLabel('Peso (kg)')).toHaveValue('82,5');
  await page.getByLabel('Pressão sistólica (mmHg)').fill('12');
  await page.getByLabel('Pressão diastólica (mmHg)').fill('8');
  await expect(page.getByText('Parece cmHg: entendi 120 mmHg.')).toBeVisible();

  // PAR-Q com "sim" mostra o aviso de liberação médica
  await page.getByRole('radiogroup', { name: /^1\./ }).getByRole('radio', { name: 'Sim' }).check();
  await expect(page.getByRole('alert')).toContainText('liberação médica');
  await page.getByLabel('Apresentou liberação médica para exercício').check();
  await expect(page.getByRole('alert')).toHaveCount(0);

  // Sexo feminino mostra a seção de gestação
  await expect(page.getByText('Gestação, pós-parto e diástase')).toHaveCount(0);
  await page
    .getByRole('radiogroup', { name: 'Sexo biológico' })
    .getByRole('radio', { name: 'Feminino' })
    .check();
  await expect(page.getByText('Gestação, pós-parto e diástase')).toBeVisible();

  // Dor no joelho com intensidade
  await page.getByText('Dores e lesões').click();
  await page.getByLabel('Joelho', { exact: true }).check();
  await expect(page.getByLabel(/Intensidade de joelho/)).toBeVisible();

  // Corrida mostra os campos de corrida
  await page
    .getByRole('radiogroup', { name: 'O que periodizar' })
    .getByRole('radio', { name: 'Musculação + corrida' })
    .check();
  await expect(page.getByLabel('Dias de corrida por semana')).toBeVisible();
  await conferirCelular(page);

  await expect(page.getByRole('status').filter({ hasText: 'Salvo' })).toBeVisible({
    timeout: 5000,
  });
  expect(banco.anamneses).toHaveLength(1);
  expect(banco.anamneses[0]).toMatchObject({ preenchida_por: 'instrutor', status: 'revisada' });
  expect((banco.anamneses[0].dados as Record<string, unknown>).peso).toBe(82.5);
  expect(banco.alunos.find((a) => a.nome === 'Carlos Fictício')?.sexo).toBe('F');

  await page.getByRole('button', { name: 'Salvar com avaliação' }).click();
  await expect(page.getByText(/Anamnese salva, com a avaliação/)).toBeVisible();
  const av = banco.avaliacoes.find((a) => String(a.aluno_id).endsWith('a2'));
  expect(av).toMatchObject({ peso: 82.5, pa_s: 120, pa_d: 80 });
  expect(banco.anamneses).toHaveLength(1);
  expect(erros).toEqual([]);
});
