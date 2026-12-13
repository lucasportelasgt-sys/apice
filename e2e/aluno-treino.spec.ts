import { expect, test, type Page } from '@playwright/test';
import { gerar } from '@apice/motor';
import { formDeExemplo } from '../packages/core/src/anamnese';
import { conferirCelular, vigiarErros } from './ajuda';
import { bancoDoInstrutor, ID_A1, ID_FICHA_A1, INSTRUTOR } from './dados-teste';
import { entrarComo, ligarSupabaseFalso, URL_FALSA, type BancoFalso } from './supabase-falso';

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
      atualizado_em: '2026-11-30T19:00:00Z',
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
  await expect(supino).toContainText('2 × 6–8 · 2 min');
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

  // Rodapé: Perfil com o professor, o tema e Sair; Timer
  await page.getByRole('link', { name: 'Perfil' }).click();
  await expect(page.getByText('Paulo Teste (Paulo Treinos)')).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Tema' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sair', exact: true })).toBeVisible();
  // Instalar o app: passos do iPhone e do Android
  await page.getByRole('button', { name: 'Android' }).click();
  await expect(page.getByRole('list', { name: 'Passos no Android' })).toContainText(
    'três pontinhos',
  );
  await page.getByRole('button', { name: 'iPhone' }).click();
  await expect(page.getByRole('list', { name: 'Passos no iPhone' })).toContainText(
    'Adicionar à Tela de Início',
  );
  await conferirCelular(page);
  await page.getByRole('link', { name: 'Timer' }).click();
  await expect(page.getByRole('heading', { name: 'Modo livre' })).toBeVisible();
  await page.getByRole('link', { name: 'Treino', exact: true }).click();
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

/** Vídeo do professor (YouTube) em todos os exercícios da ficha, para abrir dentro do app. */
function comVideos(b: BancoFalso): BancoFalso {
  const plano = b.fichas[0].plano as { sessoes: { blocos: { itens: { id: string }[] }[] }[] };
  const ids = new Set(
    plano.sessoes.flatMap((s) => s.blocos.flatMap((bl) => bl.itens.map((i) => i.id))),
  );
  b.videos_exercicios = [...ids].map((id) => ({
    instrutor_id: INSTRUTOR.id,
    exercicio_id: id,
    url: 'https://youtu.be/video' + id.length,
  }));
  return b;
}

const novoRegistro = (b: BancoFalso) => b.registros.find((r) => r.data === '2026-12-03');

test('Treino em andamento: séries, descanso, vídeo, aviso de dor e finalizar com PSE', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  await page.route('https://www.youtube-nocookie.com/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<p>vídeo</p>' }),
  );
  const banco = comVideos(bancoDaBruna());
  await abrir(page, banco);
  await page.getByRole('button', { name: '▶ Começar treino' }).click();

  await expect(page.getByRole('heading', { name: /^Treino C/ })).toBeVisible();
  await expect(page.getByLabel(/^Tempo de treino/)).toBeVisible();
  const primeiro = page.locator('.ap-al-exa').first();
  const nome = (await primeiro.locator('h2').textContent())!;
  await conferirCelular(page);

  // Série 1: repetições e feito; o descanso começa sozinho
  await primeiro.getByLabel(`Repetições da série 1 de ${nome}`).fill('10');
  await primeiro.getByRole('button', { name: `Série 1 de ${nome} feita` }).click();
  await expect(page.getByRole('status')).toContainText('Descanso');
  // Letras grandes para ler na academia: carga e reps com 28 px, descanso com 40 px
  const tamanho = (l: ReturnType<typeof page.locator>) =>
    l.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(await tamanho(primeiro.getByLabel(`Repetições da série 1 de ${nome}`))).toBe(28);
  expect(await tamanho(primeiro.getByLabel(`Carga da série 1 de ${nome}`))).toBe(28);
  expect(await tamanho(page.getByRole('status').locator('b'))).toBe(40);
  await conferirCelular(page);
  await page.getByRole('button', { name: 'Pular' }).click();
  await expect(page.getByRole('status')).toHaveCount(0);

  // Adicionar série
  const antes = await primeiro.locator('.ap-al-serie:not(.ap-al-serie--cab)').count();
  await primeiro.getByRole('button', { name: '+ Adicionar série' }).click();
  await expect(primeiro.locator('.ap-al-serie:not(.ap-al-serie--cab)')).toHaveCount(antes + 1);

  // Vídeo dentro do app
  await primeiro.getByRole('button', { name: `Ver vídeo de ${nome}` }).click();
  const janela = page.getByRole('dialog', { name: nome });
  await expect(janela.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\//);
  await janela.getByRole('button', { name: 'Fechar' }).click();

  // Avisar o professor: dor forte no joelho
  await page.getByRole('button', { name: 'Avisar o professor' }).click();
  const aviso = page.getByRole('dialog', { name: 'Avisar o professor' });
  await aviso.getByRole('button', { name: 'Senti dor' }).click();
  await aviso.getByLabel('Onde dói?').selectOption('joelho');
  await aviso.getByRole('radio', { name: '8' }).click();
  await expect(aviso.getByText(/Dor forte: pare este exercício/)).toBeVisible();
  await conferirCelular(page);
  await aviso.getByRole('button', { name: 'Enviar aviso' }).click();
  await expect(page.getByText('Aviso enviado ao professor.')).toBeVisible();
  await expect.poll(() => novoRegistro(banco)?.dor).toEqual([{ regiao: 'joelho', intensidade: 8 }]);

  // Finalizar: resumo e esforço em carinhas
  await page.getByRole('button', { name: 'Finalizar treino' }).click();
  await expect(page.getByRole('heading', { name: 'Fim do treino' })).toBeVisible();
  await expect(page.getByText(/^1 de \d+$/)).toBeVisible();
  const salvar = page.getByRole('button', { name: 'Salvar treino' });
  await expect(salvar).toBeDisabled();
  await page.getByRole('radio', { name: '7: Difícil' }).click();
  await page.getByLabel('Recado para o professor (opcional)').fill('Foi puxado hoje');
  await conferirCelular(page);
  await salvar.click();
  await expect(page.getByRole('heading', { name: 'Treino salvo!' })).toBeVisible();
  await expect(page.getByText('Enviado ao professor')).toBeVisible();

  const r = novoRegistro(banco)!;
  expect(banco.registros.filter((x) => x.data === '2026-12-03')).toHaveLength(1);
  expect(r).toMatchObject({ tipo: 'forca', letra: 'C', pse: 7, origem: 'aluno', aluno_id: ID_A1 });
  expect(r.nota).toContain('Senti dor (Joelho, 8/10)');
  expect(r.nota).toContain('Foi puxado hoje');
  expect(r.itens).toEqual([
    expect.objectContaining({ nome, reps: '10', series: [expect.objectContaining({ reps: 10 })] }),
  ]);

  // De volta ao início
  await page.getByRole('button', { name: 'Voltar ao início' }).click();
  await expect(page.getByRole('heading', { name: /^Semana 1 de 8/ })).toBeVisible();
  expect(erros).toEqual([]);
});

