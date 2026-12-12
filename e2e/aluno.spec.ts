import fs from 'node:fs';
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
  await expect(page.getByRole('list', { name: 'Etapas do cadastro' })).toContainText('1Conta');
  await form.getByLabel(/^Crie uma senha/).fill('curta');
  await form.getByLabel('Confirme a senha', { exact: true }).fill('curta');
  await form.getByRole('button', { name: 'Criar conta e aceitar' }).click();
  await expect(page.getByText('A senha precisa ter pelo menos 8')).toBeVisible();
  await form.getByLabel(/^Crie uma senha/).fill('senha-de-teste-1');
  // Confirmação diferente: avisa e não cria a conta
  await form.getByLabel('Confirme a senha', { exact: true }).fill('senha-de-teste-2');
  await expect(form.getByText('As senhas ainda não são iguais')).toBeVisible();
  await form.getByRole('button', { name: 'Criar conta e aceitar' }).click();
  await expect(page.getByText('As duas senhas não são iguais')).toBeVisible();
  expect(banco['auth.signup']).toBeUndefined();
  // O olho mostra o que foi digitado
  await form.getByRole('button', { name: 'Mostrar confirme a senha' }).click();
  await expect(form.getByLabel('Confirme a senha', { exact: true })).toHaveAttribute(
    'type',
    'text',
  );
  await form.getByLabel('Confirme a senha', { exact: true }).fill('senha-de-teste-1');
  await expect(form.getByText('✓ As senhas são iguais')).toBeVisible();
  await conferirCelular(page);
  await form.getByRole('button', { name: 'Criar conta e aceitar' }).click();

  await expect(page.getByText('Olá, Carlos')).toBeVisible();
  await expect(page.getByText('Pronto! A sua conta está ligada')).toBeVisible();
  await expect(page.getByText('Coloque o Ápice na tela inicial')).toBeVisible();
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
  await form.getByLabel(/^Crie uma senha/).fill('senha-de-teste-1');
  await form.getByLabel('Confirme a senha', { exact: true }).fill('senha-de-teste-1');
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
  await entrar.getByLabel('Senha', { exact: true }).fill('senha-de-teste-1');
  await entrar.getByRole('button', { name: 'Entrar e aceitar' }).click();
  await expect(page.getByText('Olá, Carlos')).toBeVisible();
  expect(banco.alunos.find((a) => a.id === ID_A2)?.user_id).toBe(NOVO.id);
});

test('Convite: "Já tenho conta" entra com o código de 6 números do e-mail', async ({ page }) => {
  const erros = vigiarErros(page);
  const banco = bancoComConvite();
  await abrir(page, banco);
  await page.getByRole('button', { name: 'Já tenho conta' }).click();
  await page.getByRole('button', { name: 'Com código no e-mail' }).click();
  const entrar = page.getByRole('form', { name: 'Entrar' });
  await entrar.getByLabel('E-mail').fill(NOVO.email);
  await entrar.getByRole('button', { name: 'Enviar código' }).click();
  await expect(entrar.getByText(`Enviamos o código para ${NOVO.email}`)).toBeVisible();
  expect(banco['auth.otp']).toEqual([{ email: NOVO.email }]);
  await conferirCelular(page);

  // Código errado: avisa em português
  await entrar.getByLabel('Código de 6 números').fill('000000');
  await entrar.getByRole('button', { name: 'Entrar e aceitar' }).click();
  await expect(page.getByText(/Código errado ou vencido/)).toBeVisible();

  await entrar.getByLabel('Código de 6 números').fill('123 456');
  await entrar.getByRole('button', { name: 'Entrar e aceitar' }).click();
  await expect(page.getByText('Olá, Carlos')).toBeVisible();
  expect(banco.alunos.find((a) => a.id === ID_A2)?.user_id).toBe(NOVO.id);
  expect(erros).toEqual([]);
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
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  expect(erros).toEqual([]);
});

/** Aluno a2 já ligado à conta NOVO, com a anamnese pedida pelo professor. */
function bancoComPedido(comTermo = true): BancoFalso {
  const b = bancoDoInstrutor();
  b.alunos.find((a) => a.id === ID_A2)!.user_id = NOVO.id;
  b.anamneses = [
    {
      id: '00000000-0000-4000-8000-0000000000b1',
      aluno_id: ID_A2,
      preenchida_por: 'aluno',
      status: 'rascunho',
      dados: { nome: 'Carlos Fictício', sexo: 'M' },
      parq: null,
      criada_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString(),
      revisada_em: null,
    },
  ];
  b.termos = comTermo
    ? [
        {
          versao: '0.1',
          texto: fs.readFileSync(new URL('../docs/termo-v0.1.md', import.meta.url), 'utf8'),
          publicado_em: new Date().toISOString(),
        },
      ]
    : [];
  b.consentimentos = [];
  return b;
}

