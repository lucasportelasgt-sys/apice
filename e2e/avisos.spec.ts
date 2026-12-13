import { expect, test, type Page } from '@playwright/test';
import { conferirCelular, vigiarErros } from './ajuda';
import { bancoDoInstrutor, ID_A1, INSTRUTOR, RPCS_INSTRUTOR } from './dados-teste';
import { entrarComo, ligarSupabaseFalso, type BancoFalso } from './supabase-falso';

const BRUNA = { id: '00000000-0000-4000-8000-0000000000b1', email: 'bruna@teste.invalid' };
const ENDERECO = 'https://fcm.googleapis.com/fcm/send/teste';

/** Celular de mentira: permite avisos e devolve uma inscrição fixa (sem falar com o Google). */
async function celularComAvisos(page: Page) {
  await page.addInitScript((endereco) => {
    let inscrito = false;
    const sub = {
      endpoint: endereco,
      toJSON: () => ({ endpoint: endereco, keys: { p256dh: 'chave-p256dh', auth: 'chave-auth' } }),
      unsubscribe: async () => {
        inscrito = false;
        return true;
      },
    };
    const pm = {
      subscribe: async () => {
        inscrito = true;
        return sub;
      },
      getSubscription: async () => (inscrito ? sub : null),
    };
    const reg = { pushManager: pm };
    Object.defineProperty(window, 'PushManager', { value: function PushManager() {} });
    Object.defineProperty(Notification, 'permission', { get: () => 'default' });
    Notification.requestPermission = async () => 'granted';
    Object.defineProperty(navigator, 'serviceWorker', {
      value: {
        ready: Promise.resolve(reg),
        getRegistration: async () => reg,
        register: async () => reg,
        addEventListener: () => {},
        controller: null,
      },
    });
  }, ENDERECO);
}

function funcaoAvisos(pedidos: string[]) {
  return (corpo: { acao: string }) => {
    pedidos.push(corpo.acao);
    if (corpo.acao === 'chave') return { chave: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORc' };
    if (corpo.acao === 'teste') return { enviados: 1 };
    return { ok: true };
  };
}

test('Aluno liga o lembrete de treino, muda o horário, testa e desliga', async ({ page }) => {
  const erros = vigiarErros(page);
  await celularComAvisos(page);
  await entrarComo(page, BRUNA);
  const b = bancoDoInstrutor();
  b.alunos.find((a) => a.id === ID_A1)!.user_id = BRUNA.id;
  const pedidos: string[] = [];
  const banco: BancoFalso = await ligarSupabaseFalso(page, b, {
    meu_perfil: () => 'aluno',
    'funcao:avisos': funcaoAvisos(pedidos),
  });
  await page.goto('/aluno/#/perfil');
  const cartao = page.locator('.ap-cartao').filter({ hasText: 'Lembrete de treino' });
  await cartao.getByLabel('Horário do lembrete').fill('06:30');
  await cartao.getByRole('button', { name: 'Ligar lembrete' }).click();
  await expect(cartao).toContainText('Lembrete ligado para as 06:30');
  expect(banco.lembretes_aparelhos).toEqual([
    expect.objectContaining({
      endereco: ENDERECO,
      aluno_id: ID_A1,
      hora: '06:30',
      p256dh: 'chave-p256dh',
      auth: 'chave-auth',
    }),
  ]);
  await conferirCelular(page);

  await cartao.getByLabel('Horário do lembrete').fill('18:00');
  await cartao.getByLabel('Horário do lembrete').blur();
  await expect(cartao).toContainText('agora é às 18:00');
  expect(banco.lembretes_aparelhos[0].hora).toBe('18:00');

  await cartao.getByRole('button', { name: 'Testar' }).click();
  await expect(cartao).toContainText('Lembrete de teste enviado');
  expect(pedidos).toEqual(['chave', 'teste']);

  await cartao.getByRole('button', { name: 'Desligar' }).click();
  await expect(cartao.getByRole('button', { name: 'Ligar lembrete' })).toBeVisible();
  expect(banco.lembretes_aparelhos).toEqual([]);
  expect(erros).toEqual([]);
});

test('Instrutor liga os avisos e escolhe o aviso de dor', async ({ page }) => {
  const erros = vigiarErros(page);
  await celularComAvisos(page);
  await entrarComo(page, INSTRUTOR);
  const pedidos: string[] = [];
  const banco = await ligarSupabaseFalso(page, bancoDoInstrutor(), {
    ...RPCS_INSTRUTOR,
    'funcao:avisos': funcaoAvisos(pedidos),
  });
  await page.goto('/instrutor/#/perfil');
  const cartao = page.locator('.ap-cartao').filter({ hasText: 'Avisos no celular' });
  await cartao.getByRole('button', { name: 'Ligar avisos' }).click();
  const dor = cartao.getByLabel('Avisar também quando um aluno registrar dor');
  await expect(dor).toBeChecked();
  expect(banco.avisos_aparelhos).toEqual([
    expect.objectContaining({ endereco: ENDERECO, p256dh: 'chave-p256dh', auth: 'chave-auth' }),
  ]);
  await dor.uncheck();
  await expect(dor).not.toBeChecked();
  await expect.poll(() => banco.avisos_aparelhos[0].dor).toBe(false);
  await conferirCelular(page);
  expect(erros).toEqual([]);
});
