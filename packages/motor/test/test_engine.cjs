const P = require('../src/engine.js');

const casos = {
  hipertrofia_inter: { nome: 'Rafael', idade: 28, sexo: 'M', peso: 78, altura: 178, cintura: 84, fcRep: 62, paS: 122, paD: 78, parq: [], experiencia: '6a24', parado: 'treinando', objetivo: 'hipertrofia', dias: 4, duracao: 60, local: 'academia', semanas: 8, inicio: '2026-11-23', rm: { agachamento: { carga: 80, reps: 6 }, supino: { carga: 70, reps: 5 } } },
  gestante_24: { nome: 'Ana', idade: 31, sexo: 'F', estado: 'gestante', gestSemanas: 24, gestTreinava: 'sim', gestLiberada: true, peso: 68, altura: 165, parq: [], experiencia: '6a24', objetivo: 'saude', dias: 4, duracao: 45, local: 'academia', semanas: 6, inicio: '2026-11-23' },
  gestante_contra: { nome: 'Bia', idade: 29, sexo: 'F', estado: 'gestante', gestSemanas: 30, gestAbs: ['placenta'], objetivo: 'saude', dias: 3, duracao: 45, local: 'casa', semanas: 4 },
  posparto_8: { nome: 'Carla', idade: 33, sexo: 'F', estado: 'posparto', ppSemanas: 8, ppTipo: 'cesarea', ppRevisao: true, ppSintomas: [], ppDiastase: 'sim', ppAmamenta: true, peso: 70, altura: 163, experiencia: 'menos6', objetivo: 'emagrecimento', dias: 3, duracao: 45, local: 'casa', equip: ['elastico', 'halter'], semanas: 8, inicio: '2026-11-23' },
  posparto_3: { nome: 'Dani', idade: 30, sexo: 'F', estado: 'posparto', ppSemanas: 3, ppTipo: 'vaginal', ppRevisao: false, objetivo: 'saude', dias: 4, duracao: 30, local: 'peso_corporal', semanas: 4 },
  idoso_queda: { nome: 'Sr. José', idade: 72, sexo: 'M', peso: 74, altura: 168, paS: 136, paD: 82, condicoes: { hipertensao: true, osteoporose: true }, parq: [true, false, false, false, true, false, false], liberacaoMedica: true, queda12m: true, testes: { tug: 13.5, sts30: 9, preensao: 24 }, experiencia: 'nunca', objetivo: 'autonomia', dias: 3, duracao: 50, local: 'academia', semanas: 12, inicio: '2026-11-23' },
  obeso_hipert: { nome: 'Marcos', idade: 46, sexo: 'M', peso: 118, altura: 175, cintura: 118, fcRep: 80, paS: 148, paD: 94, condicoes: { hipertensao: true, diabetes2: true }, parq: [true, false, false, true, true, false, false], liberacaoMedica: false, dores: { joelho: { on: true, int: 4 } }, experiencia: 'nunca', objetivo: 'emagrecimento', dias: 5, duracao: 60, local: 'academia', semanas: 8, inicio: '2026-11-23' },
  adolescente: { nome: 'Lucas Jr', idade: 15, sexo: 'M', peso: 60, altura: 172, experiencia: 'menos6', objetivo: 'funcional', dias: 3, duracao: 50, local: 'ar_livre', equip: ['barra_fixa'], semanas: 8 },
  avancado_forca: { nome: 'Paula', idade: 35, sexo: 'F', peso: 63, altura: 167, experiencia: 'mais24', objetivo: 'forca', dias: 5, duracao: 75, local: 'academia', semanas: 12, rm: { agachamento: { carga: 90, reps: 3 }, terra: { carga: 110, reps: 3 }, supino: { carga: 50, reps: 4 } } },
  casa_peso: { nome: 'Rita', idade: 40, sexo: 'F', peso: 72, altura: 160, dores: { lombar: { on: true, int: 3 } }, experiencia: 'nunca', objetivo: 'emagrecimento', dias: 3, duracao: 30, local: 'peso_corporal', semanas: 4, hiit: 'auto' },
  condicionamento: { nome: 'Tiago', idade: 25, sexo: 'M', peso: 75, altura: 180, experiencia: '6a24', objetivo: 'condicionamento', dias: 4, duracao: 45, local: 'casa', equip: ['kettlebell', 'elastico'], semanas: 6 },
  pa_alta: { nome: 'Zé', idade: 55, sexo: 'M', paS: 185, paD: 112, objetivo: 'saude', dias: 3 }
};

for (const [k, a] of Object.entries(casos)) {
  const { plano } = P.gerar(a);
  console.log('\n==========', k, '|', plano.nivelNome, '|', plano.objetivoNome, '| bloqueado:', plano.bloqueado, 'pendente:', plano.pendente);
  console.log('perfis:', plano.perfis.join(', '));
  plano.alertas.forEach((x) => console.log('  [' + x.nivel + ']', x.texto));
  if (plano.bloqueado) continue;
  console.log('params:', JSON.stringify(plano.parametros));
  console.log('semana:', plano.semana.map((d) => d.dia + ':' + (d.treino ? d.treino.rotulo : '-')).join(' '));
  plano.sessoes.forEach((s) => {
    console.log(' >', s.titulo, `(${s.minutos} min)`, s.cardio ? `| cardio: ${s.cardio.nome} ${s.cardio.min}` : '');
    s.blocos.forEach((b) => {
      console.log('    #', b.titulo);
      b.itens.forEach((it) => console.log('      -', it.nome, '|', it.series + 'x', it.reps, '|', it.esforco, '|', it.pausa + 's', it.kg ? `| ~${it.pct}% (${it.kg} kg)` : ''));
    });
  });
  (plano.condicionamento || []).forEach((c) => console.log(' + ', c.titulo, c.nome, c.min, c.intensidade));
  console.log('volume:', JSON.stringify(plano.volume), 'alvo', plano.volumeAlvo);
  plano.progressao.forEach((w) => console.log('   S' + w.semana, w.fase, '|', w.series, '| RIR', w.rir, '|', w.aerobio, '|', w.nota));
}
