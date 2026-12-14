import fs from 'node:fs';
import { gerar, proximaFase, type Anamnese } from '@apice/motor';
import { expect, test } from '@playwright/test';
import { conferirCelular, pngDeTeste, vigiarErros } from './ajuda';
import { bancoDoInstrutor, ID_A1, ID_FICHA_A1, INSTRUTOR, RPCS_INSTRUTOR } from './dados-teste';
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

test('Ficha: abre, troca exercício e edita séries (salva sozinha)', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/fichas/' + ID_FICHA_A1);
  await expect(page.getByRole('heading', { level: 1, name: 'Bruna Fictícia' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Semana de treino' })).toBeVisible();
  await conferirCelular(page);
  await page.getByRole('tab', { name: 'Treinos' }).click();
  await expect(page.getByRole('tab', { name: 'Treinos' })).toHaveAttribute('aria-selected', 'true');
  const sessoes = page.getByRole('article');
  expect(await sessoes.count()).toBeGreaterThan(1);
  await conferirCelular(page);

  const plano = () =>
    banco.fichas[0].plano as {
      sessoes: { blocos: { itens: { id: string; series: number }[] }[] }[];
    };
  const idAntes = plano().sessoes[0].blocos[0].itens[0].id;
  const primeiro = sessoes.first();
  await primeiro.getByRole('button', { name: 'Trocar' }).first().click();
  const opcoes = page.getByRole('group', { name: /^Trocar .* por$/ }).getByRole('button');
  await opcoes.first().click();
  await expect.poll(() => plano().sessoes[0].blocos[0].itens[0].id).not.toBe(idAntes);

  await page.getByRole('button', { name: 'Editar treinos' }).click();
  await expect(page.getByRole('button', { name: 'Concluir edição' })).toBeVisible();
  await conferirCelular(page);
  await primeiro.getByRole('spinbutton', { name: 'Séries' }).first().fill('5');
  await expect.poll(() => plano().sessoes[0].blocos[0].itens[0].series).toBe(5);

  // Atalhos: 4×12 e pausa de 90 s com um toque
  const atalhos = primeiro.getByRole('group', { name: /^Atalhos de séries/ }).first();
  await atalhos.getByRole('button', { name: '4×12' }).click();
  await expect.poll(() => plano().sessoes[0].blocos[0].itens[0].series).toBe(4);
  await expect(atalhos.getByRole('button', { name: '4×12' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const pausas = primeiro.getByRole('group', { name: /^Atalhos de pausa/ }).first();
  if (await pausas.count()) {
    await pausas.getByRole('button', { name: '1 min 30 s' }).click();
    await expect(pausas.getByRole('button', { name: '1 min 30 s' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  }
  await expect(page.getByText('Salvo', { exact: true })).toBeVisible();
  expect(erros).toEqual([]);
});

test('Ficha: "Ver como o aluno vê" mostra a tela de treino do aluno, só para ver', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/fichas/' + ID_FICHA_A1);
  await page.getByRole('button', { name: 'Ver como o aluno vê' }).click();
  const janela = page.getByRole('dialog', { name: 'Como o aluno vê' });
  await expect(janela.getByText('Olá, Bruna')).toBeVisible();
  await expect(janela.getByRole('tab', { name: 'Semana de treino' })).toBeVisible();
  await expect(janela.getByRole('heading', { name: /^Treino [A-D] · / })).toBeVisible();
  await expect(janela.getByRole('button', { name: /Começar/ })).toHaveCount(0); // só para ver
  await janela.getByRole('tab', { name: 'Dados e resumo' }).click();
  await expect(janela.getByText('68,5 kg')).toBeVisible();
  await conferirCelular(page);
  await janela.getByRole('button', { name: 'Fechar' }).click();
  await expect(janela).toBeHidden();
  expect(erros).toEqual([]);
});

test('Gerar ficha pela anamnese; gerar de novo no mesmo dia substitui', async ({ page }) => {
  const erros = vigiarErros(page);
  const a2 = banco.alunos.find((a) => a.nome === 'Carlos Fictício')!;
  await page.goto(`/instrutor/#/alunos/${a2.id}/anamnese`);
  await expect(page.getByRole('heading', { name: 'Anamnese de Carlos Fictício' })).toBeVisible();
  await page.getByRole('button', { name: 'Gerar ficha' }).click();
  await expect(page.getByText('Ficha gerada e salva como a ficha atual.')).toBeVisible();
  await expect(page).toHaveURL(/#\/fichas\//);
  await expect(page.getByRole('heading', { level: 1, name: 'Carlos Fictício' })).toBeVisible();
  const doA2 = () => banco.fichas.filter((f) => f.aluno_id === a2.id);
  expect(doA2()).toHaveLength(1);
  expect(doA2()[0].ativa).toBe(true);
  await conferirCelular(page);

  await page.goto(`/instrutor/#/alunos/${a2.id}/anamnese`);
  await page.getByRole('button', { name: 'Gerar ficha' }).click();
  await expect(page.getByText(/substituiu a gerada hoje/)).toBeVisible();
  expect(doA2()).toHaveLength(1);
  expect(banco.fichas).toHaveLength(2);
  expect(erros).toEqual([]);
});

test('Reavaliação: a ficha nova mantém os principais e conta os acessórios trocados', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  await page.goto(`/instrutor/#/alunos/${ID_A1}/anamnese`);
  await expect(page.getByRole('heading', { name: 'Anamnese de Bruna Fictícia' })).toBeVisible();
  await page.getByRole('button', { name: 'Gerar ficha' }).click();
  await expect(page.getByText(/\d+ acessórios? trocados? nesta ficha\./)).toBeVisible();
  await expect(page).toHaveURL(/#\/fichas\//);
  const doA1 = banco.fichas.filter((f) => f.aluno_id === ID_A1);
  expect(doA1).toHaveLength(2);
  expect(doA1.find((f) => f.id === ID_FICHA_A1)!.ativa).toBe(false);
  expect(erros).toEqual([]);
});

test('Macrociclo: a ficha nova continua a fase da anterior, ou recomeça se o instrutor pedir', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  // A ficha atual da Bruna passa a ser por fases (Bompa), de 8 semanas.
  const atual = banco.fichas.find((f) => f.id === ID_FICHA_A1)!;
  const anamnese = { ...(atual.anamnese as Anamnese), periodizacao: 'fases' as const };
  const { plano } = gerar(anamnese);
  const fasesAntes = plano.fasesForca!.filter((b) => b.fase !== 'del');
  const ultima = fasesAntes[fasesAntes.length - 1].nome;
  const prox = proximaFase(plano, anamnese)!;
  Object.assign(atual, { anamnese, plano });

  await page.goto(`/instrutor/#/alunos/${ID_A1}/anamnese`);
  await expect(page.getByRole('heading', { name: 'Anamnese de Bruna Fictícia' })).toBeVisible();
  await expect(page.getByLabel('Fase do macrociclo')).toHaveValue('auto');
  await page.getByRole('button', { name: 'Gerar ficha' }).click();
  await expect(
    page.getByText(
      `Ciclo 2 do macrociclo: começa em ${prox.nome} (o anterior terminou em ${ultima}).`,
    ),
  ).toBeVisible();
  await expect(page).toHaveURL(/#\/fichas\//);
  await page.getByRole('tab', { name: 'Treinos' }).click();
  await expect(page.getByText(`Ciclo 2 (atual): ${prox.nome}`, { exact: false })).toBeVisible();
  const nova = banco.fichas.find((f) => f.aluno_id === ID_A1 && f.ativa)!;
  expect((nova.plano as { fasesForca: { fase: string }[] }).fasesForca[0].fase).toBe(prox.fase);
  await conferirCelular(page);

  // O instrutor pede para recomeçar: volta à adaptação anatômica.
  await page.goto(`/instrutor/#/alunos/${ID_A1}/anamnese`);
  await page.getByRole('radio', { name: 'Por fases (Bompa)' }).check();
  await page.getByLabel('Fase do macrociclo').selectOption('inicio');
  await page.getByRole('button', { name: 'Gerar ficha' }).click();
  await expect(page.getByText(/Ficha gerada/)).toBeVisible();
  await expect(page.getByText(/Ciclo 2 do macrociclo/)).toHaveCount(0);
  const refeita = banco.fichas.find((f) => f.aluno_id === ID_A1 && f.ativa)!;
  expect((refeita.plano as { fasesForca: { fase: string }[] }).fasesForca[0].fase).toBe('aa');
  expect(erros).toEqual([]);
});

test('Hoje: lembra das reavaliações da semana, com a próxima fase', async ({ page }) => {
  const erros = vigiarErros(page);
  // A ficha da Bruna passa a ter começado em 12/10/2026: as 8 semanas terminam em 06/12/2026.
  const ficha = banco.fichas.find((f) => f.id === ID_FICHA_A1)!;
  ficha.plano = { ...(ficha.plano as object), inicio: '2026-10-12' };
  await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
  await page.goto('/instrutor/');
  const cartao = page.locator('section', {
    has: page.getByRole('heading', { name: 'Reavaliações chegando' }),
  });
  await expect(cartao).toBeVisible();
  await expect(cartao).toContainText('Bruna Fictícia');
  await expect(cartao).toContainText('Ficha termina em 06/12/2026 (em 4 dias).');
  await cartao.getByRole('link', { name: 'Reavaliar Bruna' }).click();
  await expect(page.getByRole('heading', { name: 'Anamnese de Bruna Fictícia' })).toBeVisible();
  await conferirCelular(page);
  expect(erros).toEqual([]);
});

test('Fotos de evolução: o professor compara antes e depois', async ({ page }) => {
  const erros = vigiarErros(page);
  const png = pngDeTeste().toString('base64');
  const foto = (n: number, data: string) => ({
    id: '00000000-0000-4000-8000-00000000f0' + n + '0',
    aluno_id: ID_A1,
    caminho: `${ID_A1}/${data}-frente-x${n}.jpg`,
    data,
    angulo: 'frente',
    criado_por: null,
    criado_em: data + 'T10:00:00Z',
  });
  banco.fotos = [foto(1, '2026-10-01'), foto(2, '2026-12-01')];
  banco['storage.objects'] = banco.fotos.map((f) => ({
    bucket_id: 'fotos',
    name: f.caminho,
    tipo: 'image/png',
    corpo: png,
  }));
  await page.goto(`/instrutor/#/alunos/${ID_A1}`);
  const cartao = page.locator('section', {
    has: page.getByRole('heading', { name: 'Fotos de evolução' }),
  });
  await expect(cartao.getByText('Antes e depois')).toBeVisible();
  await expect(cartao.getByRole('img', { name: 'Antes: Frente, 01/10/2026' })).toBeVisible();
  await expect(cartao.getByRole('img', { name: 'Depois: Frente, 01/12/2026' })).toBeVisible();
  await conferirCelular(page);
  expect(erros).toEqual([]);
});

test('Hoje: treino do dia, navegar entre dias e registrar treino com sugestão de carga', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
  await page.goto('/instrutor/');
  await expect(page.getByRole('heading', { name: /^Hoje: / })).toBeVisible();
  const lista = page.getByRole('list', { name: 'Treinos do dia' });
  const bruna = lista.getByRole('listitem', { name: 'Bruna Fictícia' });
  await expect(bruna).toBeVisible();
  await expect(bruna.getByText(/Semana 1 de 8/)).toBeVisible();
  await expect(page.getByText(/Sem ficha: Carlos Fictício, Dora Exemplo/)).toBeVisible();
  await conferirCelular(page);

  await page.getByRole('button', { name: 'Próximo dia' }).click();
  await expect(page.getByRole('heading', { name: /^Dia: / })).toBeVisible();
  await page.getByRole('button', { name: 'Hoje', exact: true }).click();
  await expect(page.getByRole('heading', { name: /^Hoje: / })).toBeVisible();

  await bruna.getByRole('button', { name: 'Registrar treino' }).click();
  const janela = page.getByRole('dialog', { name: 'Registrar treino · Bruna Fictícia' });
  await janela.getByLabel('Sessão', { exact: true }).selectOption('f0');
  const ex = janela.getByRole('group').first();
  const nomeEx = (await ex.locator('legend').textContent())!;
  await ex.getByLabel('kg').fill('20');
  await ex.getByLabel('Repetições').fill('12, 12, 12');
  await ex.getByLabel('RIR').fill('3');
  await janela.getByLabel(/PSE/).selectOption('7');
  await conferirCelular(page);
  await janela.getByRole('button', { name: 'Salvar registro' }).click();
  await expect(page.getByText('Treino registrado para Bruna Fictícia.')).toBeVisible();
  expect(banco.registros).toHaveLength(1);
  expect(banco.registros[0]).toMatchObject({
    data: '2026-12-02',
    tipo: 'forca',
    pse: 7,
    origem: 'instrutor',
    itens: [{ nome: nomeEx, kg: 20, reps: '12, 12, 12', rir: 3 }],
  });
  await expect(bruna.getByText(/^Feito: treino /)).toBeVisible();

  // No dia seguinte, o exercício mostra a última vez e a sugestão para a próxima.
  await bruna.getByRole('button', { name: 'Registrar outro' }).click();
  await janela.getByLabel('Data').fill('2026-12-05');
  await janela.getByLabel('Sessão', { exact: true }).selectOption('f0');
  const ex2 = janela.getByRole('group', { name: nomeEx });
  await expect(ex2.getByText(/última: 20 kg × 12, 12, 12/)).toBeVisible();
  await expect(ex2.getByLabel('kg')).not.toHaveValue('');
  // Excluir o registro (pede confirmação)
  const ultimos = janela.getByRole('list', { name: 'Últimos registros' });
  await ultimos.getByRole('button', { name: 'Excluir' }).click();
  await ultimos.getByRole('button', { name: 'Confirmar' }).click();
  await expect.poll(() => banco.registros.length).toBe(0);
  expect(erros).toEqual([]);
});

test('Ficha: colar o resumo que o aluno mandou vira registro', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.clock.setFixedTime(new Date('2026-12-04T10:00:00'));
  await page.goto('/instrutor/#/fichas/' + ID_FICHA_A1);
  await page.getByRole('button', { name: 'Colar resumo do aluno' }).click();
  const janela = page.getByRole('dialog', { name: 'Colar resumo · Bruna Fictícia' });
  await janela
    .getByLabel('Mensagem do aluno')
    .fill('03/12 (qui) · Corrida · 5 km em 30:00 · PSE 6\nObs: joelho ok');
  await janela.getByRole('button', { name: 'Ler resumo' }).click();
  await expect(janela.getByRole('list', { name: 'Treinos encontrados' })).toContainText(
    'Corrida 5 km em 30:00 · PSE 6',
  );
  await janela.getByRole('button', { name: 'Salvar registros' }).click();
  await expect(page.getByText('1 registro(s) do aluno salvos.')).toBeVisible();
  expect(banco.registros[0]).toMatchObject({
    data: '2026-12-03',
    tipo: 'corrida',
    km: 5,
    tempo: 1800,
    pse: 6,
    nota: 'joelho ok',
    origem: 'aluno',
  });
  await expect(page.getByRole('list', { name: 'Últimos registros' })).toContainText(
    'Corrida 5 km em 30:00',
  );
  expect(erros).toEqual([]);
});

test('Ficha: PDF A4 com links de vídeo, texto para WhatsApp e imagens', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/fichas/' + ID_FICHA_A1);
  await expect(page.getByRole('heading', { level: 1, name: 'Bruna Fictícia' })).toBeVisible();
  await page.getByRole('tab', { name: 'Exportar' }).click();

  // PDF: baixa o arquivo, com link clicável nos exercícios
  await page.getByRole('button', { name: 'PDF A4' }).click();
  const dialogoPdf = page.getByRole('dialog', { name: 'PDF A4 para imprimir' });
  await expect(dialogoPdf.getByLabel(/link do vídeo/)).toBeChecked();
  await conferirCelular(page);
  const download = page.waitForEvent('download');
  await dialogoPdf.getByRole('button', { name: 'Gerar PDF' }).click();
  const arquivo = await download;
  expect(arquivo.suggestedFilename()).toMatch(/^Ficha_Bruna_Ficticia_.*\.pdf$/);
  const fs = await import('node:fs/promises');
  const pdf = await fs.readFile(await arquivo.path(), 'latin1');
  expect(pdf.startsWith('%PDF')).toBe(true);
  expect((pdf.match(/\/S \/URI/g) ?? []).length).toBeGreaterThan(5);

  // Texto para WhatsApp
  await page.getByRole('button', { name: 'Texto WhatsApp' }).click();
  const dialogoTexto = page.getByRole('dialog', { name: 'Texto para WhatsApp' });
  const area = dialogoTexto.getByLabel('Texto (pode editar antes de copiar)');
  await expect(area).toHaveValue(
    /^\*PAULO TREINOS · TREINO PERSONALIZADO\*\n\*Aluno\(a\):\* Bruna/,
  );
  await expect(area).toHaveValue(/\*Semana:\*/);
  // só uma sessão: sai o resumo da semana
  await dialogoTexto.getByLabel('O que enviar').selectOption({ index: 1 });
  await expect(area).not.toHaveValue(/\*Semana:\*/);
  await expect(dialogoTexto.getByRole('link', { name: 'Abrir no WhatsApp' })).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/\d*\?text=/,
  );
  await conferirCelular(page);
  await dialogoTexto.getByRole('button', { name: 'Fechar' }).click();

  // Imagens: uma por sessão
  await page.getByRole('button', { name: 'Imagens', exact: true }).click();
  const imagens = page.getByRole('list', { name: 'Imagens das sessões' }).getByRole('img');
  await expect(imagens.first()).toBeVisible();
  expect(await imagens.count()).toBeGreaterThan(1);
  expect(await imagens.first().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1080);
  await conferirCelular(page);
  expect(erros).toEqual([]);
});

test('Ficha: calendário em PDF e arquivo para o Google Agenda', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/fichas/' + ID_FICHA_A1);
  await page.getByRole('tab', { name: 'Exportar' }).click();
  await page.getByRole('button', { name: 'Calendário' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Calendário do ciclo' });
  await expect(dialogo.getByText(/folha\(s\) A4 deitada\(s\)/)).toBeVisible();
  await conferirCelular(page);
  const fs = await import('node:fs/promises');

  const csvBaixado = page.waitForEvent('download');
  await dialogo.getByRole('button', { name: 'Arquivo para o Google Agenda' }).click();
  const csv = await csvBaixado;
  expect(csv.suggestedFilename()).toMatch(/^Agenda_Bruna_Ficticia_.*\.csv$/);
  const texto = await fs.readFile(await csv.path(), 'utf8');
  expect(texto.startsWith('Subject,Start Date,All Day Event,End Date,Description,Private')).toBe(
    true,
  );
  expect(texto).toMatch(/"Treino [A-Z].* · Bruna Fictícia",\d\d\/\d\d\/\d{4},True/);

  const pdfBaixado = page.waitForEvent('download');
  await dialogo.getByRole('button', { name: 'Gerar calendário em PDF' }).click();
  const pdf = await pdfBaixado;
  expect(pdf.suggestedFilename()).toMatch(/^Calendario_Bruna_Ficticia_.*\.pdf$/);
  const conteudo = await fs.readFile(await pdf.path(), 'latin1');
  expect(conteudo.startsWith('%PDF')).toBe(true);
  // A4 deitada: largura 841,89 pt e altura 595,28 pt
  expect(conteudo).toMatch(/\/MediaBox \[0 0 841\.8\d* 595\.2\d*\]/);
  expect(erros).toEqual([]);
});

test('Biblioteca: filtra, busca e salva o meu vídeo de um exercício', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/biblioteca');
  await expect(page.getByRole('heading', { name: 'Referências principais' })).toBeVisible();
  // O documento completo abre no próprio site, conferido.
  const doc = page.getByRole('link', { name: 'Abrir o documento' });
  expect(new URL(await doc.evaluate((a) => (a as HTMLAnchorElement).href)).pathname).toBe(
    '/base-cientifica/',
  );
  const lista = page.getByRole('list', { name: 'Exercícios da biblioteca' });
  await expect(lista.getByRole('listitem').first()).toBeVisible();
  const total = await lista.getByRole('listitem').count();
  expect(total).toBeGreaterThan(50);
  await page.getByLabel('Local').selectOption({ label: 'Só peso do corpo' });
  await expect.poll(() => lista.getByRole('listitem').count()).toBeLessThan(total);
  await page.getByLabel('Local').selectOption('academia');
  await page.getByLabel('Buscar pelo nome').fill('agachamento');
  const achados = lista.getByRole('listitem');
  await expect(achados.first()).toBeVisible();
  await conferirCelular(page);

  const primeiro = achados.first();
  const nome = await primeiro.getAttribute('aria-label');
  await primeiro.getByRole('button', { name: 'Adicionar meu vídeo' }).click();
  const dialogo = page.getByRole('dialog', { name: `Meu vídeo · ${nome}` });
  await dialogo.getByLabel('Link do vídeo').fill('youtube.com/x');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialogo.getByText('Use um link completo começando com https://')).toBeVisible();
  await dialogo.getByLabel('Link do vídeo').fill('https://youtu.be/meu-agachamento');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();
  await expect(primeiro.getByRole('link', { name: 'Meu vídeo' })).toHaveAttribute(
    'href',
    'https://youtu.be/meu-agachamento',
  );
  expect(banco.videos_exercicios).toEqual([
    expect.objectContaining({ url: 'https://youtu.be/meu-agachamento' }),
  ]);
  expect(erros).toEqual([]);
});

test('Modelos: salvar a ficha como modelo, usar numa ficha e excluir', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/fichas/' + ID_FICHA_A1);
  await page.getByRole('tab', { name: 'Exportar' }).click();
  await page.getByRole('button', { name: 'Salvar como modelo' }).click();
  const salvar = page.getByRole('dialog', { name: 'Salvar como modelo' });
  await salvar.getByLabel('Nome do modelo').fill('Modelo de teste');
  await conferirCelular(page);
  await salvar.getByRole('button', { name: 'Salvar modelo' }).click();
  await expect.poll(() => banco.modelos.length).toBe(1);
  expect(banco.modelos[0]).toMatchObject({ nome: 'Modelo de teste' });

  await page.getByRole('button', { name: 'Usar modelo' }).click();
  const usar = page.getByRole('dialog', { name: 'Usar modelo' });
  await usar.getByRole('button', { name: 'Usar' }).click();
  const feito = page.getByRole('dialog', { name: 'Modelo aplicado' });
  await expect(feito.getByText(/são compatíveis com a anamnese/)).toBeVisible();
  await feito.getByRole('button', { name: 'Fechar' }).last().click();
  await expect
    .poll(() => JSON.stringify((banco.fichas[0].plano as { regras: { texto: string }[] }).regras))
    .toContain('Treinos do modelo \\"Modelo de teste\\"');

  await page.goto('/instrutor/#/modelos');
  const lista = page.getByRole('list', { name: 'Modelos salvos' });
  await expect(lista.getByText('Modelo de teste')).toBeVisible();
  await conferirCelular(page);
  await lista.getByRole('button', { name: 'Excluir' }).click();
  await page
    .getByRole('dialog', { name: 'Excluir modelo?' })
    .getByRole('button', { name: 'Excluir' })
    .click();
  await expect(page.getByText('Nenhum modelo ainda.')).toBeVisible();
  expect(banco.modelos).toEqual([]);
  expect(erros).toEqual([]);
});

test('Perfil: exportar backup com todas as tabelas (em partes de 1000 linhas)', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  // 1001 registros fictícios: o backup precisa buscar em duas partes
  for (let i = 0; i < 1001; i++)
    banco.registros.push({
      id: `r${i}`,
      ficha_id: ID_FICHA_A1,
      aluno_id: ID_A1,
      data: '2026-12-01',
      tipo: 'forca',
      letra: String(i),
      itens: [],
    });
  await page.goto('/instrutor/#/perfil');
  await expect(page.getByRole('heading', { name: 'Backup dos seus dados' })).toBeVisible();
  await expect(page.getByText(/Versão do app: \w+ · /)).toBeVisible();
  await conferirCelular(page);
  const baixado = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar backup' }).click();
  const arquivo = await baixado;
  expect(arquivo.suggestedFilename()).toMatch(/^backup-apice-\d{4}-\d\d-\d\d\.json$/);
  const fs = await import('node:fs/promises');
  const b = JSON.parse(await fs.readFile(await arquivo.path(), 'utf8'));
  expect(b).toMatchObject({ app: 'Ápice Instrutor', formato: 1 });
  expect(b.tabelas.alunos).toHaveLength(3);
  expect(b.tabelas.fichas).toHaveLength(1);
  expect(b.tabelas.avaliacoes).toHaveLength(2);
  expect(b.tabelas.registros).toHaveLength(1001);
  expect(Object.keys(b.tabelas)).toEqual(
    expect.arrayContaining([
      'instrutores',
      'anamneses',
      'pagamentos',
      'modelos',
      'videos_exercicios',
    ]),
  );
  await expect(
    page.getByText(/Backup com 3 aluno\(s\), 1 ficha\(s\) e 1001 registro\(s\)/),
  ).toBeVisible();
  expect(erros).toEqual([]);
});

test('Perfil: dados da marca, CREF e logo (entram no PDF e no texto)', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/perfil');
  const dados = page.getByRole('form', { name: 'Seus dados' });
  await expect(dados.getByLabel('Seu nome')).toHaveValue('Paulo Teste');
  await dados.getByLabel('Nome da marca (opcional)').fill('Marca Nova');
  await dados.getByLabel('CREF (opcional)').fill('000000-G/SP');
  await expect(dados.getByText(/CREF 000000-G\/SP · WhatsApp \(11\) 99999-0000/)).toBeVisible();
  await dados.getByRole('button', { name: 'Salvar dados' }).click();
  await expect(page.getByText('Perfil salvo.')).toBeVisible();
  expect(banco.instrutores[0]).toMatchObject({ nome_marca: 'Marca Nova', cref: '000000-G/SP' });

  // Logo: envia, aparece a prévia e o arquivo vai para a pasta do instrutor
  await page.getByLabel('Arquivo do logo').setInputFiles({
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    ),
  });
  await expect(page.getByText('Logo salvo.', { exact: false })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Seu logo' })).toBeVisible();
  expect(banco['storage.objects'].map((o) => o.name)).toEqual([`${INSTRUTOR.id}/logo.png`]);
  const [endereco, versao] = String(banco.instrutores[0].logo_url).split('?v=');
  expect(endereco).toMatch(/\/storage\/v1\/object\/public\/logos\/[\w-]+\/logo\.png$/);
  expect(endereco).toContain(INSTRUTOR.id);
  expect(versao).toMatch(/^\d+$/);
  await conferirCelular(page);

  // PDF e texto da ficha usam a marca nova, o logo e a assinatura
  await page.goto('/instrutor/#/fichas/' + ID_FICHA_A1);
  await page.getByRole('tab', { name: 'Exportar' }).click();
  await page.getByRole('button', { name: 'PDF A4' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Gerar PDF' }).click();
  const fs = await import('node:fs/promises');
  const pdf = await fs.readFile(await (await download).path(), 'latin1');
  expect(pdf).toContain('/Subtype /Image');
  expect(pdf).toContain('CREF 000000-G/SP');
  await page.getByRole('button', { name: 'Texto WhatsApp' }).click();
  const area = page.getByLabel('Texto (pode editar antes de copiar)');
  await expect(area).toHaveValue(/^\*MARCA NOVA · TREINO PERSONALIZADO\*/);
  await expect(area).toHaveValue(/_Paulo Teste · CREF 000000-G\/SP · WhatsApp \(11\) 99999-0000_$/);

  // Remover o logo
  await page.goto('/instrutor/#/perfil');
  await page.getByRole('button', { name: 'Remover logo' }).click();
  await expect(page.getByText('Logo removido.')).toBeVisible();
  expect(banco['storage.objects']).toEqual([]);
  expect(banco.instrutores[0].logo_url).toBeNull();
  expect(erros).toEqual([]);
});

test('Aluno: gerar convite para o app do aluno, mandar pelo WhatsApp e gerar outro', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  await page.goto('/instrutor/#/alunos/00000000-0000-4000-8000-0000000000a2');
  const cartao = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'App do aluno (convite)' }),
  });
  await cartao.getByRole('button', { name: 'Gerar convite' }).click();
  await expect(page.getByText('Convite gerado.', { exact: false })).toBeVisible();
  expect(banco.convites).toHaveLength(1);
  const token = String(banco.convites[0].token);
  await expect(cartao.getByLabel('Link do convite')).toHaveText(
    new RegExp('/aluno/#/convite/' + token + '$'),
  );
  const zap = cartao.getByRole('link', { name: 'Enviar convite pelo WhatsApp' });
  await expect(zap).toHaveAttribute('href', /^https:\/\/wa\.me\/5511988887777\?text=/);
  expect(decodeURIComponent((await zap.getAttribute('href')) ?? '')).toContain(
    '#/convite/' + token,
  );
  await conferirCelular(page);

  // Gerar outro link encerra o anterior
  await cartao.getByRole('button', { name: 'Gerar novo link' }).click();
  await expect.poll(() => banco.convites.length).toBe(2);
  const antigo = banco.convites.find((c) => c.token === token)!;
  expect(new Date(String(antigo.expira_em)).getTime()).toBeLessThanOrEqual(Date.now());
  await cartao.getByText(/Convites anteriores \(2\)/).click();
  await expect(cartao.getByRole('list', { name: 'Convites do aluno' })).toContainText('expirado');
  await expect(cartao.getByRole('list', { name: 'Convites do aluno' })).toContainText(
    'enviado, esperando o aluno',
  );

  // Depois que o aluno aceita, o cartão mostra a conta ligada
  banco.alunos.find((a) => a.id.toString().endsWith('a2'))!.user_id = 'conta-do-aluno';
  await page.reload();
  await expect(cartao.getByText('conta ligada')).toBeVisible();
  expect(erros).toEqual([]);
});

