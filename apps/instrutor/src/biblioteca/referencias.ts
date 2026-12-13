/**
 * Referências principais da Biblioteca, copiadas do app atual (referencia/app-atual/app.js, REFS).
 * Nível: A = diretriz ou meta-análise; B = ensaio clínico; C = livro ou consenso de especialistas.
 */
export type NivelEvidencia = 'A' | 'B' | 'C';
export interface Referencia {
  nivel: NivelEvidencia;
  titulo: string;
  url: string;
}

export const REFERENCIAS: { grupo: string; itens: Referencia[] }[] = [
  {
    grupo: 'Diretrizes gerais',
    itens: [
      {
        nivel: 'A',
        titulo:
          'OMS 2020 — Diretrizes de atividade física e comportamento sedentário (Bull et al., BJSM)',
        url: 'https://www.who.int/publications/i/item/9789240015128',
      },
      {
        nivel: 'A',
        titulo: 'Guia de Atividade Física para a População Brasileira (Ministério da Saúde, 2021)',
        url: 'http://bvsms.saude.gov.br/bvs/publicacoes/guia_atividade_fisica_populacao_brasileira.pdf',
      },
      {
        nivel: 'A',
        titulo: "ACSM's Guidelines for Exercise Testing and Prescription, 12ª ed. (2025)",
        url: 'https://acsm.org/education-resources/books/guidelines-exercise-testing-prescription',
      },
      {
        nivel: 'A',
        titulo: 'PAR-Q+ 2025 e versão brasileira validada (Front Cardiovasc Med, 2021)',
        url: 'https://doi.org/10.3389/fcvm.2021.712696',
      },
    ],
  },
  {
    grupo: 'Hipertrofia, força e periodização',
    itens: [
      {
        nivel: 'A',
        titulo: 'Currier et al., 2026 — ACSM Position Stand: prescrição do treino de força (MSSE)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/41843416/',
      },
      {
        nivel: 'A',
        titulo: 'Pelland et al., 2026 — Dose-resposta de volume e frequência (Sports Med)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=The+resistance+training+dose+response+meta-regressions+weekly+volume+frequency',
      },
      {
        nivel: 'A',
        titulo: 'Schoenfeld, Ogborn, Krieger, 2017 — Volume semanal e hipertrofia (J Sports Sci)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Dose-response+relationship+between+weekly+resistance+training+volume+and+increases+in+muscle+mass',
      },
      {
        nivel: 'A',
        titulo: 'Robinson et al., 2024 — Proximidade da falha (Sports Med)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Exploring+the+dose-response+relationship+between+estimated+resistance+training+proximity+to+failure',
      },
      {
        nivel: 'A',
        titulo: 'Moesgaard et al., 2022 — Periodização linear x ondulatória (Sports Med)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Effects+of+periodization+on+strength+and+muscle+hypertrophy+in+volume-equated+resistance+training+programs',
      },
      {
        nivel: 'B',
        titulo: 'Kassiano et al., 2022 — Variar os exercícios (J Strength Cond Res)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/35438660/',
      },
      {
        nivel: 'C',
        titulo: 'Bell et al., 2023 — Consenso Delphi sobre deload (Sports Med Open)',
        url: 'https://doi.org/10.1186/s40798-023-00633-0',
      },
    ],
  },
  {
    grupo: 'Livros: periodização e corrida',
    itens: [
      {
        nivel: 'C',
        titulo:
          'Bompa e Buzzichelli — Periodização: teoria e metodologia do treinamento (6ª ed., 2019)',
        url: 'https://www.google.com/search?tbm=bks&q=Periodization+Theory+and+Methodology+of+Training+Bompa',
      },
      {
        nivel: 'C',
        titulo:
          'Bompa e Buzzichelli — Periodização do treinamento esportivo (Periodization Training for Sports, 3ª ed., 2015)',
        url: 'https://www.google.com/search?tbm=bks&q=Periodization+Training+for+Sports+Bompa+Buzzichelli',
      },
      {
        nivel: 'C',
        titulo: 'Verkhoshansky e Siff — Supertraining (6ª ed. expandida, 2009)',
        url: 'https://www.verkhoshansky.com/',
      },
      {
        nivel: 'C',
        titulo: "Daniels — Fórmula de corrida de Daniels (Daniels' Running Formula, 4ª ed., 2021)",
        url: 'https://www.google.com/search?tbm=bks&q=Daniels+Running+Formula',
      },
      {
        nivel: 'C',
        titulo: 'Lydiard e Gilmour — Running to the Top (4ª ed., 2020)',
        url: 'https://www.google.com/search?tbm=bks&q=Running+to+the+Top+Lydiard+Gilmour',
      },
      {
        nivel: 'C',
        titulo: 'Magness — The Science of Running (2014)',
        url: 'https://www.scienceofrunning.com/',
      },
      {
        nivel: 'B',
        titulo: 'Bosquet et al., 2007 — Efeito do polimento no desempenho (Med Sci Sports Exerc)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Effects+of+tapering+on+performance+a+meta-analysis+Bosquet',
      },
    ],
  },
  {
    grupo: 'HIIT, circuito e funcional',
    itens: [
      {
        nivel: 'A',
        titulo: 'Wewege et al., 2017 — HIIT x contínuo na composição corporal (Obes Rev)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=effects+of+high-intensity+interval+training+vs+moderate-intensity+continuous+training+on+body+composition+in+overweight+and+obese+adults',
      },
      {
        nivel: 'A',
        titulo: 'Muñoz-Martínez et al., 2017 — Treino em circuito (Sports Med)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Effectiveness+of+Resistance+Circuit-Based+Training+for+Maximum+Oxygen+Uptake',
      },
      {
        nivel: 'A',
        titulo: 'Schumann et al., 2022 — Treino concorrente (Sports Med)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Compatibility+of+Concurrent+Aerobic+and+Strength+Training+for+Skeletal+Muscle+Size+and+Function',
      },
      {
        nivel: 'C',
        titulo: 'La Scala Teixeira et al., 2017 — Conceitos de treino funcional (Front Physiol)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=You%27re+only+as+strong+as+your+weakest+link+functional+training',
      },
    ],
  },
  {
    grupo: 'Gestação e pós-parto',
    itens: [
      {
        nivel: 'A',
        titulo: 'ACOG Committee Opinion 804, 2020 — Gestação e pós-parto',
        url: 'https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2020/04/physical-activity-and-exercise-during-pregnancy-and-the-postpartum-period',
      },
      {
        nivel: 'A',
        titulo: 'Mottola et al., 2018 — Diretriz canadense para a gestação (BJSM)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=2019+Canadian+guideline+for+physical+activity+throughout+pregnancy',
      },
      {
        nivel: 'A',
        titulo: 'Davenport et al., 2025 — Diretriz canadense do 1º ano pós-parto (BJSM)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/40139673/',
      },
      {
        nivel: 'A',
        titulo:
          'BJSM 2025 — Exercício pós-parto, assoalho pélvico e diástase (meta-análise de 65 estudos)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/39694630/',
      },
      {
        nivel: 'A',
        titulo: 'Benjamin et al., 2023 — Intervenções conservadoras para diástase (meta-análise)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/36934466/',
      },
      {
        nivel: 'A',
        titulo: 'Woodley et al., 2020 — Treino do assoalho pélvico (Cochrane)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Pelvic+floor+muscle+training+for+preventing+and+treating+urinary+and+faecal+incontinence+in+antenatal+and+postnatal+women',
      },
    ],
  },
  {
    grupo: 'Idosos, obesidade e doenças crônicas',
    itens: [
      {
        nivel: 'A',
        titulo: 'Izquierdo et al., 2021 — Recomendações ICFSR para idosos (J Nutr Health Aging)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/34409961/',
      },
      {
        nivel: 'A',
        titulo: 'Sherrington et al., 2019 — Exercício e prevenção de quedas (Cochrane)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Exercise+for+preventing+falls+in+older+people+living+in+the+community+Sherrington+2019',
      },
      {
        nivel: 'A',
        titulo: 'Donnelly et al., 2009 — ACSM: atividade física e emagrecimento (MSSE)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Appropriate+physical+activity+intervention+strategies+for+weight+loss+and+prevention+of+weight+regain+for+adults',
      },
      {
        nivel: 'A',
        titulo: 'Diretriz Brasileira de Hipertensão Arterial 2025 (Arq Bras Cardiol)',
        url: 'https://www.scielo.br/j/abc/a/BXT7Vk4B9VKQnJFsJhgJ4Hn/',
      },
      {
        nivel: 'A',
        titulo: 'Edwards et al., 2023 — Tipos de treino e pressão arterial (BJSM)',
        url: 'https://bjsm.bmj.com/content/bjsports/57/20/1317.full.pdf',
      },
      {
        nivel: 'A',
        titulo: 'Kanaley et al., 2022 — ACSM: exercício no diabetes tipo 2 (MSSE)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Exercise+Physical+Activity+in+Individuals+with+Type+2+Diabetes+A+Consensus+Statement+from+the+American+College+of+Sports+Medicine',
      },
    ],
  },
  {
    grupo: 'Dores, adolescentes e avaliação',
    itens: [
      {
        nivel: 'A',
        titulo: 'Owen et al., 2020 — Melhores exercícios para dor lombar (BJSM)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Which+specific+modes+of+exercise+training+are+most+effective+for+treating+low+back+pain',
      },
      {
        nivel: 'B',
        titulo: 'Silbernagel et al., 2007 — Modelo de monitoramento da dor (Am J Sports Med)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Continued+sports+activity+using+a+pain-monitoring+model',
      },
      {
        nivel: 'A',
        titulo: 'Lloyd et al., 2014 — Consenso internacional de treino de força para jovens (BJSM)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Position+statement+on+youth+resistance+training+the+2014+International+Consensus',
      },
      {
        nivel: 'A',
        titulo: 'Cruz-Jentoft et al., 2019 — EWGSOP2, sarcopenia (Age Ageing)',
        url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Sarcopenia+revised+European+consensus+on+definition+and+diagnosis',
      },
    ],
  },
];
