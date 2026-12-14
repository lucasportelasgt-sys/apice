import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { gerar, treinoDoDia } from '@apice/motor';
import { formDeExemplo } from '../packages/core/src/anamnese';
import { timersDoDia } from '../packages/core/src/treino-timer';
import { conferirCelular, pngDeTeste, vigiarErros } from './ajuda';
import { bancoDoInstrutor, ID_A1, ID_FICHA_A1 } from './dados-teste';
import { entrarComo, ligarSupabaseFalso, URL_FALSA, type BancoFalso } from './supabase-falso';

const BRUNA = { id: '00000000-0000-4000-8000-0000000000b1', email: 'bruna@teste.invalid' };

const registro = (n: number, data: string, extra = {}) => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  ficha_id: ID_FICHA_A1,
  aluno_id: ID_A1,
  data,
  tipo: 'forca',
  letra: 'A',
  itens: [{ id: 'supino_barra', nome: 'Supino reto com barra', kg: 40, reps: '8' }],
  pse: 7,
  nota: null,
  km: null,
  tempo: null,
  dor: null,
  criado_em: data + 'T19:00:00Z',
  atualizado_em: data + 'T19:00:00Z',
  ...extra,
});

function banco(): BancoFalso {
  const b = bancoDoInstrutor();
  b.alunos.find((a) => a.id === ID_A1)!.user_id = BRUNA.id;
  b.registros = [
    registro(1, '2026-11-30'),
    registro(2, '2026-12-02', { tipo: 'corrida', letra: null, itens: [], km: 5, tempo: 1800 }),
    registro(3, '2026-12-01', { letra: 'B', pse: 8 }),
  ];
  b.comentarios = [
    {
      id: '00000000-0000-4000-8000-0000000000c1',
      registro_id: registro(1, '').id,
      autor: 'x',
      texto: 'Boa! Semana que vem subimos a carga.',
      lido_em: null,
      criado_em: '2026-12-01T09:00:00Z',
    },
  ];
  return b;
}

async function abrir(page: Page, b: BancoFalso, rota: string, relogioAndando = false) {
  const quando = new Date('2026-12-03T10:00:00');
  if (relogioAndando) await page.clock.install({ time: quando });
  else await page.clock.setFixedTime(quando);
  await entrarComo(page, BRUNA);
  await ligarSupabaseFalso(page, b, {
    meu_perfil: () => 'aluno',
    marcar_comentario_lido: (args, bd) => {
      bd.comentarios.find((c) => c.id === args.p_comentario)!.lido_em = '2026-12-03T10:00:00Z';
      return null;
    },
  });
  await page.goto('/aluno/#' + rota);
}

test('Início: resumo da semana com treinos, km e recorde de carga', async ({ page }) => {
  const erros = vigiarErros(page);
  const b = banco();
  // Um treino da semana anterior com carga menor: o supino desta semana vira recorde.
  b.registros.push(
    registro(4, '2026-11-23', {
      itens: [{ id: 'supino_barra', nome: 'Supino reto com barra', kg: 35, reps: '8' }],
    }),
  );
  await abrir(page, b, '/');
  const cartao = page.locator('section', {
    has: page.getByRole('heading', { name: 'Sua semana' }),
  });
  await expect(cartao).toBeVisible();
  await expect(cartao).toContainText('De 30/11/2026 a 06/12/2026');
  await expect(cartao).toContainText(/3 de \d+ treinos feitos/);
  await expect(cartao).toContainText('5 km corridos');
  await expect(cartao.getByRole('list', { name: 'Recordes da semana' })).toContainText(
    'Supino reto com barra: 40 kg (antes 35 kg)',
  );
  await conferirCelular(page);
  expect(erros).toEqual([]);
});

const PNG_TESTE = pngDeTeste();