test('Aluno: pedir a anamnese ao aluno e revisar a que ele enviou', async ({ page }) => {
  const erros = vigiarErros(page);
  const a2 = banco.alunos.find((a) => String(a.id).endsWith('a2'))!;
  a2.user_id = 'conta-do-aluno';
  await page.goto('/instrutor/#/alunos/' + a2.id);
  const cartao = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'Anamnese pelo aluno' }),
  });
  await cartao.getByRole('button', { name: 'Pedir anamnese ao aluno' }).click();
  await expect(cartao.getByText('pedido enviado')).toBeVisible();
  expect(banco.anamneses).toHaveLength(1);
  expect(banco.anamneses[0]).toMatchObject({ preenchida_por: 'aluno', status: 'rascunho' });
  expect((banco.anamneses[0].dados as Record<string, unknown>).nome).toBe(a2.nome);
  const zap = cartao.getByRole('link', { name: 'Avisar pelo WhatsApp' });
  expect(decodeURIComponent((await zap.getAttribute('href')) ?? '')).toContain('/aluno/#/anamnese');
  await conferirCelular(page);

  // O aluno aceita o termo e envia (como o app do aluno faz)
  banco.consentimentos.push({
    aluno_id: a2.id,
    termo_versao: '0.1',
    aceito_em: new Date().toISOString(),
    aceito_por: 'conta-do-aluno',
  });
  Object.assign(banco.anamneses[0], {
    status: 'pendente',
    dados: { ...(banco.anamneses[0].dados as object), peso: 83, objetivo: 'saude' },
  });
  await page.reload();
  await expect(cartao.getByText('pendente de revisão')).toBeVisible();
  await expect(cartao.getByText(/Termo de dados \(LGPD\) versão 0\.1 aceito/)).toBeVisible();
  await cartao.getByRole('button', { name: 'Revisar anamnese' }).click();

  await expect(page.getByText(/Enviada pelo aluno em/)).toBeVisible();
  await expect(page.getByLabel('Peso (kg)')).toHaveValue('83');
  await conferirCelular(page);
  await page.getByRole('button', { name: 'Marcar como revisada' }).click();
  await expect(page.getByText('Anamnese marcada como revisada.')).toBeVisible();
  expect(banco.anamneses[0]).toMatchObject({ status: 'revisada' });
  expect(banco.anamneses[0].revisada_em).toBeTruthy();
  await expect(page.getByText(/Enviada pelo aluno em/)).toHaveCount(0);
  expect(erros).toEqual([]);
});

