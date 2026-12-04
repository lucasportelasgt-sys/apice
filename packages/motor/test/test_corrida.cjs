// Testes do módulo de corrida (seção 5)
const P = require('../src/engine.js');
let ok = 0, falhas = 0;
const check = (c, m) => { if (c) ok++; else { falhas++; console.log('FALHA:', m); } };
const perto = (a, b, tol) => Math.abs(a - b) <= tol;

// 1. Equações de Daniels e Gilbert batem com as tabelas de Daniels
check(perto(P.vdotDe(5000, P.lerTempo('19:57')), 50, 0.15), 'VDOT 50 pelos 5 km em 19:57');
check(perto(P.vdotDe(10000, P.lerTempo('41:21')), 50, 0.15), 'VDOT 50 pelos 10 km em 41:21');
check(perto(P.tempoPrevisto(50, 42195), 190.8, 0.5), 'maratona de 3:10:49 com VDOT 50');
check(perto(P.vdotDe(5000, P.lerTempo('30:40')), 30, 0.3), 'VDOT 30 pelos 5 km em 30:40');
check(P.lerTempo('1:52:00') === 112 && P.lerTempo('25:30') === 25.5 && P.lerTempo('1h52:00') === 112, 'leitura de tempos');

const base = { nome: 'T', idade: 35, sexo: 'M', peso: 75, altura: 178, experiencia: 'mais24', parado: 'treinando', objetivo: 'condicionamento', dias: 3, duracao: 60, local: 'academia', semanas: 12, inicio: '2026-11-30', parq: [false, false, false, false, false, false, false] };
const gera = (x) => P.gerar(Object.assign({}, base, x)).plano;

// 2. Ritmos do plano completo
const p1 = gera({ modalidade: 'corrida', corridaDias: 4, corridaKm: 30, provaDist: '5000', provaTempo: '19:57', provaAlvo: '10000', provaData: '2027-02-14' });
const c1 = p1.corrida;
check(c1.modo === 'completo' && c1.vdot === 50, 'plano completo com VDOT 50');
check(c1.ritmos.find((r) => r.k === 'T').ritmo.startsWith('4:15'), 'T de 4:15/km');
check(c1.ritmos.find((r) => r.k === 'I').ritmo.startsWith('3:55'), 'I de 3:55/km');
check(c1.ritmos.find((r) => r.k === 'M').ritmo.startsWith('4:31'), 'M de 4:31/km');
check(c1.fases.map((f) => f.fase).join() === 'base,subidas,qualidade,polimento,pos', 'fases até a prova: ' + c1.fases.map((f) => f.fase).join());
check(c1.semanaProva === 11 && c1.semanas[10].nota.includes('Prova'), 'prova na semana 11');
check(p1.sessoes.length === 0 && p1.aerobio === null, 'só corrida: sem musculação');
check(p1.semana.filter((d) => d.corrida).length === 4 && p1.semana[6].corrida.rotulo === 'L', '4 corridas, longão no domingo');

// 3. Volume: sobe no máximo 1,6 km por corrida a cada 3 semanas
const vols = c1.semanas.map((w) => parseFloat(w.volume));
for (let i = 1; i < vols.length; i++) if (!c1.semanas[i].recuperacao && !c1.semanas[i - 1].recuperacao && ['base', 'subidas', 'qualidade'].includes(c1.semanas[i].fase)) check(vols[i] - vols[i - 1] <= 1.6 * 4 + 0.5, `aumento de volume na semana ${i + 1}: ${vols[i - 1]} → ${vols[i]}`);
check(vols[10] < vols[8] && vols[9] < vols[8], 'polimento reduz volume');

// 4. Segurança: sem treino forte quando não pode
const semForte = (c) => !Object.values(c.sessoesPorFase).flat().some((x) => /Limiar|Intervalado|Subidas|Repetições|ritmo da prova/.test(x.desc)) && c.ritmos.every((r) => r.k === 'E');
const casos = [
  ['iniciante', { experiencia: 'nunca' }, 'leve'],
  ['obeso', { peso: 100 }, 'leve'],
  ['IMC 36', { peso: 115 }, 'pausado'],
  ['dor joelho 5', { dores: { joelho: { on: true, int: 5 } }, corridaKm: 20 }, 'leve'],
  ['dor joelho 8', { dores: { joelho: { on: true, int: 8 } }, corridaKm: 20 }, 'pausado'],
  ['tornozelo recente', { dores: { tornozelo: { on: true, int: 3, aguda: true } }, corridaKm: 20 }, 'pausado'],
  ['gestante que corria', { sexo: 'F', estado: 'gestante', gestSemanas: 16, gestTreinava: 'sim', gestLiberada: true, corridaKm: 15 }, 'leve'],
  ['gestante que não corria', { sexo: 'F', estado: 'gestante', gestSemanas: 16, gestTreinava: 'nao', gestLiberada: true }, 'pausado'],
  ['pós-parto 8 semanas', { sexo: 'F', estado: 'posparto', ppSemanas: 8, ppRevisao: true }, 'pausado'],
  ['pós-parto 16 semanas', { sexo: 'F', estado: 'posparto', ppSemanas: 16, ppRevisao: true, corridaKm: 15 }, 'completo'],
  ['risco de queda', { queda12m: true, corridaKm: 15 }, 'pausado'],
  ['PA 165/105', { paS: 165, paD: 105, corridaKm: 15 }, 'pausado'],
  ['idoso que já corre', { idade: 66, corridaKm: 20 }, 'completo'],
  ['idoso começando', { idade: 66 }, 'leve']
];
casos.forEach(([nome, x, esperado]) => {
  ['corrida', 'ambos'].forEach((m) => {
    const pl = gera(Object.assign({ modalidade: m, corridaDias: 4 }, x));
    const c = pl.corrida;
    check(c && c.modo === esperado, `${nome} (${m}): modo ${c && c.modo}, esperado ${esperado}`);
    if (c && c.modo !== 'completo') check(semForte(c), `${nome} (${m}): treino forte apareceu`);
    if (m === 'ambos' && c && c.modo === 'pausado') check(!pl.semana.some((d) => d.corrida), `${nome}: ambos pausado não deve marcar corrida na semana`);
  });
});

