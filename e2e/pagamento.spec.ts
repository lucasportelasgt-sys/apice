// Pagamento pelo Mercado Pago, com a função do Supabase imitada (nenhum pagamento de verdade).
import { expect, test } from '@playwright/test';
import { conferirCelular, vigiarErros } from './ajuda';
import { bancoDoInstrutor, ID_A1, INSTRUTOR } from './dados-teste';
import { entrarComo, ligarSupabaseFalso, type BancoFalso, type FuncaoRpc } from './supabase-falso';

const ALUNA = { id: '00000000-0000-4000-8000-0000000000e1', email: 'bruna@teste.invalid' };

function banco(): BancoFalso {
  const b = bancoDoInstrutor();
  b.alunos[0].user_id = ALUNA.id;
  b.instrutores[0].mp_ativo = true;
  b.planos = [
    { instrutor_id: INSTRUTOR.id, modalidade: 'corrida', valor: 100, ativo: true },
    { instrutor_id: INSTRUTOR.id, modalidade: 'combo', valor: 150, ativo: true },
  ];
  return b;
}

const assinatura = (status: string) => ({
  id: 's1',
  aluno_id: ID_A1,
  instrutor_id: INSTRUTOR.id,
  plano: 'Corrida',
  valor: 100,
  status,
  proxima_cobranca: '2027-01-11',
  criado_em: '2026-12-11T00:00:00Z',
});

