import { expect, test, type Page } from '@playwright/test';
import { conferirCelular, vigiarErros } from './ajuda';
import { bancoDoInstrutor, INSTRUTOR } from './dados-teste';
import {
  entrarComo,
  ligarSupabaseFalso,
  type AuthFalso,
  type BancoFalso,
  type FuncaoRpc,
} from './supabase-falso';

/** Pessoa nova (fictícia) que recebe o convite. */
const NOVO = { id: '00000000-0000-4000-8000-0000000000e1', email: 'novo.aluno@teste.invalid' };
const ID_A2 = '00000000-0000-4000-8000-0000000000a2';
const TOKEN = 'convite0123456789abcdef';

function bancoComConvite(expira = new Date(Date.now() + 5 * 86400000)): BancoFalso {
  const b = bancoDoInstrutor();
  b.convites = [
    {
      token: TOKEN,
      instrutor_id: INSTRUTOR.id,
      aluno_id: ID_A2,
      email: null,
      criado_em: new Date().toISOString(),
      expira_em: expira.toISOString(),
      usado_em: null,
      usado_por: null,
    },
  ];
  return b;
}

/** As duas funções do banco, imitando supabase/migrations (aceitar_convite e meu_perfil). */
function rpcsDoAluno(uid: string): Record<string, FuncaoRpc> {
  return {
    meu_perfil: (_a, banco) => (banco.alunos.some((a) => a.user_id === uid) ? 'aluno' : null),
    aceitar_convite: (args, banco) => {
      const c = banco.convites.find((x) => x.token === args.p_token);
      if (!c) throw new Error('Convite não encontrado.');
      if (c.usado_em) throw new Error('Este convite já foi usado.');
      if (new Date(String(c.expira_em)) < new Date())
        throw new Error('Este convite expirou. Peça um novo ao seu professor.');
      const aluno = banco.alunos.find((a) => a.id === c.aluno_id)!;
      if (aluno.user_id) throw new Error('Este cadastro de aluno já tem uma conta.');
      aluno.user_id = uid;
      c.usado_em = new Date().toISOString();
      c.usado_por = uid;
      return c.aluno_id;
    },
  };
}

async function abrir(page: Page, banco: BancoFalso, auth: AuthFalso = { usuario: NOVO }) {
  await ligarSupabaseFalso(page, banco, rpcsDoAluno(NOVO.id), auth);
  await page.goto('/aluno/#/convite/' + TOKEN);
}

test('Convite: cria a conta pelo link e a conta fica ligada ao aluno', async ({ page }) => {
  const erros = vigiarErros(page);
  const banco = bancoComConvite();
  await abrir(page, banco);
  await expect(page.getByRole('heading', { name: 'Você recebeu um convite' })).toBeVisible();
  await conferirCelular(page);
  const form = page.getByRole('form', { name: 'Criar conta' });
  await form.getByLabel('E-mail').fill(NOVO.email);
  await form.getByLabel(/Crie uma senha/).fill('curta');
  await form.getByRole('button', { name: 'Criar conta e aceitar' }).click();
  await expect(page.getByText('A senha precisa ter pelo menos 8')).toBeVisible();
  await form.getByLabel(/Crie uma senha/).fill('senha-de-teste-1');
  await form.getByRole('button', { name: 'Criar conta e aceitar' }).click();

  await expect(page.getByRole('heading', { name: 'Olá, Carlos' })).toBeVisible();
  await expect(page.getByText('Convite aceito!')).toBeVisible();
  expect(banco.alunos.find((a) => a.id === ID_A2)?.user_id).toBe(NOVO.id);
  expect(banco.convites[0]).toMatchObject({ usado_por: NOVO.id });
  // A volta do e-mail leva o código do convite
  expect(banco['auth.signup'][0].redirect_to).toMatch(
    /\/aluno\/\?convite=convite0123456789abcdef$/,
  );
  // O código sai do aparelho e do endereço
  expect(await page.evaluate(() => localStorage.getItem('apice-convite'))).toBeNull();
  expect(page.url()).not.toContain(TOKEN);
  await conferirCelular(page);
  expect(erros).toEqual([]);
});

test('Convite: com "Confirm email" ligado, pede para confirmar o e-mail', async ({ page }) => {
  const banco = bancoComConvite();
  await abrir(page, banco, { usuario: NOVO, confirmarEmail: true });
  const form = page.getByRole('form', { name: 'Criar conta' });
  await form.getByLabel('E-mail').fill(NOVO.email);
  await form.getByLabel(/Crie uma senha/).fill('senha-de-teste-1');
  await form.getByRole('button', { name: 'Criar conta e aceitar' }).click();
  await expect(page.getByRole('heading', { name: 'Confirme o seu e-mail' })).toBeVisible();
  await expect(page.getByText(NOVO.email)).toBeVisible();
  // O código fica guardado para quando a pessoa voltar
  expect(await page.evaluate(() => localStorage.getItem('apice-convite'))).toBe(TOKEN);
  await conferirCelular(page);

  // Voltou pelo link do e-mail (outro navegador: só o ?convite=) e entra
  await page.evaluate(() => localStorage.clear());
  await page.goto('/aluno/?convite=' + TOKEN);
  await page.getByRole('button', { name: 'Já tenho conta' }).click();
  const entrar = page.getByRole('form', { name: 'Entrar' });
  await entrar.getByLabel('E-mail').fill(NOVO.email);
  await entrar.getByLabel('Senha').fill('senha-de-teste-1');
  await entrar.getByRole('button', { name: 'Entrar e aceitar' }).click();
  await expect(page.getByRole('heading', { name: 'Olá, Carlos' })).toBeVisible();
  expect(banco.alunos.find((a) => a.id === ID_A2)?.user_id).toBe(NOVO.id);
});

test('Convite vencido: avisa e pede um novo link', async ({ page }) => {
  const erros = vigiarErros(page);
  const banco = bancoComConvite(new Date(Date.now() - 86400000));
  await entrarComo(page, NOVO);
  await abrir(page, banco);
  await expect(page.getByRole('heading', { name: 'Convite não aceito' })).toBeVisible();
  await expect(page.getByText(/expirou/)).toBeVisible();
  expect(banco.alunos.find((a) => a.id === ID_A2)?.user_id).toBeNull();
  await conferirCelular(page);
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  expect(erros).toEqual([]);
});