test('Fotos de evolução: autoriza, envia, vê e apaga', async ({ page }) => {
  const erros = vigiarErros(page);
  const b = banco();
  b.fotos = [];
  await abrir(page, b, '/evolucao');
  await page.getByRole('tab', { name: 'Fotos' }).click();
  await expect(page.getByText('Nenhuma foto ainda.')).toBeVisible();
  // Sem autorizar, não aparece o envio.
  await expect(page.getByText('Tirar ou escolher foto')).toHaveCount(0);
  await page.getByLabel('Autorizo guardar as minhas fotos de evolução no app.').check();
  await page.getByLabel('Ângulo').selectOption('lado');
  await page.locator('input[type=file]').setInputFiles({
    name: 'foto.png',
    mimeType: 'image/png',
    buffer: PNG_TESTE,
  });
  await expect(page.getByText('Foto guardada.')).toBeVisible();
  expect(b.fotos).toHaveLength(1);
  expect(b.fotos[0]).toMatchObject({ aluno_id: ID_A1, angulo: 'lado', data: '2026-12-03' });
  const arquivos = (b['storage.objects'] ?? []).filter((o) => o.bucket_id === 'fotos');
  expect(arquivos).toHaveLength(1);
  expect(String(arquivos[0].name)).toMatch(new RegExp('^' + ID_A1 + '/2026-12-03-lado-'));
  await expect(page.getByRole('img', { name: 'Foto: Lado, 03/12/2026' })).toBeVisible();
  await conferirCelular(page);

  await page.getByRole('button', { name: 'Apagar a foto Lado, 03/12/2026' }).click();
  await page.getByRole('button', { name: 'Apagar a foto', exact: true }).click();
  await expect(page.getByText('Foto apagada.')).toBeVisible();
  expect(b.fotos).toHaveLength(0);
  expect((b['storage.objects'] ?? []).filter((o) => o.bucket_id === 'fotos')).toHaveLength(0);
  expect(erros).toEqual([]);
});

test('Evolução: recado do professor, calendário, histórico e gráficos', async ({ page }) => {
  const erros = vigiarErros(page);
  const b = banco();
  await abrir(page, b, '/evolucao');

  await expect(page.getByRole('heading', { name: 'Recados do professor' })).toBeVisible();
  await expect(page.getByText('Boa! Semana que vem subimos a carga.').first()).toBeVisible();
  await expect(page.getByRole('img', { name: /^30\/11\/2026: treino feito/ })).toBeVisible();
  await expect(page.getByRole('img', { name: /^03\/12\/2026: treino de hoje/ })).toBeVisible();
  await conferirCelular(page);

  await page.getByRole('button', { name: 'Entendi' }).click();
  await expect(page.getByRole('heading', { name: 'Recados do professor' })).toHaveCount(0);
  expect(b.comentarios[0].lido_em).not.toBeNull();

  const treino = page.locator('.ap-ev-treino', { hasText: 'Treino A' });
  await treino.locator('summary').click();
  await expect(treino.getByText('Supino reto com barra: 40 kg × 8')).toBeVisible();
  await expect(treino.getByText(/Boa! Semana que vem/)).toBeVisible();
  await expect(page.locator('.ap-ev-treino', { hasText: 'Corrida' })).toContainText('30:00');
  await conferirCelular(page);

  await page.getByRole('tab', { name: 'Gráficos' }).click();
  await expect(page.getByRole('heading', { name: 'Quilômetros por semana' })).toBeVisible();
  await expect(page.getByText('Esforço (PSE)')).toBeVisible();
  // Carga por exercício: escolhe o exercício e vê o recorde e o gráfico
  const carga = page
    .locator('section, .ap-cartao', {
      has: page.getByRole('heading', { name: 'Carga por exercício' }),
    })
    .first();
  await expect(carga.getByLabel('Exercício')).toHaveValue('Supino reto com barra');
  await expect(carga.getByText('Recorde:')).toContainText('40 kg em 30/11/2026');
  await expect(carga.getByText('Supino reto com barra', { exact: true })).toBeVisible();
  await conferirCelular(page);
  expect(erros).toEqual([]);
});