test('Anamnese: aceita o termo, preenche por etapas e envia ao professor', async ({ page }) => {
  const erros = vigiarErros(page);
  const banco = bancoComPedido();
  await entrarComo(page, NOVO);
  await ligarSupabaseFalso(page, banco, rpcsDoAluno(NOVO.id));
  await page.goto('/aluno/#/');
  await page.getByRole('link', { name: 'Preencher anamnese' }).click();

  // Termo: só aceita depois de marcar "Li e concordo"
  await expect(page.getByRole('heading', { name: 'Antes de começar' })).toBeVisible();
  await expect(page.getByText(/Responsável pelos seus dados/)).toContainText(
    'Paulo Teste (Paulo Treinos)',
  );
  const termo = page.getByRole('document', { name: 'Termo de consentimento' });
  await expect(termo.getByRole('heading', { name: 'Os seus direitos' })).toBeVisible();
  const aceitar = page.getByRole('button', { name: 'Aceitar e continuar' });
  await expect(aceitar).toBeDisabled();
  await conferirCelular(page);
  await page.getByLabel(/Li e concordo com o termo \(versão 0\.1\)/).check();
  await aceitar.click();
  await expect.poll(() => banco.consentimentos.length).toBe(1);
  expect(banco.consentimentos[0]).toMatchObject({
    aluno_id: ID_A2,
    termo_versao: '0.1',
    aceito_por: NOVO.id,
  });

  // Etapas (homem: sem a seção de gestação; os testes físicos ficam com o professor)
  await expect(page.getByText('Etapa 1 de 6: Seus dados e medidas')).toBeVisible();
  await expect(page.getByLabel('Nome completo')).toHaveValue('Carlos Fictício');
  await page.getByLabel('Peso (kg)').fill('80');
  await conferirCelular(page);
  await page.getByRole('button', { name: 'Próxima' }).click();
  await expect(page.getByText('Etapa 2 de 6: Triagem de saúde (PAR-Q)')).toBeVisible();
  await page.getByRole('radiogroup', { name: /^1./ }).getByRole('radio', { name: 'Sim' }).check();
  await expect(page.getByRole('alert')).toContainText('liberação médica');
  for (const t of ['Dores e lesões', 'Histórico e rotina', 'Objetivo']) {
    await page.getByRole('button', { name: 'Próxima' }).click();
    await expect(page.getByText(new RegExp(': ' + t + '$'))).toBeVisible();
  }
  await expect(page.getByText('Testes físicos')).toHaveCount(0);
  await expect(page.getByText(/Periodização/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Próxima' }).click();
  await expect(page.getByText('Etapa 6 de 6: Conferir e enviar')).toBeVisible();
  await expect(page.getByText(/peça a liberação para fazer exercícios/)).toBeVisible();
  await page.getByRole('button', { name: 'Enviar ao professor' }).click();

  await expect(page.getByText('Anamnese enviada! O seu professor vai revisar')).toBeVisible();
  // Última etapa do cadastro: colocar o app na tela inicial
  await expect(page.getByText('Último passo: coloque o Ápice na tela inicial')).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Etapas do cadastro' }).locator('[aria-current="step"]'),
  ).toContainText('Instalar');
  const an = banco.anamneses[0];
  expect(an.status).toBe('pendente');
  expect(an.dados).toMatchObject({ nome: 'Carlos Fictício', peso: 80 });
  expect((an.parq as boolean[])[0]).toBe(true);
  await conferirCelular(page);

  // No início, aparece como enviada
  await page.getByRole('link', { name: '← Início' }).click();
  await expect(page.getByText('Anamnese enviada. O seu professor vai revisar')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Preencher anamnese' })).toHaveCount(0);
  expect(erros).toEqual([]);
});

test('Anamnese: sem termo publicado, não pede dados de saúde', async ({ page }) => {
  const erros = vigiarErros(page);
  const banco = bancoComPedido(false);
  await entrarComo(page, NOVO);
  await ligarSupabaseFalso(page, banco, rpcsDoAluno(NOVO.id));
  await page.goto('/aluno/#/anamnese');
  await expect(page.getByText(/termo de uso dos dados ainda não foi publicado/)).toBeVisible();
  await expect(page.getByLabel('Peso (kg)')).toHaveCount(0);
  await conferirCelular(page);
  expect(erros).toEqual([]);
});