test('Hoje: painel do dia com faltas, alerta de dor, pagamento atrasado e comentário', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  await page.clock.setFixedTime(new Date('2026-12-05T10:00:00'));
  const ID_REG = '00000000-0000-4000-8000-0000000000c1';
  banco.registros.push({
    id: ID_REG,
    ficha_id: ID_FICHA_A1,
    aluno_id: ID_A1,
    data: '2026-12-04',
    tipo: 'forca',
    letra: 'A',
    itens: [],
    pse: 7,
    nota: 'Doeu no fim',
    km: null,
    tempo: null,
    dor: [{ regiao: 'joelho', intensidade: 8 }],
    origem: 'aluno',
    criado_em: '2026-12-04T19:00:00Z',
    atualizado_em: '2026-12-04T19:00:00Z',
  });
  // Criado pelo gatilho do banco no Supabase de verdade
  banco.alertas.push({
    id: '00000000-0000-4000-8000-0000000000d1',
    instrutor_id: INSTRUTOR.id,
    aluno_id: ID_A1,
    tipo: 'dor',
    registro_id: ID_REG,
    detalhe: 'Dor (joelho) 8.0/10 em 04/12/2026',
    destaque: true,
    criado_em: '2026-12-04T19:00:00Z',
    resolvido_em: null,
  });
  banco.alunos.find((a) => String(a.id).endsWith('a2'))!.financeiro = {
    tipo: 'pagante',
    valor: 150,
    dia_vencimento: 1,
  };
  await page.goto('/instrutor/');

  const painel = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'Painel do dia' }),
  });
  const resumo = painel.getByLabel('Resumo do dia');
  await expect(resumo).toContainText(/Treinaram\s*0/);
  await expect(resumo).toContainText(/Com faltas\s*1/);
  await expect(resumo).toContainText(/Alertas\s*1/);
  await expect(painel.getByText('1 pagamento atrasado')).toBeVisible();

  // Faltas: treinos previstos de segunda (30/11) até ontem, só um registrado (abre o bloco)
  await painel.getByText(/^Faltaram nos últimos 7 dias/).click();
  await expect(painel.getByRole('list', { name: 'Alunos com faltas' })).toContainText(
    /Bruna Fictícia: \d+ de \d+ treinos sem registro · último registro em 04\/12\/2026/,
  );
  await painel.getByText(/^Pagamento atrasado \(/).click();
  await expect(painel.getByRole('group', { name: 'Pagamentos atrasados' })).toContainText(
    'Carlos Fictício',
  );
  const alertas = painel.getByRole('list', { name: 'Alertas abertos' });
  await expect(alertas).toContainText('Dor forte');
  await expect(alertas).toContainText('Bruna Fictícia · Dor (joelho) 8.0/10 em 04/12/2026');
  await conferirCelular(page);

  await alertas.getByRole('button', { name: /^Resolver alerta de Bruna Fictícia/ }).click();
  await expect(page.getByText('Alerta resolvido.')).toBeVisible();
  expect(banco.alertas[0].resolvido_em).toBeTruthy();
  await expect(resumo).toContainText(/Alertas\s*0/);

  // Comentário no treino com dor
  const treino = painel
    .getByRole('list', { name: 'Treinos recentes' })
    .getByRole('listitem')
    .filter({ hasText: 'Ontem' });
  await expect(treino).toContainText('Bruna Fictícia · Ontem · Treino A');
  await expect(treino).toContainText('dor: joelho 8/10');
  await expect(treino).toContainText('"Doeu no fim"');
  await treino.locator('summary').click();
  await treino.getByLabel('Comentário para o aluno').fill('Reduza 2 kg no agachamento.');
  await treino.getByRole('button', { name: 'Comentar' }).click();
  await expect(page.getByText('Comentário enviado.')).toBeVisible();
  expect(banco.comentarios).toHaveLength(1);
  expect(banco.comentarios[0]).toMatchObject({
    registro_id: ID_REG,
    autor_id: INSTRUTOR.id,
    texto: 'Reduza 2 kg no agachamento.',
  });
  await expect(treino.getByRole('list', { name: 'Comentários do treino' })).toContainText(
    'não lido',
  );
  await conferirCelular(page);

  // O aluno leu (pela função marcar_comentario_lido): aparece como lido
  banco.comentarios[0].lido_em = '2026-12-05T11:00:00Z';
  await page.reload();
  await expect(treino.getByText('Comentários (1)')).toBeVisible();
  await treino.getByText('Comentários (1)').click();
  await expect(treino.getByText('lido em 05/12/2026')).toBeVisible();
  expect(erros).toEqual([]);
});