// 5. Musculação + corrida: sem HIIT na academia, sem dias extras de condicionamento, principais longe do treino de pernas
for (const dm of [2, 3, 4, 5]) for (const dc of [1, 2, 3, 4, 5, 6]) {
  const pl = gera({ objetivo: 'emagrecimento', dias: dm, modalidade: 'ambos', corridaDias: dc, corridaKm: 25 });
  check(!pl.aerobio.hiit && (pl.condicionamento || []).length === 0, `ambos ${dm}+${dc}: HIIT ou condicionamento extra na academia`);
  check(pl.semana.filter((d) => d.corrida).length === dc, `ambos ${dm}+${dc}: ${pl.semana.filter((d) => d.corrida).length} corridas na semana`);
  check(pl.semana.filter((d) => d.treino && d.treino.rotulo.length === 1).length === pl.sessoes.length, `ambos ${dm}+${dc}: treinos de força preservados`);
}
// 6. Sem dados de prova: ritmos por FC; musculação pura não tem corrida
const p6 = gera({ modalidade: 'corrida', corridaDias: 3 });
check(p6.corrida.ritmos[0].ritmo.startsWith('FC'), 'sem prova: ritmos por FC');
check(!gera({ modalidade: 'musculacao' }).corrida, 'musculação pura sem corrida');
check(!gera({}).corrida, 'anamnese antiga (sem modalidade) continua só musculação');


// 7. Treinos dia a dia: km, pace e limites
const p7 = gera({ modalidade: 'corrida', corridaDias: 4, corridaKm: 30, provaDist: '5000', provaTempo: '24:30', provaAlvo: '10000', provaData: '2027-02-14' });
const c7 = p7.corrida;
c7.semanas.forEach((w) => {
  check(Array.isArray(w.treinos) && w.treinos.length >= 4, `semana ${w.semana}: ${w.treinos && w.treinos.length} treinos`);
  const L = w.treinos.find((t) => t.tipo === 'L');
  if (L && !['polimento', 'pos'].includes(w.fase)) w.treinos.filter((t) => t.tipo === 'E').forEach((t) => check(t.km <= L.km + 0.01, `semana ${w.semana}: leve de ${t.km} km maior que o longão de ${L.km} km`));
  if (!['polimento', 'pos'].includes(w.fase) && w.totalKm) check(Math.abs(w.totalKm - parseFloat(w.volume)) <= parseFloat(w.volume) * 0.15 + 0.5, `semana ${w.semana}: total ${w.totalKm} km longe do planejado ${w.volume}`);
  w.treinos.forEach((t) => { check(t.km > 0 && t.min > 0, `semana ${w.semana} ${t.dia}: sem km ou tempo`); check(t.partes.some((x) => /\d:\d\d\/km|\d:\d\d \(|em \d+ s/.test(x)) || t.tipo === 'P' && t.titulo.startsWith('Prova') || /Véspera|Depois/.test(t.titulo), `semana ${w.semana} ${t.dia}: sem pace (${t.partes.join(' / ')})`); });
  const T = w.treinos.find((t) => t.tipo === 'T');
  if (T) { const m = T.partes[1].match(/^(\d+) × ([\d,]+) km/); check(m && +m[1] * parseFloat(m[2].replace(',', '.')) <= Math.max(3, parseFloat(w.volume) * 0.1) + 1, `semana ${w.semana}: limiar acima de 10%: ${T.partes[1]}`); }
  const I = w.treinos.find((t) => t.tipo === 'I');
  if (I) { const m = I.partes[1].match(/^(\d+) × ([\d.]+) m/); const km = m ? +m[1] * parseFloat(m[2].replace('.', '')) / 1000 : 99; check(km <= Math.max(3.2, Math.min(10, parseFloat(w.volume) * 0.08)) + 0.8, `semana ${w.semana}: intervalado acima de 8%: ${I.partes[1]}`); }
});
const sp = c7.semanas[c7.semanaProva - 1];
const prova = sp.treinos.find((t) => t.titulo.startsWith('Prova'));
check(prova && prova.dia === 'Dom' && /5:05\/km/.test(prova.partes[1]), 'prova no domingo com ritmo previsto');
// Sem prova nem km: treinos por tempo com FC
const p8 = gera({ modalidade: 'corrida', corridaDias: 3 });
check(p8.corrida.semanas.every((w) => w.treinos.every((t) => t.min > 0 && t.km == null && t.partes.some((x) => /FC|PSE/.test(x)))), 'sem dados: treinos por tempo e FC');
// Musculação + corrida: corridas detalhadas nos mesmos dias da semana
const p9 = gera({ modalidade: 'ambos', dias: 3, corridaDias: 3, corridaKm: 20, testes: { cooper: 2500 } });
check(p9.corrida.semanas[0].treinos.map((t) => t.dia).join() === p9.semana.filter((d) => d.corrida).map((d) => d.dia).join(), 'dias das corridas iguais aos da semana');

console.log(`\n${ok} verificações ok · ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
