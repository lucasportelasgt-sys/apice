import { expect, test, type Page } from '@playwright/test';
import { conferirCelular, vigiarErros } from './ajuda';
import { bancoDoInstrutor, INSTRUTOR } from './dados-teste';
import { entrarComo, ligarSupabaseFalso, type BancoFalso, type FuncaoRpc } from './supabase-falso';

const NOVO = { id: '00000000-0000-4000-8000-0000000000e7', email: 'pelo.link@teste.invalid' };

/** Imita as funções de supabase/migrations/20261211000100_link_publico.sql. */
const rpcs: Record<string, FuncaoRpc> = {
  meu_perfil: (_a, b) => (b.alunos.some((x) => x.user_id === NOVO.id) ? 'aluno' : null),
  ver_link_publico: (a, b) =>
    b.links_publicos
      .filter((l) => l.codigo === a.p_codigo && l.ativo)
      .map(() => ({ nome: 'Paulo Teste', nome_marca: 'Paulo Treinos', logo_url: null })),
  entrar_pelo_link: (a, b) => {
    const id = '00000000-0000-4000-8000-0000000000a9';
    b.alunos.push({
      ...b.alunos[0],
      id,
      user_id: NOVO.id,
      nome: a.p_nome,
      telefone: a.p_telefone,
      status: 'pendente',
    });
    b.anamneses.push({
      id: '00000000-0000-4000-8000-0000000000d9',
      aluno_id: id,
      preenchida_por: 'aluno',
      dados: { nome: a.p_nome, telefone: a.p_telefone },
      parq: null,
      status: 'rascunho',
      criada_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString(),
      revisada_em: null,
    });
    return id;
  },
};

function banco(ativo = true): BancoFalso {
  const b = bancoDoInstrutor();
  b.termos = [{ versao: '0.1', texto: '## Termo\n\nTexto.', publicado_em: '2026-12-01T00:00:00Z' }];
  b.links_publicos = [{ instrutor_id: INSTRUTOR.id, codigo: 'paulo-treinos', ativo }];
  return b;
}

async function abrirLink(page: Page, b: BancoFalso) {
  await ligarSupabaseFalso(page, b, rpcs, { usuario: NOVO });
  await page.goto('/aluno/#/professor/Paulo-Treinos');
}

test('Link público: cria a conta, diz o nome e vira aluno pendente com anamnese', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  const b = banco();
  await abrirLink(page, b);
  await expect(page.getByRole('heading', { name: 'Treine com Paulo Treinos' })).toBeVisible();
  await conferirCelular(page);
  const form = page.getByRole('form', { name: 'Criar conta' });
  await form.getByLabel('E-mail').fill(NOVO.email);
  await form.getByLabel(/^Crie uma senha/).fill('senha-de-teste-1');
  await form.getByLabel('Confirme a senha', { exact: true }).fill('senha-de-teste-1');
  await form.getByRole('button', { name: 'Criar minha conta' }).click();

  await expect(
    page.getByRole('heading', { name: 'Como o professor fala com você?' }),
  ).toBeVisible();
  expect(b['auth.signup'][0].redirect_to).toMatch(/\/aluno\/\?professor=paulo-treinos$/);
  await conferirCelular(page);
  await page.getByLabel('Nome completo').fill('Rita Fictícia');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('Escreva o seu WhatsApp com o DDD.')).toBeVisible();
  await page.getByLabel('WhatsApp (com DDD)').fill('(11) 98888-0000');
  await page.getByRole('button', { name: 'Continuar' }).click();

  await expect(page.getByText('Pronto! A sua conta está ligada')).toBeVisible();
  expect(b.alunos.at(-1)).toMatchObject({ nome: 'Rita Fictícia', status: 'pendente' });
  expect(await page.evaluate(() => localStorage.getItem('apice-convite'))).toBeNull();
  await page.getByRole('link', { name: 'Preencher anamnese' }).click();
  await page.getByRole('checkbox', { name: /Li e concordo/ }).check();
  await page.getByRole('button', { name: 'Aceitar e continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Sua anamnese' })).toBeVisible();
  await expect(page.getByLabel(/^Nome/).first()).toHaveValue('Rita Fictícia');
  expect(erros).toEqual([]);
});

test('Link público desligado: avisa e deixa o aluno antigo entrar', async ({ page }) => {
  await abrirLink(page, banco(false));
  await expect(page.getByText('não está mais valendo')).toBeVisible();
  await conferirCelular(page);
  await page.getByRole('button', { name: 'Já sou aluno: entrar' }).click();
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
});

test('Instrutor: cria o link, desliga e aceita quem se cadastrou', async ({ page }) => {
  const erros = vigiarErros(page);
  const b = banco();
  b.links_publicos = [];
  b.alunos[1].status = 'pendente';
  b.anamneses = [
    { id: 'n1', aluno_id: b.alunos[1].id, preenchida_por: 'aluno', status: 'pendente', dados: {} },
  ];
  await entrarComo(page, INSTRUTOR);
  await ligarSupabaseFalso(page, b, { meu_perfil: () => 'instrutor' });
  await page.goto('/instrutor/#/');

  const novos = page.getByRole('list', { name: 'Novos alunos pelo link' });
  await expect(novos).toContainText('Carlos Fictício');
  await expect(novos).toContainText('só falta aceitar');
  await conferirCelular(page);
  await novos.getByRole('button', { name: 'Aceitar Carlos Fictício' }).click();
  await expect(novos).toHaveCount(0);
  expect(b.alunos[1].status).toBe('ativo');

  await page.goto('/instrutor/#/perfil');
  await page.getByRole('button', { name: 'Criar link' }).click();
  await expect(page.getByLabel('Seu link')).toContainText('/aluno/#/professor/paulo-treinos');
  await conferirCelular(page);
  await page.getByRole('button', { name: 'Desligar' }).click();
  await expect(page.getByText('Ninguém consegue se cadastrar')).toBeVisible();
  expect(b.links_publicos[0]).toMatchObject({ codigo: 'paulo-treinos', ativo: false });
  expect(erros).toEqual([]);
});