test('Aluno: relatório mensal em PDF, baixar e enviar pelo WhatsApp', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.clock.setFixedTime(new Date('2026-12-04T10:00:00'));
  const reg = (n: string, data: string, kg: number, extra: Record<string, unknown> = {}) => ({
    id: '00000000-0000-4000-8000-0000000000' + n,
    ficha_id: ID_FICHA_A1,
    aluno_id: ID_A1,
    data,
    tipo: 'forca',
    letra: 'A',
    itens: [{ id: 'agacho_livre', nome: 'Agachamento livre', series: [{ kg, reps: 10 }] }],
    pse: 7,
    nota: null,
    km: null,
    tempo: null,
    dor: null,
    origem: 'aluno',
    criado_em: data + 'T19:00:00Z',
    atualizado_em: data + 'T19:00:00Z',
    ...extra,
  });
  banco.registros.push(
    reg('e1', '2026-12-01', 40),
    reg('e2', '2026-12-03', 45, { dor: [{ regiao: 'joelho', intensidade: 4 }] }),
  );
  banco.comentarios.push({
    id: '00000000-0000-4000-8000-0000000000e9',
    registro_id: '00000000-0000-4000-8000-0000000000e2',
    autor_id: INSTRUTOR.id,
    texto: 'Excelente evolução no agachamento!',
    criado_em: '2026-12-03T20:00:00Z',
    lido_em: null,
  });
  await page.goto('/instrutor/#/alunos/' + ID_A1);
  const cartao = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'Relatório mensal' }),
  });
  // No começo do mês, sugere o mês anterior (fechamento); escolhe dezembro
  await expect(cartao.getByLabel('Mês', { exact: true })).toHaveValue('2026-11');
  await cartao.getByLabel('Mês', { exact: true }).selectOption('2026-12');
  const resumo = cartao.getByRole('list', { name: 'Resumo do mês' });
  await expect(resumo).toContainText(/Frequência: \d+% \(2 de \d+\)/);
  await expect(resumo).toContainText('Cargas: Agachamento livre');
  await expect(resumo).toContainText('Dores: joelho');
  const proximos = cartao.getByLabel('Próximos passos (um por linha)');
  await expect(proximos).toHaveValue(/Dor em joelho/);
  await proximos.fill('Subir 2 kg no agachamento.\nTreinar 3x na semana.');
  await conferirCelular(page);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    cartao.getByRole('button', { name: 'Baixar PDF' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('Relatorio_Bruna_Ficticia_2026-12.pdf');
  const bytes = fs.readFileSync(await download.path()).toString('latin1');
  expect(bytes).toContain('Subir 2 kg no agachamento.');
  expect(bytes).toContain('Excelente evolu');
  expect(bytes).toContain('Agachamento livre');

  // No computador (sem compartilhar arquivo): baixa o PDF e abre o WhatsApp com o texto
  // (sem abrir a internet de verdade: guarda o endereço que o app mandou abrir)
  await page.evaluate(() => {
    window.open = (u?: string | URL) => {
      (window as unknown as { aberto: string }).aberto = String(u);
      return null;
    };
  });
  const [download2] = await Promise.all([
    page.waitForEvent('download'),
    cartao.getByRole('button', { name: 'Enviar pelo WhatsApp' }).click(),
  ]);
  expect(download2.suggestedFilename()).toBe('Relatorio_Bruna_Ficticia_2026-12.pdf');
  await expect(page.getByText(/Anexe o arquivo/)).toBeVisible();
  const url = decodeURIComponent(
    await page.evaluate(() => (window as unknown as { aberto: string }).aberto),
  );

  expect(url).toMatch(/^https:\/\/wa\.me\/5511988887777\?text=/);
  expect(url).toContain('relatório de dezembro de 2026');
  expect(url).toContain('- Treinar 3x na semana.');
  expect(erros).toEqual([]);
});

