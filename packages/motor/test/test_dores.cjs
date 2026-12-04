// Testes das regras de dor por região e intensidade (seção 15)
const P = require('../src/engine.js');
let falhas = 0, ok = 0;
const check = (cond, msg) => { if (cond) ok++; else { falhas++; console.log('FALHA:', msg); } };

// 1. Tabela de carga só com exercícios que existem
for (const [r, ids] of Object.entries(P.CARGA)) for (const id of Object.keys(ids)) check(!!P.EXI[id], `id inválido na tabela de ${r}: ${id}`);

const base = { nome: 'Teste', idade: 40, sexo: 'M', peso: 80, altura: 178, experiencia: 'mais24', parado: 'treinando', parq: [false, false, false, false, false, false, false], inicio: '2026-11-24', semanas: 8 };
const regioes = Object.keys(P.DOR_REGIOES);
const locais = ['academia', 'casa', 'peso_corporal', 'ar_livre'];
const objetivos = Object.keys(P.OBJETIVOS);
const experiencias = ['nunca', '6a24', 'mais24'];
const todosItens = (plano) => plano.sessoes.flatMap((s) => (s.blocos || []).flatMap((b) => b.itens.map((it) => ({ it, b, s }))));
const limite = { 3: 1, 2: 2, 1: 3 };

// 2. Nenhum exercício acima do limite da gravidade, em qualquer local, objetivo e nível
let fichas = 0;
const baseN = {};
for (const r of regioes) {
  for (const [int, aguda, sev] of [[2, false, 1], [5, false, 2], [8, false, 3], [3, true, 3]]) {
    for (const local of locais) for (const objetivo of objetivos) for (const experiencia of experiencias) {
      const a = Object.assign({}, base, { local, objetivo, experiencia, dias: 4, duracao: 60, equip: ['halter', 'elastico', 'banco', 'barra_fixa'], dores: { [r]: { on: true, int, aguda } } });
      const { plano, ctx } = P.gerar(a);
      fichas++;
      check(ctx.dores[r].sev === sev, `${r} ${int}/10 aguda=${aguda}: gravidade ${ctx.dores[r].sev}, esperado ${sev}`);
      todosItens(plano).forEach(({ it, b }) => {
        const e = P.EXI[it.id];
        if (!e) return;
        const c = P.cargaEm(e, r);
        check(c <= limite[sev], `${r} sev ${sev} ${local}/${objetivo}/${experiencia}: ${e.n} (carga ${c}) no bloco ${b.tipo}`);
        // Trocas oferecidas também respeitam o limite
        P.substitutos(it.id, ctx, 6).forEach((id) => check(P.cargaEm(P.EXI[id], r) <= limite[sev], `${r} sev ${sev}: troca ${P.EXI[id].n} (carga ${P.cargaEm(P.EXI[id], r)})`));
      });
      const chave = local + '/' + objetivo + '/' + experiencia;
      if (!baseN[chave]) baseN[chave] = P.gerar(Object.assign({}, a, { dores: {} })).plano.sessoes.map((s) => (s.blocos || []).reduce((t, b) => t + b.itens.length, 0));
      plano.sessoes.forEach((s, i) => { const n = (s.blocos || []).reduce((t, b) => t + b.itens.length, 0); check(n >= Math.min(4, (baseN[chave][i] || 4) - 1), `${r} sev ${sev} ${chave}: sessão ${s.titulo} com só ${n} exercícios (sem dor: ${baseN[chave][i]})`); });
      if (sev === 3 && ['lombar', 'joelho', 'quadril', 'tornozelo'].includes(r)) check(!plano.aerobio.hiit && !(plano.condicionamento || []).some((c) => c.tipo === 'hiit') && !plano.sessoes.some((s) => s.cardio && s.cardio.tipo === 'hiit'), `${r} forte: HIIT não deveria entrar (${local}/${objetivo})`);
      check(plano.seguranca && plano.seguranca.some((x) => x.regiao === r), `${r}: resumo de segurança ausente`);
    }
  }
}

// 3. Várias dores fortes ao mesmo tempo ainda geram sessões completas
for (const local of locais) {
  const a = Object.assign({}, base, { local, objetivo: 'hipertrofia', dias: 4, duracao: 60, dores: { joelho: { on: true, int: 8 }, ombro: { on: true, int: 8 }, lombar: { on: true, int: 8 }, punho: { on: true, int: 8 } } });
  const { plano } = P.gerar(a);
  plano.sessoes.forEach((s) => { const n = (s.blocos || []).reduce((t, b) => t + b.itens.length, 0); check(n >= 4, `4 dores fortes ${local}: sessão ${s.titulo} com ${n} exercícios`); });
}

// 4. Caso real: Bianki (joelho 7/10 recente, ombro 7/10, lombar 6/10, quadril 6/10)
const bianki = Object.assign({}, base, {
  idade: 49, peso: 90, altura: 182, fcRep: 60, paS: 120, paD: 80, parq: [false, false, false, false, false, true, false], liberacaoMedica: true,
  dores: { lombar: { on: true, int: '6' }, joelho: { on: true, int: '7', aguda: true }, ombro: { on: true, int: '7' }, quadril: { on: true, int: '6' } },
  cirurgias: 'Bursite no ombro esquerdo e condromalácia patelar no joelho.', atividade: '3+', evitar: 'Leg press 45', objetivo: 'condicionamento', dias: 4, duracao: 45, local: 'academia'
});
const rb = P.gerar(bianki);
const nomesB = todosItens(rb.plano).map(({ it }) => it.id);
['afundo', 'afundo_halter', 'step_up', 'step_up_halter', 'step_rapido', 'flex_explosiva', 'arremesso_bola', 'landmine', 'flexao', 'leg_press', 'agach_goblet'].forEach((id) => check(!nomesB.includes(id), `Bianki: ${id} não deveria estar na ficha`));
check(!rb.plano.sessoes.some((s) => s.blocos.some((b) => b.tipo === 'potencia')), 'Bianki: sem bloco de potência');
check(!rb.plano.aerobio.hiit, 'Bianki: sem HIIT');
check(todosItens(rb.plano).some(({ it }) => it.cuidado), 'Bianki: avisos de cuidado nos exercícios');
check(!rb.plano.alertas.some((x) => /não está marcada em Dores/.test(x.texto)), 'Bianki: regiões citadas já estão marcadas');

// 5. Diagnóstico no texto sem região marcada gera alerta
const semMarca = P.gerar(Object.assign({}, base, { objetivo: 'saude', local: 'academia', cirurgias: 'Condromalácia patelar' }));
check(semMarca.plano.alertas.some((x) => /joelho/.test(x.texto) && /não está marcada/.test(x.texto)), 'condromalácia sem marcar joelho: alerta');
const hernia = P.analisar(Object.assign({}, base, { obsSaude: 'Hérnia inguinal operada há 2 meses' }));
check(hernia.excl.has('pressaoAbd') && hernia.excl.has('valsalva'), 'hérnia inguinal: sem pressão abdominal e Valsalva');

console.log(`\n${fichas} fichas geradas · ${ok} verificações ok · ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