test('Aluno: escolhe o plano, gera o Pix e vê que caiu', async ({ page }) => {
  const erros = vigiarErros(page);
  const b = banco();
  let caiu = false;
  const mes = new Date().toLocaleDateString('sv-SE').slice(0, 7);
  const funcao: FuncaoRpc = (a, x) => {
    if (a.acao === 'pix') {
      x.pedido = [a];
      return { codigo: '000201PIXDETESTE', link: null, valor: 150, referencia: mes };
    }
    if (caiu)
      x.pagamentos = [
        {
          id: 'p1',
          aluno_id: ID_A1,
          referencia: mes,
          valor: 150,
          pago_em: mes + '-01',
          metodo: 'pix',
        },
      ];
    return { falhas: 0 };
  };
  await entrarComo(page, ALUNA);
  await ligarSupabaseFalso(page, b, { meu_perfil: () => 'aluno', 'funcao:mercado-pago': funcao });
  await page.goto('/aluno/#/');
  await expect(page.getByText('Falta escolher o seu plano')).toBeVisible();
  await page.getByRole('link', { name: 'Pagar', exact: true }).click();
  await page.getByLabel('Escolha o plano').selectOption('combo');
  await conferirCelular(page);
  await page.screenshot({ path: 'test-results/pagar.png', fullPage: true });
  await page.getByRole('button', { name: 'Gerar Pix' }).click();
  await expect(page.getByLabel('Código do Pix')).toHaveText('000201PIXDETESTE');
  expect(b.pedido[0]).toEqual({ acao: 'pix', modalidade: 'combo' });
  await conferirCelular(page);
  await page.screenshot({ path: 'test-results/pix.png', fullPage: true });
  await page.getByRole('button', { name: 'Já paguei' }).click();
  await expect(page.getByText('O Pix ainda não caiu')).toBeVisible();
  caiu = true;
  await page.getByRole('button', { name: 'Já paguei' }).click();
  await expect(page.getByText('Pix recebido')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Pagamentos feitos' })).toContainText('R$ 150,00');
  expect(erros).toEqual([]);
});

test('Aluno: volta do Mercado Pago na tela certa e cancela a assinatura', async ({ page }) => {
  const b = banco();
  b.assinaturas = [assinatura('ativa')];
  const funcao: FuncaoRpc = (a, x) => {
    if (a.acao === 'cancelar') x.assinaturas[0].status = 'cancelada';
    return { ok: true };
  };
  await entrarComo(page, ALUNA);
  await ligarSupabaseFalso(page, b, { meu_perfil: () => 'aluno', 'funcao:mercado-pago': funcao });
  await page.goto('/aluno/?pagamento=1&preapproval_id=x');
  await expect(page.getByText('próxima cobrança em')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gerar Pix' })).toHaveCount(0);
  await conferirCelular(page);
  await page.getByRole('button', { name: 'Cancelar assinatura' }).click();
  await page.getByRole('button', { name: 'Sim, cancelar' }).click();
  await expect(page.getByText('não será mais cobrado.').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gerar Pix' })).toBeVisible();
});

test('Aluno: o erro da função aparece em português; isento e desligado não pagam', async ({
  page,
}) => {
  const b = banco();
  const funcao: FuncaoRpc = () => {
    throw new Error('Aviso de teste da função.');
  };
  await entrarComo(page, ALUNA);
  await ligarSupabaseFalso(page, b, { meu_perfil: () => 'aluno', 'funcao:mercado-pago': funcao });
  await page.goto('/aluno/#/pagamento');
  await page.getByRole('button', { name: 'Assinar no cartão' }).click();
  await expect(page.getByText('Aviso de teste da função.')).toBeVisible();
  b.alunos[0].financeiro = { tipo: 'familia' };
  await page.reload();
  await expect(page.getByText('Você não precisa pagar')).toBeVisible();
  b.instrutores[0].mp_ativo = false;
  await page.reload();
  await expect(page.getByText('ainda não recebe pagamentos pelo app')).toBeVisible();
});

test('Instrutor: salva os preços, liga o pagamento e cancela a assinatura do aluno', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  const b = banco();
  b.planos = [];
  b.instrutores[0].mp_ativo = false;
  b.assinaturas = [assinatura('ativa')];
  b.pagamentos = [
    {
      id: 'p1',
      aluno_id: ID_A1,
      referencia: '2026-12',
      valor: 100,
      pago_em: '2026-12-11',
      metodo: 'cartao',
      mp_id: '9',
    },
  ];
  const pedidos: unknown[] = [];
  const funcao: FuncaoRpc = (a, x) => {
    pedidos.push(a);
    if (a.acao === 'cancelar') x.assinaturas[0].status = 'cancelada';
    return { ok: true };
  };
  await entrarComo(page, INSTRUTOR);
  await ligarSupabaseFalso(page, b, {
    meu_perfil: () => 'instrutor',
    'funcao:mercado-pago': funcao,
  });
  await page.goto('/instrutor/#/perfil');
  const form = page.getByRole('form', { name: 'Receber pelo Mercado Pago' });
  await form.getByLabel('Musculação (R$ por mês)').fill('130,50');
  await form.getByLabel('Corrida (R$ por mês)', { exact: true }).fill('');
  await conferirCelular(page);
  await form.screenshot({ path: 'test-results/precos.png' });
  await form.getByRole('button', { name: 'Ligar pagamento' }).click();
  await expect(form.getByText('ligado', { exact: true })).toBeVisible();
  expect(b.instrutores[0].mp_ativo).toBe(true);
  expect(b.planos.map((p) => [p.modalidade, p.valor])).toEqual([
    ['musculacao', 130.5],
    ['combo', 180],
  ]);

  await page.goto(`/instrutor/#/alunos/${ID_A1}`);
  const grupo = page.getByRole('group', { name: 'Assinatura no cartão' });
  await expect(grupo).toContainText('ativa');
  await expect(page.getByRole('list', { name: 'Pagamentos' })).toContainText('Mercado Pago');
  await expect(page.getByRole('button', { name: /Apagar pagamento/ })).toHaveCount(0);
  await conferirCelular(page);
  await grupo.getByRole('button', { name: 'Cancelar assinatura' }).click();
  await grupo.getByRole('button', { name: 'Sim, cancelar assinatura' }).click();
  await expect(grupo).toHaveCount(0);
  expect(pedidos).toContainEqual({ acao: 'cancelar', aluno_id: ID_A1 });
  expect(erros).toEqual([]);
});