test('Tema: escolher no Perfil e trocar pelo sol/lua do cabeçalho (fica guardado)', async ({
  page,
}) => {
  const erros = vigiarErros(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/instrutor/#/perfil');
  await expect(page.getByRole('heading', { name: 'Perfil' })).toBeVisible();
  const tema = page.getByRole('radiogroup', { name: 'Tema' });
  await expect(tema.getByLabel('Seguir o celular')).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.dataset.tema)).toBeUndefined();

  await tema.getByLabel('Escuro').check();
  expect(await page.evaluate(() => document.documentElement.dataset.tema)).toBe('escuro');
  const fundo = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await fundo()).toBe('rgb(20, 20, 24)');
  await conferirCelular(page);

  await page.getByRole('button', { name: 'Usar tema claro' }).click();
  expect(await page.evaluate(() => document.documentElement.dataset.tema)).toBe('claro');
  await expect(tema.getByLabel('Claro')).toBeChecked();
  expect(await fundo()).toBe('rgb(246, 245, 242)');

  await page.reload();
  expect(await page.evaluate(() => document.documentElement.dataset.tema)).toBe('claro');
  await expect(
    page.getByRole('img', { name: /Ápice/ }).or(page.locator('.ap-logo')).first(),
  ).toBeVisible();
  expect(erros).toEqual([]);
});

test('Do dia 1º ao 7, a aba Hoje lembra dos relatórios do mês que passou', async ({ page }) => {
  const erros = vigiarErros(page);
  await page.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
  await page.goto('/instrutor/');
  const cartao = page.locator('.ap-cartao').filter({ hasText: 'Relatórios de novembro prontos' });
  const lista = cartao.getByRole('list', { name: 'Relatórios do mês' });
  await expect(lista.getByRole('listitem').first()).toBeVisible();
  const antes = await lista.getByRole('listitem').count();
  expect(antes).toBeGreaterThan(0);
  await conferirCelular(page);
  await lista.getByRole('link').first().click();
  await expect(page.getByText('Relatório mensal')).toBeVisible();
  await page.goBack();
  for (let n = antes; n > 0; n--)
    await lista.getByRole('button', { name: 'Já enviei' }).first().click();
  await expect(cartao).toHaveCount(0);
  // Dia 8 em diante: some
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00'));
  await page.goto('/instrutor/');
  await expect(page.getByRole('heading', { name: 'Olá, Paulo' })).toBeVisible();
  await expect(page.getByText('Relatórios de novembro prontos')).toHaveCount(0);
  expect(erros).toEqual([]);
});
