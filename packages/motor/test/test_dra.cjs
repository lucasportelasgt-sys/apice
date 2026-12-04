const P = require('../src/engine.js');
const base = { sexo: 'F', idade: 32, peso: 68, altura: 164, experiencia: 'menos6', objetivo: 'emagrecimento', dias: 3, duracao: 45, local: 'casa', equip: ['elastico', 'halter'], semanas: 8 };
const casos = {
  pos3_sim: { ...base, estado: 'posparto', ppSemanas: 3, ppTipo: 'vaginal', ppDiastase: 'sim', testes: { dra_acima: 3, dra_umbigo: 4 } },
  pos8_sim_macia: { ...base, estado: 'posparto', ppSemanas: 8, ppTipo: 'cesarea', ppRevisao: true, ppDiastase: 'sim', ppLinhaAlba: 'macia', testes: { dra_acima: 3, dra_umbigo: 3, dra_abaixo: 2 } },
  pos16_firme: { ...base, estado: 'posparto', ppSemanas: 16, ppRevisao: true, ppDiastase: 'sim', ppLinhaAlba: 'firme', testes: { dra_umbigo: 2.5 } },
  antiga_abaul: { ...base, estado: 'nenhum', ppDiastase: 'abaulamento', ppLinhaAlba: 'macia', testes: { dra_umbigo: 4 }, local: 'academia', dias: 4, duracao: 60 },
  antiga_etapa4_manual: { ...base, estado: 'nenhum', ppDiastase: 'sim', ppLinhaAlba: 'firme', ppDiastaseEtapa: '4', local: 'academia', experiencia: '6a24', objetivo: 'hipertrofia', dias: 3, duracao: 60 },
  abaul_manual3: { ...base, estado: 'nenhum', ppDiastase: 'abaulamento', ppDiastaseEtapa: '3' },
  circuito: { ...base, estado: 'nenhum', ppDiastase: 'sim', ppLinhaAlba: 'macia', objetivo: 'condicionamento', local: 'academia', experiencia: '6a24', dias: 3, duracao: 45 }
};
for (const [k, a] of Object.entries(casos)) {
  const { plano } = P.gerar(a);
  console.log('\n=====', k, '| etapa', plano.diastase && plano.diastase.etapa, '|', plano.perfis.join(', '));
  plano.alertas.forEach((x) => console.log('  [' + x.nivel + ']', x.texto.slice(0, 120)));
  plano.sessoes.forEach((s) => {
    const b = s.blocos.find((x) => x.tipo === 'diastase');
    console.log(' >', s.titulo, s.minutos + 'min', '| blocos:', s.blocos.map((x) => x.tipo).join(','));
    if (b) console.log('    ', b.titulo, '→', b.itens.map((it) => `${it.nome} ${it.series}x${it.reps}`).join(' | '));
    const f = s.blocos.find((x) => x.tipo === 'forca' || x.tipo === 'circuito');
    if (f) console.log('     força:', f.itens.map((it) => it.nome).join(' | '));
  });
  plano.progressao.filter((w) => /Diástase/.test(w.nota)).forEach((w) => console.log('   S' + w.semana, w.nota));
}
