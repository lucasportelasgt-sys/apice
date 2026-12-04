/* Portela Treino Personalizado — interface */
(function () {
  'use strict';
  const P = window.PTP;
  const DOC_URL = 'https://claude.ai/artifact/GTx4j4ZTKQMNZYBz2eyA6u';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o == null ? null : o));
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const hojeLocal = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const diaLocal = (iso) => { const d = new Date(iso); if (isNaN(d)) return String(iso || '').slice(0, 10); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const fmtData = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : '');
  const fmtPausa = (s) => { s = +s || 0; if (s < 60) return s + ' s'; const m = Math.floor(s / 60), r = s % 60; return m + ' min' + (r ? ' ' + r + ' s' : ''); };
  const slug = (t) => String(t || 'aluno').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'aluno';
  const num = (v) => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : null; };
  const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
  const setPath = (o, p, v) => { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach((k, i) => { if (a[k] == null || typeof a[k] !== 'object') a[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[k]; }); a[ks[ks.length - 1]] = v; };
  const COR_BLOCO = { aquecimento: 'var(--amarelo)', forca: null, circuito: null, potencia: 'var(--roxo)', core: 'var(--verde)', equilibrio: 'var(--roxo)', assoalho: 'var(--rosa)', diastase: 'var(--rosa)', isometria: 'var(--azul)' };
  const CORES_AVATAR = ['#D7263D', '#1B5FD1', '#C98F00', '#14935F', '#7A4DD8', '#2E3A59'];
  const textoSobre = (cor) => (String(cor).toUpperCase() === '#E0A100' ? '#121A2F' : '#FFFFFF');

  const ICON = {
    hoje: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18"/><path d="m9 15 2 2 4-4"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18M7 13h2M11 13h2M15 13h2M7 17h2M11 17h2"/></svg>',
    alunos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.8c1.6.8 2.6 2.5 3 5.2"/></svg>',
    anamnese: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM8.5 12h7M8.5 16h5"/></svg>',
    ficha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h3M19 12h3M5 8v8M19 8v8M8 6v12M16 6v12M8 12h8"/></svg>',
    biblioteca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 7h7M9 11h5"/></svg>',
    seta: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
    img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>',
    zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/></svg>',
    ia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
    salvar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/></svg>',
    editar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>'
  };

  // ---------------- Estado ----------------
  const S = {
    view: 'alunos', alunos: {}, form: null, formAlunoId: null, ficha: null, edit: false,
    abertos: {}, subsAberto: null, busca: '', filtroPadrao: '', filtroLocal: 'academia', carregando: true,
    sample: null, downloads: null, ctxFicha: null, hojeData: null, modelos: {}, cfg: {}
  };

  function formVazio() {
    return {
      nome: '', nascimento: '', idade: '', sexo: '', telefone: '', profissao: '', peso: '', altura: '', cintura: '', fcRep: '', paS: '', paD: '',
      condicoes: {}, betabloqueador: false, insulina: false, medicacoes: '', parq: [false, false, false, false, false, false, false], liberacaoMedica: false, queda12m: false, obsSaude: '',
      estado: 'nenhum', gestSemanas: '', gestTreinava: 'nao', gestLiberada: false, gestAbs: [], gestRel: [],
      ppSemanas: '', ppTipo: 'vaginal', ppRevisao: false, ppSintomas: [], ppDiastase: 'nao', ppLinhaAlba: '', ppDiastaseEtapa: 'auto', ppAmamenta: false,
      dores: {}, cirurgias: '',
      experiencia: 'nunca', parado: 'treinando', atividade: 'nao', sono: '', estresse: 'medio', gosta: '', evitar: '',
      objetivo: 'saude', metodo: 'auto', dias: 3, duracao: 60, local: 'academia', equip: [], semanas: 8, inicio: hojeLocal(), hiit: 'auto',
      modalidade: 'musculacao', estrutura: 'auto', periodizacao: 'auto', mobilidade: false, corridaDias: 3, corridaKm: '', provaDist: '', provaTempo: '', provaAlvo: '', provaData: '',
      testes: {}, rm: {}
    };
  }

  // ---------------- Exemplos ----------------
  const EXEMPLOS = [
    { id: 'ex1', titulo: 'Hipertrofia, 4 dias, academia', a: { nome: 'Rafael (exemplo)', idade: 28, sexo: 'M', peso: 78, altura: 178, cintura: 84, fcRep: 62, paS: 122, paD: 78, experiencia: '6a24', objetivo: 'hipertrofia', dias: 4, duracao: 60, local: 'academia', semanas: 8, rm: { agachamento: { carga: 80, reps: 6 }, supino: { carga: 70, reps: 5 } }, testes: { flexoes: 32, prancha: 95 } } },
    { id: 'ex2', titulo: 'Gestante de 24 semanas, já treinava', a: { nome: 'Ana (exemplo)', idade: 31, sexo: 'F', estado: 'gestante', gestSemanas: 24, gestTreinava: 'sim', gestLiberada: true, peso: 68, altura: 165, experiencia: '6a24', objetivo: 'saude', dias: 4, duracao: 45, local: 'academia', semanas: 6 } },
    { id: 'ex3', titulo: 'Idoso com risco de queda e hipertensão', a: { nome: 'Sr. José (exemplo)', idade: 72, sexo: 'M', peso: 74, altura: 168, paS: 136, paD: 82, condicoes: { hipertensao: true, osteoporose: true }, parq: [true, false, false, false, true, false, false], liberacaoMedica: true, queda12m: true, testes: { tug: 13.5, sts30: 9, preensao: 24 }, experiencia: 'nunca', objetivo: 'autonomia', dias: 3, duracao: 50, local: 'academia', semanas: 12 } },
    { id: 'ex4', titulo: 'Obesidade, diabetes e dor no joelho', a: { nome: 'Marcos (exemplo)', idade: 46, sexo: 'M', peso: 118, altura: 175, cintura: 118, fcRep: 80, paS: 148, paD: 94, condicoes: { hipertensao: true, diabetes2: true }, parq: [true, false, false, true, true, false, false], dores: { joelho: { on: true, int: 4 } }, experiencia: 'nunca', objetivo: 'emagrecimento', dias: 5, duracao: 60, local: 'academia', semanas: 8 } },
    { id: 'ex5', titulo: 'Pós-parto de 8 semanas com diástase, em casa', a: { nome: 'Carla (exemplo)', idade: 33, sexo: 'F', estado: 'posparto', ppSemanas: 8, ppTipo: 'cesarea', ppRevisao: true, ppDiastase: 'sim', ppLinhaAlba: 'macia', testes: { dra_acima: 3, dra_umbigo: 3, dra_abaixo: 2 }, ppAmamenta: true, peso: 70, altura: 163, experiencia: 'menos6', objetivo: 'emagrecimento', dias: 3, duracao: 45, local: 'casa', equip: ['elastico', 'halter'], semanas: 8 } }
  ];
  function formDeExemplo(ex) { const f = formVazio(); Object.assign(f, clone(ex.a)); f.inicio = hojeLocal(); f.parq = f.parq || [false, false, false, false, false, false, false]; return f; }

  // ---------------- Referências (resumo da base científica) ----------------
  const REFS = [
    ['Diretrizes gerais', [
      ['A', 'OMS 2020 — Diretrizes de atividade física e comportamento sedentário (Bull et al., BJSM)', 'https://www.who.int/publications/i/item/9789240015128'],
      ['A', 'Guia de Atividade Física para a População Brasileira (Ministério da Saúde, 2021)', 'http://bvsms.saude.gov.br/bvs/publicacoes/guia_atividade_fisica_populacao_brasileira.pdf'],
      ['A', 'ACSM\'s Guidelines for Exercise Testing and Prescription, 12ª ed. (2025)', 'https://acsm.org/education-resources/books/guidelines-exercise-testing-prescription'],
      ['A', 'PAR-Q+ 2025 e versão brasileira validada (Front Cardiovasc Med, 2021)', 'https://doi.org/10.3389/fcvm.2021.712696']]],
    ['Hipertrofia, força e periodização', [
      ['A', 'ACSM Position Stand 2026 — Resistance Training Prescription (MSSE)', 'https://acsm.org/resistance-training-guidelines-update-2026/'],
      ['A', 'Pelland et al., 2026 — Dose-resposta de volume e frequência (Sports Med)', 'https://pubmed.ncbi.nlm.nih.gov/?term=The+resistance+training+dose+response+meta-regressions+weekly+volume+frequency'],
      ['A', 'Schoenfeld, Ogborn, Krieger, 2017 — Volume semanal e hipertrofia (J Sports Sci)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Dose-response+relationship+between+weekly+resistance+training+volume+and+increases+in+muscle+mass'],
      ['A', 'Robinson et al., 2024 — Proximidade da falha (Sports Med)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Exploring+the+dose-response+relationship+between+estimated+resistance+training+proximity+to+failure'],
      ['A', 'Moesgaard et al., 2022 — Periodização linear x ondulatória (Sports Med)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Effects+of+periodization+on+strength+and+muscle+hypertrophy+in+volume-equated+resistance+training+programs'],
      ['C', 'Bell et al., 2023 — Consenso Delphi sobre deload (Sports Med Open)', 'https://doi.org/10.1186/s40798-023-00633-0']]],
    ['Livros: periodização e corrida', [
      ['C', 'Bompa e Buzzichelli — Periodização: teoria e metodologia do treinamento (6ª ed., 2019)', 'https://www.google.com/search?tbm=bks&q=Periodization+Theory+and+Methodology+of+Training+Bompa'],
      ['C', 'Bompa e Buzzichelli — Periodização do treinamento esportivo (Periodization Training for Sports, 3ª ed., 2015)', 'https://www.google.com/search?tbm=bks&q=Periodization+Training+for+Sports+Bompa+Buzzichelli'],
      ['C', 'Verkhoshansky e Siff — Supertraining (6ª ed. expandida, 2009)', 'https://www.verkhoshansky.com/'],
      ['C', 'Daniels — Fórmula de corrida de Daniels (Daniels\' Running Formula, 4ª ed., 2021)', 'https://www.google.com/search?tbm=bks&q=Daniels+Running+Formula'],
      ['C', 'Lydiard e Gilmour — Running to the Top (4ª ed., 2020)', 'https://www.google.com/search?tbm=bks&q=Running+to+the+Top+Lydiard+Gilmour'],
      ['C', 'Magness — The Science of Running (2014)', 'https://www.scienceofrunning.com/'],
      ['B', 'Bosquet et al., 2007 — Efeito do polimento no desempenho (Med Sci Sports Exerc)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Effects+of+tapering+on+performance+a+meta-analysis+Bosquet']]],
    ['HIIT, circuito e funcional', [
      ['A', 'Wewege et al., 2017 — HIIT x contínuo na composição corporal (Obes Rev)', 'https://pubmed.ncbi.nlm.nih.gov/?term=effects+of+high-intensity+interval+training+vs+moderate-intensity+continuous+training+on+body+composition+in+overweight+and+obese+adults'],
      ['A', 'Muñoz-Martínez et al., 2017 — Treino em circuito (Sports Med)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Effectiveness+of+Resistance+Circuit-Based+Training+for+Maximum+Oxygen+Uptake'],
      ['A', 'Schumann et al., 2022 — Treino concorrente (Sports Med)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Compatibility+of+Concurrent+Aerobic+and+Strength+Training+for+Skeletal+Muscle+Size+and+Function'],
      ['C', 'La Scala Teixeira et al., 2017 — Conceitos de treino funcional (Front Physiol)', 'https://pubmed.ncbi.nlm.nih.gov/?term=You%27re+only+as+strong+as+your+weakest+link+functional+training']]],
    ['Gestação e pós-parto', [
      ['A', 'ACOG Committee Opinion 804, 2020 — Gestação e pós-parto', 'https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2020/04/physical-activity-and-exercise-during-pregnancy-and-the-postpartum-period'],
      ['A', 'Mottola et al., 2018 — Diretriz canadense para a gestação (BJSM)', 'https://pubmed.ncbi.nlm.nih.gov/?term=2019+Canadian+guideline+for+physical+activity+throughout+pregnancy'],
      ['A', 'Davenport et al., 2025 — Diretriz canadense do 1º ano pós-parto (BJSM)', 'https://pubmed.ncbi.nlm.nih.gov/40139673/'],
      ['A', 'BJSM 2025 — Exercício pós-parto, assoalho pélvico e diástase (meta-análise de 65 estudos)', 'https://pubmed.ncbi.nlm.nih.gov/39694630/'],
      ['A', 'Physiotherapy 2023 — Intervenções conservadoras para diástase (meta-análise)', 'https://pubmed.ncbi.nlm.nih.gov/36934466/'],
      ['A', 'Woodley et al., 2020 — Treino do assoalho pélvico (Cochrane)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Pelvic+floor+muscle+training+for+preventing+and+treating+urinary+and+faecal+incontinence+in+antenatal+and+postnatal+women']]],
    ['Idosos, obesidade e doenças crônicas', [
      ['A', 'Izquierdo et al., 2021 — Recomendações ICFSR para idosos (J Nutr Health Aging)', 'https://pubmed.ncbi.nlm.nih.gov/34409961/'],
      ['A', 'Sherrington et al., 2019 — Exercício e prevenção de quedas (Cochrane)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Exercise+for+preventing+falls+in+older+people+living+in+the+community+Sherrington+2019'],
      ['A', 'Donnelly et al., 2009 — ACSM: atividade física e emagrecimento (MSSE)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Appropriate+physical+activity+intervention+strategies+for+weight+loss+and+prevention+of+weight+regain+for+adults'],
      ['A', 'Diretriz Brasileira de Hipertensão Arterial 2025 (Arq Bras Cardiol)', 'https://www.scielo.br/j/abc/a/BXT7Vk4B9VKQnJFsJhgJ4Hn/'],
      ['A', 'Edwards et al., 2023 — Tipos de treino e pressão arterial (BJSM)', 'https://bjsm.bmj.com/content/bjsports/57/20/1317.full.pdf'],
      ['A', 'Kanaley et al., 2022 — ACSM: exercício no diabetes tipo 2 (MSSE)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Exercise+Physical+Activity+in+Individuals+with+Type+2+Diabetes+A+Consensus+Statement+from+the+American+College+of+Sports+Medicine']]],
    ['Dores, adolescentes e avaliação', [
      ['A', 'Owen et al., 2020 — Melhores exercícios para dor lombar (BJSM)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Which+specific+modes+of+exercise+training+are+most+effective+for+treating+low+back+pain'],
      ['B', 'Silbernagel et al., 2007 — Modelo de monitoramento da dor (Am J Sports Med)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Continued+sports+activity+using+a+pain-monitoring+model'],
      ['A', 'Lloyd et al., 2014 — Consenso internacional de treino de força para jovens (BJSM)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Position+statement+on+youth+resistance+training+the+2014+International+Consensus'],
      ['A', 'Cruz-Jentoft et al., 2019 — EWGSOP2, sarcopenia (Age Ageing)', 'https://pubmed.ncbi.nlm.nih.gov/?term=Sarcopenia+revised+European+consensus+on+definition+and+diagnosis']]]
  ];

  // ---------------- Armazenamento ----------------
  const LS_KEY = 'portela_treino_v1';
  const Store = {
    modo: 'memoria', db: null, uid: null, mem: { alunos: {}, fichas: {} },
    col() { return 'data/users/' + this.uid; },
    lerLocal() { try { const t = localStorage.getItem(LS_KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; } },
    gravarLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(this.mem)); return true; } catch (e) { return false; } },
    async iniciar() {
      let db = null, user = null;
      try { if (window.claude && window.claude.use) { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } } catch (e) { db = null; }
      if (db && user) {
        try { this.uid = await user.id(); } catch (e) { this.uid = null; }
      }
      if (db && this.uid) {
        this.db = db; this.modo = 'nuvem';
        const timer = setTimeout(() => { if (S.carregando) { setStatus('warn', 'Conectando…'); } }, 10000);
        db.collection(this.col()).onSnapshot((snap) => {
          clearTimeout(timer);
          const al = {};
          const mods = {}, cfg = {};
          snap.docs.forEach((d) => { if (d.id.startsWith('a_')) al[d.id] = clone(d.data()); else if (d.id.startsWith('m_')) mods[d.id] = clone(d.data()); else if (d.id.startsWith('cfg_')) cfg[d.id] = clone(d.data()); });
          S.alunos = al; S.modelos = mods; S.cfg = cfg; S.carregando = false;
          setStatus('ok', 'Salvo na sua conta');
          if (S.view === 'alunos' || S.view === 'hoje') render();
        }, (err) => {
          clearTimeout(timer);
          S.carregando = false;
          setStatus('warn', 'Sem conexão com os dados');
          console.warn('db', err);
          render();
        });
        return;
      }
      const loc = this.lerLocal();
      if (loc) { this.mem = loc; this.modo = 'local'; }
      else if (this.gravarLocal()) this.modo = 'local';
      S.alunos = this.mem.alunos || {};
      S.modelos = this.mem.modelos || {}; S.cfg = this.mem.cfg || {};
      S.carregando = false;
      setStatus(this.modo === 'local' ? 'warn' : 'warn', this.modo === 'local' ? 'Salvo só neste aparelho' : 'Dados não ficam salvos aqui');
      render();
    },
    async salvarAluno(al) {
      al.atualizadoEm = new Date().toISOString();
      if (this.modo === 'nuvem') { await this.db.collection(this.col()).doc(al.id).set(clone(al)); return; }
      this.mem.alunos[al.id] = clone(al); S.alunos = this.mem.alunos; this.gravarLocal();
    },
    async excluirAluno(id) {
      if (this.modo === 'nuvem') {
        const fs = await this.listarFichas(id);
        for (const f of fs) { await this.db.doc(this.col() + '/' + id).collection('fichas').doc(f.id).delete(); }
        await this.db.collection(this.col()).doc(id).delete();
        return;
      }
      delete this.mem.alunos[id]; delete this.mem.fichas[id]; S.alunos = this.mem.alunos; this.gravarLocal();
    },
    async listarFichas(alunoId) {
      if (this.modo === 'nuvem') {
        const snap = await this.db.doc(this.col() + '/' + alunoId).collection('fichas').get();
        return snap.docs.map((d) => clone(d.data())).sort((a, b) => String(b.criadaEm).localeCompare(String(a.criadaEm)));
      }
      return Object.values(this.mem.fichas[alunoId] || {}).map(clone).sort((a, b) => String(b.criadaEm).localeCompare(String(a.criadaEm)));
    },
    async salvarFicha(alunoId, f) {
      if (this.modo === 'nuvem') { await this.db.doc(this.col() + '/' + alunoId).collection('fichas').doc(f.id).set(clone(f)); return; }
      this.mem.fichas[alunoId] = this.mem.fichas[alunoId] || {};
      this.mem.fichas[alunoId][f.id] = clone(f); this.gravarLocal();
    },
    async salvarDoc(d) {
      const k = d.id.startsWith('m_') ? 'modelos' : 'cfg';
      S[k] = Object.assign({}, S[k], { [d.id]: clone(d) });
      if (this.modo === 'nuvem') { await this.db.collection(this.col()).doc(d.id).set(clone(d)); return; }
      this.mem[k] = this.mem[k] || {}; this.mem[k][d.id] = clone(d); this.gravarLocal();
    },
    async excluirDoc(id) {
      const k = id.startsWith('m_') ? 'modelos' : 'cfg';
      const n = Object.assign({}, S[k]); delete n[id]; S[k] = n;
      if (this.modo === 'nuvem') { await this.db.collection(this.col()).doc(id).delete(); return; }
      if (this.mem[k]) delete this.mem[k][id];
      this.gravarLocal();
    },
    async excluirFicha(alunoId, fid) {
      if (this.modo === 'nuvem') { await this.db.doc(this.col() + '/' + alunoId).collection('fichas').doc(fid).delete(); return; }
      if (this.mem.fichas[alunoId]) delete this.mem.fichas[alunoId][fid];
      this.gravarLocal();
    }
  };
  function setStatus(tipo, txt) { const el = $('#status'); if (el) { el.className = 'status ' + tipo; el.textContent = txt; } }

  // ---------------- Utilidades de UI ----------------
  let toastT = null;
  function toast(msg) {
    let el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.add('hidden'), 3800);
  }
  function abrirModal(html, onOpen) {
    fecharModal();
    const fundo = document.createElement('div');
    fundo.className = 'modal-fundo'; fundo.id = 'modal';
    fundo.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
    fundo.addEventListener('click', (e) => { if (e.target === fundo) fecharModal(); });
    document.body.appendChild(fundo);
    const f = fundo.querySelector('button, input, select, textarea, a'); if (f) f.focus();
    if (onOpen) onOpen(fundo);
  }
  function fecharModal() { const m = $('#modal'); if (m) m.remove(); }
  function confirmar(titulo, texto, rotulo, onOk) {
    abrirModal(`<div class="modal-cab"><h2>${esc(titulo)}</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div><p>${esc(texto)}</p><div class="btns"><button class="btn prim" id="ok-conf">${esc(rotulo)}</button><button class="btn" data-act="fechar-modal">Cancelar</button></div>`, (m) => {
      m.querySelector('#ok-conf').addEventListener('click', () => { fecharModal(); onOk(); });
    });
  }
  async function salvarArquivo(nome, blob) {
    if (S.downloads) {
      try { await S.downloads.save({ filename: nome, data: blob }); toast('Arquivo pronto: ' + nome); return true; }
      catch (e) {
        if (e && e.code === 'declined') { toast('Download cancelado.'); return false; }
        if (e && e.code === 'rate_limited') { toast('Já há um download aguardando confirmação.'); return false; }
        if (e && (e.code === 'rejected_extension' || e.code === 'extension_not_enabled')) { toast('Este tipo de arquivo não pode ser baixado por aqui.'); return false; }
        toast('Não foi possível baixar agora. Tente de novo em instantes.'); return false;
      }
    }
    return false;
  }
  function iniciais(nome) { const p = String(nome || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
  function corAvatar(id) { let h = 0; String(id).split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return CORES_AVATAR[h % CORES_AVATAR.length]; }
  function idadeDe(a) { return P.calcIdade(a || {}); }

  // ---------------- Navegação ----------------
  const VIEWS = [['hoje', 'Hoje'], ['alunos', 'Alunos'], ['anamnese', 'Anamnese'], ['ficha', 'Ficha'], ['biblioteca', 'Biblioteca']];
  function navHtml() { return VIEWS.map(([k, n]) => `<button type="button" data-nav="${k}" ${S.view === k ? 'aria-current="page"' : ''}>${ICON[k]}<span>${n}</span></button>`).join(''); }
  function ir(view) {
    S.view = view;
    if (location.hash !== '#' + view) { try { history.replaceState(null, '', '#' + view); } catch (e) { location.hash = view; } }
    render(); window.scrollTo(0, 0);
  }

  function render() {
    $('#nav-desk').innerHTML = navHtml();
    $('#nav-mob').innerHTML = navHtml();
    const main = $('#main');
    if (S.view === 'hoje') { main.innerHTML = vHoje(); carregarFichasHoje(); }
    else if (S.view === 'alunos') main.innerHTML = vAlunos();
    else if (S.view === 'anamnese') { main.innerHTML = vAnamnese(); aposAnamnese(); }
    else if (S.view === 'ficha') main.innerHTML = vFicha();
    else main.innerHTML = vBiblioteca();
  }

  // ---------------- Alunos ----------------
  function vAlunos() {
    const lista = Object.values(S.alunos).filter((a) => !S.busca || String(a.nome || '').toLowerCase().includes(S.busca.toLowerCase())).sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
    const cards = lista.map((al) => {
      const a = al.anamnese || {};
      const id = idadeDe(a);
      const perfis = (al.perfis || []).slice(0, 4).map((p) => `<span class="chip">${esc(p)}</span>`).join('');
      const pg = statusPag(al);
      return `<div class="card aluno aluno-c"><button type="button" class="aluno-abrir" data-act="abrir-aluno" data-id="${esc(al.id)}">
        <span class="avatar" style="background:${corAvatar(al.id)}">${esc(iniciais(al.nome))}</span>
        <span><h3>${esc(al.nome)}</h3><span class="meta">${id != null ? id + ' anos · ' : ''}${esc(P.OBJETIVOS[a.objetivo] || 'Sem objetivo')}${al.ultimaFicha ? ' · ficha de ' + fmtData(al.ultimaFicha.data) : ''}</span><span class="chips">${perfis}${pg && pg.cls !== 'ok' ? `<span class="chip pg ${pg.cls}">${esc(pg.txt)}</span>` : ''}</span></span>
      </button>${al.ultimaFicha ? `<div class="aluno-acoes"><button type="button" class="btn sm" data-act="ficha-atual" data-id="${esc(al.id)}">Ficha atual</button></div>` : ''}</div>`;
    }).join('');
    const exs = EXEMPLOS.map((ex) => `<div class="card aluno" style="cursor:default">
        <span class="avatar" style="background:${corAvatar(ex.id)}">${esc(iniciais(ex.a.nome))}</span>
        <span><h3>${esc(ex.a.nome.replace(' (exemplo)', ''))}<span class="selo-ex">Exemplo</span></h3><span class="meta">${esc(ex.titulo)}</span>
        <span class="btns"><button class="btn sm" data-act="ex-anamnese" data-id="${ex.id}">Ver anamnese</button><button class="btn sm azul" data-act="ex-ficha" data-id="${ex.id}">Gerar ficha</button></span></span>
      </div>`).join('');
    return `<section class="view">
      <div class="view-head"><div><h2>Alunos</h2><p>${S.carregando ? '<span class="carregando"></span> Carregando…' : Object.keys(S.alunos).length + ' aluno(s) cadastrado(s)'}</p></div>
        <div class="btns"><button class="btn" data-act="exportar-backup">Exportar backup</button><button class="btn prim" data-act="novo-aluno">+ Novo aluno</button></div></div>
      <div class="busca"><input type="search" id="busca" placeholder="Buscar aluno pelo nome" value="${esc(S.busca)}" aria-label="Buscar aluno"></div>
      ${cards ? `<div class="lista">${cards}</div>` : `<div class="card vazio">${S.busca ? 'Nenhum aluno com esse nome.' : 'Nenhum aluno ainda. Toque em <b>Novo aluno</b> para preencher a primeira anamnese, ou teste com um dos exemplos abaixo.'}</div>`}
      <div class="view-head" style="margin-top:8px"><div><h2>Exemplos para testar</h2><p>Perfis prontos para ver como o app adapta a ficha. Não são salvos.</p></div></div>
      <div class="lista">${exs}</div>
    </section>`;
  }

  async function abrirAluno(id) {
    const al = S.alunos[id]; if (!al) return;
    S.alunoAtual = id;
    const a = al.anamnese || {};
    const idade = idadeDe(a);
    abrirModal(`<div class="modal-cab"><div style="display:flex;gap:12px;align-items:center"><span class="avatar" style="background:${corAvatar(id)}">${esc(iniciais(al.nome))}</span><div><h2>${esc(al.nome)}</h2><p class="muted small">${idade != null ? idade + ' anos · ' : ''}${esc(P.OBJETIVOS[a.objetivo] || '')}${a.telefone ? ' · ' + esc(a.telefone) : ''}</p></div></div><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      <div class="chips">${(al.perfis || []).map((p) => `<span class="chip">${esc(p)}</span>`).join('')}</div>
      <div class="btns">${al.ultimaFicha ? `<button class="btn prim" data-act="ficha-atual" data-id="${esc(id)}">Abrir ficha atual</button>` : ''}<button class="btn ${al.ultimaFicha ? '' : 'prim'}" data-act="nova-ficha-aluno" data-id="${esc(id)}">Nova ficha</button><button class="btn" data-act="editar-aluno" data-id="${esc(id)}">${ICON.editar} Editar anamnese</button></div>
      <div><h3>Fichas</h3><div id="lista-fichas" class="muted small"><span class="carregando"></span> Carregando…</div></div>
      <div><h3>Página do aluno</h3>${paginaHtml(al)}</div>
      <div><h3>Financeiro</h3>${finHtml(al)}</div>
      <div><h3>Evolução</h3><div class="grafs">${graficosAvaliacao(al)}<span id="grafs-fichas"></span></div>${tabelaEvolucao(al)}</div>
      <div class="btns" style="justify-content:flex-end"><button class="btn ghost sm" data-act="excluir-aluno" data-id="${esc(id)}" style="color:var(--crit)">Excluir aluno</button></div>`);
    try {
      const fs = await Store.listarFichas(id);
      S.fichasCache[id] = fs;
      const gf = $('#grafs-fichas'); if (gf) gf.outerHTML = graficosFichas(fs);
      const el = $('#lista-fichas'); if (!el) return;
      el.innerHTML = fs.length ? fs.map((f) => `<div class="ref-item" style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span><b>${fmtData(diaLocal(f.criadaEm))}</b> · ${esc(f.plano.objetivoNome)} · ${f.plano.semanas} semanas · ${f.plano.dias}x/semana</span><span class="btns"><button class="btn sm azul" data-act="abrir-ficha" data-aluno="${esc(id)}" data-id="${esc(f.id)}">Abrir</button><button class="btn sm ghost" data-act="excluir-ficha" data-aluno="${esc(id)}" data-id="${esc(f.id)}" aria-label="Excluir ficha">Excluir</button></span></div>`).join('') : 'Nenhuma ficha salva ainda.';
    } catch (e) { const el = $('#lista-fichas'); if (el) el.textContent = 'Não foi possível carregar as fichas agora.'; }
  }
  S.fichasCache = {};

  const METRICAS = [
    ['peso', 'Peso (kg)', 0], ['cintura', 'Cintura (cm)', -1], ['pa', 'Pressão (mmHg)', 0], ['flexoes', 'Flexões (reps)', 1], ['prancha', 'Prancha (s)', 1],
    ['sts30', 'Sentar-levantar 30 s', 1], ['sts5', '5× sentar-levantar (s)', -1], ['tug', 'TUG (s)', -1], ['preensao', 'Preensão (kg)', 1], ['c6m', 'Caminhada 6 min (m)', 1], ['cooper', 'Cooper 12 min (m)', 1],
    ['dra_acima', 'Diástase acima do umbigo (dedos)', -1], ['dra_umbigo', 'Diástase no umbigo (dedos)', -1], ['dra_abaixo', 'Diástase abaixo do umbigo (dedos)', -1],
    ['rm_agachamento', '1RM agachamento (kg)', 1], ['rm_supino', '1RM supino (kg)', 1], ['rm_terra', '1RM terra (kg)', 1]
  ];
  function valorMetrica(av, k) {
    if (k === 'pa') return av.paS && av.paD ? av.paS + '/' + av.paD : null;
    if (k === 'peso' || k === 'cintura') return num(av[k]);
    if (k.startsWith('rm_')) return av.rm1 ? av.rm1[k.slice(3)] || null : null;
    return av.testes ? num(av.testes[k]) : null;
  }
  function tabelaEvolucao(al) {
    const avs = (al.avaliacoes || []).slice().sort((a, b) => String(a.data).localeCompare(String(b.data))).slice(-4);
    if (!avs.length) return '<p class="muted small">Sem avaliações registradas. Preencha medidas e testes na anamnese e salve o aluno para registrar uma avaliação.</p>';
    const linhas = METRICAS.map(([k, nome, dir]) => {
      const vals = avs.map((av) => valorMetrica(av, k));
      if (vals.every((v) => v == null)) return '';
      const nums = vals.filter((v) => typeof v === 'number');
      let delta = '';
      let cls = '';
      if (nums.length >= 2) {
        const d = Math.round((nums[nums.length - 1] - nums[0]) * 10) / 10;
        delta = (d > 0 ? '+' : '') + String(d).replace('.', ',');
        if (dir !== 0 && d !== 0) cls = (d * dir > 0) ? 'up' : 'down';
      }
      return `<tr><td>${nome}</td>${vals.map((v) => `<td class="num">${v == null ? '—' : String(v).replace('.', ',')}</td>`).join('')}<td class="num ${cls}">${delta}</td></tr>`;
    }).join('');
    return `<div class="tabela-wrap"><table class="evol"><thead><tr><th>Medida</th>${avs.map((a) => `<th>${fmtData(a.data)}</th>`).join('')}<th>Variação</th></tr></thead><tbody>${linhas}</tbody></table></div>`;
  }

  // ---------------- Hoje: acompanhar os alunos sem gerar nada ----------------
  const addDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const hojeISO = () => S.hojeData || hojeLocal();
  const fimCiclo = (pl) => addDias(pl.inicio, pl.semanas * 7 - 1);
  const DIA_LONGO = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function dataLonga(iso) { const d = new Date(iso + 'T12:00:00'); return `${DIA_LONGO[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`; }
  function abrirFichaDoc(f) {
    S.ficha = { id: f.id, alunoId: f.alunoId, anamnese: f.anamnese, plano: f.plano, extrasOn: f.extrasOn || { habitos: true, alerta: true, reav: true }, ia: f.ia || null, criadaEm: f.criadaEm, registros: clone(f.registros || []) };
    S.ctxFicha = null; S.edit = false; S.abertos = {}; S.subsAberto = null;
  }
  function fichaAtualDe(al) {
    const fs = S.fichasCache[al.id];
    if (!fs) return undefined;
    return (al.ultimaFicha && fs.find((x) => x.id === al.ultimaFicha.id)) || fs[0] || null;
  }
  async function abrirFichaAtual(id) {
    const al = S.alunos[id]; if (!al) return;
    try { if (!S.fichasCache[id]) S.fichasCache[id] = await Store.listarFichas(id); } catch (e) { toast('Não foi possível carregar as fichas agora.'); return; }
    const f = fichaAtualDe(al);
    if (!f) { toast(al.nome + ' ainda não tem ficha salva. Toque em Nova ficha.'); return; }
    abrirFichaDoc(f); fecharModal(); ir('ficha');
  }
  let carregandoHoje = false;
  async function carregarFichasHoje() {
    if (carregandoHoje) return;
    const faltam = Object.values(S.alunos).filter((al) => al.ultimaFicha && !S.fichasCache[al.id]);
    if (!faltam.length) return;
    carregandoHoje = true;
    await Promise.all(faltam.map(async (al) => { try { S.fichasCache[al.id] = await Store.listarFichas(al.id); } catch (e) { S.fichasCache[al.id] = []; } }));
    carregandoHoje = false;
    if (S.view === 'hoje') render();
  }
  // sessões previstas x registradas, do início do ciclo até ontem
  function adesao(f, ate) {
    const pl = f.plano; if (!pl || !pl.inicio) return null;
    const fim = fimCiclo(pl) < ate ? fimCiclo(pl) : ate;
    let prev = 0, feitos = 0;
    const regs = f.registros || [];
    for (let d = pl.inicio; d <= fim; d = addDias(d, 1)) {
      const t = P.treinoDoDia(pl, d); if (!t) continue;
      const n = (t.forca ? 1 : 0) + (t.corrida && t.corrida.km !== 0 ? 1 : 0);
      prev += n;
      feitos += Math.min(n, regs.filter((r) => r.data === d && r.tipo !== 'mob').length);
    }
    return prev ? { prev, feitos, pct: Math.round(feitos / prev * 100) } : null;
  }
  function statusPag(al, iso) {
    const fin = al.fin; if (!fin || fin.tipo !== 'pagante') return null;
    iso = iso || hojeLocal();
    const ref = iso.slice(0, 7), dia = +iso.slice(8, 10), venc = +fin.vencDia || 10;
    if ((fin.pagamentos || []).some((p) => p.ref === ref)) return { cls: 'ok', txt: 'Pago em ' + ref.split('-').reverse().join('/'), ref };
    if (dia <= venc) return { cls: venc - dia <= 3 ? 'aviso' : '', txt: venc === dia ? 'Vence hoje' : 'Vence dia ' + venc, ref };
    return { cls: 'atraso', txt: `Atrasado (venceu dia ${venc})`, ref };
  }
  function linhasDoDia(t, pl) {
    const l = [];
    if (t.forca) {
      const s = pl.sessoes[t.forca.sessao];
      const princ = s ? (s.blocos || []).filter((b) => ['forca', 'circuito'].includes(b.tipo)).flatMap((b) => b.itens).slice(0, 4).map((it) => it.nome.replace(/\s*\(.*?\)/g, '')).join(' · ') : '';
      l.push(`<div class="h-tr"><span class="t" style="background:${t.forca.cor};color:${textoSobre(t.forca.cor)}">${esc(t.forca.letra)}</span><div><b>Treino ${esc(t.forca.letra)} — ${esc(t.forca.nome)}</b>${t.forca.volume ? ' <span class="chip">2ª vez na semana: dia de volume</span>' : ''}<span class="muted small">${esc(princ)}</span></div></div>`);
    }
    if (t.cond) l.push(`<div class="h-tr"><span class="t c">${esc(t.cond.rotulo)}</span><div><b>${esc(t.cond.nome)}</b></div></div>`);
    if (t.corrida) l.push(`<div class="h-tr"><span class="t" style="background:${COR_TREINO[t.corrida.tipo] || '#0E9AA7'};color:${textoSobre(COR_TREINO[t.corrida.tipo] || '#0E9AA7')}">${esc(t.corrida.tipo)}</span><div><b>Corrida: ${esc(t.corrida.titulo)}${totalTreino(t.corrida) ? ' · ' + totalTreino(t.corrida) : ''}</b><span class="muted small">${esc((t.corrida.partes || []).join(' · '))}</span></div></div>`);
    if (t.mob && pl.mobilidade) l.push(`<div class="h-tr"><span class="t c">Mob</span><div><b>${esc(pl.mobilidade.titulo)} · ${esc(pl.mobilidade.duracao)}</b></div></div>`);
    if (!l.length) l.push('<p class="muted">Descanso</p>');
    return l.join('');
  }
  function hojeCard(al, data) {
    const cab = `<span class="avatar" style="background:${corAvatar(al.id)}">${esc(iniciais(al.nome))}</span>`;
    const pg = statusPag(al, data);
    const pgChip = pg ? `<span class="chip pg ${pg.cls}">${esc(pg.txt)}</span>` : '';
    const f = fichaAtualDe(al);
    if (f === undefined) return `<div class="card hoje-al">${cab}<div><h3>${esc(al.nome)}</h3><p class="muted small"><span class="carregando"></span> Carregando a ficha…</p></div></div>`;
    if (!f) return `<div class="card hoje-al">${cab}<div><h3>${esc(al.nome)}</h3><p class="muted small">Sem ficha salva.</p><div class="btns"><button class="btn sm" data-act="abrir-aluno" data-id="${esc(al.id)}">Abrir aluno</button></div></div></div>`;
    const pl = f.plano;
    const t = P.treinoDoDia(pl, data);
    const regs = (f.registros || []).filter((r) => r.data === data);
    const ad = adesao(f, addDias(hojeLocal(), -1));
    const acoes = `<div class="btns"><button class="btn sm prim" data-act="registrar" data-aluno="${esc(al.id)}" data-ficha="${esc(f.id)}" data-data="${data}">${regs.length ? 'Registrar outro' : 'Registrar treino'}</button><button class="btn sm" data-act="ficha-atual" data-id="${esc(al.id)}">Abrir ficha</button><button class="btn sm ghost" data-act="importar" data-aluno="${esc(al.id)}" data-ficha="${esc(f.id)}">Colar resumo</button>${pg && pg.cls !== 'ok' ? `<button class="btn sm ghost" data-act="fin-pagar" data-id="${esc(al.id)}">Registrar pagamento</button>` : ''}</div>`;
    let corpo;
    if (!t) {
      const antes = data < pl.inicio;
      corpo = `<p class="small">${antes ? `O ciclo começa em <b>${fmtData(pl.inicio)}</b>.` : `O ciclo terminou em <b>${fmtData(fimCiclo(pl))}</b>. Hora de reavaliar e gerar a próxima ficha.`}</p>`;
    } else {
      const tags = [`Semana ${t.semana} de ${pl.semanas}`, t.fase, t.faseCorrida && t.faseCorrida !== t.fase ? 'Corrida: ' + t.faseCorrida : ''].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('');
      corpo = `<div class="h-tags">${tags}${t.deload ? '<span class="chip aviso">Semana leve</span>' : ''}${t.reavaliacao ? '<span class="chip aviso">Reavaliação</span>' : ''}</div>${linhasDoDia(t, pl)}`;
    }
    const feitos = regs.map((r) => `<span class="chip ok">Feito: ${esc(r.tipo === 'corrida' ? 'corrida' : r.tipo === 'mob' ? 'mobilidade' : 'treino ' + r.letra)}${r.pse ? ' · PSE ' + r.pse : ''}</span>`).join('');
    return `<div class="card hoje-al">${cab}<div class="hoje-c"><div class="hoje-top"><h3>${esc(al.nome)}</h3>${pgChip}</div>${corpo}${feitos || ad ? `<div class="chips">${feitos}${ad ? `<span class="chip">Adesão ${ad.pct}% (${ad.feitos}/${ad.prev})</span>` : ''}</div>` : ''}${acoes}</div></div>`;
  }
  function vHoje() {
    const data = hojeISO();
    const todos = Object.values(S.alunos).sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
    const com = todos.filter((al) => al.ultimaFicha);
    const sem = todos.filter((al) => !al.ultimaFicha);
    const fer = P.feriados(+data.slice(0, 4))[data];
    const ehHoje = data === hojeLocal();
    const atrasados = todos.filter((al) => { const p = statusPag(al); return p && p.cls === 'atraso'; });
    // quem treina hoje primeiro
    const peso = (al) => { const f = fichaAtualDe(al); if (!f) return 1; const t = P.treinoDoDia(f.plano, data); return t && !t.descanso ? 0 : 2; };
    const ordem = com.slice().sort((a, b) => peso(a) - peso(b));
    const nTreinam = com.filter((al) => peso(al) === 0).length;
    return `<section class="view">
      <div class="view-head"><div><h2>${ehHoje ? 'Hoje' : 'Dia'}: ${esc(dataLonga(data))}</h2><p>${S.carregando ? '<span class="carregando"></span> Carregando…' : `${nTreinam} aluno(s) com treino neste dia${fer ? ' · Feriado: ' + esc(fer) : ''}`}</p></div>
        <div class="btns"><button class="btn sm" data-act="hoje-dia" data-d="-1" aria-label="Dia anterior">‹</button>${ehHoje ? '' : '<button class="btn sm" data-act="hoje-dia" data-d="0">Hoje</button>'}<button class="btn sm" data-act="hoje-dia" data-d="1" aria-label="Próximo dia">›</button></div></div>
      ${atrasados.length ? `<div class="alerta atencao"><span class="ic">!</span><div><p><b>Pagamento atrasado:</b> ${atrasados.map((a) => esc(a.nome)).join(', ')}.</p></div></div>` : ''}
      ${ordem.length ? `<div class="lista hoje-lista">${ordem.map((al) => hojeCard(al, data)).join('')}</div>` : `<div class="card vazio">${S.carregando ? '' : 'Nenhum aluno com ficha salva ainda. Gere a ficha na Anamnese: ela é salva automaticamente e passa a aparecer aqui todos os dias, com o treino do dia de cada aluno.'}</div>`}
      ${sem.length ? `<p class="muted small" style="margin-top:10px">Sem ficha: ${sem.map((a) => esc(a.nome)).join(', ')}.</p>` : ''}
    </section>`;
  }

  // ---------------- Registro do treino feito ----------------
  function ultimoRegistroDe(regs, it, antesDe) {
    const k = it.id || it.nome;
    const l = (regs || []).filter((r) => r.tipo === 'forca' && (!antesDe || r.data < antesDe)).sort((a, b) => String(b.data).localeCompare(String(a.data)));
    for (const r of l) { const x = (r.itens || []).find((y) => (y.id || y.nome) === k && (y.kg || y.reps)); if (x) return Object.assign({ data: r.data }, x); }
    return null;
  }
  function fichaPorId(alunoId, fichaId) {
    if (S.ficha && S.ficha.id === fichaId) return { doc: fichaDoc(S.ficha), aberta: true };
    const f = (S.fichasCache[alunoId] || []).find((x) => x.id === fichaId);
    return f ? { doc: clone(f), aberta: false } : null;
  }
  async function gravarFicha(alunoId, doc, msg) {
    try {
      await Store.salvarFicha(alunoId, doc);
      cacheFicha(alunoId, doc);
      if (S.ficha && S.ficha.id === doc.id) S.ficha.registros = clone(doc.registros);
      const al = S.alunos[alunoId];
      if (al) await marcarAtual(al, doc);
      if (msg) toast(msg);
      render();
      return true;
    } catch (e) { console.warn(e); toast('Não foi possível salvar agora. Tente de novo.'); return false; }
  }
  function opcoesRegistro(pl, t) {
    const ops = [];
    if (t && t.forca) ops.push(['f' + t.forca.sessao, `Treino ${t.forca.letra} (do dia)`]);
    if (t && t.corrida) ops.push(['corrida', 'Corrida (do dia)']);
    if (t && t.mob && pl.mobilidade) ops.push(['mob', 'Mobilidade (do dia)']);
    (pl.sessoes || []).forEach((s, i) => { if (!ops.some(([v]) => v === 'f' + i)) ops.push(['f' + i, `Treino ${s.letra} — ${s.nome}`]); });
    if (pl.corrida && pl.corrida.modo !== 'pausado' && !ops.some(([v]) => v === 'corrida')) ops.push(['corrida', 'Corrida']);
    if (pl.mobilidade && !ops.some(([v]) => v === 'mob')) ops.push(['mob', 'Mobilidade']);
    return ops;
  }
  function formRegistro(pl, sel, data, regs) {
    if (sel === 'corrida') {
      const t = P.treinoDoDia(pl, data);
      const prev = t && t.corrida ? t.corrida : null;
      return `${prev ? `<p class="small"><b>Previsto:</b> ${esc(prev.titulo)}${totalTreino(prev) ? ' · ' + totalTreino(prev) : ''}<br><span class="muted">${esc((prev.partes || []).join(' · '))}</span></p>` : ''}
        <div class="grid2"><div class="campo"><label for="rg-km">Distância (km)</label><input id="rg-km" inputmode="decimal" value="${prev && prev.km ? String(prev.km).replace('.', ',') : ''}"></div><div class="campo"><label for="rg-tempo">Tempo (ex.: 42:30)</label><input id="rg-tempo" placeholder="min:seg"></div></div>`;
    }
    if (sel === 'mob') return `<p class="small">${esc((pl.mobilidade && pl.mobilidade.itens || []).map((x) => x.nome).join(' · '))}</p>`;
    const s = pl.sessoes[+sel.slice(1)]; if (!s) return '';
    const itens = (s.blocos || []).filter((b) => ['forca', 'circuito', 'core', 'diastase', 'potencia'].includes(b.tipo)).flatMap((b) => b.itens);
    return `<p class="muted small">Anote a carga usada e as repetições de cada série separadas por vírgula (ex.: 12, 11, 10). Em branco = não fez.</p>
      <div class="rg-lista">${itens.map((it, i) => {
        const u = ultimoRegistroDe(regs, it, data);
        const sg = u ? P.sugestaoCarga(it, u) : null;
        return `<div class="rg-ex" data-i="${i}" data-id="${esc(it.id || '')}" data-nome="${esc(it.nome)}"><div class="rg-nm"><b>${esc(it.nome)}</b><span class="muted small">${it.series} × ${esc(it.reps)}${it.esforco ? ' · ' + esc(it.esforco) : ''}${u ? ` · última: ${esc(u.kg || '–')} kg × ${esc(u.reps || '–')}` : ''}</span>${sg ? `<span class="small sug ${sg.tipo}">${esc(sg.texto)}</span>` : ''}</div>
          <div class="rg-in"><label>kg<input class="rg-kg" inputmode="decimal" value="${sg && sg.kg ? String(sg.kg).replace('.', ',') : u && u.kg ? esc(u.kg) : ''}"></label><label>Repetições<input class="rg-reps" inputmode="numeric" placeholder="12, 11, 10"></label><label>RIR<input class="rg-rir" inputmode="numeric" placeholder="2"></label></div></div>`;
      }).join('')}</div>`;
  }
  function abrirRegistro(alunoId, fichaId, data) {
    const fx = fichaPorId(alunoId, fichaId);
    if (!fx) { toast('Ficha não encontrada. Abra o aluno e tente de novo.'); return; }
    const pl = fx.doc.plano, regs = fx.doc.registros || [];
    const al = S.alunos[alunoId];
    const t = P.treinoDoDia(pl, data);
    const ops = opcoesRegistro(pl, t);
    if (!ops.length) { toast('Esta ficha não tem sessões para registrar.'); return; }
    let sel = ops[0][0];
    const pse = `<div class="campo"><label for="rg-pse">Esforço percebido da sessão (PSE 0–10)</label><select id="rg-pse"><option value="">—</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<option value="${n}">${n}${n === 3 ? ' · leve' : n === 5 ? ' · moderado' : n === 7 ? ' · difícil' : n === 9 ? ' · muito difícil' : ''}</option>`).join('')}</select></div>`;
    abrirModal(`<div class="modal-cab"><h2>Registrar treino${al ? ' · ' + esc(al.nome) : ''}</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      <div class="grid2"><div class="campo"><label for="rg-data">Data</label><input id="rg-data" type="date" value="${data}"></div><div class="campo"><label for="rg-sel">Sessão</label><select id="rg-sel">${ops.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join('')}</select></div></div>
      <div id="rg-corpo">${formRegistro(pl, sel, data, regs)}</div>
      ${pse}<div class="campo"><label for="rg-nota">Observações (dor, ajustes, como se sentiu)</label><textarea id="rg-nota" rows="2"></textarea></div>
      <div class="btns"><button class="btn prim" id="rg-ok">${ICON.salvar} Salvar registro</button></div>
      ${regs.length ? `<div><h3>Últimos registros</h3>${regs.slice().sort((a, b) => String(b.data).localeCompare(String(a.data))).slice(0, 6).map((r) => `<div class="ref-item" style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="small"><b>${fmtData(r.data)}</b> · ${esc(r.tipo === 'corrida' ? 'Corrida ' + (r.km ? r.km + ' km' : '') + (r.tempo ? ' em ' + r.tempo : '') : r.tipo === 'mob' ? 'Mobilidade' : 'Treino ' + r.letra)}${r.pse ? ' · PSE ' + r.pse : ''}</span><button class="btn ghost sm" data-act="excluir-registro" data-aluno="${esc(alunoId)}" data-ficha="${esc(fichaId)}" data-id="${esc(r.id)}">Excluir</button></div>`).join('')}</div>` : ''}`, (m) => {
      const selEl = m.querySelector('#rg-sel'), dEl = m.querySelector('#rg-data');
      const atualiza = () => { sel = selEl.value; m.querySelector('#rg-corpo').innerHTML = formRegistro(pl, sel, dEl.value || data, regs); };
      selEl.addEventListener('change', atualiza);
      dEl.addEventListener('change', () => {
        const t2 = P.treinoDoDia(pl, dEl.value); const ops2 = opcoesRegistro(pl, t2);
        selEl.innerHTML = ops2.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join(''); atualiza();
      });
      m.querySelector('#rg-ok').addEventListener('click', async (e) => {
        const d = dEl.value || data;
        const reg = { id: uid('r_'), data: d, pse: m.querySelector('#rg-pse').value, nota: m.querySelector('#rg-nota').value.trim(), criadoEm: new Date().toISOString() };
        if (sel === 'corrida') { reg.tipo = 'corrida'; reg.km = num(m.querySelector('#rg-km').value); reg.tempo = m.querySelector('#rg-tempo').value.trim(); }
        else if (sel === 'mob') reg.tipo = 'mob';
        else {
          const ss = pl.sessoes[+sel.slice(1)];
          reg.tipo = 'forca'; reg.letra = ss.letra;
          reg.itens = $$('.rg-ex', m).map((row) => ({ id: row.dataset.id || null, nome: row.dataset.nome, kg: row.querySelector('.rg-kg').value.trim(), reps: row.querySelector('.rg-reps').value.trim(), rir: row.querySelector('.rg-rir').value.trim() })).filter((x) => x.reps || x.kg);
          // carga preenchida sem repetições veio da sugestão: só conta se fez as repetições
          reg.itens = reg.itens.filter((x) => x.reps);
        }
        const btn = e.currentTarget; btn.disabled = true;
        const doc = fichaPorId(alunoId, fichaId).doc;
        doc.registros = (doc.registros || []).filter((r) => !(r.data === d && r.tipo === reg.tipo && (r.letra || '') === (reg.letra || '')));
        doc.registros.push(reg);
        doc.registros.sort((a, b) => String(a.data).localeCompare(String(b.data)));
        if (doc.registros.length > 400) doc.registros = doc.registros.slice(-400);
        const ok = await gravarFicha(alunoId, doc, 'Treino registrado' + (al ? ' para ' + al.nome : '') + '.');
        if (ok) fecharModal(); else btn.disabled = false;
      });
    });
  }
  function excluirRegistro(alunoId, fichaId, rid) {
    confirmar('Excluir registro', 'Excluir este registro de treino?', 'Excluir', async () => {
      const fx = fichaPorId(alunoId, fichaId); if (!fx) return;
      fx.doc.registros = (fx.doc.registros || []).filter((r) => r.id !== rid);
      await gravarFicha(alunoId, fx.doc, 'Registro excluído.');
    });
  }
  function registrosHtml(F) {
    if (!F.id || !F.alunoId || F.exemplo) return '';
    const regs = (F.registros || []).slice().sort((a, b) => String(b.data).localeCompare(String(a.data)));
    const ad = adesao(fichaDoc(F), addDias(hojeLocal(), -1));
    const t = P.treinoDoDia(F.plano, hojeLocal());
    return `<div class="card"><h3>Acompanhamento</h3>
      <p class="small">${t ? `Hoje: <b>semana ${t.semana}</b>${t.fase ? ' · ' + esc(t.fase) : ''} · ${t.forca ? 'treino ' + esc(t.forca.letra) + (t.forca.volume ? ' (dia de volume)' : '') : ''}${t.forca && t.corrida ? ' + ' : ''}${t.corrida ? 'corrida ' + esc(t.corrida.titulo.toLowerCase()) : ''}${t.mob ? 'mobilidade' : ''}${t.descanso ? 'descanso' : ''}.` : 'Fora do período do ciclo.'}${ad ? ` Adesão até ontem: <b>${ad.pct}%</b> (${ad.feitos} de ${ad.prev} sessões).` : ''}</p>
      ${regs.length ? `<ul class="porque" style="margin-top:6px">${regs.slice(0, 5).map((r) => `<li><b>${fmtData(r.data)}</b> · ${esc(r.tipo === 'corrida' ? 'Corrida' + (r.km ? ' ' + String(r.km).replace('.', ',') + ' km' : '') + (r.tempo ? ' em ' + r.tempo : '') : r.tipo === 'mob' ? 'Mobilidade' : 'Treino ' + r.letra + ' · ' + (r.itens || []).length + ' exercício(s) anotado(s)')}${r.pse ? ' · PSE ' + r.pse : ''}${r.nota ? ' · ' + esc(r.nota) : ''}</li>`).join('')}</ul>` : '<p class="muted small">Nenhum treino registrado ainda. Ao registrar, cada exercício passa a mostrar a carga da última vez e a sugestão para a próxima.</p>'}
      <div class="btns"><button class="btn prim sm" data-act="registrar-ficha">Registrar treino</button><button class="btn sm" data-act="importar" data-aluno="${esc(F.alunoId)}" data-ficha="${esc(F.id)}">Colar resumo do aluno</button></div></div>`;
  }


  // ---------------- Página do aluno (link enviado pelo WhatsApp) e resumo de volta ----------------
  function zapAluno(al) {
    let n = String((al.anamnese && al.anamnese.telefone) || '').replace(/\D/g, '');
    if (n.length === 10 || n.length === 11) n = '55' + n;
    return /^55\d{10,11}$/.test(n) ? n : null;
  }
  function paginaHtml(al) {
    if (!al.paginaAluno) return `<p class="muted small">Uma página só com o treino deste aluno: ele vê o treino do dia, marca o que fez, anota carga, km e esforço e manda o resumo pelo seu WhatsApp. Para criar, peça ao Claude: "crie a página do aluno ${esc(al.nome)}". Depois cole o link aqui.</p><div class="btns"><button class="btn sm" data-act="pagina-editar" data-id="${esc(al.id)}">Colar link da página</button></div>`;
    const z = zapAluno(al);
    const primeiro = String(al.nome).split(' ')[0];
    const msg = `Olá, ${primeiro}! Este é o seu treino: ${al.paginaAluno}\n\nNele você vê o treino de cada dia, marca o que fez, anota carga e esforço e me manda o resumo pelo WhatsApp com um toque. Abra sempre por este link.`;
    return `<p class="small" style="overflow-wrap:anywhere"><a href="${esc(al.paginaAluno)}" target="_blank" rel="noopener">${esc(al.paginaAluno)}</a></p>
      <div class="btns">${z ? `<a class="btn sm prim" href="${esc('https://wa.me/' + z + '?text=' + encodeURIComponent(msg))}" target="_blank" rel="noopener">Enviar ao aluno pelo WhatsApp</a>` : ''}<button class="btn sm" data-act="pagina-copiar" data-id="${esc(al.id)}">Copiar link</button><button class="btn sm ghost" data-act="pagina-editar" data-id="${esc(al.id)}">Trocar link</button></div>
      ${z ? '' : '<p class="muted small">Cadastre o telefone do aluno na anamnese para enviar direto pelo WhatsApp.</p>'}
      <p class="muted small">Quando o aluno mandar o resumo, toque em <b>Colar resumo</b> na aba Hoje ou na ficha: os treinos entram nos registros.</p>`;
  }
  function editarPagina(id) {
    const al = S.alunos[id]; if (!al) return;
    abrirModal(`<div class="modal-cab"><h2>Página do aluno · ${esc(al.nome)}</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      <p class="small">Cole o link da página do aluno (começa com https://claude.ai/). Antes de enviar, compartilhe a página como pública na própria página, em Compartilhar.</p>
      <div class="campo"><label for="pg-url">Link</label><input id="pg-url" type="url" placeholder="https://claude.ai/artifact/..." value="${esc(al.paginaAluno || '')}"></div>
      <div class="btns"><button class="btn prim" id="pg-ok">${ICON.salvar} Salvar</button>${al.paginaAluno ? '<button class="btn ghost" id="pg-x">Remover</button>' : ''}</div>`, (m) => {
      const gravar = async (url) => {
        if (url) al.paginaAluno = url; else delete al.paginaAluno;
        try { await Store.salvarAluno(al); toast(url ? 'Link salvo.' : 'Link removido.'); abrirAluno(id); } catch (e) { toast('Não foi possível salvar agora.'); }
      };
      m.querySelector('#pg-ok').addEventListener('click', () => { const u = m.querySelector('#pg-url').value.trim(); if (!/^https:\/\/\S+$/i.test(u)) { toast('Use o link completo, começando com https://'); return; } gravar(u); });
      const x = m.querySelector('#pg-x'); if (x) x.addEventListener('click', () => gravar(''));
    });
  }
  function abrirImportar(alunoId, fichaId) {
    const fx = fichaPorId(alunoId, fichaId);
    if (!fx) { toast('Ficha não encontrada. Abra o aluno e tente de novo.'); return; }
    const al = S.alunos[alunoId];
    let lidos = null;
    abrirModal(`<div class="modal-cab"><h2>Colar resumo${al ? ' · ' + esc(al.nome) : ''}</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      <p class="small">Copie a mensagem que o aluno mandou pelo WhatsApp (a que começa com "Portela Treino") e cole aqui. Cada treino vira um registro na ficha.</p>
      <div class="campo"><label for="im-txt">Mensagem do aluno</label><textarea id="im-txt" rows="8" placeholder="30/11 (seg) · Treino A · PSE 7&#10;- Agachamento livre com barra: 40 kg x 12, 12, 11"></textarea></div>
      <div id="im-prev"></div>
      <div class="btns"><button class="btn" id="im-ler">Ler resumo</button><button class="btn prim" id="im-ok" disabled>${ICON.salvar} Salvar registros</button></div>`, (m) => {
      const prev = m.querySelector('#im-prev'), ok = m.querySelector('#im-ok');
      const ler = () => {
        lidos = P.lerResumoAluno(m.querySelector('#im-txt').value, fx.doc.plano);
        ok.disabled = !lidos.regs.length;
        prev.innerHTML = lidos.regs.length ? `<ul class="porque">${lidos.regs.map((r) => `<li><b>${fmtData(r.data)}</b> · ${esc(r.tipo === 'corrida' ? 'Corrida' + (r.km ? ' ' + String(r.km).replace('.', ',') + ' km' : '') + (r.tempo ? ' em ' + r.tempo : '') : r.tipo === 'mob' ? 'Mobilidade' : 'Treino ' + r.letra + ' · ' + r.itens.length + ' exercício(s)')}${r.pse ? ' · PSE ' + esc(r.pse) : ''}${r.nota ? ' · ' + esc(r.nota) : ''}</li>`).join('')}</ul>${lidos.avisos.map((a) => `<p class="muted small">${esc(a)}</p>`).join('')}` : '<p class="muted small">Nenhum treino encontrado. Confira se colou a mensagem inteira.</p>';
      };
      m.querySelector('#im-ler').addEventListener('click', ler);
      m.querySelector('#im-txt').addEventListener('paste', () => setTimeout(ler, 50));
      ok.addEventListener('click', async () => {
        if (!lidos || !lidos.regs.length) return;
        ok.disabled = true;
        const doc = fichaPorId(alunoId, fichaId).doc;
        let regs = doc.registros || [];
        lidos.regs.forEach((r) => {
          regs = regs.filter((x) => !(x.data === r.data && x.tipo === r.tipo && (x.letra || '') === (r.letra || '')));
          regs.push(Object.assign({ id: uid('r_'), criadoEm: new Date().toISOString(), origem: 'aluno' }, r));
        });
        regs.sort((a, b) => String(a.data).localeCompare(String(b.data)));
        doc.registros = regs.slice(-400);
        const okk = await gravarFicha(alunoId, doc, `${lidos.regs.length} registro(s) do aluno salvos.`);
        if (okk) fecharModal(); else ok.disabled = false;
      });
    });
  }
  // ---------------- Backup completo (alunos, fichas, registros, modelos, vídeos) ----------------
  async function exportarBackup(btn) {
    const ids = Object.keys(S.alunos);
    if (!ids.length) { toast('Nenhum aluno para exportar.'); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Preparando…'; }
    try {
      const fichas = {};
      for (const id of ids) fichas[id] = S.fichasCache[id] || (S.fichasCache[id] = await Store.listarFichas(id));
      const dados = { app: 'Portela Treino Personalizado', formato: 1, exportadoEm: new Date().toISOString(), motorVersao: P.VERSAO || null, alunos: Object.values(S.alunos), fichas, modelos: Object.values(S.modelos || {}), configuracoes: S.cfg || {} };
      const nFichas = Object.values(fichas).reduce((t, l) => t + l.length, 0);
      const ok = await salvarArquivo(`backup-portela-${hojeLocal()}.json`, new Blob([JSON.stringify(dados, null, 1)], { type: 'application/json' }));
      if (ok) toast(`Backup com ${ids.length} aluno(s) e ${nFichas} ficha(s). Guarde em local seguro: tem dados de saúde.`);
      else if (!S.downloads) toast('Baixar arquivos não é permitido nesta visualização. Abra o app pelo Claude.');
    } catch (e) { console.warn(e); toast('Não foi possível montar o backup agora.'); }
    if (btn) { btn.disabled = false; btn.textContent = 'Exportar backup'; }
  }

  // ---------------- Gráficos de evolução ----------------
  function graficoLinha(titulo, pts, unidade, dir) {
    pts = pts.filter((p) => p.y != null && isFinite(p.y)).sort((a, b) => String(a.x).localeCompare(String(b.x)));
    if (pts.length < 2) return '';
    const W = 300, H = 128, ml = 34, mr = 10, mt = 14, mb = 24;
    const ys = pts.map((p) => p.y); let lo = Math.min(...ys), hi = Math.max(...ys);
    if (lo === hi) { lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.15; lo -= pad; hi += pad;
    const t0 = new Date(pts[0].x).getTime(), t1 = new Date(pts[pts.length - 1].x).getTime() || t0 + 1;
    const X = (x) => ml + (W - ml - mr) * (t1 === t0 ? 0.5 : (new Date(x).getTime() - t0) / (t1 - t0));
    const Y = (y) => mt + (H - mt - mb) * (1 - (y - lo) / (hi - lo));
    const f = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
    const delta = ys[ys.length - 1] - ys[0];
    const bom = dir === 0 || delta === 0 ? null : delta * dir > 0;
    const cor = bom == null ? 'var(--azul)' : bom ? 'var(--verde)' : 'var(--brand)';
    return `<figure class="graf"><figcaption><b>${esc(titulo)}</b><span class="num" style="color:${cor}">${delta > 0 ? '+' : ''}${f(delta)} ${esc(unidade)}</span></figcaption>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}: de ${f(ys[0])} para ${f(ys[ys.length - 1])} ${esc(unidade)}">
        <line x1="${ml}" x2="${W - mr}" y1="${H - mb}" y2="${H - mb}" stroke="var(--line)"/>
        <text x="${ml - 4}" y="${Y(Math.max(...ys)) + 3}" text-anchor="end" class="ax">${f(Math.max(...ys))}</text><text x="${ml - 4}" y="${Y(Math.min(...ys)) + 3}" text-anchor="end" class="ax">${f(Math.min(...ys))}</text>
        <path d="${d}" fill="none" stroke="${cor}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
        ${pts.map((p) => `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3.2" fill="var(--surface)" stroke="${cor}" stroke-width="2"><title>${fmtData(p.x)}: ${f(p.y)} ${esc(unidade)}</title></circle>`).join('')}
        <text x="${ml}" y="${H - 7}" class="ax">${fmtData(pts[0].x).slice(0, 5)}</text><text x="${W - mr}" y="${H - 7}" text-anchor="end" class="ax">${fmtData(pts[pts.length - 1].x).slice(0, 5)}</text>
      </svg></figure>`;
  }
  function graficosAvaliacao(al) {
    const avs = (al.avaliacoes || []);
    const out = [];
    const metr = [['peso', 'Peso', 'kg', 0], ['cintura', 'Cintura', 'cm', -1], ['flexoes', 'Flexões', 'rep.', 1], ['prancha', 'Prancha', 's', 1], ['sts30', 'Sentar-levantar 30 s', 'rep.', 1], ['tug', 'TUG', 's', -1], ['preensao', 'Preensão', 'kg', 1], ['c6m', 'Caminhada 6 min', 'm', 1], ['cooper', 'Cooper', 'm', 1], ['rm_agachamento', '1RM agachamento', 'kg', 1], ['rm_supino', '1RM supino', 'kg', 1], ['rm_terra', '1RM terra', 'kg', 1]];
    metr.forEach(([k, n, u, d]) => out.push(graficoLinha(n, avs.map((av) => ({ x: av.data, y: num(valorMetrica(av, k)) })), u, d)));
    out.push(graficoLinha('Pressão sistólica', avs.map((av) => ({ x: av.data, y: num(av.paS) })), 'mmHg', -1));
    return out.filter(Boolean).join('');
  }
  function graficosFichas(fs) {
    const out = [];
    const vd = fs.map((f) => ({ x: diaLocal(f.criadaEm), y: f.plano && f.plano.corrida ? f.plano.corrida.vdot : null }));
    out.push(graficoLinha('VDOT (corrida)', vd, '', 1));
    // cargas dos exercícios mais registrados (todas as fichas)
    const series = {};
    fs.forEach((f) => (f.registros || []).forEach((r) => (r.itens || []).forEach((x) => { const kg = num(x.kg); if (!kg) return; const k = x.nome.replace(/\s*\(.*?\)/g, ''); (series[k] = series[k] || []).push({ x: r.data, y: kg }); })));
    Object.entries(series).filter(([, v]) => v.length >= 2).sort((a, b) => b[1].length - a[1].length).slice(0, 4).forEach(([k, v]) => {
      const porDia = {}; v.forEach((p) => { porDia[p.x] = Math.max(porDia[p.x] || 0, p.y); });
      out.push(graficoLinha('Carga: ' + k, Object.entries(porDia).map(([x, y]) => ({ x, y })), 'kg', 1));
    });
    return out.filter(Boolean).join('');
  }

  // ---------------- Financeiro ----------------
  const TIPO_FIN = [['pagante', 'Aluno pagante'], ['familia', 'Família'], ['proprio', 'Eu mesmo'], ['cortesia', 'Cortesia']];
  function finHtml(al) {
    const fin = al.fin;
    if (!fin) return `<p class="muted small">Não configurado.</p><div class="btns"><button class="btn sm" data-act="fin-editar" data-id="${esc(al.id)}">Configurar</button></div>`;
    const pg = statusPag(al);
    const nome = (TIPO_FIN.find(([k]) => k === fin.tipo) || [, fin.tipo])[1];
    const pags = (fin.pagamentos || []).slice().sort((a, b) => String(b.ref).localeCompare(String(a.ref))).slice(0, 6);
    return `<p class="small"><b>${esc(nome)}</b>${fin.tipo === 'pagante' ? ` · ${esc(fin.plano || 'Mensal')} · R$ ${esc(String(fin.valor || '–').replace('.', ','))} · vence dia ${esc(fin.vencDia || 10)}` : ''}</p>
      ${pg ? `<p><span class="chip pg ${pg.cls}">${esc(pg.txt)}</span></p>` : ''}
      ${pags.length ? `<p class="muted small">Pagamentos: ${pags.map((p) => `${p.ref.split('-').reverse().join('/')} (${fmtData(p.data)})`).join(' · ')}</p>` : ''}
      <div class="btns">${fin.tipo === 'pagante' && pg && pg.cls !== 'ok' ? `<button class="btn sm prim" data-act="fin-pagar" data-id="${esc(al.id)}">Registrar pagamento</button>` : ''}<button class="btn sm" data-act="fin-editar" data-id="${esc(al.id)}">Editar</button></div>`;
  }
  function editarFinanceiro(id) {
    const al = S.alunos[id]; if (!al) return;
    const fin = al.fin || { tipo: 'pagante', plano: 'Mensal', valor: '', vencDia: 10, pagamentos: [] };
    abrirModal(`<div class="modal-cab"><h2>Financeiro · ${esc(al.nome)}</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      <div class="campo"><label for="fn-tipo">Tipo</label><select id="fn-tipo">${TIPO_FIN.map(([k, n]) => `<option value="${k}" ${fin.tipo === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="grid2"><div class="campo"><label for="fn-plano">Plano</label><select id="fn-plano">${['Mensal', 'Trimestral', 'Semestral', 'Por aula'].map((x) => `<option ${fin.plano === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div class="campo"><label for="fn-valor">Valor (R$)</label><input id="fn-valor" inputmode="decimal" value="${esc(fin.valor || '')}"></div></div>
      <div class="campo"><label for="fn-venc">Dia do vencimento</label><input id="fn-venc" type="number" min="1" max="31" value="${esc(fin.vencDia || 10)}"></div>
      <div class="btns"><button class="btn prim" id="fn-ok">${ICON.salvar} Salvar</button></div>`, (m) => {
      m.querySelector('#fn-ok').addEventListener('click', async () => {
        al.fin = Object.assign({}, fin, { tipo: m.querySelector('#fn-tipo').value, plano: m.querySelector('#fn-plano').value, valor: m.querySelector('#fn-valor').value.trim(), vencDia: Math.min(31, Math.max(1, +m.querySelector('#fn-venc').value || 10)) });
        try { await Store.salvarAluno(al); toast('Financeiro salvo.'); abrirAluno(id); } catch (e) { toast('Não foi possível salvar agora.'); }
      });
    });
  }
  async function registrarPagamento(id) {
    const al = S.alunos[id]; if (!al || !al.fin) return;
    const ref = hojeLocal().slice(0, 7);
    al.fin.pagamentos = (al.fin.pagamentos || []).filter((p) => p.ref !== ref);
    al.fin.pagamentos.push({ ref, data: hojeLocal(), valor: al.fin.valor || '' });
    if (al.fin.pagamentos.length > 36) al.fin.pagamentos = al.fin.pagamentos.slice(-36);
    try { await Store.salvarAluno(al); toast(`Pagamento de ${ref.split('-').reverse().join('/')} registrado para ${al.nome}.`); if ($('#modal')) abrirAluno(id); render(); } catch (e) { toast('Não foi possível salvar agora.'); }
  }

  // ---------------- Modelos do professor ----------------
  function salvarModelo() {
    const F = S.ficha; if (!F || !F.plano.sessoes.length) return;
    const pl = F.plano;
    abrirModal(`<div class="modal-cab"><h2>Salvar como modelo</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      <p class="small">O modelo guarda os treinos (${pl.sessoes.map((x) => x.letra).join(', ')}) e a semana. Ao usar em outro aluno, o app confere cada exercício com a anamnese dele e troca o que não for seguro.</p>
      <div class="campo"><label for="md-nome">Nome do modelo</label><input id="md-nome" value="${esc(`${pl.objetivoNome} · ${pl.sessoes.length} treinos · ${pl.localNome}`)}"></div>
      <div class="btns"><button class="btn prim" id="md-ok">${ICON.salvar} Salvar modelo</button></div>`, (m) => {
      m.querySelector('#md-ok').addEventListener('click', async () => {
        const nome = m.querySelector('#md-nome').value.trim() || 'Modelo';
        const d = { id: uid('m_'), tipo: 'modelo', nome, criadoEm: new Date().toISOString(), origem: pl.aluno, plano: { sessoes: clone(pl.sessoes), semana: clone(pl.semana.map((x) => ({ dia: x.dia, treino: x.treino && /^[A-F]$/.test(x.treino.rotulo) ? x.treino : null }))), rotacao: pl.rotacao || null, objetivoNome: pl.objetivoNome, localNome: pl.localNome } };
        try { await Store.salvarDoc(d); toast('Modelo salvo: ' + nome); fecharModal(); render(); } catch (e) { toast('Não foi possível salvar agora.'); }
      });
    });
  }
  function aplicarModelo(md) {
    const F = S.ficha; const pl = F.plano; const ctx = ctxFicha();
    const sessoes = clone(md.plano.sessoes);
    const trocas = [];
    sessoes.forEach((s) => (s.blocos || []).forEach((b) => {
      b.itens = b.itens.map((it) => {
        const e = it.id && P.EXI[it.id];
        if (!e || P.permitido(e, ctx)) return it;
        const alt = P.substitutos(it.id, ctx, 1)[0];
        if (!alt) { trocas.push(`${it.nome}: removido (sem opção segura)`); return null; }
        const novo = P.montarItem(P.EXI[alt], it.papel, ctx, 1, s.zona); novo.series = it.series;
        if (b.tipo === 'circuito') { novo.reps = it.reps; novo.pausa = it.pausa; novo.esforco = it.esforco; }
        trocas.push(`${it.nome} → ${novo.nome}`);
        return novo;
      }).filter(Boolean);
    }));
    sessoes.forEach((s) => { s.blocos = (s.blocos || []).filter((b) => b.itens.length); });
    const nAntes = pl.sessoes.length;
    pl.sessoes = sessoes;
    pl.rotacao = md.plano.rotacao || null;
    if (sessoes.length !== nAntes || md.plano.rotacao) pl.semana = pl.semana.map((d, i) => Object.assign({}, d, { treino: (md.plano.semana[i] || {}).treino || (d.treino && !/^[A-F]$/.test(d.treino.rotulo) ? d.treino : null) }));
    const pesos = pl.rotacao ? sessoes.map((x) => pl.semana.filter((d) => d.treino && d.treino.rotulo === x.letra).length || 1) : null;
    pl.volume = P.volumeSemanal(sessoes, pesos);
    pl.regras = (pl.regras || []).concat([{ texto: `Treinos do modelo "${md.nome}", conferidos com a anamnese deste aluno${trocas.length ? ': ' + trocas.length + ' troca(s) por segurança' : ''}.` }]);
    S.edit = false; S.abertos = {}; S.subsAberto = null;
    render(); autoSalvarFicha();
    abrirModal(`<div class="modal-cab"><h2>Modelo aplicado</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      ${trocas.length ? `<p class="small">Estes exercícios não combinam com a anamnese de ${esc(pl.aluno)} e foram trocados:</p><ul class="porque">${trocas.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : `<p>Todos os exercícios do modelo são compatíveis com a anamnese de ${esc(pl.aluno)}.</p>`}
      <p class="muted small">O aquecimento, os alertas, a corrida e a progressão continuam os da ficha deste aluno.</p>`);
  }
  function abrirModelos() {
    const lista = Object.values(S.modelos || {}).sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));
    abrirModal(`<div class="modal-cab"><h2>Modelos salvos</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      ${lista.length ? lista.map((md) => `<div class="ref-item" style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span><b>${esc(md.nome)}</b><span class="muted small"> · ${md.plano.sessoes.map((x) => x.letra).join('')} · de ${esc(md.origem || '')} · ${fmtData(md.criadoEm)}</span></span><span class="btns"><button class="btn sm prim" data-md="${esc(md.id)}">Usar nesta ficha</button><button class="btn sm ghost" data-mdx="${esc(md.id)}" style="color:var(--crit)">Excluir</button></span></div>`).join('') : '<p class="muted">Nenhum modelo ainda. Abra uma ficha pronta e toque em <b>Salvar como modelo</b>.</p>'}`, (m) => {
      $$('[data-md]', m).forEach((btn) => btn.addEventListener('click', () => { const md = S.modelos[btn.dataset.md]; if (md) { fecharModal(); aplicarModelo(md); } }));
      $$('[data-mdx]', m).forEach((btn) => btn.addEventListener('click', async () => { try { await Store.excluirDoc(btn.dataset.mdx); toast('Modelo excluído.'); abrirModelos(); } catch (e) { toast('Não foi possível excluir agora.'); } }));
    });
  }

  // ---------------- Vídeos próprios ----------------
  const videosProprios = () => ((S.cfg || {}).cfg_videos || {}).map || {};
  function linkVideo(id, nome) {
    const v = id && videosProprios()[id];
    return v ? { url: v, meu: true } : { url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent('como fazer ' + String(nome).replace(/\(.*?\)/g, '') + ' execução correta'), meu: false };
  }
  function editarVideo(id) {
    const e = P.EXI[id]; if (!e) return;
    const atual = videosProprios()[id] || '';
    abrirModal(`<div class="modal-cab"><h2>Meu vídeo · ${esc(e.n)}</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      <p class="small">Cole o link do seu vídeo (YouTube, Instagram, Google Drive…). Ele substitui a busca do YouTube no botão "Vídeo" das fichas e entra no texto do WhatsApp.</p>
      <div class="campo"><label for="vd-url">Link</label><input id="vd-url" type="url" placeholder="https://" value="${esc(atual)}"></div>
      <div class="btns"><button class="btn prim" id="vd-ok">${ICON.salvar} Salvar</button>${atual ? '<button class="btn ghost" id="vd-x">Remover</button>' : ''}</div>`, (m) => {
      const gravar = async (url) => {
        const doc = clone((S.cfg || {}).cfg_videos || { id: 'cfg_videos', map: {} });
        doc.id = 'cfg_videos'; doc.map = doc.map || {};
        if (url) doc.map[id] = url; else delete doc.map[id];
        try { await Store.salvarDoc(doc); toast(url ? 'Vídeo salvo.' : 'Vídeo removido.'); fecharModal(); render(); } catch (err) { toast('Não foi possível salvar agora.'); }
      };
      m.querySelector('#vd-ok').addEventListener('click', () => {
        const url = m.querySelector('#vd-url').value.trim();
        if (url && !/^https:\/\/\S+$/i.test(url)) { toast('Use um link completo começando com https://'); return; }
        gravar(url);
      });
      const x = m.querySelector('#vd-x'); if (x) x.addEventListener('click', () => gravar(''));
    });
  }

  // ---------------- Anamnese (formulário) ----------------
  const fid = (k) => 'f_' + k.replace(/\./g, '_');
  function vF(k) { const v = getPath(S.form, k); return v == null ? '' : v; }
  function fText(k, label, o) {
    o = o || {};
    return `<div class="campo"${o.if ? ` data-if="${o.if}"` : ''}><label for="${fid(k)}">${label}</label><input id="${fid(k)}" data-k="${k}" type="${o.type || 'text'}" value="${esc(vF(k))}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.im ? ` inputmode="${o.im}"` : ''}${o.step ? ` step="${o.step}"` : ''}${o.min != null ? ` min="${o.min}"` : ''}${o.max != null ? ` max="${o.max}"` : ''}>${o.ajuda ? `<span class="ajuda">${o.ajuda}</span>` : ''}</div>`;
  }
  function fNum(k, label, o) { return fText(k, label, Object.assign({ type: 'number', im: 'decimal', step: 'any' }, o || {})); }
  function fSelect(k, label, ops, o) {
    o = o || {};
    return `<div class="campo"${o.if ? ` data-if="${o.if}"` : ''}><label for="${fid(k)}">${label}</label><select id="${fid(k)}" data-k="${k}">${ops.map(([v, l]) => `<option value="${esc(v)}" ${String(vF(k)) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>${o.ajuda ? `<span class="ajuda">${o.ajuda}</span>` : ''}</div>`;
  }
  function fSeg(k, label, ops, o) {
    o = o || {};
    return `<div class="campo"${o.if ? ` data-if="${o.if}"` : ''}><span class="rotulo" id="${fid(k)}_l">${label}</span><div class="seg" role="radiogroup" aria-labelledby="${fid(k)}_l">${ops.map(([v, l], i) => `<input type="radio" id="${fid(k)}_${i}" name="${k}" data-k="${k}" value="${esc(v)}" ${String(vF(k)) === String(v) ? 'checked' : ''}><label for="${fid(k)}_${i}">${esc(l)}</label>`).join('')}</div>${o.ajuda ? `<span class="ajuda">${o.ajuda}</span>` : ''}</div>`;
  }
  function fCheck(k, label, o) {
    o = o || {};
    return `<label class="check"${o.if ? ` data-if="${o.if}"` : ''} for="${fid(k)}"><input type="checkbox" id="${fid(k)}" data-k="${k}" data-bool="1" ${vF(k) ? 'checked' : ''}><span>${label}</span></label>`;
  }
  function fCheckArr(k, v, label) {
    const arr = getPath(S.form, k) || [];
    const id = fid(k) + '_' + v;
    return `<label class="check" for="${id}"><input type="checkbox" id="${id}" data-arr="${k}" value="${esc(v)}" ${arr.includes(v) ? 'checked' : ''}><span>${label}</span></label>`;
  }
  function fArea(k, label, o) {
    o = o || {};
    return `<div class="campo"${o.if ? ` data-if="${o.if}"` : ''}><label for="${fid(k)}">${label}</label><textarea id="${fid(k)}" data-k="${k}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>${esc(vF(k))}</textarea></div>`;
  }
  function secao(n, cor, titulo, sub, corpo, aberta, ifc) {
    return `<details class="secao" data-sec="${n}" ${aberta ? 'open' : ''}${ifc ? ` data-if="${ifc}"` : ''}><summary><span class="n" style="background:${cor}">${n}</span><span>${titulo}<small>${sub}</small></span><span class="seta">${ICON.seta}</span></summary><div class="secao-corpo">${corpo}</div></details>`;
  }

  const COND = {
    fem: (f) => f.sexo === 'F',
    gest: (f) => f.sexo === 'F' && f.estado === 'gestante',
    pos: (f) => f.sexo === 'F' && f.estado === 'posparto',
    diast: (f) => f.sexo === 'F' && f.estado !== 'gestante',
    diastSim: (f) => f.sexo === 'F' && f.estado !== 'gestante' && f.ppDiastase && f.ppDiastase !== 'nao',
    eqOp: (f) => ['casa', 'ar_livre'].includes(f.local),
    diab: (f) => !!(f.condicoes && (f.condicoes.diabetes1 || f.condicoes.diabetes2)),
    idoso: (f) => { const i = P.calcIdade(f); return i != null && i >= 55; },
    nasc: (f) => !f.nascimento,
    musc: (f) => f.modalidade !== 'corrida',
    corre: (f) => f.modalidade === 'corrida' || f.modalidade === 'ambos'
  };
  Object.keys(P.DOR_REGIOES).forEach((r) => { COND['dor_' + r] = (f) => !!(f.dores && f.dores[r] && f.dores[r].on); });

  function vdotPrevia(f) {
    const t = P.lerTempo(f.provaTempo), d = +f.provaDist, c = +((f.testes || {}).cooper);
    const vd = d && t ? P.vdotDe(d, t) : c >= 1000 ? P.vdotDe(c, 12) : null;
    if (!vd || vd < 20 || vd > 85) return 'Com uma prova recente ou o teste de Cooper, o app calcula o VDOT e os ritmos de treino.';
    return `VDOT ≈ ${vd.toFixed(1).replace('.', ',')} (${d && t ? 'pela prova' : 'pelo Cooper'}): previsão de 5 km em ${fmtMin(P.tempoPrevisto(vd, 5000))} e 10 km em ${fmtMin(P.tempoPrevisto(vd, 10000))}.`;
  }
  function fmtMin(min) { const x = Math.round(min * 60); const h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60), ss = x % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`; }
  const COR_TREINO = { E: '#14935F', Ea: '#14935F', L: '#0E9AA7', T: '#E0A100', I: '#D7263D', R: '#7A4DD8', S: '#C2477E', P: '#1B5FD1', X: '#5B6683' };
  const kmTxt = (x) => `${String(Math.round(x * 10) / 10).replace('.', ',')} km`;
  const minTxt = (m) => (m >= 60 ? `≈ ${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, '0')}` : `≈ ${Math.round(m)} min`);
  const totalTreino = (t) => [t.km != null ? kmTxt(t.km) : '', t.min != null ? minTxt(t.min) : ''].filter(Boolean).join(' · ');
  const totalSemana = (w) => [w.totalKm != null ? kmTxt(w.totalKm) : '', w.totalMin != null ? minTxt(w.totalMin) : ''].filter(Boolean).join(' · ');
  function resumoDias(pl) {
    const c = pl.corrida;
    if (pl.modalidade === 'corrida' && c) return `${c.dias}× corrida por semana`;
    if (pl.modalidade === 'ambos' && c) return `${pl.dias}× musculação (${pl.duracao} min) + ${c.dias}× corrida`;
    return `${pl.dias}× por semana · ${pl.duracao} min`;
  }

  function vAnamnese() {
    if (!S.form) S.form = formVazio();
    const f = S.form;
    const editando = S.formAlunoId && S.alunos[S.formAlunoId];
    const locOps = P.LOCAIS;
    const eqOps = Array.from(new Set([...locOps.casa.opcoes, ...locOps.ar_livre.opcoes]));
    const s1 = `<div class="grid2">${fText('nome', 'Nome completo', { ph: 'Nome do aluno' })}${fText('telefone', 'WhatsApp', { type: 'tel', im: 'tel', ph: '(71) 99999-9999' })}</div>
      <div class="grid2">${fText('nascimento', 'Data de nascimento', { type: 'date' })}${fNum('idade', 'Idade (se não souber a data)', { if: 'nasc', min: 12, max: 100 })}</div>
      ${fSeg('sexo', 'Sexo biológico', [['F', 'Feminino'], ['M', 'Masculino']], { ajuda: 'Usado para gestação, pós-parto e pontos de corte de força.' })}
      <div class="grid2">${fNum('peso', 'Peso (kg)')}${fNum('altura', 'Altura (cm)')}${fNum('cintura', 'Cintura (cm)')}</div>
      <div class="grid2">${fNum('fcRep', 'FC de repouso (bpm)', { ajuda: 'Medida sentado, após 5 min.' })}${fNum('paS', 'Pressão sistólica (mmHg)')}${fNum('paD', 'Pressão diastólica (mmHg)')}</div>
      ${fText('profissao', 'Profissão e rotina de trabalho', { ph: 'Ex.: militar, muito tempo em pé' })}`;
    const conds = [['hipertensao', 'Hipertensão'], ['diabetes2', 'Diabetes tipo 2'], ['diabetes1', 'Diabetes tipo 1'], ['cardiopatia', 'Doença cardíaca'], ['asma', 'Asma ou doença pulmonar'], ['osteoporose', 'Osteoporose ou osteopenia'], ['artrose', 'Artrose'], ['renal', 'Doença renal'], ['tireoide', 'Tireoide']];
    const s2 = `<div><span class="rotulo">Triagem baseada no PAR-Q+ (para o aluno assinar, use o formulário oficial)</span>
      <div class="parq">${P.PARQ.map((q, i) => `<div class="parq-item"><p>${i + 1}. ${esc(q)}</p><div class="sn" role="radiogroup" aria-label="Pergunta ${i + 1}"><input type="radio" id="pq${i}s" name="parq.${i}" data-k="parq.${i}" data-tf="1" value="1" ${f.parq && f.parq[i] ? 'checked' : ''}><label class="s" for="pq${i}s">Sim</label><input type="radio" id="pq${i}n" name="parq.${i}" data-k="parq.${i}" data-tf="1" value="0" ${f.parq && !f.parq[i] ? 'checked' : ''}><label class="n" for="pq${i}n">Não</label></div></div>`).join('')}</div></div>
      ${fCheck('liberacaoMedica', 'Apresentou liberação médica para exercício')}
      <div><span class="rotulo">Condições de saúde</span><div class="grid2">${conds.map(([k, l]) => fCheck('condicoes.' + k, l)).join('')}</div></div>
      ${fCheck('insulina', 'Usa insulina', { if: 'diab' })}
      ${fCheck('betabloqueador', 'Usa betabloqueador (atenolol, propranolol, metoprolol, carvedilol…)')}
      ${fCheck('queda12m', 'Teve queda nos últimos 12 meses')}
      ${fArea('medicacoes', 'Medicações em uso', { ph: 'Nome e dose, se souber' })}
      ${fArea('obsSaude', 'Outras observações de saúde', { ph: 'Cirurgias, internações, restrições do médico' })}`;
    const s3 = `${fSeg('estado', 'Situação atual', [['nenhum', 'Nenhuma'], ['gestante', 'Gestante'], ['posparto', 'Pós-parto (até 1 ano)']])}
      <div data-if="gest" class="secao-corpo" style="padding:0">
        <div class="grid2">${fNum('gestSemanas', 'Semanas de gestação')}${fSeg('gestTreinava', 'Já treinava antes de engravidar?', [['sim', 'Sim'], ['nao', 'Não']])}</div>
        ${fCheck('gestLiberada', 'O pré-natal liberou o exercício')}
        <div><span class="rotulo">Contraindicações absolutas (marque se houver)</span>${P.GEST_ABSOLUTAS.map(([k, l]) => fCheckArr('gestAbs', k, l)).join('')}</div>
        <div><span class="rotulo">Condições relativas</span>${P.GEST_RELATIVAS.map(([k, l]) => fCheckArr('gestRel', k, l)).join('')}</div>
      </div>
      <div data-if="pos" class="secao-corpo" style="padding:0">
        <div class="grid2">${fNum('ppSemanas', 'Semanas desde o parto')}${fSeg('ppTipo', 'Tipo de parto', [['vaginal', 'Normal'], ['cesarea', 'Cesárea']])}</div>
        ${fCheck('ppRevisao', 'Fez a revisão pós-parto e foi liberada')}
        <div><span class="rotulo">Sintomas atuais</span>${[['urina', 'Perda de urina (tosse, espirro, esforço)'], ['peso', 'Sensação de peso ou pressão vaginal'], ['dor', 'Dor pélvica ou na cicatriz'], ['sangramento', 'Sangramento aumentado']].map(([k, l]) => fCheckArr('ppSintomas', k, l)).join('')}</div>
        ${fCheck('ppAmamenta', 'Está amamentando')}
      </div>
      <div data-if="diast" class="secao-corpo" style="padding:0">
        ${fSeg('ppDiastase', 'Diástase abdominal (pós-parto ou antiga)', [['nao', 'Não'], ['sim', 'Sim, sem abaulamento'], ['abaulamento', 'Com abaulamento ("cone")']], { ajuda: 'Abaulamento é a barriga formar um "cone" ou uma elevação na linha média ao fazer força.' })}
        <div data-if="diastSim" class="secao-corpo" style="padding:0">
          <p class="muted small">Como medir: deitada, joelhos dobrados, levante só a cabeça e os ombros. Conte quantos dedos cabem entre os músculos 3 cm acima do umbigo, na altura e 3 cm abaixo.</p>
          <div class="grid2">${fNum('testes.dra_acima', 'Acima do umbigo (dedos)', { step: '0.5' })}${fNum('testes.dra_umbigo', 'Na altura do umbigo (dedos)', { step: '0.5' })}${fNum('testes.dra_abaixo', 'Abaixo do umbigo (dedos)', { step: '0.5' })}</div>
          ${fSeg('ppLinhaAlba', 'Tensão da linha média ao levantar a cabeça', [['firme', 'Firme: os dedos não afundam'], ['macia', 'Macia: os dedos afundam']])}
          ${fSelect('ppDiastaseEtapa', 'Etapa do protocolo de diástase', [['auto', 'Automática (pelo pós-parto, medida e tensão)'], ['1', 'Etapa 1 — Conexão'], ['2', 'Etapa 2 — Core sem carga'], ['3', 'Etapa 3 — Carga progressiva'], ['4', 'Etapa 4 — Retorno ao abdominal']], { ajuda: 'Avance uma etapa quando a aluna fizer todos os exercícios da etapa atual sem abaulamento, dor ou perda de urina por 2 semanas.' })}
        </div>
      </div>`;
    const s4 = `<p class="muted small">Marque as regiões com dor e a intensidade (0 a 10). O app troca os exercícios que sobrecarregam a região.</p>
      <div class="regioes">${Object.entries(P.DOR_REGIOES).map(([r, nome]) => {
        const d = (f.dores && f.dores[r]) || {};
        return `<div class="regiao"><label class="check" for="${fid('dores.' + r + '.on')}" style="padding:0"><input type="checkbox" id="${fid('dores.' + r + '.on')}" data-k="dores.${r}.on" data-bool="1" ${d.on ? 'checked' : ''}><span><b>${nome}</b></span></label>
        <div class="linha" data-if="dor_${r}"><label for="${fid('dores.' + r + '.int')}" class="small">Intensidade</label><input type="range" min="0" max="10" step="1" id="${fid('dores.' + r + '.int')}" data-k="dores.${r}.int" value="${d.int != null ? d.int : 3}"><b class="num" data-out="dores.${r}.int">${d.int != null ? d.int : 3}/10</b>
        <label class="check" for="${fid('dores.' + r + '.aguda')}" style="padding:0"><input type="checkbox" id="${fid('dores.' + r + '.aguda')}" data-k="dores.${r}.aguda" data-bool="1" ${d.aguda ? 'checked' : ''}><span class="small">Aguda (menos de 6 semanas) ou após trauma</span></label></div></div>`;
      }).join('')}</div>
      ${fArea('cirurgias', 'Cirurgias, lesões antigas ou diagnósticos ortopédicos')}`;
    const s5 = `${fSeg('experiencia', 'Experiência com musculação', [['nunca', 'Nunca treinou'], ['menos6', 'Menos de 6 meses'], ['6a24', '6 meses a 2 anos'], ['mais24', 'Mais de 2 anos']])}
      ${fSeg('parado', 'Está treinando agora?', [['treinando', 'Sim, treinando'], ['ate3m', 'Parado até 3 meses'], ['3a12m', 'Parado 3 a 12 meses'], ['mais12m', 'Parado há mais de 1 ano']])}
      ${fSeg('atividade', 'Outras atividades físicas na semana', [['nao', 'Nenhuma'], ['1-2', '1–2 vezes'], ['3+', '3 ou mais vezes']])}
      <div class="grid2">${fNum('sono', 'Horas de sono por noite')}${fSelect('estresse', 'Nível de estresse', [['baixo', 'Baixo'], ['medio', 'Médio'], ['alto', 'Alto']])}</div>
      ${fArea('gosta', 'Do que gosta (atividades, exercícios, horários)')}
      ${fArea('evitar', 'Exercícios que não pode ou não quer fazer', { ph: 'Separe por vírgula. Ex.: agachamento livre, burpee' })}`;
    const DIST_OPS = [['', 'Nenhuma'], ['1609', '1 milha'], ['3000', '3 km'], ['5000', '5 km'], ['10000', '10 km'], ['21097', 'Meia maratona'], ['42195', 'Maratona']];
    const s6 = `${fSelect('objetivo', 'Objetivo principal', Object.entries(P.OBJETIVOS))}
      ${fSeg('modalidade', 'O que periodizar', [['musculacao', 'Musculação'], ['corrida', 'Corrida'], ['ambos', 'Musculação + corrida']], { ajuda: 'A corrida segue as fases de Lydiard e os ritmos de Daniels (seção 5 da Base Científica).' })}
      <div data-if="musc" class="sub-bloco">
        ${fSeg('metodo', 'Método da musculação', [['auto', 'Automático'], ['tradicional', 'Tradicional (séries)'], ['circuito', 'Circuito'], ['funcional', 'Funcional']], { ajuda: 'No automático, o app escolhe pelo objetivo e pelo perfil.' })}
        <div class="grid2">${fSelect('dias', 'Dias de musculação por semana', [1, 2, 3, 4, 5, 6].map((d) => [d, d + (d === 1 ? ' dia' : ' dias')]))}${fSelect('duracao', 'Duração da sessão', [30, 45, 50, 60, 75, 90].map((d) => [d, d + ' min']))}</div>
        ${fSeg('local', 'Onde vai treinar', Object.entries(P.LOCAIS).map(([k, l]) => [k, l.nome]))}
        <div data-if="eqOp"><span class="rotulo">Material disponível</span><div class="grid2">${eqOps.map((e) => fCheckArr('equip', e, P.EQ_NOMES[e])).join('')}</div></div>
        ${fSelect('hiit', 'Incluir HIIT na musculação', [['auto', 'Automático (se a triagem liberar)'], ['sim', 'Sim, se a triagem liberar'], ['nao', 'Não incluir']])}
        ${fSeg('estrutura', 'Estrutura da semana', [['auto', 'Automático'], ['repetir', 'Repetir AB'], ['variar', 'Variar (ABCD…)']], { ajuda: 'Repetir AB: 2 ou 3 treinos diferentes, repetidos na semana (4 dias = A B A B; 3 dias = A B A / B A B). Cada músculo segue treinando 2× por semana.' })}
        ${fSeg('periodizacao', 'Modelo de periodização', [['auto', 'Automático'], ['ondulatoria', 'Ondulatório'], ['fases', 'Por fases (Bompa)']], { ajuda: 'Automático: por fases em ciclos de 12 semanas ou mais para hipertrofia ou força; nos outros casos, ondulatório. Gestantes, pós-parto e adolescentes ficam sempre no ondulatório.' })}
      </div>
      <div data-if="corre" class="sub-bloco">
        <span class="rotulo">Corrida</span>
        <div class="grid2">${fSelect('corridaDias', 'Dias de corrida por semana', [1, 2, 3, 4, 5, 6].map((d) => [d, d + (d === 1 ? ' dia' : ' dias')]))}${fNum('corridaKm', 'Quilômetros por semana hoje', { ajuda: 'Em branco se ainda não corre' })}</div>
        <div class="grid2">${fSelect('provaDist', 'Prova recente (para os ritmos)', DIST_OPS)}${fText('provaTempo', 'Tempo dessa prova', { ph: 'Ex.: 25:30 ou 1:52:00', ajuda: 'Sem prova? Use o teste de Cooper na parte 7' })}</div>
        <div class="grid2">${fSelect('provaAlvo', 'Prova-alvo', DIST_OPS.filter(([v]) => !['1609', '3000'].includes(v)))}${fText('provaData', 'Data da prova-alvo', { type: 'date' })}</div>
        <p class="muted small" id="vdot-prev">${vdotPrevia(f)}</p>
      </div>
      ${fCheck('mobilidade', 'Incluir um dia de mobilidade e alongamento (20–30 min)')}
      <div class="grid2">${fSelect('semanas', 'Tempo do ciclo', [4, 6, 8, 12, 16].map((d) => [d, d + ' semanas']))}${fText('inicio', 'Início do ciclo', { type: 'date' })}</div>`;
    const rmLinha = (k, nome) => {
      const r = (f.rm && f.rm[k]) || {};
      const est = P.rm1(r.carga, r.reps);
      return `<div class="rm-linha"><span class="nm small"><b>${nome}</b></span>${fNum('rm.' + k + '.carga', 'Carga (kg)')}${fNum('rm.' + k + '.reps', 'Repetições')}<span class="res num" data-rm="${k}">${est ? '1RM ≈ ' + est + ' kg' : ''}</span></div>`;
    };
    const s7 = `<p class="muted small">Opcional. Sem testes, o app usa a experiência informada. Com testes, as cargas e a reavaliação ficam mais precisas.</p>
      <div class="grid2">${fNum('testes.flexoes', 'Flexões até a falha (reps)')}${fNum('testes.prancha', 'Prancha frontal (s)')}${fNum('testes.sts30', 'Sentar e levantar em 30 s (reps)')}${fNum('testes.sts5', '5× sentar e levantar (s)')}${fNum('testes.tug', 'Timed Up and Go (s)', { ajuda: '12 s ou mais: risco de queda' })}${fNum('testes.preensao', 'Preensão manual (kg)')}${fNum('testes.c6m', 'Caminhada de 6 min (m)')}${fNum('testes.cooper', 'Teste de Cooper 12 min (m)')}</div>
      <div><span class="rotulo">1RM estimado (carga levantada de 3 a 10 vezes, fórmula de Epley)</span>${rmLinha('agachamento', 'Agachamento')}${rmLinha('supino', 'Supino')}${rmLinha('terra', 'Terra ou terra romeno')}${rmLinha('remada', 'Remada')}${rmLinha('legpress', 'Leg press')}</div>`;
    return `<section class="view" id="form-anamnese">
      <div class="view-head"><div><h2>${editando ? 'Anamnese de ' + esc(S.alunos[S.formAlunoId].nome) : 'Nova anamnese'}</h2><p>Preencha o que tiver; os campos com mais impacto são triagem, perfil e objetivo.</p></div>
      <div class="btns"><button class="btn sm" data-act="limpar-form">Limpar</button></div></div>
      ${secao(1, 'var(--brand)', 'Dados pessoais e medidas', 'Identificação, peso, altura, pressão', s1, true)}
      ${secao(2, 'var(--crit)', 'Triagem de saúde', 'PAR-Q+, doenças, remédios e quedas', s2, true)}
      ${secao(3, 'var(--rosa)', 'Gestação, pós-parto e diástase', 'Só para mulheres', s3, f.estado !== 'nenhum' || (f.ppDiastase && f.ppDiastase !== 'nao'), 'fem')}
      ${secao(4, 'var(--amarelo)', 'Dores e lesões', 'Região e intensidade', s4, false)}
      ${secao(5, 'var(--verde)', 'Histórico e rotina', 'Experiência, sono, preferências', s5, false)}
      ${secao(6, 'var(--azul)', 'Objetivo e planejamento', 'Objetivo, dias, duração, local e ciclo', s6, true)}
      ${secao(7, 'var(--roxo)', 'Testes físicos', 'Opcional', s7, false)}
      <div class="barra-acao"><div class="triagem-resumo" id="triagem-resumo"></div><div class="btns"><button class="btn" data-act="salvar-aluno">${ICON.salvar} Salvar aluno</button><button class="btn prim" data-act="gerar">Gerar treino</button></div></div>
    </section>`;
  }

  let triagemT = null;
  function aposAnamnese() {
    const box = $('#form-anamnese'); if (!box) return;
    box.addEventListener('input', onForm);
    box.addEventListener('change', onForm);
    aplicarCondicoes();
    atualizarTriagem();
  }
  function onForm(e) {
    const el = e.target;
    if (el.dataset.arr) {
      const k = el.dataset.arr; const arr = (getPath(S.form, k) || []).slice();
      const i = arr.indexOf(el.value);
      if (el.checked && i < 0) arr.push(el.value); if (!el.checked && i >= 0) arr.splice(i, 1);
      setPath(S.form, k, arr);
    } else if (el.dataset.k) {
      const k = el.dataset.k;
      let v;
      if (el.dataset.bool) v = el.checked;
      else if (el.dataset.tf) v = el.value === '1';
      else if (el.type === 'radio') { if (!el.checked) return; v = el.value; }
      else v = el.value;
      setPath(S.form, k, v);
      const out = $(`[data-out="${k}"]`); if (out) out.textContent = v + '/10';
      if (k.startsWith('rm.')) { const rk = k.split('.')[1]; const r = S.form.rm[rk] || {}; const est = P.rm1(r.carga, r.reps); const o = $(`[data-rm="${rk}"]`); if (o) o.textContent = est ? '1RM ≈ ' + est + ' kg' : ''; }
    }
    aplicarCondicoes();
    const vp = $('#vdot-prev'); if (vp && el.dataset.k && /^(provaDist|provaTempo|testes\.cooper)$/.test(el.dataset.k)) vp.textContent = vdotPrevia(S.form);
    clearTimeout(triagemT); triagemT = setTimeout(atualizarTriagem, 150);
  }
  function aplicarCondicoes() { $$('[data-if]').forEach((el) => { const fn = COND[el.dataset.if]; el.classList.toggle('hidden', fn ? !fn(S.form) : false); }); }
  function atualizarTriagem() {
    const el = $('#triagem-resumo'); if (!el) return;
    const ctx = P.analisar(S.form);
    const c = { bloqueio: 0, liberacao: 0, atencao: 0, info: 0 };
    ctx.alertas.forEach((a) => { c[a.nivel]++; });
    const nomes = { bloqueio: 'bloqueio', liberacao: 'liberação médica', atencao: 'atenção', info: 'informação' };
    const pills = Object.keys(c).filter((k) => c[k]).map((k) => `<span class="pill ${k}">${c[k]} ${nomes[k]}</span>`).join('');
    const perfis = ctx.perfis.length ? ' · ' + esc(ctx.perfis.slice(0, 3).join(', ')) : '';
    el.innerHTML = (pills || '<span class="pill ok">Triagem sem restrições</span>') + `<span class="muted small">Nível: ${P.NIVEL_NOME[ctx.nivel]}${perfis}</span>`;
  }

  // ---------------- Ações da anamnese ----------------
  function avaliacaoDoForm(f) {
    const av = { data: f.inicio || hojeLocal(), peso: num(f.peso), cintura: num(f.cintura), paS: num(f.paS), paD: num(f.paD), fcRep: num(f.fcRep), testes: {}, rm1: {} };
    Object.entries(f.testes || {}).forEach(([k, v]) => { if (num(v) != null) av.testes[k] = num(v); });
    Object.entries(f.rm || {}).forEach(([k, r]) => { const e = P.rm1(r && r.carga, r && r.reps); if (e) av.rm1[k] = e; });
    const tem = av.peso || av.cintura || av.paS || Object.keys(av.testes).length || Object.keys(av.rm1).length;
    return tem ? av : null;
  }
  async function salvarAlunoDoForm(silencioso) {
    const f = S.form;
    if (!String(f.nome || '').trim()) { toast('Informe o nome do aluno para salvar.'); const el = $('#' + fid('nome')); if (el) el.focus(); return null; }
    const id = S.formAlunoId && S.alunos[S.formAlunoId] ? S.formAlunoId : uid('a_');
    const ant = S.alunos[id] || {};
    const ctx = P.analisar(f);
    const al = Object.assign({}, clone(ant), { id, nome: f.nome.trim(), anamnese: clone(f), perfis: ctx.perfis, criadoEm: ant.criadoEm || new Date().toISOString() });
    const av = avaliacaoDoForm(f);
    if (av) {
      al.avaliacoes = (al.avaliacoes || []).filter((x) => x.data !== av.data);
      al.avaliacoes.push(av);
      al.avaliacoes.sort((a, b) => String(a.data).localeCompare(String(b.data)));
      if (al.avaliacoes.length > 24) al.avaliacoes = al.avaliacoes.slice(-24);
    }
    try {
      await Store.salvarAluno(al);
      S.alunos[id] = al; S.formAlunoId = id;
      if (!silencioso) toast('Aluno salvo' + (av ? ' com a avaliação de ' + fmtData(av.data) : '') + '.');
      return al;
    } catch (e) {
      console.warn(e);
      toast(e && e.code === 'quota_exceeded' ? 'Espaço de dados cheio: exclua fichas antigas.' : 'Não foi possível salvar agora. Tente de novo.');
      return null;
    }
  }
  function fichaDoc(F) {
    return { id: F.id, alunoId: F.alunoId, criadaEm: F.criadaEm, anamnese: F.anamnese, plano: F.plano, extrasOn: F.extrasOn, ia: F.ia && !F.ia.carregando && !F.ia.erro ? F.ia : null, registros: F.registros || [] };
  }
  function cacheFicha(alunoId, doc) {
    const l = (S.fichasCache[alunoId] || []).filter((x) => x.id !== doc.id);
    l.push(clone(doc)); l.sort((a, b) => String(b.criadaEm).localeCompare(String(a.criadaEm)));
    S.fichasCache[alunoId] = l;
  }
  // A ficha atual do aluno é a mais recente; registrar treinos numa ficha antiga não muda isso
  async function marcarAtual(al, doc) {
    const u = al.ultimaFicha;
    const dia = diaLocal(doc.criadaEm);
    if (u && u.id !== doc.id && dia < u.data) return;
    al.ultimaFicha = { id: doc.id, data: dia, objetivo: doc.plano.objetivo, inicio: doc.plano.inicio, semanas: doc.plano.semanas, nReg: (doc.registros || []).length };
    await Store.salvarAluno(al);
  }
  function autoSalvarFicha() { if (S.ficha && S.ficha.id && S.ficha.alunoId && S.alunos[S.ficha.alunoId]) salvarFicha(true).catch(() => {}); }
  function gerarFicha(form, alunoId, exemplo) {
    const { plano } = P.gerar(form);
    S.ficha = { id: null, alunoId: alunoId || null, anamnese: clone(form), plano, extrasOn: { habitos: true, alerta: true, reav: true }, ia: null, criadaEm: new Date().toISOString(), exemplo: !!exemplo };
    S.ctxFicha = null; S.edit = false; S.abertos = {}; S.subsAberto = null;
  }
  function ctxFicha() { if (!S.ctxFicha && S.ficha) S.ctxFicha = P.analisar(S.ficha.anamnese); return S.ctxFicha; }

  // ---------------- Ficha ----------------
  function corBloco(b, s) { return COR_BLOCO[b.tipo] || s.cor; }
  function vFicha() {
    const F = S.ficha;
    if (!F) return `<section class="view"><div class="card vazio"><h2>Nenhuma ficha aberta</h2><p>Preencha uma anamnese e toque em <b>Gerar treino</b>, ou abra um exemplo na aba Alunos.</p><div class="btns" style="justify-content:center;margin-top:12px"><button class="btn prim" data-nav="anamnese">Ir para a anamnese</button></div></div></section>`;
    const pl = F.plano;
    const fim = (() => { const d = new Date(pl.inicio + 'T12:00:00'); d.setDate(d.getDate() + pl.semanas * 7 - 1); return d.toISOString().slice(0, 10); })();
    const alertas = (pl.alertas || []).slice().sort((a, b) => ['bloqueio', 'liberacao', 'atencao', 'info'].indexOf(a.nivel) - ['bloqueio', 'liberacao', 'atencao', 'info'].indexOf(b.nivel));
    const icA = { bloqueio: '!', liberacao: '+', atencao: '!', info: 'i' };
    const alertasHtml = alertas.length ? `<div class="alertas">${alertas.map((a) => `<div class="alerta ${a.nivel}"><span class="ic">${icA[a.nivel]}</span><div><p>${esc(a.texto)}</p>${a.ref ? `<span class="ref">Base: ${esc(a.ref)} do documento</span>` : ''}</div></div>`).join('')}</div>` : '';
    const topo = `<div class="card ficha-topo"><div class="anilhas" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
      <div class="faixa"><span class="small" style="opacity:.8">${F.exemplo ? 'Ficha de exemplo · ' : ''}Portela Treino Personalizado</span><h2>${esc(pl.aluno)}</h2>
      <div class="linha"><span>${esc(pl.objetivoNome)}</span><span>${esc(pl.nivelNome)}</span><span>${esc(resumoDias(pl))}</span><span>${pl.semanas} semanas</span>${pl.modalidade !== 'corrida' ? `<span>${esc(pl.localNome)}</span>` : ''}</div>
      <div class="linha"><span>Início ${fmtData(pl.inicio)}</span><span>Fim ${fmtData(fim)}</span>${pl.extras && pl.extras.reavaliacao ? `<span>Reavaliação ${fmtData(pl.extras.reavaliacao.data)}</span>` : ''}${pl.idade != null ? `<span>${pl.idade} anos</span>` : ''}${pl.imc ? `<span>IMC ${String(pl.imc).replace('.', ',')}</span>` : ''}</div></div>
      <div class="corpo">${pl.perfis.length ? `<div class="chips">${pl.perfis.map((p) => `<span class="chip">${esc(p)}</span>`).join('')}</div>` : ''}
      <div class="acoes">
        <button class="btn prim" data-act="salvar-ficha">${ICON.salvar} ${F.id ? 'Salvar alterações' : 'Salvar ficha'}</button>
        ${!pl.bloqueado ? `<button class="btn" data-act="calendario">${ICON.cal} Calendário</button><button class="btn" data-act="pdf">${ICON.pdf} PDF A4</button><button class="btn" data-act="imagens">${ICON.img} Imagens</button><button class="btn" data-act="texto">${ICON.zap} Texto WhatsApp</button>` : ''}
        ${!pl.bloqueado && S.sample && pl.sessoes.length ? `<button class="btn" data-act="ia" style="color:var(--roxo)">${ICON.ia} Revisar com IA</button>` : ''}
        ${!pl.bloqueado && pl.sessoes.length ? `<button class="btn ghost" data-act="editar-ficha" aria-pressed="${S.edit}">${ICON.editar} ${S.edit ? 'Concluir edição' : 'Editar'}</button><button class="btn ghost" data-act="salvar-modelo">Salvar como modelo</button>${Object.keys(S.modelos || {}).length ? '<button class="btn ghost" data-act="usar-modelo">Usar modelo</button>' : ''}` : ''}
        ${F.id && F.alunoId && !F.exemplo ? '<span class="chip ok salvo">Salva no aluno · as edições salvam sozinhas</span>' : ''}
      </div></div></div>`;
    if (pl.bloqueado) {
      return `<section class="view">${topo}${alertasHtml}<div class="card"><h3>Ficha não gerada</h3><p>A triagem encontrou uma situação que impede a prescrição agora. Encaminhe o aluno conforme o alerta acima e gere a ficha depois da liberação.</p></div>${extrasHtml(F)}</section>`;
    }
    const par = pl.parametros;
    const soCorrida = pl.modalidade === 'corrida';
    const tiles = `<div class="tiles">${(soCorrida ? [['Corrida', par.volume, 'var(--brand)'], ['Ritmos', par.reps, 'var(--azul)'], ['Intensidades', par.esforco, 'var(--amarelo)'], ['Prova', par.pausa, 'var(--verde)'], ['Fases', par.aerobio, 'var(--roxo)']] : [['Volume', par.volume, 'var(--brand)'], ['Repetições', par.reps, 'var(--azul)'], ['Esforço', par.esforco, 'var(--amarelo)'], ['Pausa', par.pausa, 'var(--verde)'], ['Aeróbio', par.aerobio, 'var(--roxo)']]).map(([k, v, c]) => `<div class="tile" style="--c:${c}"><div class="k">${k}</div><div class="v">${esc(v)}</div></div>`).join('')}</div>`;
    const semana = `<div class="semana">${pl.semana.map((d) => {
      const tr = d.treino, co = d.corrida;
      if (!tr && !co && d.mob) return `<div class="dia"><span class="d">${d.dia}</span><span class="t c">Mob</span><span class="nm">Mobilidade</span></div>`;
      if (!tr && !co) return `<div class="dia livre"><span class="d">${d.dia}</span><span class="nm">Livre</span></div>`;
      const run = co ? `<span class="run" style="--rc:${co.cor}">${tr ? 'Corrida: ' : ''}${esc(co.nome)}</span>` : '';
      if (!tr) return `<div class="dia"><span class="d">${d.dia}</span><span class="t" style="background:${co.cor};color:#fff">${esc(co.rotulo)}</span><span class="nm">${co.rotulo === 'Ae' ? '' : 'Corrida: '}${esc(co.nome)}</span></div>`;
      return `<div class="dia"><span class="d">${d.dia}</span><span class="t ${tr.rotulo.length > 1 ? 'c' : ''}" style="${tr.rotulo.length > 1 ? '' : 'background:' + tr.cor + ';color:' + textoSobre(tr.cor)}">${esc(tr.rotulo)}</span><span class="nm">${esc(tr.nome)}</span>${run}</div>`;
    }).join('')}</div>`;
    const sessoes = pl.sessoes.map((s, si) => sessaoHtml(s, si)).join('');
    const cond = (pl.condicionamento || []).map((c) => `<div class="card"><h3>${esc(c.titulo)}</h3><div class="cardio ${c.tipo === 'hiit' ? 'hiit' : ''}"><b>${esc(c.nome)} · ${esc(c.min)}</b><span>${esc(c.intensidade)}</span>${c.aPartirSemana > 1 ? `<span class="apartir">A partir da semana ${c.aPartirSemana}; antes disso, faça aeróbio moderado.</span>` : ''}</div><p class="muted small" style="margin-top:8px">Aquecimento de 5 min leve antes e 5 min de volta à calma depois.</p></div>`).join('');
    const aer = pl.aerobio;
    const aerHtml = !aer ? '' : `<div class="card"><h3>Aeróbio da semana</h3><p>Meta de <b>${aer.alvo} min por semana</b>, começando em ${aer.inicial} min. Modalidade preferida: ${esc(aer.modalidade.toLowerCase())}.</p><p class="muted small" style="margin-top:4px">Intensidade moderada: ${esc(aer.intensidade)}${pl.zonaMod && pl.zonaVig && !/gesta/i.test(pl.perfis.join(' ')) ? `. Vigorosa: FC ${pl.zonaVig[0]}–${pl.zonaVig[1]} bpm (${esc(pl.zonaMetodo)})` : ''}.</p>${aer.hiit ? `<p class="small" style="margin-top:4px"><b>HIIT:</b> ${esc(aer.hiit.nome)}: ${esc(aer.hiit.desc)}.</p>` : ''}${aer.complementoTxt ? `<p class="small" style="margin-top:4px">${esc(aer.complementoTxt)}</p>` : ''}</div>`;
    const prog = !pl.progressao.length ? '' : `<div class="card"><h3>Progressão semana a semana</h3><p class="muted small" style="margin-bottom:8px">"Base" é a prescrição de cada exercício na ficha. RIR = repetições que ainda daria para fazer ao terminar a série.</p><div class="prog">${pl.progressao.map((w) => `<div class="prog-l ${/Deload/.test(w.fase) ? 'deload' : /Pico/.test(w.fase) ? 'pico' : ''}"><span class="prog-n num">${w.semana}</span><div><b class="prog-f">${esc(w.fase)}</b><span class="prog-d">${esc(w.series)} · RIR ${esc(w.rir)} · aeróbio ${esc(w.aerobio)}</span>${w.nota ? `<span class="prog-nota">${esc(w.nota)}</span>` : ''}</div></div>`).join('')}</div></div>`;
    return `<section class="view">${topo}${alertasHtml}
      ${segurancaHtml(pl)}
      <div class="card"><h3>Resumo da prescrição</h3>${tiles}</div>
      <div class="card"><h3>Semana de treino</h3>${semana}${pl.rotacao ? `<p class="small" style="margin-top:8px"><b>${esc(rotacaoTxt(pl))}</b></p>` : ''}<p class="muted small" style="margin-top:8px">${pl.corrida ? 'Corrida: L = longão, Q = principal, E = leve, R = repetições. ' : ''}Sugestão de dias${pl.sessoes.length ? '; mantenha pelo menos 48 h entre treinos dos mesmos músculos' : ''}.</p></div>
      ${registrosHtml(F)}
      ${corridaHtml(pl)}
      ${fasesForcaHtml(pl)}
      ${pl.sessoes.length ? volumeHtml(pl) : ''}
      ${diastaseHtml(pl)}
      ${iaHtml(F)}
      ${sessoes}${mobilidadeHtml(pl)}${cond}${aerHtml}${prog}${extrasHtml(F)}
      <div class="card"><h3>Por que esta ficha é assim</h3><ul class="porque">${(pl.regras || []).map((r) => `<li>${esc(r.texto)}${r.ref ? `<a class="ref-chip" href="${DOC_URL}" target="_blank" rel="noopener">${esc(r.ref)}</a>` : ''}</li>`).join('')}</ul></div>
    </section>`;
  }

  function rotacaoTxt(pl) {
    if (!pl.rotacao || !pl.inicio) return '';
    const sem = (w) => { const l = []; for (let k = 0; k < 7; k++) { const t = P.treinoDoDia(pl, addDias(pl.inicio, (w - 1) * 7 + k)); if (t && t.forca) l.push(t.forca.letra); } return l.join(' '); };
    return pl.rotacao.alterna && pl.semanas > 1 ? `AB repetido: semana 1 = ${sem(1)}; semana 2 = ${sem(2)}; e assim alternando.` : `AB repetido: ${sem(1)} toda semana.`;
  }
  function fasesForcaHtml(pl) {
    const ff = pl.fasesForca; if (!ff || !ff.length) return '';
    const cor = { 'Adaptação anatômica': '#14935F', Hipertrofia: '#1B5FD1', 'Força máxima': '#D7263D', 'Conversão em potência': '#7A4DD8', Manutenção: '#5B6683', Deload: '#E0A100' };
    return `<div class="card"><h3>Fases da musculação</h3><p class="muted small" style="margin-bottom:8px">Periodização por fases (Bompa). A ficha mostra os exercícios; as repetições, o RIR e as pausas seguem a fase da semana (também no calendário).</p>
      <div class="fases-bar">${ff.map((f) => `<span style="flex:${f.ate - f.de + 1};background:${cor[f.nome] || '#5B6683'};color:${textoSobre(cor[f.nome] || '#5B6683')}" title="${esc(f.nome)}">${f.ate - f.de + 1 >= 2 ? esc(f.nome) : ''}</span>`).join('')}</div>
      <div class="fases-lista">${ff.map((f) => `<div class="fase-c" style="--fc:${cor[f.nome] || '#5B6683'}"><b>${esc(f.nome)}</b> <span class="muted small">semana ${f.de}${f.ate > f.de ? '–' + f.ate : ''}</span><p class="small">${f.nome === 'Deload' ? esc(f.foco) + '. Séries: ' + esc(f.series) + '; RIR ' + esc(f.rir) + '.' : `Principais ${esc(f.repsP)} · acessórios ${esc(f.repsA)} · RIR ${esc(f.rir)} · pausa ${esc(f.pausa)} · séries: ${esc(f.series.toLowerCase())}. ${esc(f.foco)}.`}</p></div>`).join('')}</div></div>`;
  }
  function mobilidadeHtml(pl) {
    const m = pl.mobilidade; if (!m) return '';
    const dia = (pl.semana.find((d) => d.mob) || {}).dia;
    return `<article class="card sessao" style="--c:#5B6683;--ct:#fff"><div class="sessao-cab"><span class="letra">M</span><h3>${esc(m.titulo)}${dia ? ' · ' + esc(dia) : ''}</h3><span class="min num">${esc(m.duracao)}</span></div>
      <div class="sessao-corpo"><p class="sessao-nota small">${esc(m.nota)}</p><ul class="lista-simples">${m.itens.map((x) => `<li><b>${esc(x.nome)}</b> · ${esc(x.dose)}</li>`).join('')}</ul></div></article>`;
  }

  function corridaHtml(pl) {
    const c = pl.corrida;
    if (!c) return '';
    const titulo = c.modo === 'pausado' ? 'Corrida pausada' : c.modo === 'leve' ? 'Corrida em ritmo leve' : 'Corrida periodizada';
    const aviso = c.modo === 'completo' ? '' : `<div class="alerta ${c.modo === 'pausado' ? 'liberacao' : 'atencao'}" style="margin-bottom:10px"><span class="ic">${c.modo === 'pausado' ? '+' : '!'}</span><div><p>${c.modo === 'pausado' ? 'Sem corrida por enquanto: ' : 'Só ritmo fácil: '}${esc(c.motivo)}.</p></div></div>`;
    const chips = [`${c.dias}× por semana`, c.kmSemana ? `${c.kmSemana} km/semana no início` : '', c.vdot ? `VDOT ${String(c.vdot).replace('.', ',')}` : '', c.alvo ? `Prova-alvo: ${c.alvo}${c.semanaProva ? ' (semana ' + c.semanaProva + ')' : ''}` : ''].filter(Boolean).map((t) => `<span class="chip">${esc(t)}</span>`).join('');
    const ritmos = c.ritmos.length ? `<h4 class="run-h">Ritmos${c.fonte ? ` <span class="muted small">pelo ${esc(c.fonte)}</span>` : ''}</h4><div class="ritmos">${c.ritmos.map((r) => `<div class="ritmo"><span class="rk">${r.k}</span><div><b>${esc(r.nome)}</b> <span class="rv num">${esc(r.ritmo)}</span><span class="small muted">${esc(r.uso)}</span></div></div>`).join('')}</div>` : '';
    const prev = c.previsoes.length ? `<p class="small" style="margin-top:6px"><b>Previsão de provas:</b> ${c.previsoes.map((x) => `${esc(x.dist)} ${x.tempo}`).join(' · ')}</p>` : '';
    const N = pl.semanas;
    const corFase = { base: '#14935F', subidas: '#E0A100', qualidade: '#D7263D', polimento: '#1B5FD1', pos: '#5B6683', leve: '#14935F', alternativo: '#5B6683' };
    const linha = `<div class="fases-bar">${c.fases.map((f) => `<span style="flex:${f.ate - f.de + 1};background:${corFase[f.fase]};color:${textoSobre(corFase[f.fase])}" title="${esc(f.nome)}">${f.ate - f.de + 1 >= 2 || N <= 6 ? esc(f.nome) : ''}</span>`).join('')}</div>`;
    const fasesHtml = `<ul class="fases-lista">${c.fases.map((f) => `<li><span class="fase-dot" style="background:${corFase[f.fase]}"></span><div><b>${esc(f.nome)}</b> <span class="muted small">semana${f.de === f.ate ? ' ' + f.de : 's ' + f.de + '–' + f.ate}</span><span class="small muted" style="display:block">${esc(f.foco)}</span></div></li>`).join('')}</ul>`;
    const semanas = c.semanas.map((w, i) => {
      const treinos = (w.treinos || []).map((t) => `<div class="tr-dia" style="--tc:${COR_TREINO[t.tipo] || '#0E9AA7'};--tct:${textoSobre(COR_TREINO[t.tipo] || '#0E9AA7')}"><span class="td num">${esc(t.dia)}</span><div class="tr-c"><div class="tr-top"><b>${esc(t.titulo)}</b>${totalTreino(t) ? `<span class="tr-km num">${totalTreino(t)}</span>` : ''}</div><ul class="tr-partes">${t.partes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`).join('');
      return `<details class="sem-c ${w.recuperacao ? 'deload' : ''}" ${i === 0 ? 'open' : ''}><summary><span class="sem-n num">${w.semana}</span><div><b>${esc(w.faseNome)}</b><span class="small muted" style="display:block">${esc(totalSemana(w) || (c.dias + ' sessões'))}${w.recuperacao ? ' · recuperação' : ''}</span></div></summary>${w.nota ? `<p class="small sem-nota">${esc(w.nota)}</p>` : ''}${treinos || '<p class="small muted">Sem corridas nesta semana.</p>'}</details>`;
    }).join('');
    const lim = c.limites.length ? `<h4 class="run-h">Limites de cada treino (Daniels)</h4><ul class="run-sess">${c.limites.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
    const notas = c.notas.length ? c.notas.map((t) => `<p class="muted small" style="margin-top:6px">${esc(t)}</p>`).join('') : '';
    return `<div class="card corrida-card"><h3>${titulo}</h3>${aviso}<div class="chips" style="margin-bottom:8px">${chips}</div>${ritmos}${prev}
      <h4 class="run-h">Fases do ciclo</h4>${linha}${fasesHtml}
      <h4 class="run-h">Treinos dia a dia <span class="muted small">toque na semana para abrir</span></h4>${semanas}${c.volumeEstimado ? '<p class="muted small" style="margin-top:6px">Sem km por semana na anamnese: o volume foi estimado pelo tempo de corrida e pelo ritmo fácil.</p>' : ''}${lim}${notas}</div>`;
  }

  function segurancaHtml(pl) {
    const lista = pl.seguranca || [];
    if (!lista.length) return '';
    const cor = { 1: 'var(--verde)', 2: 'var(--amarelo)', 3: 'var(--crit)' };
    const regs = lista.map((r) => `<div class="seg-reg" style="--sc:${cor[r.sev]}">
        <div class="seg-top"><b>${esc(r.nome)}</b><span class="seg-int num">${r.int}/10${r.aguda ? ' · recente' : ''}</span><span class="seg-sev">${esc(r.sevNome)}</span></div>
        <p class="small">${esc(r.orientacao)}</p>
        ${r.totalRemovidos ? `<p class="small"><b>Saíram da ficha:</b> ${esc(r.removidos.join(', '))}${r.totalRemovidos > r.removidos.length ? ` e mais ${r.totalRemovidos - r.removidos.length}` : ''}.</p>` : ''}
        ${r.priorizados.length ? `<p class="small"><b>Priorizados:</b> ${esc(r.priorizados.join(', '))}.</p>` : ''}
      </div>`).join('');
    const trocas = (pl.trocasPadrao || []).length ? `<p class="muted small" style="margin-top:8px">Sem opção segura no padrão original, a ficha trocou: ${esc(pl.trocasPadrao.join('; '))}.</p>` : '';
    return `<div class="card"><h3>Cuidados por região</h3><p class="muted small" style="margin-bottom:8px">O app tira os exercícios que carregam demais a região conforme a intensidade da dor. O botão Trocar também só oferece opções seguras. Regra geral: dor de até 3/10 durante o exercício, que volta ao normal até a manhã seguinte, é aceitável.</p><div class="seg-lista">${regs}</div>${trocas}</div>`;
  }

  function diastaseHtml(pl) {
    const d = pl.diastase; if (!d) return '';
    const m = d.medidas || {};
    const fmtD = (v) => (v == null ? '—' : String(v).replace('.', ',') + ' dedo' + (v === 1 ? '' : 's'));
    return `<div class="card"><h3>Protocolo de diástase</h3>
      <p class="muted small" style="margin-bottom:10px">Foco em função e tensão da linha média. O exercício reduz pouco a distância entre os retos, então o objetivo não é "fechar", e sim fortalecer sem abaulamento.</p>
      <div class="dra-etapas">${d.etapas.map((e) => `<div class="dra-etapa ${e.n === d.etapa ? 'atual' : e.n < d.etapa ? 'feita' : ''}"><span class="dra-n">${e.n}</span><b>${esc(e.nome)}</b><span class="small">${esc(e.objetivo)}</span>${e.n === d.etapa ? '<span class="pill ok" style="justify-self:start">Etapa atual</span>' : ''}</div>`).join('')}</div>
      <div class="dra-info"><div><span class="k">Para avançar</span><span>${esc(d.etapas[d.etapa - 1].criterio)}</span></div>
      <div><span class="k">Medida atual</span><span>Acima ${fmtD(m.acima)} · umbigo ${fmtD(m.umbigo)} · abaixo ${fmtD(m.abaixo)}${d.tensao ? ' · linha média ' + d.tensao : ''}${d.abaulamento ? ' · com abaulamento' : ''}</span></div></div>
      <p class="small" style="margin-top:8px">Em todos os exercícios: solte o ar no esforço e mantenha o transverso ativo. Se a barriga abaular, reduza a carga ou volte uma variação. Ao mudar de etapa, ajuste na anamnese e gere uma nova ficha.</p></div>`;
  }

  function volumeHtml(pl) {
    const v = P.volumeSemanal(pl.sessoes);
    const [a, b] = pl.volumeAlvo || [0, 0];
    const max = Math.max(b * 1.6, ...Object.values(v), 1);
    const grupos = ['pe', 'co', 'om', 'bi', 'tr', 'qu', 'po', 'gl', 'pa', 'ab'];
    if (!Object.values(v).some((x) => x > 0)) return '';
    return `<div class="card"><h3>Séries por grupo muscular na semana</h3><div class="vol">${grupos.map((g) => `<div class="vol-linha"><span>${P.MUSCULOS[g]}</span><div class="vol-trilha" aria-hidden="true"><span class="vol-alvo" style="left:${a / max * 100}%;width:${(b - a) / max * 100}%"></span><span class="vol-barra" style="width:${Math.min(100, v[g] / max * 100)}%"></span></div><span class="num">${String(Math.round(v[g] * 2) / 2).replace('.', ',')}</span></div>`).join('')}</div>
      <div class="vol-legenda" style="margin-top:8px"><span><i style="background:var(--azul)"></i>Séries diretas + metade das indiretas</span><span><i style="background:color-mix(in srgb, var(--verde) 35%, transparent);border:1px solid var(--verde)"></i>Faixa alvo: ${a}–${b} séries</span></div></div>`;
  }

  function exHtml(it, s, si, bi, ii, b) {
    const key = `${si}.${bi}.${ii}`;
    const aberto = S.abertos[key];
    const presc = `${it.series} × ${esc(it.reps)}`;
    const meta = [];
    if (it.esforco) meta.push(`<span class="chip">${esc(it.esforco)}</span>`);
    if (it.pausa && b.tipo !== 'circuito') meta.push(`<span class="chip">Pausa ${fmtPausa(it.pausa)}</span>`);
    if (it.kg) meta.push(`<span class="chip">≈${it.pct}% 1RM · ${String(it.kg).replace('.', ',')} kg</span>`);
    if (it.cuidado) meta.push(`<span class="chip aviso">${esc(it.cuidado)}</span>`);
    const vid = linkVideo(it.id, it.nome);
    const video = vid.url;
    const ult = S.ficha && S.ficha.registros && S.ficha.registros.length ? ultimoRegistroDe(S.ficha.registros, it) : null;
    if (ult) { const sg = P.sugestaoCarga(it, ult); meta.push(`<span class="chip prox">Última (${fmtData(ult.data).slice(0, 5)}): ${esc(ult.kg || '–')} kg × ${esc(ult.reps)}${sg ? ' → ' + esc(sg.texto) : ''}</span>`); }
    let subs = '';
    if (S.subsAberto === key) {
      const ids = P.substitutos(it.id, ctxFicha(), 6);
      subs = `<div class="ex-subs">${ids.length ? ids.map((id) => `<button type="button" data-act="trocar" data-k="${key}" data-novo="${id}">${esc(P.nomeExercicio(P.EXI[id], ctxFicha()))}</button>`).join('') : '<span class="muted small">Sem outra opção segura com o material disponível.</span>'}</div>`;
    }
    const edit = S.edit ? `<div class="ex-edit"><label class="small">Séries<input type="number" min="1" max="8" value="${it.series}" data-edit="${key}" data-campo="series"></label><label class="small">Repetições<input type="text" value="${esc(it.reps)}" data-edit="${key}" data-campo="reps"></label><label class="small">Esforço<input type="text" value="${esc(it.esforco)}" data-edit="${key}" data-campo="esforco"></label><label class="small">Pausa (s)<input type="number" min="0" max="600" step="15" value="${it.pausa}" data-edit="${key}" data-campo="pausa"></label></div>` : '';
    return `<div class="ex" style="--bc:${corBloco(b, s)}"><div class="ex-top"><span class="ex-n">${ii + 1}</span><span class="ex-nome">${esc(it.nome)}</span></div>
      <div class="ex-meta"><span class="ex-presc num">${presc}</span>${meta.join('')}</div>
      ${aberto ? `<p class="ex-dica">${esc(it.dica)}</p>` : ''}
      <div class="ex-acoes"><button type="button" data-act="dica" data-k="${key}" aria-expanded="${!!aberto}">${aberto ? 'Ocultar dica' : 'Como fazer'}</button><a href="${esc(video)}" target="_blank" rel="noopener">${vid.meu ? 'Meu vídeo' : 'Vídeo'}</a>${it.id && P.EXI[it.id] ? `<button type="button" data-act="subs" data-k="${key}" aria-expanded="${S.subsAberto === key}">Trocar</button>` : ''}${S.edit ? `<button type="button" data-act="remover" data-k="${key}" style="color:var(--crit)">Remover</button>` : ''}</div>
      ${subs}${edit}</div>`;
  }

  function sessaoHtml(s, si) {
    const blocos = (s.blocos || []).map((b, bi) => `<div class="bloco" style="--bc:${corBloco(b, s)}"><div class="bloco-tit">${esc(b.titulo)}${b.aPartirSemana > 1 ? ` <small>· a partir da semana ${b.aPartirSemana}</small>` : ''}</div>${b.itens.map((it, ii) => exHtml(it, s, si, bi, ii, b)).join('')}</div>`).join('');
    const c = s.cardio;
    const cardio = c ? `<div class="cardio ${c.tipo === 'hiit' ? 'hiit' : ''}"><b>${c.tipo === 'hiit' ? 'Intervalado' : 'Aeróbio'} no fim: ${esc(c.nome)} · ${esc(c.min)}</b><span>${esc(c.intensidade)}</span>${c.aPartirSemana > 1 ? `<span class="apartir">A partir da semana ${c.aPartirSemana}; antes, faça 10–15 min moderado.</span>` : ''}</div>` : '';
    return `<article class="card sessao" style="--c:${s.cor};--ct:${textoSobre(s.cor)}"><div class="sessao-cab"><span class="letra">${esc(s.letra)}</span><h3>${esc(s.titulo.replace(/^Treino [A-Z] — /, ''))}</h3><span class="min num">≈ ${s.minutos || '—'} min</span></div>
      <div class="sessao-corpo">
        ${s.repeticao || s.notaFases ? `<p class="sessao-nota small">${esc([s.repeticao, s.notaFases].filter(Boolean).join(' '))}</p>` : ''}
        ${s.aquecimento ? `<div class="bloco" style="--bc:var(--amarelo)"><div class="bloco-tit">Aquecimento <small>· 8 min</small></div><ul class="lista-simples">${s.aquecimento.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
        ${blocos}${cardio}
        ${s.voltaCalma ? `<div class="bloco" style="--bc:var(--grafite)"><div class="bloco-tit">Volta à calma <small>· 5 min</small></div><ul class="lista-simples">${s.voltaCalma.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      </div></article>`;
  }

  function extrasHtml(F) {
    const ex = F.plano.extras || {};
    const on = F.extrasOn || {};
    const sec = (k, titulo, corpo) => `<label class="toggle" for="tg_${k}"><span><b>${titulo}</b></span><input type="checkbox" id="tg_${k}" data-toggle="${k}" ${on[k] ? 'checked' : ''}></label>${on[k] ? `<div class="extra">${corpo}</div>` : ''}`;
    return `<div class="card"><h3>Orientações extras</h3><p class="muted small">Ligue ou desligue o que entra no PDF, nas imagens e no texto.</p>
      ${sec('habitos', 'Hábitos gerais', `<ul>${(ex.habitos || []).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`)}
      ${sec('alerta', 'Sinais de alerta', `<ul>${(ex.alerta || []).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`)}
      ${ex.reavaliacao ? sec('reav', 'Reavaliação programada', `<p>Data sugerida: <b>${fmtData(ex.reavaliacao.data)}</b></p><ul>${ex.reavaliacao.testes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`) : ''}
    </div>`;
  }

  function iaHtml(F) {
    if (!F.ia) return '';
    const ia = F.ia;
    if (ia.carregando) return `<div class="card ia"><h3>${ICON.ia} Revisão por IA</h3><p><span class="carregando"></span> Analisando a anamnese e a ficha… isso pode levar até um minuto.</p></div>`;
    if (ia.erro) return `<div class="card ia"><h3>Revisão por IA</h3><p>${esc(ia.erro)}</p></div>`;
    const ajustes = (ia.ajustes || []).map((a, i) => `<div class="ajuste"><span><b>Treino ${esc(a.letra)}:</b> ${esc(a.atualNome)} → <b>${esc(a.novoNome)}</b></span><span class="muted small">${esc(a.motivo)}</span></div>`).join('');
    return `<div class="card ia"><h3>Revisão por IA</h3><p>${esc(ia.parecer)}</p>
      ${(ia.pontos || []).length ? `<div style="margin-top:8px"><b class="small">Pontos de atenção</b><ul class="porque">${ia.pontos.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}
      ${ajustes ? `<div style="margin-top:8px"><b class="small">Trocas sugeridas (só entre opções que a triagem libera)</b>${ajustes}<div class="btns" style="margin-top:6px">${ia.aplicados ? '<span class="pill ok">Trocas aplicadas</span>' : '<button class="btn sm verde" data-act="ia-aplicar">Aplicar trocas</button>'}</div></div>` : '<p class="muted small" style="margin-top:6px">Nenhuma troca sugerida.</p>'}
      ${ia.mensagem ? `<div style="margin-top:8px"><b class="small">Mensagem para o aluno</b><p class="small">${esc(ia.mensagem)}</p><button class="btn sm" data-act="copiar-msg">Copiar mensagem</button></div>` : ''}
      <p class="muted small" style="margin-top:8px">A IA revisa e explica; ela não altera bloqueios nem limites da triagem. Confira tudo antes de entregar ao aluno.</p></div>`;
  }

  // ---------------- Biblioteca ----------------
  function vBiblioteca() {
    const refs = REFS.map(([g, itens]) => `<div class="card ref-grupo"><h3>${esc(g)}</h3>${itens.map(([nv, t, u]) => `<div class="ref-item"><span class="nv" style="color:${nv === 'A' ? 'var(--verde)' : nv === 'B' ? 'var(--azul)' : 'var(--amarelo-ink)'}">${nv}</span><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></div>`).join('')}</div>`).join('');
    const padroes = Array.from(new Set(P.EX.map((e) => e.p)));
    const loc = S.filtroLocal;
    const eqSet = new Set(P.LOCAIS[loc].base.concat(loc === 'casa' || loc === 'ar_livre' ? P.LOCAIS[loc].opcoes : []));
    const lista = P.EX.filter((e) => (!S.filtroPadrao || e.p === S.filtroPadrao) && P.temEq(e, eqSet));
    return `<section class="view">
      <div class="card" style="border-left:6px solid var(--brand)"><h2>Base científica completa</h2><p style="margin:6px 0 10px">Documento com 19 seções e mais de 120 referências fichadas: livros, diretrizes, meta-análises, protocolos de testes e as regras que este app aplica.</p><a class="btn prim" href="${DOC_URL}" target="_blank" rel="noopener">Abrir o documento</a></div>
      <div class="view-head"><div><h2>Referências principais</h2><p>A = diretriz ou meta-análise · B = ensaio clínico · C = livro ou consenso de especialistas</p></div></div>
      ${refs}
      <div class="view-head"><div><h2>Exercícios</h2><p>${lista.length} exercícios com dica de execução e vídeo.</p></div></div>
      <div class="card"><div class="filtros" role="group" aria-label="Local">${Object.entries(P.LOCAIS).map(([k, l]) => `<button type="button" data-act="filtro-local" data-v="${k}" aria-pressed="${loc === k}">${esc(l.nome)}</button>`).join('')}</div>
      <div class="filtros" role="group" aria-label="Padrão de movimento" style="margin-top:8px"><button type="button" data-act="filtro-padrao" data-v="" aria-pressed="${!S.filtroPadrao}">Todos</button>${padroes.map((p) => `<button type="button" data-act="filtro-padrao" data-v="${p}" aria-pressed="${S.filtroPadrao === p}">${esc(P.PADROES[p] || p)}</button>`).join('')}</div>
      <div style="margin-top:10px">${lista.map((e) => `<div class="ex-lib"><b>${esc(e.n)}</b><span class="muted small">${esc(P.PADROES[e.p] || e.p)} · nível ${e.lv}${e.eq ? ' · ' + esc(e.eq.split('|').map((x) => x.split('+').map((y) => P.EQ_NOMES[y] || y).join(' + ')).join(' ou ')) : ' · peso do corpo'}</span><span class="small">${esc(e.d)}</span><span class="btns" style="gap:6px"><a class="small" href="${esc(linkVideo(e.id, e.n).url)}" target="_blank" rel="noopener">${videosProprios()[e.id] ? 'Meu vídeo' : 'Ver vídeos'}</a><button type="button" class="btn ghost sm" data-act="meu-video" data-id="${esc(e.id)}">${videosProprios()[e.id] ? 'Trocar meu vídeo' : 'Adicionar meu vídeo'}</button></span></div>`).join('')}</div></div>
    </section>`;
  }

  // ---------------- Edição da ficha ----------------
  function itemPorChave(k) { const [si, bi, ii] = k.split('.').map(Number); const s = S.ficha.plano.sessoes[si]; const b = s && s.blocos[bi]; return { s, b, it: b && b.itens[ii], si, bi, ii }; }
  function trocar(k, novoId) {
    const { s, b, it, ii } = itemPorChave(k); if (!it) return;
    const e = P.EXI[novoId]; if (!e) return;
    const novo = P.montarItem(e, it.papel, ctxFicha(), 1, s.zona);
    novo.series = it.series;
    if (b.tipo === 'circuito') { novo.reps = it.reps; novo.pausa = it.pausa; novo.esforco = it.esforco; }
    b.itens[ii] = novo;
    S.subsAberto = null;
    render();
    if (!S.edit) autoSalvarFicha();
  }

  // ---------------- Revisão por IA ----------------
  async function revisarIA() {
    const F = S.ficha; if (!F || !S.sample) return;
    const ctx = ctxFicha();
    const a = F.anamnese;
    const pl = F.plano;
    const padroes = [];
    pl.sessoes.forEach((s) => (s.blocos || []).forEach((b) => b.itens.forEach((it) => { if (it.id) padroes.push(it.p); })));
    const perm = P.permitidosPorPadrao(ctx, padroes);
    const permTxt = Object.entries(perm).map(([p, ids]) => `${p}: ${ids.map((id) => id + ' (' + P.EXI[id].n + ')').join('; ')}`).join('\n');
    const fichaTxt = pl.sessoes.map((s, si) => `Sessão ${si} — ${s.titulo}\n` + (s.blocos || []).map((b) => `  [${b.titulo}]\n` + b.itens.map((it) => `   - ${it.id} | ${it.nome} | padrão ${it.p} | ${it.series} × ${it.reps} | ${it.esforco} | pausa ${it.pausa}s`).join('\n')).join('\n') + (s.cardio ? `\n  Aeróbio: ${s.cardio.nome} ${s.cardio.min} (${s.cardio.intensidade})` : '')).join('\n');
    const dados = {
      idade: ctx.idade, sexo: ctx.sexo, imc: pl.imc, perfis: pl.perfis, objetivo: pl.objetivoNome, nivel: pl.nivelNome, dias: pl.dias, duracao_min: pl.duracao, semanas: pl.semanas, local: pl.localNome,
      equipamentos: Array.from(ctx.eq), dores: ctx.dores, condicoes: a.condicoes, medicacoes: a.medicacoes || '', gestacao: ctx.gest || null, pos_parto: ctx.pos || null,
      testes: a.testes || {}, sono_h: a.sono || '', estresse: a.estresse || '', gosta: a.gosta || '', evitar: a.evitar || '', profissao: a.profissao || '', observacoes: a.obsSaude || '', cirurgias_e_diagnosticos: a.cirurgias || '',
      alertas_da_triagem: pl.alertas.map((x) => x.nivel + ': ' + x.texto)
    };
    const prompt = `Você é um profissional de Educação Física revisando uma ficha de treino gerada por regras baseadas em diretrizes (ACSM 2026, OMS 2020, ACOG 2020, diretriz canadense pós-parto 2025, ICFSR 2021, Diretriz Brasileira de Hipertensão 2025).

Regras que você deve respeitar:
- Não remova restrições nem aumente a intensidade além do que a triagem definiu.
- Só sugira trocar um exercício por outro do MESMO padrão de movimento, usando apenas IDs da lista de permitidos.
- No máximo 4 trocas, e só quando houver motivo claro (preferência do aluno, dor, rotina, variedade, segurança). Se a ficha estiver adequada, devolva "ajustes": [].
- Escreva em português do Brasil, frases curtas e diretas.

Dados do aluno (anônimos):
${JSON.stringify(dados)}

Ficha atual:
${fichaTxt}

Exercícios permitidos por padrão (id e nome):
${permTxt}

Responda somente com um objeto JSON neste formato:
{"parecer":"3 a 5 frases avaliando a ficha para este aluno","pontos_atencao":["até 4 itens curtos"],"ajustes":[{"sessao":0,"atual":"id_atual","novo":"id_novo","motivo":"frase curta"}],"mensagem_aluno":"mensagem de 3 a 5 frases, motivadora e clara, para enviar ao aluno pelo WhatsApp"}`;
    F.ia = { carregando: true };
    render();
    try {
      const r = await S.sample.json(prompt, { modelTier: 'default' });
      const ajustes = [];
      (Array.isArray(r && r.ajustes) ? r.ajustes : []).slice(0, 4).forEach((aj) => {
        const si = Number(aj.sessao); const s = pl.sessoes[si]; if (!s) return;
        let pos = null;
        (s.blocos || []).forEach((b, bi) => b.itens.forEach((it, ii) => { if (it.id === aj.atual && !pos) pos = { bi, ii, p: it.p }; }));
        if (!pos) return;
        if (!(perm[pos.p] || []).includes(aj.novo) || aj.novo === aj.atual) return;
        ajustes.push({ chave: `${si}.${pos.bi}.${pos.ii}`, letra: s.letra, atual: aj.atual, novo: aj.novo, atualNome: P.EXI[aj.atual] ? P.EXI[aj.atual].n : aj.atual, novoNome: P.EXI[aj.novo].n, motivo: String(aj.motivo || '').slice(0, 200) });
      });
      F.ia = { parecer: String((r && r.parecer) || '').slice(0, 1200), pontos: (Array.isArray(r && r.pontos_atencao) ? r.pontos_atencao : []).slice(0, 4).map((x) => String(x).slice(0, 240)), ajustes, mensagem: String((r && r.mensagem_aluno) || '').slice(0, 900), aplicados: false };
    } catch (e) {
      const msg = { not_granted: 'A revisão por IA não foi autorizada nesta visualização.', rate_limited: 'Muitas solicitações agora. Tente de novo em alguns minutos.', invalid_json: 'A resposta veio em formato inesperado. Toque em Revisar com IA de novo.', sampling_disabled: 'A IA não está disponível para esta conta.' }[e && e.code] || 'Não foi possível revisar agora. Tente de novo.';
      F.ia = { erro: msg };
      if (e && (e.code === 'not_granted' || e.code === 'sampling_disabled')) S.sample = null;
    }
    render();
  }
  function aplicarIA() {
    const ia = S.ficha && S.ficha.ia; if (!ia || !ia.ajustes) return;
    ia.ajustes.forEach((aj) => { const { it } = itemPorChave(aj.chave); if (it && it.id === aj.atual) trocarSilencioso(aj.chave, aj.novo); });
    ia.aplicados = true; render(); toast('Trocas aplicadas. Salve a ficha para guardar.');
  }
  function trocarSilencioso(k, novoId) {
    const { s, b, it, ii } = itemPorChave(k); if (!it) return;
    const novo = P.montarItem(P.EXI[novoId], it.papel, ctxFicha(), 1, s.zona); novo.series = it.series;
    if (b.tipo === 'circuito') { novo.reps = it.reps; novo.pausa = it.pausa; novo.esforco = it.esforco; }
    b.itens[ii] = novo;
  }

  // ---------------- Salvar ficha ----------------
  async function salvarFicha(silencioso) {
    const F = S.ficha; if (!F) return;
    if (F.exemplo && !F.alunoId) {
      S.form = clone(F.anamnese); S.formAlunoId = null;
      toast('Exemplos não são salvos. Ajuste a anamnese com os dados reais e salve.');
      ir('anamnese'); return;
    }
    let alunoId = F.alunoId;
    if (!alunoId || !S.alunos[alunoId]) {
      S.form = clone(F.anamnese); S.formAlunoId = null;
      const al = await salvarAlunoDoForm(true);
      if (!al) { ir('anamnese'); return; }
      alunoId = al.id;
    }
    F.alunoId = alunoId;
    F.id = F.id || uid('f_');
    const doc = fichaDoc(F);
    try {
      await Store.salvarFicha(alunoId, doc);
      cacheFicha(alunoId, doc);
      const al = S.alunos[alunoId];
      if (al) await marcarAtual(al, doc);
      toast(silencioso ? 'Ficha gerada e salva para ' + (al ? al.nome : 'o aluno') + '. Ela aparece na aba Hoje.' : 'Ficha salva para ' + (al ? al.nome : 'o aluno') + '.');
      render();
    } catch (e) { console.warn(e); toast(e && e.code === 'quota_exceeded' ? 'Espaço de dados cheio: exclua fichas antigas.' : 'Não foi possível salvar a ficha agora.'); }
  }

  // ---------------- Texto para WhatsApp ----------------
  function linhaItem(it, i, b) { return `${i + 1}. ${it.nome} — ${it.series} × ${it.reps}${it.esforco ? ' · ' + it.esforco : ''}${it.pausa && b.tipo !== 'circuito' ? ' · pausa ' + fmtPausa(it.pausa) : ''}${it.kg ? ' · ≈' + String(it.kg).replace('.', ',') + ' kg' : ''}${it.cuidado ? ' · ⚠️ ' + it.cuidado : ''}`; }
  function textoSessao(s) {
    const l = [`*${s.titulo}* (≈${s.minutos} min)`];
    if (s.repeticao) l.push(`_${s.repeticao}_`);
    if (s.aquecimento) l.push(`_Aquecimento (8 min):_ ${s.aquecimento.slice(0, 4).join('; ')}`);
    (s.blocos || []).forEach((b) => { l.push(`_${b.titulo}_`); b.itens.forEach((it, i) => { const v = linkVideo(it.id, it.nome); l.push(linhaItem(it, i, b) + (v.meu ? `\n   Vídeo: ${v.url}` : '')); }); });
    if (s.cardio) l.push(`_${s.cardio.tipo === 'hiit' ? 'Intervalado' : 'Aeróbio'}:_ ${s.cardio.nome} · ${s.cardio.min} · ${s.cardio.intensidade}`);
    if (s.voltaCalma) l.push(`_Volta à calma (5 min):_ ${s.voltaCalma.join('; ')}`);
    return l.join('\n');
  }
  function textoFicha(F, qual) {
    const pl = F.plano;
    const cab = [`*PORTELA TREINO PERSONALIZADO*`, `*Aluno(a):* ${pl.aluno}`, `*Objetivo:* ${pl.objetivoNome} · *Nível:* ${pl.nivelNome}`, `*Ciclo:* ${pl.semanas} semanas a partir de ${fmtData(pl.inicio)} · ${resumoDias(pl)}`];
    if (pl.pendente) cab.push('*Atenção: iniciar somente após liberação médica.*');
    if ((pl.seguranca || []).length) cab.push(`*Dores:* ${pl.seguranca.map((r) => r.nome.toLowerCase() + ' ' + r.int + '/10').join(', ')}. Exercícios adaptados: pare se a dor passar de 3/10 e me avise.`);
    const partes = [cab.join('\n')];
    if (qual === 'todas') {
      partes.push('*Semana:* ' + pl.semana.map((d) => d.dia + ' ' + ([d.treino ? d.treino.rotulo : '', d.corrida ? (d.corrida.rotulo === 'Ae' ? 'aeróbio' : 'corrida ' + d.corrida.rotulo) : ''].filter(Boolean).join('+') || '–')).join(' · '));
      if (pl.corrida) partes.push(textoCorrida(pl.corrida, pl, 'primeira'));
      if (pl.rotacao) partes.push('_' + rotacaoTxt(pl) + '_');
      if (pl.fasesForca) partes.push('*Fases da musculação:* ' + pl.fasesForca.map((f) => `${f.nome} (S${f.de}${f.ate > f.de ? '–' + f.ate : ''}${f.nome !== 'Deload' ? ': ' + f.repsP + ' rep., RIR ' + f.rir : ''})`).join(' → '));
      pl.sessoes.forEach((s) => partes.push(textoSessao(s)));
      if (pl.mobilidade) partes.push(`*${pl.mobilidade.titulo}* (${pl.mobilidade.duracao})\n_${pl.mobilidade.nota}_\n` + pl.mobilidade.itens.map((x) => `• ${x.nome}: ${x.dose}`).join('\n'));
      (pl.condicionamento || []).forEach((c) => partes.push(`*${c.titulo}*\n${c.nome} · ${c.min}\n${c.intensidade}`));
      if (pl.aerobio && pl.aerobio.complementoTxt) partes.push('_Aeróbio extra:_ ' + pl.aerobio.complementoTxt);
      if (pl.diastase) { const e = pl.diastase.etapas[pl.diastase.etapa - 1]; partes.push(`*Diástase: etapa ${e.n} (${e.nome})*\n${e.objetivo}\n_Para avançar:_ ${e.criterio}\nSolte o ar no esforço; se a barriga abaular, reduza a carga.`); }
      if (pl.progressao.length) partes.push('*Progressão:* ' + pl.progressao.map((w) => `S${w.semana} ${w.fase}`).join(' · '));
    } else if (qual === 'corrida') partes.push(textoCorrida(pl.corrida, pl));
    else if (String(qual).startsWith('corrida-')) partes.push(textoCorrida(pl.corrida, pl, +String(qual).slice(8)));
    else partes.push(textoSessao(pl.sessoes[+qual]));
    const ex = pl.extras || {}; const on = F.extrasOn || {};
    if (on.habitos && ex.habitos) partes.push('*Hábitos*\n' + ex.habitos.map((h) => '• ' + h).join('\n'));
    if (on.alerta && ex.alerta) partes.push('*Sinais de alerta*\n' + ex.alerta.map((h) => '• ' + h).join('\n'));
    if (on.reav && ex.reavaliacao) partes.push(`*Reavaliação:* ${fmtData(ex.reavaliacao.data)}`);
    if (pl.sessoes.length) partes.push('_RIR = repetições que ainda daria para fazer ao terminar a série._');
    if (pl.corrida && pl.corrida.modo === 'completo') partes.push('_E = fácil · M = maratona · T = limiar · I = intervalado · R = repetição._');
    return partes.join('\n\n');
  }
  function textoSemanaCorrida(w) {
    const l = [`*Semana ${w.semana} · ${w.faseNome}*${totalSemana(w) ? ' (' + totalSemana(w) + ')' : ''}`];
    if (w.nota) l.push(`_${w.nota}_`);
    (w.treinos || []).forEach((t) => { l.push(`• *${t.dia} · ${t.titulo}*${totalTreino(t) ? ' (' + totalTreino(t) + ')' : ''}`); t.partes.forEach((x) => l.push(`   ${x}`)); });
    return l.join('\n');
  }
  function textoCorrida(c, pl, so) {
    const l = [`*${c.modo === 'pausado' ? 'Corrida pausada' : c.modo === 'leve' ? 'Corrida em ritmo leve' : 'Corrida'}* (${c.dias}× por semana${c.vdot ? ' · VDOT ' + String(c.vdot).replace('.', ',') : ''})`];
    if (c.modo !== 'completo') l.push(`_${c.motivo}_`);
    if (c.ritmos.length) l.push('*Ritmos:* ' + c.ritmos.map((r) => `${r.k} ${r.ritmo}`).join(' · '));
    if (so == null) l.push('*Fases:* ' + c.fases.map((f) => `${f.nome} (S${f.de}${f.ate > f.de ? '–' + f.ate : ''})`).join(' → '));
    const ws = so == null ? c.semanas : so === 'primeira' ? c.semanas.slice(0, 1) : [c.semanas[so]];
    ws.forEach((w) => l.push('\n' + textoSemanaCorrida(w)));
    if (so === 'primeira' && c.semanas.length > 1) l.push('\n_As outras semanas estão no PDF e em "Corrida · semana" nesta tela._');
    return l.join('\n');
  }
  function telWhats(t) { let d = String(t || '').replace(/\D/g, ''); if (!d) return ''; if (d.length <= 11) d = '55' + d; return d; }
  function abrirTexto() {
    const F = S.ficha;
    const ops = [['todas', 'Ficha completa'], ...F.plano.sessoes.map((s, i) => [String(i), s.titulo]), ...(F.plano.corrida ? [['corrida', 'Corrida: todas as semanas'], ...F.plano.corrida.semanas.map((w, i) => ['corrida-' + i, `Corrida · semana ${w.semana}`])] : [])];
    const tel = telWhats(F.anamnese.telefone);
    const montar = (qual) => textoFicha(F, qual);
    abrirModal(`<div class="modal-cab"><h2>Texto para WhatsApp</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      <div class="campo"><label for="txt-qual">O que enviar</label><select id="txt-qual">${ops.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></div>
      <div class="campo"><label for="txt-area">Texto (pode editar antes de copiar)</label><textarea id="txt-area" style="min-height:260px">${esc(montar('todas'))}</textarea></div>
      <div class="btns"><button class="btn prim" id="txt-copiar">Copiar texto</button><a class="btn verde" id="txt-wa" href="#" target="_blank" rel="noopener">${ICON.zap} Abrir no WhatsApp</a></div>
      <p class="muted small">${tel ? 'O botão abre a conversa com ' + esc(F.anamnese.telefone) + '.' : 'Sem telefone na anamnese: o WhatsApp vai pedir o contato.'} Textos longos podem ser cortados pelo link; nesse caso, copie e cole.</p>`, (m) => {
      const area = m.querySelector('#txt-area'); const wa = m.querySelector('#txt-wa');
      const atualiza = () => { wa.href = 'https://wa.me/' + (tel || '') + '?text=' + encodeURIComponent(area.value.slice(0, 3500)); };
      m.querySelector('#txt-qual').addEventListener('change', (e) => { area.value = montar(e.target.value); atualiza(); });
      area.addEventListener('input', atualiza); atualiza();
      m.querySelector('#txt-copiar').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(area.value); toast('Texto copiado.'); }
        catch (e) { area.select(); toast('Selecionei o texto: use Copiar do seu aparelho.'); }
      });
    });
  }

  // ---------------- Imagens para WhatsApp (canvas) ----------------
  async function fontesProntas() {
    try { await Promise.all([document.fonts.load('800 60px "Bricolage Grotesque"'), document.fonts.load('700 30px "Atkinson Hyperlegible"'), document.fonts.load('400 30px "Atkinson Hyperlegible"')]); } catch (e) { /* usa fonte do sistema */ }
  }
  function quebrar(ctx, texto, largura) {
    const palavras = String(texto).split(/\s+/); const linhas = []; let atual = '';
    palavras.forEach((p) => { const t = atual ? atual + ' ' + p : p; if (ctx.measureText(t).width > largura && atual) { linhas.push(atual); atual = p; } else atual = t; });
    if (atual) linhas.push(atual); return linhas;
  }
  async function imagemSessao(s, pl) {
    await fontesProntas();
    const W = 1080, PAD = 64, LW = W - PAD * 2;
    const FD = '"Bricolage Grotesque", "Arial Narrow", sans-serif', FB = '"Atkinson Hyperlegible", Arial, sans-serif';
    const c = document.createElement('canvas'); const g = c.getContext('2d');
    const ops = [];
    let y = 0;
    const addTexto = (txt, font, cor, lh, larg, x) => { g.font = font; quebrar(g, txt, larg || LW).forEach((ln) => { ops.push({ t: 'txt', txt: ln, font, cor, x: x || PAD, y: y + lh * 0.78 }); y += lh; }); };
    // Cabeçalho
    ops.push({ t: 'cab' }); y = 300;
    if (s.aquecimento) { ops.push({ t: 'tag', txt: 'AQUECIMENTO · 8 MIN', cor: '#B87F00', y }); y += 52; addTexto(s.aquecimento.slice(0, 4).join(' · '), `400 30px ${FB}`, '#3A4460', 42); y += 20; }
    (s.blocos || []).forEach((b) => {
      const cor = { potencia: '#7A4DD8', core: '#14935F', equilibrio: '#7A4DD8', assoalho: '#C2477E', diastase: '#C2477E', isometria: '#1B5FD1' }[b.tipo] || s.cor;
      ops.push({ t: 'tag', txt: b.titulo.toUpperCase().slice(0, 60), cor, y }); y += 56;
      b.itens.forEach((it, i) => {
        const y0 = y;
        g.font = `700 34px ${FB}`;
        const nomeL = quebrar(g, it.nome, LW - 130);
        g.font = `800 30px ${FD}`;
        const prescTxt = it.presc || `${it.series} × ${it.reps}`;
        const pw = Math.min(LW - 130, g.measureText(prescTxt).width + 32);
        const metaTxt = [it.esforco, b.tipo !== 'circuito' && it.pausa ? 'pausa ' + fmtPausa(it.pausa) : '', it.kg ? '≈' + String(it.kg).replace('.', ',') + ' kg' : ''].filter(Boolean).join(' · ');
        g.font = `400 26px ${FB}`;
        const metaNaLinha = g.measureText(metaTxt).width < (LW - 130 - pw - 20);
        const metaL = metaNaLinha ? [] : quebrar(g, metaTxt, LW - 130);
        g.font = `700 25px ${FB}`;
        const cuidL = it.cuidado ? quebrar(g, 'Cuidado: ' + it.cuidado, LW - 130) : [];
        const h = 40 + nomeL.length * 42 + 58 + metaL.length * 34 + cuidL.length * 32 + (cuidL.length ? 4 : 0) + 14;
        ops.push({ t: 'ex', i: i + 1, nomeL, presc: prescTxt, pw, metaTxt, metaNaLinha, metaL, cuidL, y: y0, h, cor });
        y += h + 14;
      });
      y += 10;
    });
    if (s.cardio) { ops.push({ t: 'tag', txt: (s.cardio.tipo === 'hiit' ? 'INTERVALADO' : 'AERÓBIO') + ' NO FIM', cor: s.cardio.tipo === 'hiit' ? '#D7263D' : '#1B5FD1', y }); y += 52; addTexto(`${s.cardio.nome} · ${s.cardio.min}`, `700 32px ${FB}`, '#121A2F', 44); addTexto(s.cardio.intensidade, `400 28px ${FB}`, '#3A4460', 40); y += 16; }
    if (s.voltaCalma) { ops.push({ t: 'tag', txt: 'VOLTA À CALMA · 5 MIN', cor: '#2E3A59', y }); y += 52; addTexto(s.voltaCalma.join(' · '), `400 28px ${FB}`, '#3A4460', 40); }
    y += 40;
    const H = Math.max(1350, y + 150);
    c.width = W; c.height = H;
    // fundo
    g.fillStyle = '#F3F5FA'; g.fillRect(0, 0, W, H);
    // cabeçalho
    g.fillStyle = '#121A2F'; g.fillRect(0, 0, W, 260);
    const cores = ['#D7263D', '#1B5FD1', '#E0A100', '#14935F', '#C9CED9'], pesos = [3, 2.4, 1.8, 1.2, 0.6]; let x = 0; const tot = pesos.reduce((a, b) => a + b, 0);
    cores.forEach((cc, i) => { const w = W * pesos[i] / tot; g.fillStyle = cc; g.fillRect(x, 260, w + 1, 12); x += w; });
    g.fillStyle = s.cor; roundRect(g, PAD, 56, 130, 130, 28); g.fill();
    g.fillStyle = textoSobre(s.cor); g.font = `800 ${String(s.letra).length > 1 ? 70 : 92}px ${FD}`; g.textAlign = 'center'; g.fillText(s.letra, PAD + 65, String(s.letra).length > 1 ? 148 : 154); g.textAlign = 'left';
    g.font = `800 30px ${FD}`; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText('PORTELA · TREINO PERSONALIZADO', PAD + 160, 84);
    g.font = `800 50px ${FD}`; g.fillStyle = '#fff';
    const tl = quebrar(g, s.titulo.replace(/^Treino [A-Z] — /, ''), LW - 160); tl.slice(0, 2).forEach((ln, i) => g.fillText(ln, PAD + 160, 142 + i * 54));
    g.font = `400 28px ${FB}`; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(`${pl.aluno} · ${s.minutos ? '≈' + s.minutos + ' min' : s.sub || ''} · ${pl.objetivoNome}`.slice(0, 70), PAD + 160, tl.length > 1 ? 246 : 196);
    // conteúdo
    ops.forEach((o) => {
      if (o.t === 'txt') { g.font = o.font; g.fillStyle = o.cor; g.fillText(o.txt, o.x, o.y); }
      else if (o.t === 'tag') { g.fillStyle = o.cor; roundRect(g, PAD, o.y, 14, 34, 4); g.fill(); g.font = `800 28px ${FD}`; g.fillText(o.txt, PAD + 28, o.y + 27); }
      else if (o.t === 'ex') {
        g.fillStyle = '#FFFFFF'; roundRect(g, PAD, o.y, LW, o.h, 22); g.fill();
        g.fillStyle = o.cor; roundRect(g, PAD, o.y, 12, o.h, 6); g.fill();
        g.fillStyle = '#EEF1F8'; roundRect(g, PAD + 32, o.y + 24, 48, 48, 12); g.fill();
        g.fillStyle = '#121A2F'; g.font = `700 28px ${FB}`; g.textAlign = 'center'; g.fillText(String(o.i), PAD + 56, o.y + 58); g.textAlign = 'left';
        g.font = `700 34px ${FB}`; o.nomeL.forEach((ln, k) => g.fillText(ln, PAD + 100, o.y + 58 + k * 42));
        const py = o.y + 40 + o.nomeL.length * 42 + 6;
        g.fillStyle = '#121A2F'; roundRect(g, PAD + 100, py, o.pw, 46, 10); g.fill();
        g.fillStyle = '#FFFFFF'; g.font = `800 30px ${FD}`; g.fillText(o.presc, PAD + 116, py + 33);
        g.font = `400 26px ${FB}`; g.fillStyle = '#56607C';
        if (o.metaNaLinha) g.fillText(o.metaTxt, PAD + 100 + o.pw + 18, py + 32);
        else o.metaL.forEach((ln, k) => g.fillText(ln, PAD + 100, py + 46 + 30 + k * 34));
        if (o.cuidL && o.cuidL.length) { g.font = `700 25px ${FB}`; g.fillStyle = '#A04A00'; o.cuidL.forEach((ln, k) => g.fillText(ln, PAD + 100, py + 46 + 30 + o.metaL.length * 34 + k * 32)); }
      }
    });
    // rodapé
    g.fillStyle = '#121A2F'; g.fillRect(0, H - 110, W, 110);
    g.font = `700 26px ${FB}`; g.fillStyle = '#fff'; g.fillText(s.rodape || 'RIR = repetições que ainda daria para fazer ao terminar a série', PAD, H - 62);
    g.font = `400 24px ${FB}`; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(`Ciclo de ${pl.semanas} semanas · início ${fmtData(pl.inicio)}${pl.pendente ? ' · iniciar após liberação médica' : ''}`, PAD, H - 28);
    return await new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
  }
  function sessaoImagemCorrida(c, wi) {
    const w = c.semanas[wi];
    const blocos = [];
    blocos.push({ tipo: 'corrida', titulo: `Semana ${w.semana} · ${w.faseNome}${totalSemana(w) ? ' · ' + totalSemana(w) : ''}`, itens: (w.treinos || []).map((t) => ({ nome: `${t.dia} · ${t.titulo}`, presc: totalTreino(t) || t.titulo, esforco: t.partes.join(' · ') })) });
    if (c.ritmos.length) blocos.push({ tipo: 'corrida', titulo: 'Ritmos' + (c.vdot ? ' · VDOT ' + String(c.vdot).replace('.', ',') : ''), itens: c.ritmos.map((r) => ({ nome: `${r.k} · ${r.nome}`, presc: r.ritmo.replace(/ \(.*\)$/, ''), esforco: '' })) });
    return { letra: String(w.semana), arquivo: `Corrida_semana_${w.semana}`, cor: c.modo === 'pausado' ? '#5B6683' : '#0E9AA7', titulo: `${c.modo === 'pausado' ? 'Aeróbio' : 'Corrida'} · semana ${w.semana}`, sub: `${c.dias}× por semana`, blocos,
      rodape: c.modo === 'completo' ? 'E fácil · M maratona · T limiar · I intervalado · R repetição' : 'Ritmo fácil: dá para conversar durante a corrida' };
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  async function abrirImagens() {
    const F = S.ficha; const pl = F.plano;
    abrirModal(`<div class="modal-cab"><h2>Imagens para WhatsApp</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div><p class="muted small">Uma imagem por treino, no formato do celular.${S.downloads ? '' : ' Para salvar, pressione e segure a imagem.'}</p><div id="imgs" style="display:grid;gap:14px"><p><span class="carregando"></span> Desenhando…</p></div>`);
    const box = $('#imgs');
    const blobs = [];
    for (const s of pl.sessoes) { try { blobs.push([s, await imagemSessao(s, pl)]); } catch (e) { console.warn(e); } }
    if (pl.corrida) for (let wi = 0; wi < pl.corrida.semanas.length; wi++) { const sc = sessaoImagemCorrida(pl.corrida, wi); try { blobs.push([sc, await imagemSessao(sc, pl)]); } catch (e) { console.warn(e); } }
    if (!box) return;
    box.innerHTML = blobs.map(([s, b], i) => `<div><img class="prev-img" alt="Imagem do ${esc(s.titulo)}" src="${URL.createObjectURL(b)}">${S.downloads ? `<button class="btn sm" style="margin-top:6px" data-img="${i}">Baixar ${esc(s.titulo.split(' — ')[0])}</button>` : ''}</div>`).join('') || '<p>Não foi possível desenhar as imagens neste aparelho.</p>';
    $$('[data-img]', box).forEach((btn) => btn.addEventListener('click', () => { const [s, b] = blobs[+btn.dataset.img]; salvarArquivo(`${slug(pl.aluno)}_${s.arquivo || 'Treino_' + s.letra}.png`, b); }));
  }

  // ---------------- PDF A4 (jsPDF + autoTable) ----------------
  const pdfTxt = (s) => String(s == null ? '' : s).replace(/[–—−]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/≈/g, '~').replace(/→/g, '->').replace(/…/g, '...').replace(/×/g, 'x').replace(/[^\x00-\xFF]/g, '');
  const hex2rgb = (h) => { const m = String(h).replace('#', ''); return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)]; };
  async function gerarPDF(comDicas, comVideo) {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('A biblioteca de PDF não carregou. Confira a internet e tente de novo.'); return; }
    const F = S.ficha; const pl = F.plano;
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    if (typeof doc.autoTable !== 'function') { toast('A tabela do PDF não carregou. Tente de novo.'); return; }
    const W = 210, M = 12, INK = [18, 26, 47], MUT = [86, 96, 124];
    let y = 0;
    const novaPagSe = (h) => { if (y + h > 282) { doc.addPage(); y = 14; } };
    // Cabeçalho
    doc.setFillColor(...INK); doc.rect(0, 0, W, 32, 'F');
    const cores = ['#D7263D', '#1B5FD1', '#E0A100', '#14935F', '#C9CED9'], pesos = [3, 2.4, 1.8, 1.2, 0.6]; const tot = pesos.reduce((a, b) => a + b, 0); let x = 0;
    cores.forEach((c, i) => { const w = W * pesos[i] / tot; doc.setFillColor(...hex2rgb(c)); doc.rect(x, 32, w + 0.2, 2, 'F'); x += w; });
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text('PORTELA', M, 12);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text('Treino Personalizado', M + 30, 12);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(pdfTxt(pl.aluno), M, 21);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
    doc.text(pdfTxt(`${pl.objetivoNome} | ${pl.nivelNome} | ${resumoDias(pl)}${pl.modalidade !== 'corrida' ? ' | ' + pl.localNome : ''}`), M, 27);
    const fim = (() => { const d = new Date(pl.inicio + 'T12:00:00'); d.setDate(d.getDate() + pl.semanas * 7 - 1); return d.toISOString().slice(0, 10); })();
    doc.text(pdfTxt(`Ciclo de ${pl.semanas} semanas: ${fmtData(pl.inicio)} a ${fmtData(fim)}`), W - M, 21, { align: 'right' });
    if (pl.extras && pl.extras.reavaliacao) doc.text(pdfTxt(`Reavaliação: ${fmtData(pl.extras.reavaliacao.data)}`), W - M, 27, { align: 'right' });
    y = 40;
    doc.setTextColor(...INK);
    if (pl.pendente) {
      doc.setFillColor(253, 236, 224); doc.setDrawColor(224, 112, 0); doc.roundedRect(M, y, W - 2 * M, 9, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(170, 70, 0); doc.text('INICIAR SOMENTE APÓS LIBERAÇÃO MÉDICA', W / 2, y + 6, { align: 'center' }); doc.setTextColor(...INK); y += 13;
    }
    const alertasPdf = (pl.alertas || []).filter((a) => a.nivel !== 'info');
    if (alertasPdf.length) {
      doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'plain', styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.4, textColor: INK }, body: alertasPdf.map((a) => [{ content: a.nivel === 'bloqueio' ? 'BLOQUEIO' : a.nivel === 'liberacao' ? 'LIBERAÇÃO' : 'ATENÇÃO', styles: { fontStyle: 'bold', textColor: a.nivel === 'atencao' ? [150, 100, 0] : [190, 40, 55], cellWidth: 22 } }, pdfTxt(a.texto)]) });
      y = doc.lastAutoTable.finalY + 3;
    }
    if (!pl.bloqueado && (pl.seguranca || []).length) {
      doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'grid', styles: { font: 'helvetica', fontSize: 7.8, cellPadding: 1.4, textColor: INK, lineColor: [220, 225, 236], lineWidth: 0.2 }, headStyles: { fillColor: [160, 74, 0], textColor: 255 },
        head: [['Cuidados por região', 'O que mudou na ficha']],
        body: pl.seguranca.map((r) => [pdfTxt(`${r.nome}: ${r.int}/10${r.aguda ? ', recente' : ''} (${r.sevNome})`), pdfTxt(r.orientacao + (r.totalRemovidos ? ` Fora: ${r.removidos.join(', ')}${r.totalRemovidos > r.removidos.length ? ` e mais ${r.totalRemovidos - r.removidos.length}` : ''}.` : ''))]),
        columnStyles: { 0: { cellWidth: 42, fontStyle: 'bold' } } });
      y = doc.lastAutoTable.finalY + 3;
    }
    if (pl.bloqueado) { doc.setFontSize(11); doc.text('Ficha não gerada: siga o encaminhamento acima.', M, y + 6); y += 12; }
    else {
      const par = pl.parametros;
      doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'grid', styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.6, textColor: INK, lineColor: [220, 225, 236], lineWidth: 0.2 }, headStyles: { fillColor: [238, 241, 248], textColor: MUT, fontStyle: 'bold' },
        head: [pl.modalidade === 'corrida' ? ['Corrida', 'Ritmos', 'Intensidades', 'Prova', 'Fases'] : ['Volume', 'Repetições', 'Esforço', 'Pausa', 'Aeróbio']], body: [[par.volume, par.reps, par.esforco, par.pausa, par.aerobio].map(pdfTxt)] });
      y = doc.lastAutoTable.finalY + 3;
      doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'grid', styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.6, halign: 'center', textColor: INK, lineColor: [220, 225, 236], lineWidth: 0.2 }, headStyles: { fillColor: INK, textColor: 255 },
        head: [pl.semana.map((d) => d.dia)], body: [pl.semana.map((d) => pdfTxt([d.treino ? d.treino.rotulo + ' ' + d.treino.nome : '', d.corrida ? (d.corrida.rotulo === 'Ae' ? '' : 'Corrida: ') + d.corrida.nome : ''].filter(Boolean).join(' + ') || 'Descanso ativo'))],
        didParseCell: (h) => { if (h.section === 'body') { const d = pl.semana[h.column.index]; if (d && d.treino && d.treino.rotulo.length === 1) { h.cell.styles.fillColor = hex2rgb(d.treino.cor); h.cell.styles.textColor = hex2rgb(textoSobre(d.treino.cor)); h.cell.styles.fontStyle = 'bold'; } } } });
      y = doc.lastAutoTable.finalY + 5;
      pl.sessoes.forEach((s) => {
        novaPagSe(28);
        const cor = hex2rgb(s.cor);
        doc.setFillColor(...cor); doc.roundedRect(M, y, W - 2 * M, 9, 2, 2, 'F');
        doc.setTextColor(...hex2rgb(textoSobre(s.cor))); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text(pdfTxt(s.titulo), M + 3, y + 6.2);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(pdfTxt(`~${s.minutos} min`), W - M - 3, y + 6.2, { align: 'right' });
        doc.setTextColor(...INK); y += 11;
        const body = [];
        const NC = comVideo ? 6 : 5;
        if (s.repeticao || s.notaFases) body.push([{ content: pdfTxt([s.repeticao, s.notaFases].filter(Boolean).join(' ')), colSpan: NC, styles: { fontSize: 7.5, fontStyle: 'bold', fillColor: [238, 241, 248] } }]);
        if (s.aquecimento) body.push([{ content: pdfTxt('Aquecimento (8 min): ' + s.aquecimento.join('; ')), colSpan: NC, styles: { fontSize: 7.5, textColor: [120, 85, 0], fillColor: [253, 246, 226] } }]);
        (s.blocos || []).forEach((b) => {
          body.push([{ content: pdfTxt(b.titulo + (b.aPartirSemana > 1 ? ` (a partir da semana ${b.aPartirSemana})` : '')), colSpan: NC, styles: { fontStyle: 'bold', fillColor: [238, 241, 248] } }]);
          b.itens.forEach((it, i) => {
            const lin = [String(i + 1), pdfTxt(it.nome), pdfTxt(`${it.series} x ${it.reps}`), pdfTxt(it.esforco + (it.kg ? ` | ~${it.pct}% (${String(it.kg).replace('.', ',')} kg)` : '')), b.tipo === 'circuito' ? '20 s' : pdfTxt(fmtPausa(it.pausa))];
            if (comVideo) { const v = linkVideo(it.id, it.nome); lin.push({ content: v.meu ? 'Meu vídeo' : 'Ver vídeo', url: v.url, styles: { textColor: [27, 95, 209], fontStyle: 'bold', halign: 'center' } }); }
            body.push(lin);
            if (it.cuidado) body.push(['', { content: pdfTxt('Cuidado: ' + it.cuidado), colSpan: NC - 1, styles: { fontSize: 7, textColor: [160, 74, 0], fontStyle: 'bold', cellPadding: { top: 0.4, bottom: 1.2, left: 1.6, right: 1.6 } } }]);
            if (comDicas && it.dica) body.push(['', { content: pdfTxt(it.dica), colSpan: NC - 1, styles: { fontSize: 7, textColor: MUT, fontStyle: 'italic', cellPadding: { top: 0.4, bottom: 1.4, left: 1.6, right: 1.6 } } }]);
          });
        });
        if (s.cardio) body.push([{ content: pdfTxt(`${s.cardio.tipo === 'hiit' ? 'Intervalado' : 'Aeróbio'} no fim: ${s.cardio.nome} | ${s.cardio.min} | ${s.cardio.intensidade}` + (s.cardio.aPartirSemana > 1 ? ` (a partir da semana ${s.cardio.aPartirSemana})` : '')), colSpan: NC, styles: { fontSize: 7.5, textColor: [27, 70, 160], fillColor: [232, 239, 252] } }]);
        if (s.voltaCalma) body.push([{ content: pdfTxt('Volta à calma (5 min): ' + s.voltaCalma.join('; ')), colSpan: NC, styles: { fontSize: 7.5, textColor: MUT } }]);
        doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'grid', styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.6, textColor: INK, lineColor: [220, 225, 236], lineWidth: 0.2, valign: 'middle' },
          headStyles: { fillColor: [250, 251, 253], textColor: MUT, fontStyle: 'bold', fontSize: 7.5 }, columnStyles: Object.assign({ 0: { cellWidth: 7, halign: 'center' }, 2: { cellWidth: comVideo ? 30 : 34, fontStyle: 'bold' }, 3: { cellWidth: comVideo ? 40 : 46 }, 4: { cellWidth: comVideo ? 14 : 17 } }, comVideo ? { 5: { cellWidth: 17 } } : {}),
          head: [['#', 'Exercício', 'Séries x Reps', 'Esforço', 'Pausa'].concat(comVideo ? ['Vídeo'] : [])], body, rowPageBreak: 'avoid',
          didDrawCell: (d) => { if (d.section === 'body' && d.cell.raw && d.cell.raw.url) doc.link(d.cell.x, d.cell.y, d.cell.width, d.cell.height, { url: d.cell.raw.url }); } });
        y = doc.lastAutoTable.finalY + 6;
      });
      if (pl.mobilidade) {
        novaPagSe(30);
        doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'grid', styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.6, textColor: INK, lineColor: [220, 225, 236], lineWidth: 0.2 }, headStyles: { fillColor: [91, 102, 131], textColor: 255 },
          head: [[pdfTxt(`${pl.mobilidade.titulo} (${pl.mobilidade.duracao})${(pl.semana.find((d) => d.mob) || {}).dia ? ' · ' + pl.semana.find((d) => d.mob).dia : ''}`), 'Dose']], body: pl.mobilidade.itens.map((x) => [pdfTxt(x.nome), pdfTxt(x.dose)]), rowPageBreak: 'avoid' });
        y = doc.lastAutoTable.finalY + 6;
      }
      if (pl.fasesForca) {
        novaPagSe(30);
        doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'grid', styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.5, textColor: INK, lineColor: [220, 225, 236], lineWidth: 0.2 }, headStyles: { fillColor: INK, textColor: 255 },
          head: [['Fase da musculação', 'Semanas', 'Principais', 'Acessórios', 'RIR', 'Pausa']], body: pl.fasesForca.map((f) => [pdfTxt(f.nome), `${f.de}${f.ate > f.de ? '-' + f.ate : ''}`, pdfTxt(f.repsP), pdfTxt(f.repsA), pdfTxt(f.rir), pdfTxt(f.pausa)]), rowPageBreak: 'avoid' });
        y = doc.lastAutoTable.finalY + 6;
      }
      if ((pl.condicionamento || []).length) {
        novaPagSe(20);
        doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'grid', styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.6, textColor: INK, lineColor: [220, 225, 236], lineWidth: 0.2 }, headStyles: { fillColor: [46, 58, 89], textColor: 255 },
          head: [['Dias de condicionamento', 'Modalidade', 'Duração', 'Intensidade']], body: pl.condicionamento.map((c) => [pdfTxt(c.titulo), pdfTxt(c.nome), pdfTxt(c.min), pdfTxt(c.intensidade + (c.aPartirSemana > 1 ? ` (a partir da semana ${c.aPartirSemana})` : ''))]) });
        y = doc.lastAutoTable.finalY + 4;
      }
      const aer = pl.aerobio;
      if (aer) {
        novaPagSe(16);
        doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text('Aeróbio da semana', M, y + 4);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
        const aerTxt = `Meta de ${aer.alvo} min por semana, começando em ${aer.inicial} min. ${aer.intensidade}.${aer.hiit ? ' HIIT: ' + aer.hiit.nome + ': ' + aer.hiit.desc + '.' : ''} ${aer.complementoTxt || ''}`;
        const linhasA = doc.splitTextToSize(pdfTxt(aerTxt), W - 2 * M); doc.text(linhasA, M, y + 9); y += 9 + linhasA.length * 4 + 3;
      }
      const c = pl.corrida;
      if (c) {
        const TEAL = [14, 154, 167];
        novaPagSe(20);
        doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...TEAL);
        doc.text(pdfTxt(c.modo === 'pausado' ? 'Corrida pausada' : c.modo === 'leve' ? 'Corrida em ritmo leve' : 'Corrida periodizada'), M, y + 4); doc.setTextColor(...INK);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
        const cab = [`${c.dias}x por semana`, c.kmSemana ? `${c.kmSemana} km por semana no início` : '', c.vdot ? `VDOT ${String(c.vdot).replace('.', ',')} (${c.fonte})` : '', c.alvo ? `prova-alvo: ${c.alvo}${c.semanaProva ? ' na semana ' + c.semanaProva : ''}` : ''].filter(Boolean).join(' | ') + (c.modo !== 'completo' ? `. ${c.modo === 'pausado' ? 'Sem corrida por enquanto' : 'Só ritmo fácil'}: ${c.motivo}.` : '');
        const lc = doc.splitTextToSize(pdfTxt(cab), W - 2 * M); doc.text(lc, M, y + 9); y += 9 + lc.length * 4 + 1;
        if (c.ritmos.length) {
          doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'grid', styles: { font: 'helvetica', fontSize: 7.8, cellPadding: 1.4, textColor: INK, lineColor: [220, 225, 236], lineWidth: 0.2 }, headStyles: { fillColor: TEAL, textColor: 255 },
            head: [['Ritmo', 'Alvo', 'Para que serve']], body: c.ritmos.map((r) => [pdfTxt(`${r.k} - ${r.nome}`), pdfTxt(r.ritmo), pdfTxt(r.uso)]), columnStyles: { 0: { cellWidth: 30, fontStyle: 'bold' }, 1: { cellWidth: 56 } } });
          y = doc.lastAutoTable.finalY + 2;
          if (c.previsoes.length) { doc.text(pdfTxt('Previsão de provas: ' + c.previsoes.map((x) => `${x.dist} ${x.tempo}`).join(' | ')), M, y + 3); y += 6; }
        }
        doc.setFontSize(8.5);
        doc.text(pdfTxt('Fases: ' + c.fases.map((f) => `${f.nome} (sem. ${f.de}${f.ate > f.de ? '-' + f.ate : ''})`).join(' > ')), M, y + 3); y += 6;
        novaPagSe(30);
        const bodyS = [];
        c.semanas.forEach((w) => {
          bodyS.push([{ content: pdfTxt(`Semana ${w.semana} - ${w.faseNome}${totalSemana(w) ? ' - ' + totalSemana(w) : ''}${w.recuperacao ? ' (recuperação)' : ''}${w.nota ? '. ' + w.nota : ''}`), colSpan: 4, styles: { fontStyle: 'bold', fillColor: [230, 245, 246], textColor: [10, 90, 98] } }]);
          (w.treinos || []).forEach((t) => bodyS.push([pdfTxt(t.dia), pdfTxt(t.titulo), pdfTxt(t.partes.join('\n')), pdfTxt(totalTreino(t) || '-')]));
        });
        doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'grid', styles: { font: 'helvetica', fontSize: 7.6, cellPadding: 1.3, textColor: INK, lineColor: [220, 225, 236], lineWidth: 0.2, valign: 'middle' }, headStyles: { fillColor: TEAL, textColor: 255 },
          head: [['Dia', 'Treino', 'Como fazer (distância e pace)', 'Total']], body: bodyS,
          columnStyles: { 0: { cellWidth: 11, halign: 'center', fontStyle: 'bold' }, 1: { cellWidth: 30, fontStyle: 'bold' }, 3: { cellWidth: 26 } } });
        y = doc.lastAutoTable.finalY + 3;
        const extrasC = [...c.limites, ...c.notas];
        if (extrasC.length) { doc.setFontSize(8); extrasC.forEach((t) => { const l = doc.splitTextToSize(pdfTxt('- ' + t), W - 2 * M - 2); novaPagSe(l.length * 4 + 1); doc.text(l, M + 1, y + 3); y += l.length * 4 + 0.5; }); y += 3; }
      }
      if (pl.progressao.length) {
      novaPagSe(30);
      doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'grid', styles: { font: 'helvetica', fontSize: 7.8, cellPadding: 1.4, textColor: INK, lineColor: [220, 225, 236], lineWidth: 0.2 }, headStyles: { fillColor: INK, textColor: 255 },
        head: [['Sem.', 'Fase', 'Séries', 'Esforço (RIR)', 'Aeróbio', 'Observação']], body: pl.progressao.map((w) => [String(w.semana), pdfTxt(w.fase), pdfTxt(w.series), pdfTxt(w.rir), pdfTxt(w.aerobio), pdfTxt(w.nota)]),
        columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 1: { cellWidth: 28, fontStyle: 'bold' }, 2: { cellWidth: 34 }, 3: { cellWidth: 24 }, 4: { cellWidth: 18 } } });
      y = doc.lastAutoTable.finalY + 5;
      }
    }
    const ex = pl.extras || {}; const on = F.extrasOn || {};
    if (pl.diastase && !pl.bloqueado) {
      const d = pl.diastase; const m = d.medidas || {}; const fd = (v) => (v == null ? '-' : String(v).replace('.', ','));
      novaPagSe(40);
      doc.autoTable({ startY: y, margin: { left: M, right: M }, theme: 'grid', styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.6, textColor: INK, lineColor: [220, 225, 236], lineWidth: 0.2 }, headStyles: { fillColor: [194, 71, 126], textColor: 255 },
        head: [['Diástase', 'Etapa', 'Objetivo']], body: d.etapas.map((e) => [{ content: e.n === d.etapa ? 'ATUAL' : '', styles: { fontStyle: 'bold', textColor: [194, 71, 126] } }, pdfTxt(e.n + '. ' + e.nome), pdfTxt(e.objetivo)]),
        columnStyles: { 0: { cellWidth: 16 }, 1: { cellWidth: 46, fontStyle: 'bold' } } });
      y = doc.lastAutoTable.finalY + 2;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
      const dl = doc.splitTextToSize(pdfTxt(`Para avançar: ${d.etapas[d.etapa - 1].criterio} Medida atual (dedos): acima ${fd(m.acima)}, umbigo ${fd(m.umbigo)}, abaixo ${fd(m.abaixo)}${d.tensao ? ', linha média ' + d.tensao : ''}. Solte o ar no esforço; se a barriga abaular, reduza a carga.`), W - 2 * M);
      doc.text(dl, M, y + 3); y += dl.length * 4 + 5;
    }
    const lista = (titulo, itens) => {
      if (!itens || !itens.length) return;
      novaPagSe(14);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text(pdfTxt(titulo), M, y + 4); y += 7;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
      itens.forEach((t) => { const l = doc.splitTextToSize(pdfTxt('- ' + t), W - 2 * M - 2); novaPagSe(l.length * 4 + 1); doc.text(l, M + 1, y + 3); y += l.length * 4 + 1; });
      y += 3;
    };
    if (on.habitos) lista('Hábitos gerais', ex.habitos);
    if (on.alerta) lista('Sinais de alerta', ex.alerta);
    if (on.reav && ex.reavaliacao) lista('Reavaliação em ' + fmtData(ex.reavaliacao.data), ex.reavaliacao.testes);
    // Rodapé
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(...MUT);
      doc.text(pdfTxt(`Portela Treino Personalizado | ${pl.modalidade === 'corrida' ? 'E fácil, M maratona, T limiar, I intervalado, R repetição' : 'RIR = repetições que ainda daria para fazer'} | Revise com o profissional responsável`), M, 291);
      doc.text(`${i}/${n}`, W - M, 291, { align: 'right' });
    }
    const blob = doc.output('blob');
    const ok = await salvarArquivo(`Ficha_${slug(pl.aluno)}_${pl.inicio}.pdf`, blob);
    if (!ok && !S.downloads) toast('Baixar arquivos não é permitido nesta visualização. Abra o app pelo Claude para salvar o PDF.');
  }
  // ---------------- Calendário do ciclo (PDF paisagem, 1 mês por folha) e Google Agenda (.ics) ----------------
  const COR_FASE_F = { 'Adaptação anatômica': '#14935F', Hipertrofia: '#1B5FD1', 'Força máxima': '#D7263D', 'Conversão em potência': '#7A4DD8', Manutenção: '#5B6683', Deload: '#E0A100' };
  const COR_FASE_C = { 'Base aeróbia': '#14935F', Subidas: '#E0A100', 'Qualidade': '#D7263D', Polimento: '#1B5FD1', 'Pós-prova': '#5B6683' };
  function corFaseDia(t) {
    if (t.faseForca) return COR_FASE_F[t.faseForca.nome] || '#5B6683';
    if (t.deload) return '#E0A100';
    if (t.faseCorrida) { const k = Object.keys(COR_FASE_C).find((x) => t.faseCorrida.startsWith(x.split(' ')[0])); if (k) return COR_FASE_C[k]; }
    return '#1B5FD1';
  }
  function repsDoItem(it, t) {
    const ff = t && t.faseForca;
    if (!ff || ff.nome === 'Deload') return it.reps;
    return it.papel === 'P' ? ff.repsP.replace(/ \(.*\)/, '') : ff.repsA;
  }
  function mesesDoCiclo(pl) {
    const ini = pl.inicio, fim = fimCiclo(pl);
    const out = []; let y = +ini.slice(0, 4), m = +ini.slice(5, 7);
    while (`${y}-${String(m).padStart(2, '0')}` <= fim.slice(0, 7)) { out.push([y, m]); m++; if (m > 12) { m = 1; y++; } }
    return out;
  }
  async function gerarCalendarioPDF(F, detalhes) {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('A biblioteca de PDF não carregou. Confira a internet e tente de novo.'); return; }
    const pl = F.plano;
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
    const W = 297, H = 210, M = 8, INK = [18, 26, 47], MUT = [96, 104, 128], LIN = [190, 196, 208];
    const fim = fimCiclo(pl);
    const fer = Object.assign({}, ...mesesDoCiclo(pl).map(([y]) => P.feriados(y)));
    const wkW = 31, dW = (W - 2 * M - wkW) / 7;
    const lines = (txt, w, fs) => { doc.setFontSize(fs); return doc.splitTextToSize(pdfTxt(txt), w); };
    mesesDoCiclo(pl).forEach(([y, m], pi) => {
      if (pi) doc.addPage();
      // cabeçalho
      doc.setFillColor(...INK); doc.rect(0, 0, W, 15, 'F');
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('PORTELA', M, 6.5);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.text('Treino Personalizado', M, 11);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(pdfTxt(pl.aluno), M + 34, 9.5);
      doc.setFontSize(14); doc.text(pdfTxt(`${MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1)} ${y}`), W - M, 9.5, { align: 'right' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
      doc.text(pdfTxt(`${pl.objetivoNome} · ${resumoDias(pl)} · ciclo ${fmtData(pl.inicio)} a ${fmtData(fim)}`), W - M - 42, 9.5, { align: 'right' });
      // dias da semana
      const top = 18;
      doc.setTextColor(...MUT); doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5);
      doc.text('SEMANA', M + 1, top + 3.5);
      ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'].forEach((d, i) => doc.text(d, M + wkW + i * dW + 1.5, top + 3.5));
      // linhas do mês (segunda a domingo)
      const primeiro = `${y}-${String(m).padStart(2, '0')}-01`;
      const dow = (new Date(primeiro + 'T12:00:00').getDay() + 6) % 7;
      let seg = addDias(primeiro, -dow);
      const rows = [];
      while (seg.slice(0, 7) <= `${y}-${String(m).padStart(2, '0')}`) { rows.push(seg); seg = addDias(seg, 7); }
      const gTop = top + 5, gBot = H - M - 13;
      const ativa = rows.map((s0) => [0, 1, 2, 3, 4, 5, 6].some((k) => { const d = addDias(s0, k); return d >= pl.inicio && d <= fim && d.slice(0, 7) === `${y}-${String(m).padStart(2, '0')}`; }));
      const pesoR = ativa.map((a) => (a ? 1 : 0.42));
      const unid = (gBot - gTop) / pesoR.reduce((a, b) => a + b, 0);
      const rYs = []; pesoR.reduce((acc, w) => { rYs.push(acc); return acc + w * unid; }, gTop);
      rows.forEach((s0, ri) => {
        const ry = rYs[ri], rH = pesoR[ri] * unid;
        // coluna da semana
        const ts = [0, 1, 2, 3, 4, 5, 6].map((k) => P.treinoDoDia(pl, addDias(s0, k))).filter(Boolean);
        doc.setDrawColor(...LIN); doc.setLineWidth(0.25); doc.rect(M, ry, wkW, rH);
        if (ts.length) {
          const sems = Array.from(new Set(ts.map((t) => t.semana)));
          const t = ts[ts.length - 1];
          let yy = ry + 4.5;
          doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5);
          doc.text(pdfTxt(`Sem. ${sems.join('/')}`), M + 1.5, yy); yy += 3.6;
          const info = [];
          if (t.fase) info.push(t.fase);
          if (t.faseForca && t.faseForca.nome !== 'Deload') info.push(`RIR ${t.faseForca.rir} · pausa ${t.faseForca.pausa}`);
          else if (t.prog && pl.sessoes.length) info.push(`Séries: ${t.prog.series} · RIR ${t.prog.rir}`);
          if (t.faseCorrida) { const wc = pl.corrida.semanas[t.semana - 1]; info.push(`Corrida: ${t.faseCorrida}${wc && wc.totalKm ? ' · ' + String(wc.totalKm).replace('.', ',') + ' km' : ''}`); }
          if (t.deload) info.push('Semana leve');
          doc.setFont('helvetica', 'normal');
          info.forEach((x) => { lines(x, wkW - 3, 6.2).forEach((ln) => { if (yy < ry + rH - 1) { doc.text(ln, M + 1.5, yy); yy += 2.7; } }); });
        }
        for (let k = 0; k < 7; k++) {
          const iso = addDias(s0, k);
          const cx = M + wkW + k * dW;
          const noMes = iso.slice(0, 7) === `${y}-${String(m).padStart(2, '0')}`;
          const t = noMes ? P.treinoDoDia(pl, iso) : null;
          doc.setDrawColor(...LIN);
          if (!noMes) { doc.setFillColor(248, 249, 251); doc.rect(cx, ry, dW, rH, 'FD'); continue; }
          if (!t) { doc.setFillColor(236, 238, 242); doc.rect(cx, ry, dW, rH, 'FD'); }
          else { doc.rect(cx, ry, dW, rH); doc.setFillColor(...hex2rgb(corFaseDia(t))); doc.rect(cx, ry, dW, 1.3, 'F'); }
          doc.setTextColor(...(t ? INK : MUT)); doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
          doc.text(String(+iso.slice(8, 10)), cx + 1.5, ry + 5);
          if (fer[iso]) { doc.setFont('helvetica', 'italic'); doc.setFontSize(5.6); doc.setTextColor(...MUT); doc.text(pdfTxt(fer[iso]).slice(0, 24), cx + dW - 1.2, ry + 4.6, { align: 'right' }); }
          if (!t) continue;
          const tags = [];
          if (t.reavaliacao) tags.push('REAVALIAÇÃO');
          if (t.corrida && t.corrida.tipo === 'P') tags.push('PROVA');
          if (tags.length) { doc.setFont('helvetica', 'bold'); doc.setFontSize(5.8); doc.setTextColor(170, 20, 40); doc.text(pdfTxt(tags.join(' · ')), cx + 7, ry + 4.8); }
          const lim = ry + rH - 5.2;
          let yy = ry + 8.4;
          const linha = (txt, fs, bold, cor, ind) => {
            doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setTextColor(...(cor || INK));
            const ls = lines(txt, dW - 3 - (ind || 0), fs);
            for (const ln of ls) { if (yy > lim) return false; doc.text(ln, cx + 1.5 + (ind || 0), yy); yy += fs * 0.42; }
            return true;
          };
          if (t.forca) {
            const s = pl.sessoes[t.forca.sessao];
            doc.setFillColor(...hex2rgb(t.forca.cor)); doc.circle(cx + 3.2, yy - 1.1, 1.9, 'F');
            doc.setTextColor(...hex2rgb(textoSobre(t.forca.cor))); doc.setFont('helvetica', 'bold'); doc.setFontSize(6.5); doc.text(t.forca.letra, cx + 3.2, yy - 0.2, { align: 'center' });
            linha(`${s ? s.nome : ''}${t.forca.volume ? ' (volume)' : ''}`, 6.6, true, INK, 4.2);
            const reserva = t.corrida ? 7 : 0;
            const its = s ? (s.blocos || []).filter((b) => ['forca', 'circuito', 'diastase', 'potencia'].includes(b.tipo)).flatMap((b) => b.itens) : [];
            for (const it of its) {
              if (yy > lim - reserva) { linha(`+ ${its.length - its.indexOf(it)} exercício(s): ver folha ${t.forca.letra}`, 5.2, false, MUT); break; }
              const ser = t.faseForca && t.faseForca.nome === 'Deload' ? Math.max(1, Math.ceil(it.series / 2)) : it.series;
              linha(`${it.nome.replace(/\s*\(.*?\)/g, '')} ${ser}x${repsDoItem(it, t)}`, 5.4, false, INK);
            }
          }
          if (t.cond) linha(`${t.cond.nome}`, 6.2, true);
          if (t.mob && pl.mobilidade) linha(`Mobilidade ${pl.mobilidade.duracao}`, 6.2, true);
          if (t.corrida) {
            linha(`Corrida: ${t.corrida.titulo}${totalTreino(t.corrida) ? ' · ' + totalTreino(t.corrida) : ''}`, 6.3, true);
            (t.corrida.partes || []).forEach((x) => linha(x, 5.3, false, INK));
          }
          if (t.descanso) linha('Descanso', 6.2, false, MUT);
          // feito + carga/PSE
          const by = ry + rH - 2;
          doc.setDrawColor(...INK); doc.setLineWidth(0.3); doc.rect(cx + 1.5, by - 2.4, 2.4, 2.4);
          doc.setFont('helvetica', 'normal'); doc.setFontSize(5.4); doc.setTextColor(...MUT); doc.text('feito', cx + 4.5, by - 0.4);
          if (!t.descanso) { doc.text('carga/PSE', cx + 10, by - 0.4); doc.setDrawColor(...LIN); doc.line(cx + 19.5, by - 0.2, cx + dW - 1.5, by - 0.2); }
        }
      });
      // legenda
      const ly = H - M - 9;
      doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.setFontSize(6.8); doc.text('Legenda', M, ly);
      let lx = M + 13;
      const fasesUsadas = pl.fasesForca ? pl.fasesForca.map((f) => [f.nome, COR_FASE_F[f.nome]]) : [];
      Array.from(new Map(fasesUsadas).entries()).forEach(([n, c]) => { doc.setFillColor(...hex2rgb(c || '#5B6683')); doc.rect(lx, ly - 2.3, 3.2, 2.6, 'F'); doc.setFont('helvetica', 'normal'); doc.setTextColor(...INK); doc.text(pdfTxt(n), lx + 4.2, ly); lx += doc.getTextWidth(pdfTxt(n)) + 9; });
      doc.setFont('helvetica', 'normal'); doc.setTextColor(...MUT);
      const leg = [pl.sessoes.length ? 'Letra = treino de força (folhas no final). Séries x repetições já ajustadas à fase/semana.' : '', pl.sessoes.length ? 'RIR = repetições que ainda daria para fazer.' : '', pl.corrida && pl.corrida.ritmos.length ? 'Ritmos: ' + pl.corrida.ritmos.map((r) => `${r.k} ${r.ritmo}`).join(' · ') : '', 'PSE = esforço da sessão de 0 a 10. Marque "feito" e anote a carga.'].filter(Boolean).join('   ');
      doc.splitTextToSize(pdfTxt(leg), W - 2 * M - (lx - M)).slice(0, 2).forEach((ln, i) => doc.text(ln, lx, ly + i * 2.8));
      doc.setFontSize(6); doc.text(pdfTxt(`Portela Treino Personalizado · Feriados nacionais em itálico · Revise com o profissional responsável`), M, H - 3.5);
      doc.text(`${pi + 1}`, W - M, H - 3.5, { align: 'right' });
    });
    // folhas detalhadas
    if (detalhes && typeof doc.autoTable === 'function') {
      const nSem = Math.min(8, pl.semanas);
      pl.sessoes.forEach((s) => {
        doc.addPage();
        doc.setFillColor(...hex2rgb(s.cor)); doc.rect(0, 0, W, 13, 'F');
        doc.setTextColor(...hex2rgb(textoSobre(s.cor))); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
        doc.text(pdfTxt(`${s.titulo} · ${pl.aluno}`), M, 8.8);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.text(pdfTxt(`≈ ${s.minutos} min`), W - M, 8.8, { align: 'right' });
        let y0 = 17;
        doc.setTextColor(...INK);
        const notas = [s.aquecimento ? 'Aquecimento: ' + s.aquecimento.slice(0, 4).join('; ') : '', s.repeticao || '', s.notaFases || ''].filter(Boolean);
        doc.setFontSize(7.2); notas.forEach((n) => { doc.splitTextToSize(pdfTxt(n), W - 2 * M).forEach((ln) => { doc.text(ln, M, y0); y0 += 3.2; }); });
        const body = [];
        (s.blocos || []).forEach((b) => {
          body.push([{ content: pdfTxt(b.titulo), colSpan: 5 + nSem, styles: { fontStyle: 'bold', fillColor: [238, 241, 246] } }]);
          b.itens.forEach((it, i) => body.push([String(i + 1), { content: pdfTxt(it.nome) + '\n' + (linkVideo(it.id, it.nome).meu ? 'Meu vídeo' : 'Ver vídeo'), url: linkVideo(it.id, it.nome).url }, pdfTxt(`${it.series} x ${it.reps}`), pdfTxt(it.esforco || ''), it.pausa && b.tipo !== 'circuito' ? pdfTxt(fmtPausa(it.pausa)) : '', ...Array(nSem).fill('')]));
        });
        doc.autoTable({ startY: y0 + 1, margin: { left: M, right: M }, head: [['#', 'Exercício', 'Séries x reps', 'Esforço', 'Pausa', ...Array.from({ length: nSem }, (_, i) => `Sem ${i + 1}\nkg/reps`)]], body,
          styles: { fontSize: 7.4, cellPadding: 1.4, textColor: INK, lineColor: LIN, lineWidth: 0.2, minCellHeight: 7 }, headStyles: { fillColor: INK, textColor: 255, fontSize: 6.8 },
          columnStyles: { 0: { cellWidth: 6 }, 1: { cellWidth: 62 }, 2: { cellWidth: 22 }, 3: { cellWidth: 20 }, 4: { cellWidth: 14 } }, theme: 'grid',
          didParseCell: (d) => { if (d.section === 'body' && d.cell.raw && d.cell.raw.url) d.cell.styles.textColor = [27, 95, 209]; },
          didDrawCell: (d) => { if (d.section === 'body' && d.cell.raw && d.cell.raw.url) { doc.link(d.cell.x, d.cell.y, d.cell.width, d.cell.height, { url: d.cell.raw.url }); } } });
        let y1 = doc.lastAutoTable.finalY + 4;
        const ff = pl.fasesForca;
        if (ff) { doc.setFontSize(7); doc.setTextColor(...MUT); doc.splitTextToSize(pdfTxt('Fases: ' + ff.map((f) => `${f.nome} (sem. ${f.de}${f.ate > f.de ? '-' + f.ate : ''}${f.nome !== 'Deload' ? ': principais ' + f.repsP + ', acessórios ' + f.repsA + ', RIR ' + f.rir : ': metade das séries'})`).join(' | ')), W - 2 * M).forEach((ln) => { if (y1 < H - 6) { doc.text(ln, M, y1); y1 += 3; } }); }
        else if (pl.progressao.length) { doc.setFontSize(7); doc.setTextColor(...MUT); doc.splitTextToSize(pdfTxt('Progressão: ' + pl.progressao.map((r) => `S${r.semana} ${r.fase} (${r.series}, RIR ${r.rir})`).join(' · ')), W - 2 * M).forEach((ln) => { if (y1 < H - 6) { doc.text(ln, M, y1); y1 += 3; } }); }
      });
      if (pl.mobilidade) {
        doc.addPage();
        doc.setFillColor(91, 102, 131); doc.rect(0, 0, W, 13, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
        doc.text(pdfTxt(`${pl.mobilidade.titulo} · ${pl.mobilidade.duracao}`), M, 8.8);
        doc.autoTable({ startY: 18, margin: { left: M, right: M }, head: [['Exercício', 'Dose']], body: pl.mobilidade.itens.map((x) => [pdfTxt(x.nome), pdfTxt(x.dose)]), styles: { fontSize: 8.5, textColor: INK }, headStyles: { fillColor: INK }, theme: 'grid' });
      }
    }
    const ok = await salvarArquivo(`Calendario_${slug(pl.aluno)}_${pl.inicio}.pdf`, doc.output('blob'));
    if (!ok && !S.downloads) toast('Baixar arquivos não é permitido nesta visualização. Abra o app pelo Claude para salvar.');
  }
  // Eventos do ciclo (um por dia com treino), usados no CSV do Google Agenda
  function eventosCiclo(pl) {
    const ev = [];
    for (let d = pl.inicio; d <= fimCiclo(pl); d = addDias(d, 1)) {
      const t = P.treinoDoDia(pl, d); if (!t || t.descanso) continue;
      const tit = [], desc = [`Semana ${t.semana} de ${pl.semanas}${t.fase ? ' · ' + t.fase : ''}`];
      if (t.forca) {
        const s = pl.sessoes[t.forca.sessao];
        tit.push(`Treino ${t.forca.letra}${t.forca.volume ? ' (volume)' : ''}`);
        if (s) (s.blocos || []).forEach((b) => b.itens.forEach((it) => { const v = linkVideo(it.id, it.nome); desc.push(`${it.nome}: ${it.series}x${repsDoItem(it, t)}${it.esforco ? ' · ' + it.esforco : ''}${v.meu ? ' · vídeo: ' + v.url : ''}`); }));
      }
      if (t.cond) tit.push(t.cond.nome);
      if (t.corrida) { tit.push(`Corrida ${t.corrida.titulo}${totalTreino(t.corrida) ? ' ' + totalTreino(t.corrida) : ''}`); (t.corrida.partes || []).forEach((x) => desc.push(x)); }
      if (t.mob && pl.mobilidade) { tit.push('Mobilidade'); desc.push(pl.mobilidade.itens.map((x) => x.nome).join('; ')); }
      ev.push({ data: d, titulo: tit.join(' + ') + ' · ' + pl.aluno, desc: desc.join('\n') });
    }
    return ev;
  }
  // CSV no formato de importação do Google Agenda (Subject, Start Date…): datas MM/DD/AAAA, dia inteiro
  function gerarCSVAgenda(F) {
    const q = (x) => '"' + String(x).replace(/"/g, '""') + '"';
    const us = (iso) => `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`;
    const ev = eventosCiclo(F.plano);
    const linhas = ['Subject,Start Date,All Day Event,End Date,Description,Private'].concat(ev.map((e) => [q(e.titulo), us(e.data), 'True', us(e.data), q(e.desc), 'True'].join(',')));
    return { csv: linhas.join('\r\n') + '\r\n', n: ev.length };
  }
  function abrirCalendario() {
    const F = S.ficha; if (!F) return;
    const pl = F.plano;
    const meses = mesesDoCiclo(pl);
    abrirModal(`<div class="modal-cab"><h2>Calendário do ciclo</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      <p>${meses.length} folha(s) A4 deitada(s), um mês por folha, de ${fmtData(pl.inicio)} a ${fmtData(fimCiclo(pl))}. Cada dia traz o treino com séries e repetições da semana, a corrida com distância e ritmo, os feriados nacionais e um quadrado "feito" com espaço para a carga e o PSE.</p>
      <label class="check" for="cal-det"><input type="checkbox" id="cal-det" checked><span>Incluir no final uma folha de cada treino com colunas para anotar a carga de cada semana</span></label>
      <div class="btns"><button class="btn prim" id="cal-pdf">${ICON.pdf} Gerar calendário em PDF</button><button class="btn" id="cal-csv">${ICON.cal} Arquivo para o Google Agenda (.csv)</button></div>
      <p class="muted small">O arquivo .csv cria um evento de dia inteiro para cada treino do ciclo. A importação é feita no Google Agenda pelo computador: Configurações → Importar e exportar → Importar → escolha o arquivo e a agenda. Pelo celular, o caminho mais simples é a página do aluno, que tem botões para colocar os treinos na agenda.</p>`, (m) => {
      m.querySelector('#cal-pdf').addEventListener('click', async (e) => { const btn = e.currentTarget; btn.disabled = true; btn.innerHTML = '<span class="carregando"></span> Gerando…'; try { await gerarCalendarioPDF(F, m.querySelector('#cal-det').checked); } catch (err) { console.warn(err); toast('Não foi possível gerar o calendário.'); } fecharModal(); });
      m.querySelector('#cal-csv').addEventListener('click', async () => {
        const { csv, n } = gerarCSVAgenda(F);
        const ok = await salvarArquivo(`Agenda_${slug(pl.aluno)}_${pl.inicio}.csv`, new Blob([csv], { type: 'text/csv' }));
        if (ok) toast(`${n} treinos no arquivo. Importe pelo Google Agenda no computador.`); else if (!S.downloads) toast('Baixar arquivos não é permitido nesta visualização.');
      });
    });
  }

  function abrirPDF() {
    abrirModal(`<div class="modal-cab"><h2>PDF A4 para imprimir</h2><button class="fechar" data-act="fechar-modal" aria-label="Fechar">×</button></div>
      <p>A ficha completa do ciclo, com as sessões em cores, a progressão semanal e as orientações extras ligadas.</p>
      <label class="check" for="pdf-dicas"><input type="checkbox" id="pdf-dicas" checked><span>Incluir dicas de execução abaixo de cada exercício</span></label>
      <label class="check" for="pdf-video"><input type="checkbox" id="pdf-video" checked><span>Incluir link do vídeo de cada exercício (toque no PDF para abrir; usa o seu vídeo quando houver, senão uma busca no YouTube)</span></label>
      <div class="btns"><button class="btn prim" id="pdf-ir">${ICON.pdf} Gerar PDF</button></div>`, (m) => {
      m.querySelector('#pdf-ir').addEventListener('click', async (e) => { const btn = e.currentTarget; btn.disabled = true; btn.innerHTML = '<span class="carregando"></span> Gerando…'; await gerarPDF(m.querySelector('#pdf-dicas').checked, m.querySelector('#pdf-video').checked); fecharModal(); });
    });
  }

  // ---------------- Eventos globais ----------------
  document.addEventListener('click', async (e) => {
    const nav = e.target.closest('[data-nav]');
    if (nav) { ir(nav.dataset.nav); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'fechar-modal') { fecharModal(); return; }
    if (act === 'novo-aluno') { S.form = formVazio(); S.formAlunoId = null; S.formExemplo = false; ir('anamnese'); return; }
    if (act === 'abrir-aluno') { abrirAluno(b.dataset.id); return; }
    if (act === 'ex-anamnese') { const ex = EXEMPLOS.find((x) => x.id === b.dataset.id); S.form = formDeExemplo(ex); S.formAlunoId = null; S.formExemplo = true; ir('anamnese'); return; }
    if (act === 'ex-ficha') { const ex = EXEMPLOS.find((x) => x.id === b.dataset.id); const f = formDeExemplo(ex); S.form = f; S.formAlunoId = null; S.formExemplo = true; gerarFicha(f, null, true); ir('ficha'); return; }
    if (act === 'editar-aluno' || act === 'nova-ficha-aluno') {
      const al = S.alunos[b.dataset.id]; if (!al) return;
      S.form = Object.assign(formVazio(), clone(al.anamnese || {})); S.formAlunoId = al.id; S.formExemplo = false;
      if (act === 'nova-ficha-aluno') S.form.inicio = hojeLocal();
      fecharModal(); ir('anamnese');
      if (act === 'nova-ficha-aluno') { const sec = $('[data-sec="6"]'); if (sec) { sec.open = true; sec.scrollIntoView({ block: 'start' }); } }
      return;
    }
    if (act === 'excluir-aluno') { const al = S.alunos[b.dataset.id]; confirmar('Excluir aluno', `Excluir ${al.nome} e todas as fichas? Essa ação não pode ser desfeita.`, 'Excluir', async () => { try { await Store.excluirAluno(al.id); delete S.alunos[al.id]; toast('Aluno excluído.'); render(); } catch (err) { toast('Não foi possível excluir agora.'); } }); return; }
    if (act === 'abrir-ficha') { const f = (S.fichasCache[b.dataset.aluno] || []).find((x) => x.id === b.dataset.id); if (f) { abrirFichaDoc(f); fecharModal(); ir('ficha'); } return; }
    if (act === 'ficha-atual') { await abrirFichaAtual(b.dataset.id); return; }
    if (act === 'hoje-dia') { const d = b.dataset.d; S.hojeData = d === '0' ? null : addDias(hojeISO(), +d); render(); return; }
    if (act === 'registrar') { abrirRegistro(b.dataset.aluno, b.dataset.ficha, b.dataset.data || hojeISO()); return; }
    if (act === 'registrar-ficha') { const F = S.ficha; if (!F.id) { toast('Salve a ficha no aluno para registrar os treinos.'); return; } abrirRegistro(F.alunoId, F.id, hojeISO()); return; }
    if (act === 'excluir-registro') { excluirRegistro(b.dataset.aluno, b.dataset.ficha, b.dataset.id); return; }
    if (act === 'calendario') { abrirCalendario(); return; }
    if (act === 'salvar-modelo') { salvarModelo(); return; }
    if (act === 'usar-modelo') { abrirModelos(); return; }
    if (act === 'fin-editar') { editarFinanceiro(b.dataset.id); return; }
    if (act === 'fin-pagar') { registrarPagamento(b.dataset.id); return; }
    if (act === 'meu-video') { editarVideo(b.dataset.id); return; }
    if (act === 'exportar-backup') { exportarBackup(b); return; }
    if (act === 'importar') { abrirImportar(b.dataset.aluno, b.dataset.ficha); return; }
    if (act === 'pagina-editar') { editarPagina(b.dataset.id); return; }
    if (act === 'pagina-copiar') { const al = S.alunos[b.dataset.id]; if (al && al.paginaAluno) { try { navigator.clipboard.writeText(al.paginaAluno).then(() => toast('Link copiado.'), () => toast(al.paginaAluno)); } catch (e) { toast(al.paginaAluno); } } return; }
    if (act === 'excluir-ficha') { const aId = b.dataset.aluno, fId = b.dataset.id; confirmar('Excluir ficha', 'Excluir esta ficha? As outras continuam salvas.', 'Excluir', async () => { try { await Store.excluirFicha(aId, fId); toast('Ficha excluída.'); abrirAluno(aId); } catch (err) { toast('Não foi possível excluir agora.'); } }); return; }
    if (act === 'limpar-form') { confirmar('Limpar formulário', 'Apagar tudo o que foi preenchido nesta anamnese?', 'Limpar', () => { S.form = formVazio(); S.formAlunoId = null; render(); }); return; }
    if (act === 'salvar-aluno') { const al = await salvarAlunoDoForm(false); if (al) S.formExemplo = false; render(); return; }
    if (act === 'gerar') {
      if (S.formExemplo) gerarFicha(S.form, null, true);
      else if (S.form.nome && S.form.nome.trim()) {
        const al = await salvarAlunoDoForm(true); gerarFicha(S.form, al ? al.id : null, false);
        if (al && !S.ficha.plano.bloqueado) {
          // reaproveita a ficha gerada hoje que ainda não tem treinos registrados, para não acumular cópias
          const u = al.ultimaFicha;
          if (u && u.data === hojeLocal() && !u.nReg) S.ficha.id = u.id;
          await salvarFicha(true);
        }
      }
      else gerarFicha(S.form, null, false);
      ir('ficha'); return;
    }
    if (act === 'salvar-ficha') { await salvarFicha(); return; }
    if (act === 'pdf') { abrirPDF(); return; }
    if (act === 'imagens') { abrirImagens(); return; }
    if (act === 'texto') { abrirTexto(); return; }
    if (act === 'ia') { revisarIA(); return; }
    if (act === 'ia-aplicar') { aplicarIA(); return; }
    if (act === 'copiar-msg') { try { await navigator.clipboard.writeText(S.ficha.ia.mensagem); toast('Mensagem copiada.'); } catch (err) { toast('Não foi possível copiar.'); } return; }
    if (act === 'editar-ficha') { const fim = S.edit; S.edit = !S.edit; render(); if (fim) autoSalvarFicha(); return; }
    if (act === 'dica') { S.abertos[b.dataset.k] = !S.abertos[b.dataset.k]; render(); return; }
    if (act === 'subs') { S.subsAberto = S.subsAberto === b.dataset.k ? null : b.dataset.k; render(); return; }
    if (act === 'trocar') { trocar(b.dataset.k, b.dataset.novo); return; }
    if (act === 'remover') { const { b: bl, ii } = itemPorChave(b.dataset.k); if (bl && bl.itens.length > 1) { bl.itens.splice(ii, 1); render(); } else toast('Cada bloco precisa de pelo menos um exercício.'); return; }
    if (act === 'filtro-local') { S.filtroLocal = b.dataset.v; render(); return; }
    if (act === 'filtro-padrao') { S.filtroPadrao = b.dataset.v; render(); return; }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'busca') { S.busca = e.target.value; const pos = e.target.selectionStart; render(); const el = $('#busca'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (err) { /* */ } } return; }
    if (e.target.dataset && e.target.dataset.edit) {
      const { it } = itemPorChave(e.target.dataset.edit); if (!it) return;
      const c = e.target.dataset.campo; let v = e.target.value;
      if (c === 'series' || c === 'pausa') v = Math.max(0, parseInt(v, 10) || 0);
      it[c] = v;
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.dataset && e.target.dataset.toggle) { S.ficha.extrasOn[e.target.dataset.toggle] = e.target.checked; render(); }
    if (e.target.dataset && e.target.dataset.edit) render();
  });
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (VIEWS.some(([k]) => k === h) && h !== S.view) { S.view = h; render(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharModal(); });

  // ---------------- Início ----------------
  function iniciar(snap) {
    snap = snap || {};
    const h = location.hash.slice(1);
    S.view = VIEWS.some(([k]) => k === h) ? h : (snap.view || 'hoje');
    S.form = snap.form || formVazio();
    S.formAlunoId = snap.formAlunoId || null;
    if (snap.ficha) S.ficha = snap.ficha;
    else { const ex = EXEMPLOS[0]; gerarFicha(formDeExemplo(ex), null, true); }
    render();
    Store.iniciar();
    if (window.claude && window.claude.use) {
      window.claude.use('sample').then((s) => { S.sample = s || null; if (S.view === 'ficha') render(); }).catch(() => {});
      window.claude.use('downloads').then((d) => { S.downloads = d || null; }).catch(() => {});
    }
    try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ view: S.view, form: S.form, formAlunoId: S.formAlunoId, ficha: S.ficha })); } catch (e) { /* */ }
  }
  if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(iniciar);
  else iniciar((window.claude && window.claude.hot && window.claude.hot.data) || {});
})();