test('Timer livre: inicia, pausa, pula e termina', async ({ page }) => {
  const erros = vigiarErros(page);
  await abrir(page, banco(), '/timer', true);
  await expect(page.getByRole('heading', { name: 'Modo livre' })).toBeVisible();
  await page.getByLabel('Exercícios').fill('2');
  await page.getByLabel('Voltas', { exact: true }).fill('1');
  await page.getByLabel('Execução (s)').fill('20');
  await conferirCelular(page);
  await page.getByRole('button', { name: '▶ Iniciar treino livre' }).click();

  const tempo = page.getByRole('timer');
  await expect(tempo).toBeVisible();
  await conferirCelular(page);
  await page.getByRole('button', { name: 'Pausar' }).click();
  const parado = await tempo.textContent();
  await page.clock.runFor(5000);
  await expect(tempo).toHaveText(parado!);
  await page.getByRole('button', { name: 'Continuar' }).click();

  await page.getByRole('button', { name: /Pular/ }).click(); // sai da preparação
  await expect(page.getByRole('heading', { name: 'Exercício 1' })).toBeVisible();
  await page.clock.runFor(90_000);
  await expect(page.getByRole('heading', { name: /Treino concluído/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Marcar treino como feito' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Voltar ao timer' }).click();

  // Parar no meio pede confirmação
  await page.getByRole('button', { name: 'Descanso de 1 min', exact: false }).first().click();
  await page.getByRole('button', { name: 'Parar' }).click();
  await conferirCelular(page);
  await page.getByRole('button', { name: 'Sim, parar' }).click();
  await expect(page.getByRole('heading', { name: 'Modo livre' })).toBeVisible();
  expect(erros).toEqual([]);
});

test('Timer da corrida do dia: do treino até marcar como feito', async ({ page }) => {
  const b = banco();
  const anamnese = { ...formDeExemplo('ex1', '2026-11-30'), modalidade: 'ambos' as const };
  const { plano } = gerar(anamnese);
  Object.assign(b.fichas[0], { anamnese, plano, inicio: plano.inicio, semanas: plano.semanas });
  const dia = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'].find((d) =>
    timersDoDia(plano, treinoDoDia(plano, d)).some((t) => t.tipo === 'corrida'),
  )!;
  expect(dia).toBeTruthy();

  await abrir(page, b, '/', true);
  await page.getByRole('tab', { name: 'Corrida' }).click();
  await page.getByRole('button', { name: 'Abrir no timer' }).click();
  await expect(page.getByText(/^Corrida: /)).toBeVisible();

  await page.goto('/aluno/#/timer?dia=' + dia);
  await page.locator('.ap-timer-opcao', { hasText: 'Corrida' }).getByRole('button').click();
  await expect(page.getByRole('timer')).toBeVisible();
  for (let i = 0; i < 60; i++) {
    const pular = page.getByRole('button', { name: /Pular/ });
    if (!(await pular.count())) break;
    await pular.click();
    await page.clock.runFor(200);
  }
  await page.getByRole('button', { name: 'Marcar treino como feito' }).click();
  await expect(page).toHaveURL(new RegExp(`/treino/${dia}/corrida$`));
});

test('Sem internet: o app abre com o que está salvo no celular', async ({ page }) => {
  await abrir(page, banco(), '/');
  await expect(page.getByRole('heading', { name: /^Semana 1 de 8/ })).toBeVisible();

  // Dias depois, sem internet e com o acesso já vencido
  await page.clock.setFixedTime(new Date(Date.now() + 3 * 86400000));
  await page.addInitScript(() =>
    Object.defineProperty(Navigator.prototype, 'onLine', { get: () => false }),
  );
  await page.route(URL_FALSA + '/**', (r) => r.abort('internetdisconnected'));
  await page.reload();
  await expect(page.getByText('Olá, Bruna')).toBeVisible();
  await expect(page.getByText(/Sem internet: mostrando/)).toBeVisible();
  await conferirCelular(page);

  // Sair apaga a cópia deste celular
  await page.getByRole('link', { name: 'Perfil' }).click();
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('apice-copia:'))),
    )
    .toEqual([]);
});

test('Perfil: baixar meus dados (LGPD)', async ({ page }) => {
  await abrir(page, banco(), '/perfil');
  const baixando = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar meus dados' }).click();
  const arquivo = await baixando;
  expect(arquivo.suggestedFilename()).toBe('meus-dados-apice-2026-12-03.json');
  const json = JSON.parse(await readFile(await arquivo.path(), 'utf8'));
  expect(json.dados.registros).toHaveLength(3);
  expect(json.dados.cadastro[0].nome).toContain('Bruna');
  await expect(page.getByText(/Arquivo baixado/)).toBeVisible();
  await conferirCelular(page);
});