test('Treino em andamento: pausar, continuar e zerar o tempo', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-03T10:00:00') });
  await entrarComo(page, BRUNA);
  await ligarSupabaseFalso(page, bancoDaBruna(), { meu_perfil: () => 'aluno' });
  await page.goto('/aluno/#/');
  await page.getByRole('button', { name: '▶ Começar treino' }).click();
  const tempo = page.locator('.ap-al-relogio');
  await expect(tempo).toBeVisible();
  await page.clock.runFor(65_000);
  await expect(tempo).toHaveText(/^0?1:0[4-8]$/);
  await page.getByRole('button', { name: 'Pausar' }).click();
  const parado = (await tempo.textContent())!;
  await page.clock.runFor(120_000);
  await expect(tempo).toHaveText(parado);
  await conferirCelular(page);
  await page.mouse.wheel(0, 400);
  await page.clock.runFor(500);
  await expect(page.getByRole('button', { name: 'Continuar' })).toBeInViewport();
  // Pausado continua pausado mesmo fechando o app
  await page.reload();
  await page.clock.runFor(5_000);
  await expect(tempo).toHaveText(parado);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.clock.runFor(10_000);
  await expect(tempo).toHaveText(/^0?1:[12]\d$/);
  await page.getByRole('button', { name: 'Zerar o tempo' }).click();
  await page.getByRole('button', { name: 'Zerar', exact: true }).click();
  await expect(tempo).toHaveText(/^0?0:0[0-2]$/);
});

test('Treino em andamento: sem internet, fica salvo no celular e vai depois', async ({ page }) => {
  const banco = bancoDaBruna();
  await abrir(page, banco);
  await page.getByRole('button', { name: '▶ Começar treino' }).click();
  const primeiro = page.locator('.ap-al-exa').first();
  await primeiro.getByRole('button', { name: /^Série 1 de .* feita$/ }).click();
  await page.getByRole('button', { name: 'Pular' }).click();

  // Fecha e abre o app no meio: volta ao treino com o progresso
  await page.reload();
  await expect(
    page
      .locator('.ap-al-exa')
      .first()
      .getByRole('button', { name: /^Série 1 de .* feita$/ }),
  ).toHaveAttribute('aria-pressed', 'true');

  // Sem internet para gravar
  await page.route(`${URL_FALSA}/rest/v1/registros**`, (r) => r.abort('internetdisconnected'));
  await page.getByRole('button', { name: 'Finalizar treino' }).click();
  await page.getByRole('radio', { name: '5: Moderado' }).click();
  await page.getByRole('button', { name: 'Salvar treino' }).click();
  await expect(page.getByText(/Salvo no celular/)).toBeVisible();
  expect(novoRegistro(banco)).toBeUndefined();

  // A internet volta: envia sozinho
  await page.unroute(`${URL_FALSA}/rest/v1/registros**`);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => novoRegistro(banco)?.pse).toBe(5);
});
