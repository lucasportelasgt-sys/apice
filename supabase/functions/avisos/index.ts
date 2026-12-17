// @ts-nocheck
// ARQUIVO GERADO: não edite. A fonte está em supabase/funcoes-fonte/; gere de novo com
// "npm run funcoes -w supabase". Para publicar: copie tudo e cole no editor da função no Supabase.


// ../packages/motor/src/engine.js
var module = void 0;
(function(root) {
  "use strict";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v) => {
    const n = parseFloat(String(v ?? "").replace(",", "."));
    return isFinite(n) ? n : null;
  };
  const uniq = (arr) => Array.from(new Set(arr));
  const round = (v, step) => Math.round(v / step) * step;
  const EQ_NOMES2 = {
    halter: "Halteres",
    kettlebell: "Kettlebell",
    elastico: "Elásticos/miniband",
    barra: "Barra e anilhas",
    maquina: "Máquinas",
    cabo: "Polia/cabo",
    banco: "Banco",
    barra_fixa: "Barra fixa",
    bola: "Medicine ball/roda",
    bike: "Bicicleta",
    esteira: "Esteira",
    eliptico: "Elíptico",
    remo: "Remo ergômetro",
    corda: "Corda de pular",
    step: "Step/caixa"
  };
  const LOCAIS2 = {
    academia: { nome: "Academia completa", base: ["halter", "kettlebell", "elastico", "barra", "maquina", "cabo", "banco", "barra_fixa", "bola", "bike", "esteira", "eliptico", "remo", "corda", "step"], opcoes: [] },
    casa: { nome: "Casa com pouco material", base: [], opcoes: ["halter", "elastico", "kettlebell", "barra_fixa", "banco", "bike", "esteira", "corda", "step"] },
    peso_corporal: { nome: "Só peso do corpo", base: [], opcoes: [] },
    ar_livre: { nome: "Ao ar livre", base: ["banco"], opcoes: ["barra_fixa", "elastico", "corda"] }
  };
  const MUSCULOS2 = { pe: "Peito", co: "Costas", om: "Ombros", bi: "Bíceps", tr: "Tríceps", qu: "Quadríceps", po: "Posteriores", gl: "Glúteos", pa: "Panturrilhas", ab: "Core" };
  const PADROES2 = {
    agachar: "Agachar",
    quadril: "Dobrar o quadril",
    unilateral: "Unilateral de pernas",
    gluteo: "Glúteos",
    emp_h: "Empurrar à frente",
    emp_v: "Empurrar para cima",
    pux_h: "Puxar à frente (remada)",
    pux_v: "Puxar de cima",
    quad_iso: "Quadríceps (isolado)",
    post_iso: "Posteriores (isolado)",
    peito_iso: "Peito (isolado)",
    ombro_iso: "Ombro lateral",
    ombro_post: "Ombro posterior e manguito",
    biceps: "Bíceps",
    triceps: "Tríceps",
    panturrilha: "Panturrilha",
    core_ae: "Core anti-extensão",
    core_ar: "Core anti-rotação",
    core_flex: "Core flexão",
    carregar: "Carregar",
    trapezio: "Trapézio",
    adutor: "Adutores",
    potencia: "Potência",
    equilibrio: "Equilíbrio",
    assoalho: "Assoalho pélvico",
    respiracao: "Respiração",
    core_prof: "Core profundo",
    isometria: "Isometria (pressão arterial)"
  };
  const EX2 = [];
  function X(id, n, p, m, s, eq, lv, f, d, o) {
    o = o || {};
    const ex = { id, n, p, m: m ? m.split(" ") : [], s: s ? s.split(" ") : [], eq: eq || "", lv, f: f ? f.split(" ") : [], d, u: o.u || "r", pr: o.pr || 2, reg: !!o.reg };
    if (o.novo) ex.novo = true;
    EX2.push(ex);
  }
  X("agach_cadeira", "Sentar e levantar da cadeira", "agachar", "qu gl", "ab", "", 1, "", "Pés na largura do quadril; incline o tronco à frente e levante sem impulso das mãos. Sente devagar.", { reg: true, pr: 2 });
  X("agach_caixa", "Agachamento na caixa (tocar o banco)", "agachar", "qu gl", "po", "", 1, "", "Quadril para trás e joelhos na direção dos pés; toque o banco de leve e suba.", { pr: 2 });
  X("agach_livre", "Agachamento livre (peso corporal)", "agachar", "qu gl", "ab", "", 1, "", "Desça até onde mantiver a coluna neutra e os calcanhares no chão.", { pr: 3 });
  X("agach_goblet", "Agachamento goblet", "agachar", "qu gl", "ab co", "halter|kettlebell", 1, "", "Segure o peso junto ao peito e desça entre as pernas com o tronco alto.", { pr: 3 });
  X("agach_elastico", "Agachamento com elástico", "agachar", "qu gl", "", "elastico", 1, "", "Pise no elástico e segure na altura dos ombros; suba empurrando o chão.", { pr: 2 });
  X("agach_barra", "Agachamento livre com barra", "agachar", "qu gl", "po ab", "barra", 2, "axial valsalva lombar", "Barra no trapézio, pés na largura dos ombros; desça com controle e suba soltando o ar.", { pr: 3 });
  X("agach_smith", "Agachamento no Smith", "agachar", "qu gl", "", "maquina", 1, "axial", "Pés um pouco à frente da barra; desça até a coxa ficar paralela ao chão.", { pr: 2 });
  X("leg_press", "Leg press 45°", "agachar", "qu gl", "po", "maquina", 1, "", "Lombar sempre encostada; desça só até onde o quadril não sai do banco.", { pr: 3 });
  X("hack", "Agachamento hack na máquina", "agachar", "qu gl", "", "maquina", 2, "joelho", "Costas apoiadas; desça controlando e não trave os joelhos no topo.", { pr: 2 });
  X("agach_sumo", "Agachamento sumô com halter", "agachar", "qu gl", "po", "halter|kettlebell", 1, "", "Pés afastados e apontados para fora; peso entre as pernas.", { pr: 2 });
  X("agach_frontal", "Agachamento frontal com barra", "agachar", "qu gl", "ab", "barra", 3, "axial valsalva", "Barra na frente dos ombros com cotovelos altos.", { pr: 2 });
  X("hinge_bastao", "Hip hinge com bastão (educativo)", "quadril", "po gl", "", "", 1, "", "Bastão encostado na cabeça, costas e sacro; leve o quadril para trás sem perder os 3 pontos.", { reg: true, pr: 1 });
  X("stiff_halter", "Stiff com halteres", "quadril", "po gl", "co", "halter", 1, "", "Joelhos levemente dobrados; leve o quadril para trás e desça os pesos rente às pernas.", { pr: 3 });
  X("rdl_barra", "Levantamento terra romeno com barra", "quadril", "po gl", "co", "barra", 2, "axial lombar", "Barra rente às coxas e coluna neutra; desça até sentir alongar o posterior.", { pr: 3 });
  X("terra", "Levantamento terra convencional", "quadril", "po gl qu", "co ab", "barra", 3, "axial valsalva lombar", "Barra sobre o meio do pé; empurre o chão com as costas neutras.", { pr: 2 });
  X("kb_terra", "Levantamento terra com kettlebell", "quadril", "po gl", "qu", "kettlebell|halter", 1, "", "Peso entre os pés; empurre o chão e estenda o quadril no topo.", { pr: 2 });
  X("good_morning_el", "Bom-dia com elástico", "quadril", "po gl", "", "elastico", 1, "", "Elástico sob os pés e atrás do pescoço; incline o tronco com a coluna neutra.", { pr: 1 });
  X("stiff_uni", "Stiff unilateral (peso corporal)", "quadril", "po gl", "ab", "", 2, "equilibrio", "Use a mão na parede no início; quadril alinhado ao descer.", { pr: 2 });
  X("stiff_uni_halter", "Stiff unilateral com halter", "quadril", "po gl", "ab", "halter|kettlebell", 2, "equilibrio", "Peso na mão oposta à perna de apoio; quadril alinhado.", { pr: 2 });
  X("hiperextensao", "Extensão de quadril no banco romano 45°", "quadril", "po gl", "co", "maquina", 1, "prono", "Movimento pelo quadril, sem hiperestender a lombar no topo.", { pr: 1 });
  X("ponte_hinge", "Ponte com pausa (educativo de quadril)", "quadril", "gl po", "", "", 1, "supino solo", "Suba o quadril, segure 3 s e desça devagar.", { reg: true, pr: 1 });
  X("cadeira_flexora", "Cadeira flexora", "post_iso", "po", "", "maquina", 1, "", "Eixo da máquina alinhado ao joelho; flexione e controle a volta.", { pr: 3 });
  X("mesa_flexora", "Mesa flexora", "post_iso", "po", "", "maquina", 1, "prono", "Quadril encostado no banco durante todo o movimento.", { pr: 2 });
  X("flexora_el", "Flexão de joelho com elástico (em pé)", "post_iso", "po", "", "elastico", 1, "", "Elástico no tornozelo; dobre o joelho sem mexer a coxa.", { pr: 1 });
  X("ponte_deslize", "Ponte com deslize dos pés (toalha)", "post_iso", "po gl", "", "", 2, "supino solo", "Em ponte, deslize os calcanhares para frente e traga de volta.", { pr: 2 });
  X("nordico", "Flexão nórdica assistida", "post_iso", "po", "", "", 3, "solo joelho", "Joelhos no chão e pés presos; desça devagar e use as mãos para voltar.", { pr: 2 });
  X("cadeira_ext", "Cadeira extensora", "quad_iso", "qu", "", "maquina", 1, "", "Com dor no joelho, use só a amplitude sem dor.", { pr: 3 });
  X("ext_joelho_el", "Extensão de joelho com elástico (sentado)", "quad_iso", "qu", "", "elastico", 1, "", "Sentado, estenda o joelho e segure 2 s no topo.", { pr: 2 });
  X("ext_joelho_iso", "Extensão de joelho sentado com 3 s no topo", "quad_iso", "qu", "", "", 1, "", "Estenda o joelho, contraia a coxa por 3 s e desça devagar.", { reg: true, pr: 1 });
  X("ponte", "Elevação de quadril (ponte)", "gluteo", "gl", "po ab", "", 1, "supino solo", "Pés perto do quadril; suba até alinhar ombro, quadril e joelho e contraia o glúteo.", { pr: 2 });
  X("ponte_uni", "Ponte unilateral", "gluteo", "gl", "po", "", 2, "supino solo", "Uma perna estendida; quadril nivelado na subida.", { pr: 2 });
  X("hip_thrust_sofa", "Hip thrust com costas no banco ou sofá", "gluteo", "gl", "po", "", 1, "solo", "Escápulas apoiadas; suba o quadril sem arquear a lombar.", { pr: 2 });
  X("hip_thrust_halter", "Hip thrust com halter", "gluteo", "gl", "po", "halter+banco", 1, "solo", "Halter sobre o quadril; queixo levemente para baixo na subida.", { pr: 3 });
  X("hip_thrust_barra", "Hip thrust com barra", "gluteo", "gl", "po", "barra+banco", 2, "solo", "Barra acolchoada sobre o quadril; trave o glúteo 1 s no topo.", { pr: 3 });
  X("abdutora", "Cadeira abdutora", "gluteo", "gl", "", "maquina", 1, "", "Tronco levemente inclinado à frente para mais glúteo.", { pr: 2 });
  X("abducao_band", "Abdução de quadril com miniband (em pé)", "gluteo", "gl", "", "elastico", 1, "", "Apoie a mão na parede; afaste a perna sem inclinar o tronco.", { pr: 2 });
  X("ostra", "Ostra com miniband (deitado de lado)", "gluteo", "gl", "", "elastico", 1, "solo", "Deitada(o) de lado, joelhos dobrados; abra o joelho de cima sem girar o quadril.", { pr: 1 });
  X("caminhada_lat", "Caminhada lateral com miniband", "gluteo", "gl", "", "elastico", 1, "", "Joelhos levemente dobrados; passos curtos mantendo a tensão no elástico.", { pr: 1 });
  X("coice_cabo", "Extensão de quadril no cabo (coice)", "gluteo", "gl", "po", "cabo", 1, "", "Tronco firme; leve a perna para trás sem arquear a lombar.", { pr: 2 });
  X("abducao_lado", "Abdução de quadril deitado de lado", "gluteo", "gl", "", "", 1, "solo", "Perna de cima reta e levemente para trás; suba sem girar o quadril.", { pr: 1 });
  X("ext_quadril_4ap", "Extensão de quadril em 4 apoios", "gluteo", "gl", "", "", 1, "solo", "Joelho dobrado a 90°; empurre o pé em direção ao teto.", { pr: 1 });
  X("afundo_apoio", "Afundo com apoio (mão na parede ou cadeira)", "unilateral", "qu gl", "", "", 1, "", "Passo longo; desça o joelho de trás em direção ao chão com o tronco alto.", { pr: 2 });
  X("afundo", "Afundo estático", "unilateral", "qu gl", "", "", 1, "equilibrio", "Tronco alto; desça na vertical.", { pr: 2 });
  X("afundo_halter", "Afundo com halteres", "unilateral", "qu gl", "", "halter|kettlebell", 2, "equilibrio", "Pesos ao lado do corpo; desça na vertical.", { pr: 3 });
  X("afundo_reverso", "Afundo reverso (passo para trás)", "unilateral", "qu gl", "", "", 1, "equilibrio", "Mais gentil para o joelho que o afundo à frente.", { pr: 2 });
  X("bulgaro", "Agachamento búlgaro", "unilateral", "qu gl", "", "", 2, "equilibrio joelho", "Pé de trás no banco; desça na vertical.", { pr: 3 });
  X("bulgaro_halter", "Agachamento búlgaro com halteres", "unilateral", "qu gl", "", "halter|kettlebell", 2, "equilibrio joelho", "Pé de trás no banco e pesos ao lado do corpo.", { pr: 3 });
  X("step_up", "Subida no degrau ou banco", "unilateral", "qu gl", "", "", 1, "", "Pé inteiro no degrau; suba com a perna da frente, sem impulso da de trás.", { pr: 2 });
  X("step_up_halter", "Subida no banco com halteres", "unilateral", "qu gl", "", "halter|kettlebell", 2, "equilibrio", "Degrau na altura do joelho ou abaixo.", { pr: 2 });
  X("passada", "Passada andando", "unilateral", "qu gl", "", "", 2, "equilibrio joelho", "Passos longos e controlados; tronco alto.", { pr: 2 });
  X("agach_uni_caixa", "Agachamento unilateral na caixa", "unilateral", "qu gl", "", "", 3, "equilibrio joelho", "Sente na caixa com uma perna e levante sem impulso.", { pr: 1 });
  X("leg_press_uni", "Leg press unilateral", "unilateral", "qu gl", "", "maquina", 1, "", "Ótimo para quem tem pouco equilíbrio.", { pr: 2 });
  X("flex_parede", "Flexão de braço na parede", "emp_h", "pe tr", "om", "", 1, "", "Corpo reto como uma prancha; aproxime o peito da parede.", { reg: true, pr: 1 });
  X("flex_inclinada", "Flexão inclinada (mãos no banco ou mesa)", "emp_h", "pe tr", "om ab", "", 1, "", "Quanto mais alto o apoio, mais fácil.", { pr: 2 });
  X("flex_joelhos", "Flexão com joelhos apoiados", "emp_h", "pe tr", "om", "", 1, "solo punho", "Linha reta dos joelhos à cabeça.", { pr: 2 });
  X("flexao", "Flexão de braço", "emp_h", "pe tr", "om ab", "", 2, "solo punho pressaoAbd", "Cotovelos a cerca de 45° do corpo; peito quase toca o chão.", { pr: 3 });
  X("flex_pes_elev", "Flexão com pés elevados", "emp_h", "pe tr", "om", "", 3, "solo punho pressaoAbd", "Pés no banco; mantenha o quadril alinhado.", { pr: 2 });
  X("supino_halter", "Supino reto com halteres", "emp_h", "pe tr", "om", "halter+banco", 1, "supino", "Escápulas encaixadas; desça os pesos até a linha do peito.", { pr: 3 });
  X("supino_incl_halter", "Supino inclinado com halteres", "emp_h", "pe tr", "om", "halter+banco", 1, "", "Banco a 30–45°; boa opção para quem não pode deitar reto.", { pr: 3 });
  X("supino_barra", "Supino reto com barra", "emp_h", "pe tr", "om", "barra+banco", 2, "supino valsalva ombro", "Pés firmes, escápulas encaixadas; barra desce até o meio do peito.", { pr: 3 });
  X("supino_maquina", "Supino sentado na máquina", "emp_h", "pe tr", "om", "maquina", 1, "", "Pegadas na linha do peito; empurre sem tirar as costas do banco.", { pr: 3 });
  X("supino_elastico", "Supino em pé com elástico", "emp_h", "pe tr", "om", "elastico", 1, "", "Elástico ancorado atrás, na altura do peito; empurre à frente.", { pr: 2 });
  X("supino_chao", "Supino no chão com halteres", "emp_h", "pe tr", "", "halter", 1, "supino solo", "Cotovelos tocam o chão de leve a cada repetição.", { pr: 2 });
  X("voador", "Voador (peck deck)", "peito_iso", "pe", "", "maquina", 1, "", "Cotovelos levemente dobrados; feche os braços à frente do peito.", { pr: 2 });
  X("crossover", "Crucifixo no cabo (crossover)", "peito_iso", "pe", "", "cabo", 1, "", "Passo à frente; braços em arco até se encontrarem.", { pr: 2 });
  X("crucifixo_incl", "Crucifixo inclinado com halteres", "peito_iso", "pe", "", "halter+banco", 1, "ombro", "Desça só até sentir alongar o peito, sem dor no ombro.", { pr: 1 });
  X("crucifixo_el", "Crucifixo em pé com elástico", "peito_iso", "pe", "", "elastico", 1, "", "Elástico atrás das costas; feche os braços à frente.", { pr: 1 });
  X("desenv_halter", "Desenvolvimento com halteres sentado", "emp_v", "om", "tr", "halter+banco", 1, "overhead ombro", "Costas apoiadas; suba os pesos sem arquear a lombar.", { pr: 3 });
  X("desenv_halter_pe", "Desenvolvimento com halteres em pé", "emp_v", "om", "tr ab", "halter", 1, "overhead ombro", "Glúteos e abdômen firmes durante a subida.", { pr: 2 });
  X("desenv_maquina", "Desenvolvimento na máquina", "emp_v", "om", "tr", "maquina", 1, "overhead", "Pegadas um pouco abaixo da linha dos ombros.", { pr: 3 });
  X("desenv_barra", "Desenvolvimento militar com barra (em pé)", "emp_v", "om", "tr ab", "barra", 2, "overhead axial valsalva ombro", "Barra sobe rente ao rosto; trave glúteos e abdômen.", { pr: 2 });
  X("landmine", "Landmine press (meia barra)", "emp_v", "om pe", "tr", "barra", 1, "", "Empurre em diagonal: ângulo amigável para o ombro.", { pr: 2 });
  X("desenv_elastico", "Desenvolvimento com elástico", "emp_v", "om", "tr", "elastico", 1, "overhead", "Pise no elástico e empurre acima da cabeça.", { pr: 2 });
  X("pike", "Flexão pike", "emp_v", "om", "tr", "", 2, "overhead invertido solo punho ombro", "Quadril alto; a cabeça desce entre as mãos.", { pr: 2 });
  X("desenv_improv", "Desenvolvimento com garrafas ou mochila", "emp_v", "om", "tr", "", 1, "overhead", "Use garrafas cheias ou mochila com livros.", { reg: true, pr: 1 });
  X("elev_lateral", "Elevação lateral com halteres", "ombro_iso", "om", "", "halter", 1, "", "Suba até a linha dos ombros com cotovelos levemente dobrados.", { pr: 3 });
  X("elev_lateral_cabo", "Elevação lateral no cabo", "ombro_iso", "om", "", "cabo", 1, "", "Cabo por trás do corpo; suba até a linha do ombro.", { pr: 2 });
  X("elev_lateral_el", "Elevação lateral com elástico", "ombro_iso", "om", "", "elastico", 1, "", "Pise no elástico; suba devagar.", { pr: 2 });
  X("elev_lateral_garrafa", "Elevação lateral com garrafas d’água", "ombro_iso", "om", "", "", 1, "", "Movimento lento; pare na linha dos ombros.", { reg: true, pr: 1 });
  X("face_pull", "Face pull (cabo ou elástico)", "ombro_post", "om co", "", "cabo|elastico", 1, "", "Puxe em direção ao rosto abrindo os cotovelos; ótimo para a saúde do ombro.", { pr: 3 });
  X("crucifixo_inverso", "Crucifixo inverso com halteres", "ombro_post", "om co", "", "halter", 1, "", "Tronco inclinado à frente; abra os braços sem encolher os ombros.", { pr: 2 });
  X("crucifixo_inv_maq", "Crucifixo inverso na máquina", "ombro_post", "om co", "", "maquina", 1, "", "Peito apoiado; abra os braços em arco.", { pr: 2 });
  X("rot_externa", "Rotação externa de ombro com elástico", "ombro_post", "om", "", "elastico", 1, "", "Cotovelo colado ao corpo a 90°; gire o antebraço para fora.", { pr: 2 });
  X("pull_apart", "Abertura de braços com elástico (pull-apart)", "ombro_post", "om co", "", "elastico", 1, "", "Braços estendidos à frente; abra até o elástico tocar o peito.", { pr: 2 });
  X("ytw", "Y-T-W deitado de bruços", "ombro_post", "om co", "", "", 1, "prono solo", "Testa apoiada; eleve os braços formando Y, T e W.", { pr: 1 });
  X("ytw_pe", "Y-T-W em pé com tronco inclinado", "ombro_post", "om co", "", "", 1, "", "Quadril para trás e costas retas; braços desenham Y, T e W.", { pr: 1 });
  X("remada_baixa", "Remada baixa (cabo ou máquina)", "pux_h", "co", "bi om", "cabo|maquina", 1, "", "Peito alto; leve os cotovelos para trás e aproxime as escápulas.", { pr: 3 });
  X("remada_apoio", "Remada na máquina com apoio no peito", "pux_h", "co", "bi om", "maquina", 1, "", "O apoio no peito protege a lombar.", { pr: 3 });
  X("remada_uni", "Remada unilateral com halter", "pux_h", "co", "bi om", "halter|kettlebell", 1, "", "Mão e joelho no banco ou mão na cadeira; puxe o peso em direção ao quadril.", { pr: 3 });
  X("remada_curvada", "Remada curvada com barra", "pux_h", "co", "bi om po", "barra", 2, "lombar axial", "Tronco inclinado e coluna neutra; puxe a barra até o umbigo.", { pr: 2 });
  X("remada_elastico", "Remada com elástico", "pux_h", "co", "bi", "elastico", 1, "", "Elástico na altura do peito; puxe sem encolher os ombros.", { pr: 2 });
  X("remada_austral", "Remada australiana (barra baixa ou mesa firme)", "pux_h", "co", "bi ab", "", 1, "solo", "Corpo reto; puxe o peito até a barra ou a borda de uma mesa bem firme.", { pr: 2 });
  X("remada_mochila", "Remada unilateral com mochila (apoio na cadeira)", "pux_h", "co", "bi", "", 1, "", "Mochila com livros ou garrafas; apoie a outra mão na cadeira.", { pr: 1 });
  X("remada_incl", "Remada com peito apoiado no banco inclinado", "pux_h", "co", "bi om", "halter+banco", 1, "prono", "Peito no banco a 30–45°; puxe os pesos até a linha das costelas.", { pr: 2 });
  X("puxada", "Puxada frontal (pulldown)", "pux_v", "co", "bi", "cabo|maquina", 1, "", "Puxe a barra até o alto do peito sem jogar o tronco para trás.", { pr: 3 });
  X("puxada_neutra", "Puxada com pegada neutra", "pux_v", "co", "bi", "cabo|maquina", 1, "", "Palmas uma de frente para a outra; cotovelos descem rente ao corpo.", { pr: 2 });
  X("puxada_el", "Puxada alta com elástico", "pux_v", "co", "bi", "elastico", 1, "", "Elástico preso no alto da porta; puxe os cotovelos em direção às costelas.", { pr: 2 });
  X("barra_assist", "Barra fixa assistida (elástico ou máquina)", "pux_v", "co", "bi", "barra_fixa|maquina", 2, "", "Use o elástico no pé ou joelho; suba até o queixo passar a barra.", { pr: 2 });
  X("barra_neg", "Barra fixa negativa (descida lenta)", "pux_v", "co", "bi", "barra_fixa", 1, "ombro", "Suba com ajuda de um banco e desça em 3–5 s.", { pr: 2 });
  X("barra_fixa", "Barra fixa", "pux_v", "co", "bi", "barra_fixa", 3, "ombro", "Comece com os braços estendidos e suba até o queixo passar a barra.", { pr: 3 });
  X("pullover_cabo", "Pullover no cabo (braços estendidos)", "pux_v", "co", "", "cabo", 1, "", "Braços quase retos; traga a barra até as coxas.", { pr: 1 });
  X("puxada_toalha", "Puxada com toalha (isometria em pé)", "pux_v", "co", "", "", 1, "", "Toalha acima da cabeça, puxe as pontas para fora e traga os cotovelos às costelas sem soltar a tensão.", { reg: true, pr: 1 });
  X("superman_puxada", "Superman com puxada (de bruços)", "pux_v", "co", "gl", "", 1, "prono solo", "De bruços, braços à frente; puxe os cotovelos para trás como numa puxada.", { pr: 1 });
  X("rosca_halter", "Rosca direta com halteres", "biceps", "bi", "", "halter", 1, "", "Cotovelos fixos ao lado do corpo; desça devagar.", { pr: 3 });
  X("rosca_martelo", "Rosca martelo", "biceps", "bi", "", "halter|kettlebell", 1, "", "Palmas viradas uma para a outra.", { pr: 2 });
  X("rosca_barra", "Rosca direta com barra", "biceps", "bi", "", "barra", 1, "", "Sem balançar o tronco.", { pr: 2 });
  X("rosca_cabo", "Rosca no cabo", "biceps", "bi", "", "cabo", 1, "", "Tensão constante; cotovelos parados.", { pr: 2 });
  X("rosca_el", "Rosca com elástico", "biceps", "bi", "", "elastico", 1, "", "Pise no elástico; suba e desça devagar.", { pr: 2 });
  X("rosca_mochila", "Rosca com mochila ou galão", "biceps", "bi", "", "", 1, "", "Use uma mochila com livros ou um galão de água.", { reg: true, pr: 1 });
  X("triceps_polia", "Tríceps na polia (corda ou barra)", "triceps", "tr", "", "cabo", 1, "", "Cotovelos colados ao corpo; estenda até o fim.", { pr: 3 });
  X("triceps_frances", "Tríceps francês com halter (sentado)", "triceps", "tr", "", "halter", 1, "overhead", "Cotovelos apontando para cima; desça o peso atrás da cabeça.", { pr: 2 });
  X("triceps_el", "Tríceps com elástico", "triceps", "tr", "", "elastico", 1, "", "Elástico preso no alto; estenda os cotovelos.", { pr: 2 });
  X("mergulho_banco", "Mergulho no banco", "triceps", "tr", "pe om", "", 2, "ombro punho", "Desça só até os cotovelos a 90°; ombros longe das orelhas.", { pr: 2 });
  X("flex_fechada", "Flexão fechada (mãos próximas)", "triceps", "tr", "pe", "", 2, "solo punho", "Cotovelos rentes ao corpo; faça inclinada se precisar.", { pr: 2 });
  X("triceps_testa", "Tríceps testa com halteres", "triceps", "tr", "", "halter+banco", 1, "supino", "Cotovelos apontam para o teto; desça os pesos ao lado da cabeça.", { pr: 2 });
  X("triceps_cadeira", "Tríceps na cadeira com pés perto (fácil)", "triceps", "tr", "", "", 1, "punho", "Pés perto da cadeira e joelhos dobrados; desça pouco.", { reg: true, pr: 1 });
  X("pant_pe", "Elevação de panturrilha em pé (no degrau)", "panturrilha", "pa", "", "", 1, "", "Mão na parede; desça o calcanhar abaixo do degrau e suba até o fim.", { pr: 2 });
  X("pant_maquina", "Panturrilha na máquina", "panturrilha", "pa", "", "maquina", 1, "", "Pausa de 1 s em cima e embaixo.", { pr: 3 });
  X("pant_uni", "Panturrilha unilateral", "panturrilha", "pa", "", "", 2, "equilibrio", "Uma perna de cada vez, com apoio da mão.", { pr: 2 });
  X("pant_sentado", "Panturrilha sentado (peso nos joelhos)", "panturrilha", "pa", "", "halter|maquina", 1, "", "Halter ou anilha sobre os joelhos.", { pr: 1 });
  X("prancha", "Prancha frontal (antebraços)", "core_ae", "ab", "", "", 1, "solo pressaoAbd", "Cotovelos sob os ombros e glúteos contraídos; não deixe o quadril cair.", { u: "s", pr: 3 });
  X("prancha_incl", "Prancha inclinada (mãos no banco)", "core_ae", "ab", "", "", 1, "", "Versão mais leve, segura para gestantes e iniciantes.", { u: "s", pr: 2 });
  X("dead_bug", "Dead bug", "core_ae", "ab", "", "", 1, "supino solo", "Lombar encostada no chão; estenda braço e perna opostos devagar.", { pr: 2 });
  X("bird_dog", "Bird-dog (perdigueiro)", "core_ae", "ab", "gl", "", 1, "solo", "Em 4 apoios, estenda braço e perna opostos sem girar o quadril; segure 5–10 s.", { pr: 3 });
  X("rollout", "Rollout com roda abdominal", "core_ae", "ab", "", "bola", 3, "solo pressaoAbd lombar", "Comece de joelhos e com amplitude curta.", { pr: 2 });
  X("prancha_parede", "Prancha na parede (em pé)", "core_ae", "ab", "", "", 1, "", "Antebraços na parede e corpo inclinado; abdômen firme.", { reg: true, u: "s", pr: 1 });
  X("pallof", "Pallof press (cabo ou elástico)", "core_ar", "ab", "", "cabo|elastico", 1, "", "De lado para a âncora, empurre as mãos à frente sem deixar o tronco girar.", { pr: 3 });
  X("prancha_lat_joelho", "Prancha lateral com joelhos apoiados", "core_ar", "ab", "gl", "", 1, "solo", "Quadril alto e alinhado com ombros e joelhos.", { u: "s", pr: 2 });
  X("prancha_lateral", "Prancha lateral", "core_ar", "ab", "gl", "", 2, "solo", "Cotovelo sob o ombro; corpo em linha reta.", { u: "s", pr: 3 });
  X("prancha_lat_parede", "Prancha lateral na parede (em pé)", "core_ar", "ab", "", "", 1, "", "Antebraço na parede, pés afastados dela; quadril alinhado.", { reg: true, u: "s", pr: 1 });
  X("lenhador", "Lenhador com elástico ou cabo", "core_ar", "ab", "om", "elastico|cabo", 2, "rotacao", "Gire a partir do quadril, com os braços firmes.", { pr: 1 });
  X("curl_up", "Curl-up de McGill", "core_flex", "ab", "", "", 1, "supino solo", "Uma perna dobrada e mãos sob a lombar; eleve só a cabeça e os ombros alguns centímetros.", { pr: 3 });
  X("crunch", "Abdominal supra (crunch)", "core_flex", "ab", "", "", 1, "supino solo flexTronco pressaoAbd", "Suba até tirar as escápulas do chão; não puxe o pescoço.", { pr: 1 });
  X("farmer", "Caminhada do fazendeiro", "carregar", "ab", "co om", "halter|kettlebell", 1, "", "Pesos ao lado do corpo, ombros baixos, passos curtos e firmes.", { u: "m", pr: 3 });
  X("suitcase", "Carregar peso de um lado só (suitcase)", "carregar", "ab", "", "halter|kettlebell", 1, "", "Não deixe o tronco inclinar para o lado do peso.", { u: "m", pr: 2 });
  X("carry_mochila", "Caminhar carregando mochila ou sacolas", "carregar", "ab", "", "", 1, "", "Postura alta e passos firmes.", { u: "m", pr: 1 });
  X("sts_rapido", "Sentar e levantar rápido (potência)", "potencia", "qu gl", "", "", 1, "", "Levante o mais rápido possível com segurança e sente devagar, em 3 s.", { reg: true, pr: 3 });
  X("step_rapido", "Subida rápida no degrau", "potencia", "qu gl", "", "", 1, "equilibrio", "Suba rápido e desça devagar, com apoio por perto.", { pr: 2 });
  X("flex_explosiva", "Flexão explosiva na parede ou banco", "potencia", "pe tr", "", "", 1, "", "Empurre rápido para afastar as mãos e volte controlando.", { pr: 1 });
  X("kb_swing", "Kettlebell swing", "potencia", "po gl", "ab", "kettlebell", 2, "balistico lombar", "O movimento vem do quadril, não dos braços; trave o glúteo no topo.", { pr: 3 });
  X("agach_salto", "Agachamento com salto", "potencia", "qu gl", "pa", "", 2, "impacto joelho", "Aterrisse macio, com os joelhos alinhados aos pés.", { pr: 3 });
  X("salto_caixa", "Salto na caixa (descer andando)", "potencia", "qu gl", "", "step|banco", 2, "impacto", "Caixa baixa; desça sempre andando.", { pr: 2 });
  X("arremesso_bola", "Arremesso de medicine ball na parede", "potencia", "pe om ab", "", "bola", 2, "balistico", "Empurre a bola do peito para a parede com força.", { pr: 2 });
  X("salto_horiz", "Salto horizontal com aterrissagem controlada", "potencia", "qu gl", "", "", 2, "impacto joelho", "Segure a aterrissagem por 2 s, joelhos alinhados.", { pr: 2 });
  X("saltitos_lat", "Saltitos laterais sobre uma linha (agilidade)", "potencia", "pa qu", "", "", 1, "impacto", "Contatos rápidos e leves com o chão.", { pr: 1 });
  X("eq_tandem", "Equilíbrio em tandem (um pé à frente do outro)", "equilibrio", "", "", "", 1, "", "Fique perto da parede ou de uma cadeira para se apoiar.", { u: "s", pr: 3 });
  X("eq_unipodal", "Equilíbrio em um pé só", "equilibrio", "", "", "", 1, "", "Apoio por perto; progrida tirando a mão e depois virando a cabeça.", { u: "s", pr: 3 });
  X("eq_marcha", "Caminhada em linha (calcanhar-ponta)", "equilibrio", "", "", "", 1, "", "Olhe para a frente; parede ao lado para segurança.", { u: "p", pr: 2 });
  X("eq_estrela", "Alcance em estrela com um pé", "equilibrio", "", "qu gl", "", 2, "equilibrio", "Apoiado em um pé, toque o outro em 3 direções.", { pr: 2 });
  X("eq_passos", "Passos laterais e cruzados", "equilibrio", "", "", "", 1, "", "Passos controlados, com apoio por perto.", { u: "p", pr: 2 });
  X("assoalho", "Contração do assoalho pélvico (lentas e rápidas)", "assoalho", "", "", "", 1, "", "Contraia como se segurasse o xixi e o gás, sem prender a respiração: 10 lentas (5–10 s) e 10 rápidas.", { pr: 3 });
  X("resp_360", "Respiração diafragmática 360°", "respiracao", "", "", "", 1, "", "Inspire expandindo costelas e abdômen; ao soltar o ar, ative de leve o assoalho e o abdômen profundo.", { pr: 3 });
  X("transverso", "Ativação do transverso em 4 apoios", "core_prof", "ab", "", "", 1, "solo", "Solte o ar e traga o umbigo levemente para dentro sem mexer a coluna; segure 5–10 s.", { pr: 3 });
  X("heel_slide", "Deslize de calcanhar com abdômen ativo", "core_prof", "ab", "", "", 1, "supino solo", "Deitada(o) de costas, deslize um calcanhar mantendo a pelve parada.", { pr: 2 });
  X("transverso_sent", "Ativação do transverso sentada na bola ou cadeira", "core_prof", "ab", "", "", 1, "", "Postura alta; solte o ar trazendo o umbigo levemente para dentro.", { pr: 2 });
  X("iso_parede", "Agachamento isométrico na parede", "isometria", "qu gl", "", "", 1, "", "Costas na parede e joelhos a cerca de 90–100°; respire normalmente o tempo todo.", { u: "s", pr: 3 });
  X("iso_preensao", "Isometria de preensão manual (handgrip ou bolinha)", "isometria", "", "", "", 1, "", "Cerca de 30% da sua força máxima; respire normalmente.", { u: "s", pr: 2 });
  X("toe_tap", "Toque do pé no chão (deitada, joelhos a 90°)", "core_prof", "ab", "", "", 1, "supino solo", "Pernas no ar com joelhos a 90°; solte o ar, ative o transverso e encoste um pé de cada vez no chão sem a lombar sair do chão nem a barriga abaular.", { pr: 2 });
  X("prancha_urso", "Prancha em 4 apoios (joelhos suspensos)", "core_ae", "ab", "", "", 1, "solo", "Em 4 apoios, solte o ar, ative o transverso e tire os joelhos 2–3 cm do chão; segure sem abaular a barriga.", { u: "s", pr: 2 });
  X("dead_bug_ext", "Dead bug com braço e perna estendidos", "core_ae", "ab", "", "", 2, "supino solo", "Lombar encostada no chão; estenda braço e perna opostos até perto do chão, sem abaular a barriga.", { pr: 2 });
  X("leg_press_horiz", "Leg press horizontal", "agachar", "qu gl", "", "maquina", 1, "", "Lombar encostada no banco; empurre a plataforma sem travar os joelhos.", { novo: true, pr: 2 });
  X("pistol", "Agachamento pistol (uma perna, livre)", "unilateral", "qu gl", "ab", "", 3, "joelho equilibrio", "Comece segurando num apoio e descendo até um banco; a outra perna fica à frente.", { novo: true, pr: 1 });
  X("terra_sumo", "Levantamento terra sumô com barra", "quadril", "po gl qu", "co ab", "barra", 3, "axial valsalva lombar", "Pés bem afastados e pontas para fora; mãos por dentro das pernas, peito alto.", { novo: true, pr: 1 });
  X("hip_thrust_maq", "Elevação pélvica na máquina", "gluteo", "gl", "po", "maquina", 1, "", "Costas no apoio e queixo levemente para baixo; suba até alinhar o quadril e segure 1 s.", { novo: true, pr: 2 });
  X("gluteo_maq", "Glúteo na máquina (coice)", "gluteo", "gl", "po", "maquina", 1, "", "Tronco firme no apoio; empurre a plataforma para trás sem arquear a lombar.", { novo: true, pr: 2 });
  X("adutora", "Cadeira adutora", "adutor", "qu", "gl", "maquina", 1, "", "Feche as pernas devagar e controle a volta; use só a amplitude confortável.", { novo: true, pr: 1 });
  X("supino_incl_barra", "Supino inclinado com barra", "emp_h", "pe tr", "om", "barra+banco", 2, "valsalva ombro", "Banco a 30–45°; a barra desce até a parte de cima do peito.", { novo: true, pr: 2 });
  X("paralelas", "Mergulho nas paralelas", "emp_h", "pe tr", "om", "barra_fixa", 3, "ombro punho", "Tronco levemente à frente; desça até os cotovelos a 90°, sem dor no ombro.", { novo: true, pr: 1 });
  X("remada_cavalinho", "Remada cavalinho (barra T)", "pux_h", "co", "bi om po", "barra|maquina", 2, "lombar", "Coluna neutra e joelhos levemente dobrados; puxe até o abdômen.", { novo: true, pr: 2 });
  X("puxada_uni", "Puxada unilateral no cabo", "pux_v", "co", "bi", "cabo", 1, "", "Um braço de cada vez; leve o cotovelo em direção ao quadril.", { novo: true, pr: 2 });
  X("barra_lastro", "Barra fixa com peso extra", "pux_v", "co", "bi", "barra_fixa", 3, "ombro", "Só para quem faz 8 ou mais barras limpas; prenda a anilha num cinto.", { novo: true, pr: 1 });
  X("rosca_scott", "Rosca Scott", "biceps", "bi", "", "maquina|barra+banco", 1, "", "Braços apoiados no banco Scott; desça até quase estender, sem travar o cotovelo.", { novo: true, pr: 2 });
  X("rosca_concentrada", "Rosca concentrada", "biceps", "bi", "", "halter", 1, "", "Sentado, cotovelo apoiado na coxa; suba e desça devagar.", { novo: true, pr: 2 });
  X("encolhimento", "Encolhimento com halteres", "trapezio", "co", "", "halter", 1, "", "Suba os ombros em direção às orelhas sem girar e segure 1 s.", { novo: true, pr: 2 });
  X("encolhimento_barra", "Encolhimento com barra", "trapezio", "co", "", "barra", 1, "", "Barra rente às coxas; suba os ombros sem dobrar os cotovelos.", { novo: true, pr: 1 });
  X("elev_pernas", "Elevação de pernas deitado", "core_flex", "ab", "", "", 2, "supino solo pressaoAbd lombar", "Mãos sob o quadril e lombar encostada no chão; desça as pernas só até onde ela não descolar.", { novo: true, pr: 1 });
  X("elev_pernas_barra", "Elevação de pernas na barra (suspenso)", "core_flex", "ab", "co", "barra_fixa", 3, "pressaoAbd lombar ombro", "Sem balançar; suba os joelhos (mais fácil) ou as pernas estendidas.", { novo: true, pr: 1 });
  const EXI2 = {};
  EX2.forEach((e) => {
    EXI2[e.id] = e;
  });
  const DRA_ETAPAS2 = [
    {
      n: 1,
      nome: "Conexão",
      objetivo: "Coordenar respiração, assoalho pélvico e transverso, sem carga na parede abdominal.",
      criterio: "Ativa assoalho e transverso sem prender a respiração e sem abaulamento, deitada e em 4 apoios, por 2 semanas.",
      itens: [["resp_360", 2, "6–10 respirações"], ["transverso", 2, "8–10 (segurar 5–10 s)"], ["transverso_sent", 2, "8–10 (segurar 5–10 s)"], ["toe_tap", 2, "6–10 cada lado"], ["heel_slide", 2, "8–10 cada lado"], ["ponte", 2, "8–10 lentas, soltando o ar na subida"]]
    },
    {
      n: 2,
      nome: "Core sem carga",
      objetivo: "Estabilidade com alavanca curta: o tronco fica parado enquanto braços e pernas se movem.",
      criterio: "Faz todos os exercícios da etapa sem abaulamento, sem dor e sem perda de urina por 2 semanas.",
      itens: [["dead_bug", 3, "6–8 cada lado, lento"], ["bird_dog", 3, "6–8 (segurar 8–10 s)"], ["prancha_urso", 3, "10–20 s"], ["pallof", 2, "8–10 cada lado"], ["prancha_incl", 3, "15–30 s"], ["prancha_lat_joelho", 2, "15–20 s cada lado"], ["prancha_parede", 3, "20–30 s"]]
    },
    {
      n: 3,
      nome: "Carga progressiva",
      objetivo: "Mais alavanca e carga, mantendo a linha média firme e soltando o ar no esforço.",
      criterio: "Prancha de 30 s, carregamentos e dead bug completo sem abaulamento, sem dor e sem perda de urina.",
      itens: [["dead_bug_ext", 3, "6–8 cada lado"], ["pallof", 3, "10–12 cada lado"], ["suitcase", 3, "20–30 m cada lado"], ["prancha", 3, "15–30 s"], ["prancha_lateral", 2, "20–30 s cada lado"], ["farmer", 3, "30 m"], ["carry_mochila", 3, "30 m"], ["prancha_urso", 3, "20–30 s"]]
    },
    {
      n: 4,
      nome: "Retorno ao abdominal",
      objetivo: "Reintroduzir flexão de tronco e pranchas longas, com controle total.",
      criterio: "Mantém o controle nos treinos e no dia a dia; reavaliar a cada ciclo.",
      itens: [["curl_up", 3, "6–8 (segurar 8–10 s)"], ["prancha", 3, "30–45 s"], ["prancha_lateral", 3, "30–45 s cada lado"], ["pallof", 3, "12 cada lado"], ["rollout", 2, "6–8 curtos"], ["farmer", 3, "30–40 m"], ["dead_bug_ext", 3, "8–10 cada lado"]]
    }
  ];
  const CARDIO2 = [
    { id: "caminhada", n: "Caminhada", eq: "", imp: 0 },
    { id: "caminhada_incl", n: "Caminhada inclinada na esteira", eq: "esteira", imp: 0 },
    { id: "bike", n: "Bicicleta ergométrica", eq: "bike", imp: 0 },
    { id: "eliptico", n: "Elíptico", eq: "eliptico", imp: 0 },
    { id: "remo", n: "Remo ergômetro", eq: "remo", imp: 0, lombar: 1, ombro: 1, punho: 1 },
    { id: "escada", n: "Subida de escadas ou rampa", eq: "", imp: 0, joelho: 1, quadril: 1 },
    { id: "corrida", n: "Corrida ou trote", eq: "", imp: 1 },
    { id: "corda", n: "Pular corda", eq: "corda", imp: 1 },
    { id: "circuito_baixo", n: "Circuito aeróbio sem salto (marcha, step-touch, soco no ar, polichinelo sem salto)", eq: "", imp: 0 },
    { id: "burpee", n: "Circuito de peso corporal com salto (burpee, polichinelo, corrida parada)", eq: "", imp: 1, lombar: 1, punho: 1, ombro: 1 }
  ];
  const OBJETIVOS2 = {
    hipertrofia: "Hipertrofia (ganho de massa muscular)",
    forca: "Força",
    emagrecimento: "Emagrecimento",
    condicionamento: "Condicionamento físico",
    funcional: "Treino funcional",
    saude: "Saúde e se manter ativo",
    autonomia: "Autonomia, equilíbrio e prevenção de quedas"
  };
  const GEST_ABSOLUTAS2 = [
    ["cardio_pulm", "Doença cardíaca ou pulmonar restritiva importante"],
    ["colo", "Colo uterino incompetente ou cerclagem"],
    ["multipla", "Gestação múltipla com risco de parto prematuro (trigêmeos ou mais)"],
    ["sangramento", "Sangramento persistente no 2º ou 3º trimestre"],
    ["placenta", "Placenta prévia após 26 semanas"],
    ["trabalho_parto", "Trabalho de parto prematuro ou bolsa rota"],
    ["preeclampsia", "Pré-eclâmpsia ou hipertensão induzida pela gestação"],
    ["anemia_grave", "Anemia grave"],
    ["rciu", "Restrição de crescimento fetal"],
    ["descontrolado", "Diabetes tipo 1, hipertensão ou tireoide descontrolados"]
  ];
  const GEST_RELATIVAS2 = [
    ["gemelar", "Gestação de gêmeos (após 28 semanas)"],
    ["hist_prematuro", "Histórico de parto prematuro ou perdas gestacionais"],
    ["anemia", "Anemia com sintomas"],
    ["hipertensao_gest", "Hipertensão gestacional controlada"],
    ["dmg", "Diabetes gestacional (o exercício é indicado)"]
  ];
  const PARQ2 = [
    "O médico já disse que você tem problema no coração ou pressão alta?",
    "Sente dor no peito em repouso, nas atividades do dia a dia ou ao se exercitar?",
    "Perdeu o equilíbrio por tontura ou desmaiou nos últimos 12 meses? (responda não se a tontura foi por respiração ofegante no exercício intenso)",
    "Já recebeu diagnóstico de outra doença crônica (além de coração ou pressão alta)?",
    "Usa remédio receitado para alguma doença crônica?",
    "Tem ou teve nos últimos 12 meses problema em osso, articulação ou músculo que possa piorar com atividade física?",
    "O médico já disse que você só deve fazer atividade física com supervisão médica?"
  ];
  const DOR_REGIOES2 = { lombar: "Lombar", joelho: "Joelho", ombro: "Ombro", quadril: "Quadril", punho: "Punho/cotovelo", tornozelo: "Tornozelo/pé", cervical: "Pescoço" };
  const CARGA_TXT = {
    joelho: {
      3: "pistol agach_barra agach_smith hack agach_frontal afundo afundo_halter bulgaro bulgaro_halter step_up_halter passada agach_uni_caixa nordico step_rapido agach_salto salto_caixa salto_horiz saltitos_lat",
      2: "leg_press_horiz terra_sumo agach_livre agach_goblet agach_elastico leg_press agach_sumo afundo_apoio afundo_reverso step_up leg_press_uni cadeira_ext terra sts_rapido eq_estrela flex_joelhos",
      1: "hip_thrust_maq adutora gluteo_maq agach_cadeira agach_caixa ext_joelho_el ext_joelho_iso cadeira_flexora mesa_flexora flexora_el ponte_deslize stiff_halter rdl_barra kb_terra good_morning_el stiff_uni stiff_uni_halter hip_thrust_sofa hip_thrust_halter hip_thrust_barra caminhada_lat iso_parede eq_unipodal eq_passos farmer suitcase carry_mochila pant_pe pant_uni bird_dog transverso prancha_urso ext_quadril_4ap prancha_lat_joelho kb_swing arremesso_bola"
    },
    ombro: {
      3: "supino_incl_barra paralelas barra_lastro elev_pernas_barra desenv_halter desenv_halter_pe desenv_barra pike supino_barra flex_pes_elev crucifixo_incl barra_neg barra_fixa triceps_frances mergulho_banco arremesso_bola flex_explosiva rollout",
      2: "desenv_maquina desenv_elastico desenv_improv landmine supino_halter supino_incl_halter supino_maquina flexao flex_joelhos flex_fechada voador crossover crucifixo_el elev_lateral elev_lateral_cabo elev_lateral_el ytw ytw_pe remada_curvada remada_austral puxada puxada_neutra puxada_el barra_assist pullover_cabo triceps_cadeira prancha_lateral",
      1: "remada_cavalinho puxada_uni supino_elastico supino_chao flex_inclinada flex_parede elev_lateral_garrafa face_pull crucifixo_inverso crucifixo_inv_maq rot_externa pull_apart remada_baixa remada_apoio remada_uni remada_elastico remada_mochila remada_incl puxada_toalha superman_puxada triceps_testa farmer suitcase carry_mochila prancha prancha_urso prancha_lat_joelho prancha_incl lenhador bird_dog kb_swing"
    },
    lombar: {
      3: "terra_sumo agach_barra agach_frontal terra rdl_barra remada_curvada rollout kb_swing desenv_barra",
      2: "remada_cavalinho leg_press_horiz elev_pernas agach_smith leg_press hack stiff_halter stiff_uni stiff_uni_halter kb_terra good_morning_el hiperextensao afundo_halter bulgaro_halter step_up_halter passada hip_thrust_barra desenv_halter_pe crunch lenhador superman_puxada agach_salto salto_caixa salto_horiz arremesso_bola pant_maquina",
      1: "hip_thrust_maq gluteo_maq pistol encolhimento_barra elev_pernas_barra agach_livre agach_goblet agach_elastico agach_sumo agach_caixa afundo afundo_reverso bulgaro step_up remada_uni remada_mochila remada_baixa prancha ytw mesa_flexora nordico ponte_deslize saltitos_lat step_rapido sts_rapido farmer suitcase carry_mochila hip_thrust_halter flexao"
    },
    quadril: {
      3: "terra_sumo pistol agach_barra agach_frontal hack afundo_halter bulgaro bulgaro_halter passada agach_uni_caixa terra agach_salto salto_caixa salto_horiz saltitos_lat",
      2: "leg_press_horiz agach_livre agach_goblet agach_smith leg_press agach_sumo afundo afundo_reverso step_up step_up_halter leg_press_uni rdl_barra stiff_uni stiff_uni_halter kb_swing step_rapido eq_estrela",
      1: "hip_thrust_maq gluteo_maq adutora agach_cadeira agach_caixa agach_elastico afundo_apoio stiff_halter kb_terra good_morning_el hiperextensao ponte_uni hip_thrust_sofa hip_thrust_halter hip_thrust_barra abdutora abducao_band ostra caminhada_lat coice_cabo abducao_lado nordico sts_rapido eq_unipodal pant_uni suitcase iso_parede"
    },
    punho: {
      3: "paralelas pike mergulho_banco flex_explosiva flex_pes_elev",
      2: "terra_sumo barra_lastro supino_incl_barra encolhimento_barra elev_pernas_barra flexao flex_joelhos flex_fechada triceps_cadeira prancha_urso farmer suitcase terra rdl_barra barra_fixa barra_neg rosca_barra kb_swing iso_preensao supino_barra arremesso_bola triceps_frances triceps_testa",
      1: "rosca_scott rosca_concentrada encolhimento remada_cavalinho flex_inclinada flex_parede prancha_incl transverso bird_dog ext_quadril_4ap remada_uni remada_austral rosca_halter rosca_martelo rosca_cabo rosca_el rosca_mochila triceps_polia triceps_el carry_mochila kb_terra stiff_halter supino_halter supino_incl_halter desenv_halter desenv_halter_pe barra_assist puxada puxada_neutra remada_mochila"
    },
    tornozelo: {
      3: "agach_salto salto_caixa salto_horiz saltitos_lat pant_uni",
      2: "pistol step_rapido pant_pe pant_maquina afundo afundo_halter passada bulgaro bulgaro_halter eq_unipodal eq_estrela agach_uni_caixa",
      1: "terra_sumo agach_livre agach_goblet agach_barra agach_frontal agach_sumo afundo_reverso afundo_apoio step_up step_up_halter pant_sentado farmer suitcase carry_mochila caminhada_lat eq_tandem eq_marcha eq_passos sts_rapido stiff_uni stiff_uni_halter"
    },
    cervical: {
      3: "agach_barra desenv_barra pike agach_smith",
      2: "terra_sumo barra_lastro encolhimento encolhimento_barra terra rdl_barra farmer crunch desenv_halter desenv_halter_pe desenv_maquina desenv_elastico desenv_improv arremesso_bola triceps_frances remada_curvada barra_fixa barra_neg agach_frontal",
      1: "elev_pernas_barra suitcase carry_mochila curl_up ytw superman_puxada mesa_flexora hiperextensao prancha prancha_lateral pullover_cabo elev_lateral elev_lateral_cabo elev_lateral_el puxada puxada_el barra_assist"
    }
  };
  const CARGA2 = {};
  Object.entries(CARGA_TXT).forEach(([r, niveis]) => {
    CARGA2[r] = {};
    Object.entries(niveis).forEach(([n, ids]) => ids.split(/\s+/).filter(Boolean).forEach((id) => {
      CARGA2[r][id] = +n;
    }));
  });
  const cargaEm2 = (e, r) => CARGA2[r] && CARGA2[r][e.id] || 0;
  const SEV2 = {
    1: { nome: "leve", max: 3, orient: "Dor de até 3/10: treino normal com monitoramento (até 3/10 durante o exercício e de volta ao normal na manhã seguinte)." },
    2: { nome: "moderada", max: 2, orient: "Dor de 4 a 6/10: saíram os exercícios que carregam muito a região; os que ficaram trazem o aviso de amplitude sem dor." },
    3: { nome: "forte ou recente", max: 1, orient: "Dor de 7/10 ou mais, recente ou após pancada: só exercícios de baixa carga para a região e encaminhamento a médico ou fisioterapeuta. Quando a dor baixar, atualize a anamnese e gere uma nova ficha." }
  };
  const FLAGS_REGIAO = { lombar: ["lombar", "axial", "flexTronco"], joelho: ["joelho", "impacto"], ombro: ["ombro", "overhead"], punho: ["punho"], tornozelo: ["impacto"], quadril: ["impacto"], cervical: ["axial", "overhead"] };
  const MEMBRO_INF = ["lombar", "joelho", "quadril", "tornozelo"];
  const CUIDADO_REG = { joelho: "Joelho: amplitude sem dor", ombro: "Ombro: amplitude sem dor", lombar: "Lombar: coluna neutra, sem dor", quadril: "Quadril: amplitude sem dor", punho: "Punho: pegada sem dor", tornozelo: "Tornozelo: apoio firme, sem dor", cervical: "Pescoço: sem tensão ou dor" };
  const PRIOR_REG = {
    lombar: ["bird_dog", "curl_up", "prancha_lateral", "prancha_lat_joelho", "suitcase"],
    ombro: ["face_pull", "rot_externa", "crucifixo_inverso", "remada_apoio", "supino_chao", "pull_apart"],
    joelho: ["leg_press", "ponte", "hip_thrust_halter", "hip_thrust_sofa", "abdutora", "caminhada_lat", "cadeira_flexora", "iso_parede", "agach_caixa"],
    quadril: ["ponte", "abducao_band", "caminhada_lat", "hip_thrust_halter", "ext_quadril_4ap"],
    punho: ["rosca_martelo", "prancha"],
    tornozelo: ["pant_sentado", "eq_tandem"],
    cervical: ["face_pull", "pull_apart", "rot_externa"]
  };
  const IMPROVISADOS = /* @__PURE__ */ new Set(["puxada_toalha", "remada_mochila", "rosca_mochila", "desenv_improv", "elev_lateral_garrafa", "carry_mochila", "triceps_cadeira", "hip_thrust_sofa", "superman_puxada", "ponte_deslize"]);
  const soElastico = (e) => !!e.eq && e.eq.split("|").every((alt) => alt.split("+").includes("elastico"));
  const foraDaAcademia = (e) => IMPROVISADOS.has(e.id) || soElastico(e);
  const NOME_ACADEMIA = { face_pull: "Face pull no cabo", pallof: "Pallof press no cabo", lenhador: "Lenhador no cabo", barra_assist: "Barra fixa assistida na máquina", remada_baixa: "Remada baixa (cabo ou máquina)" };
  const nomeExercicio2 = (e, ctx) => ctx && ctx.local === "academia" && NOME_ACADEMIA[e.id] || e.n;
  const DICA_ACADEMIA = { barra_assist: "Ajuste o contrapeso da máquina; suba até o queixo passar a barra e desça devagar." };
  const PLANO_B = {
    agachar: ["gluteo", "post_iso", "quad_iso"],
    unilateral: ["gluteo", "post_iso"],
    quadril: ["gluteo", "post_iso"],
    quad_iso: ["gluteo"],
    post_iso: ["gluteo"],
    gluteo: ["post_iso"],
    emp_h: ["peito_iso", "ombro_post"],
    emp_v: ["ombro_post"],
    peito_iso: ["ombro_post"],
    ombro_iso: ["ombro_post"],
    pux_v: ["pux_h", "ombro_post"],
    pux_h: ["ombro_post"],
    core_ae: ["core_ar", "core_prof"],
    core_ar: ["core_ae", "core_prof"],
    core_flex: ["core_ar", "core_ae"],
    carregar: ["core_ar", "core_ae"]
  };
  const DIAG_REG = [
    ["joelho", /condromal|patel|menisc|ligamento cruzado|\blca\b|joelho/],
    ["ombro", /ombro|manguito|supraespinh|subacromial/],
    ["lombar", /lombar|hernia de disco|hernia discal|protrus|ciatic|lombalgia|espondil/],
    ["quadril", /quadril|trocanter|femoroacetabular|coxartrose/],
    ["punho", /punho|cotovelo|carpo|epicondil/],
    ["tornozelo", /tornozelo|fascite|plantar|aquiles|calcane|entorse/],
    ["cervical", /cervical|pescoco/]
  ];
  const PRESC = {
    hipertrofia: { vol: [[8, 10], [10, 16], [12, 20]], repsP: [[8, 12], [6, 10], [6, 10]], repsA: [[10, 15], [10, 15], [10, 15]], rir: [3, 2, 1], pausaP: 120, pausaA: 90, aerob: 90 },
    forca: { vol: [[6, 9], [8, 12], [10, 15]], repsP: [[6, 8], [4, 6], [3, 5]], repsA: [[8, 12], [6, 10], [6, 10]], rir: [3, 2, 2], pausaP: 180, pausaA: 120, aerob: 90 },
    emagrecimento: { vol: [[6, 10], [8, 12], [10, 14]], repsP: [[10, 12], [8, 12], [8, 12]], repsA: [[12, 15], [12, 15], [10, 15]], rir: [3, 2, 2], pausaP: 75, pausaA: 60, aerob: 200 },
    condicionamento: { vol: [[6, 10], [8, 12], [10, 14]], repsP: [[12, 15], [12, 15], [10, 15]], repsA: [[15, 20], [15, 20], [15, 20]], rir: [3, 3, 2], pausaP: 45, pausaA: 30, aerob: 150 },
    funcional: { vol: [[6, 9], [8, 12], [10, 14]], repsP: [[8, 12], [8, 12], [6, 10]], repsA: [[10, 15], [10, 15], [10, 15]], rir: [3, 3, 2], pausaP: 90, pausaA: 60, aerob: 150 },
    saude: { vol: [[4, 6], [6, 10], [8, 12]], repsP: [[10, 15], [8, 12], [8, 12]], repsA: [[12, 15], [12, 15], [12, 15]], rir: [4, 3, 3], pausaP: 75, pausaA: 60, aerob: 150 },
    autonomia: { vol: [[4, 6], [6, 9], [6, 10]], repsP: [[10, 12], [8, 12], [8, 10]], repsA: [[10, 15], [10, 15], [10, 15]], rir: [4, 3, 3], pausaP: 90, pausaA: 60, aerob: 150 }
  };
  const NIVEIS = ["iniciante", "intermediario", "avancado"];
  const NIVEL_NOME2 = { iniciante: "Iniciante", intermediario: "Intermediário", avancado: "Avançado" };
  const TEMPLATES2 = {
    FB_A: { nome: "Corpo inteiro A", slots: [["agachar", "P"], ["emp_h", "P"], [["pux_v", "pux_h"], "P"], ["quadril", "A"], [["ombro_post", "ombro_iso"], "A"], [["core_ae"], "C"]] },
    FB_B: { nome: "Corpo inteiro B", slots: [["quadril", "P"], [["emp_v", "emp_h"], "P"], ["pux_h", "P"], ["unilateral", "A"], ["gluteo", "A"], [["core_ar"], "C"]] },
    FB_C: { nome: "Corpo inteiro C", slots: [["unilateral", "P"], ["emp_h", "P"], ["pux_v", "P"], ["gluteo", "A"], [["biceps", "triceps"], "A"], [["carregar", "core_ae"], "C"]] },
    SUP_A: { nome: "Superior A", slots: [["emp_h", "P"], ["pux_v", "P"], ["emp_v", "A"], ["pux_h", "A"], ["ombro_iso", "A"], ["biceps", "A"], ["triceps", "A"]] },
    SUP_B: { nome: "Superior B", slots: [["pux_h", "P"], ["emp_h", "P"], ["pux_v", "A"], ["emp_v", "A"], ["ombro_post", "A"], ["triceps", "A"], ["biceps", "A"]] },
    INF_A: { nome: "Inferior A", slots: [["agachar", "P"], ["quadril", "P"], ["unilateral", "A"], ["quad_iso", "A"], ["panturrilha", "A"], [["core_ae"], "C"]] },
    INF_B: { nome: "Inferior B", slots: [["quadril", "P"], ["agachar", "P"], ["gluteo", "A"], ["unilateral", "A"], ["post_iso", "A"], [["core_ar"], "C"]] },
    EMP: { nome: "Empurrar", slots: [["emp_h", "P"], ["emp_v", "P"], ["emp_h", "A"], ["peito_iso", "A"], ["ombro_iso", "A"], ["triceps", "A"]] },
    PUX: { nome: "Puxar", slots: [["pux_v", "P"], ["pux_h", "P"], [["pux_h", "pux_v"], "A"], ["ombro_post", "A"], ["biceps", "A"], [["core_ar"], "C"]] },
    PER: { nome: "Pernas", slots: [["agachar", "P"], ["quadril", "P"], ["unilateral", "A"], ["quad_iso", "A"], ["post_iso", "A"], ["panturrilha", "A"], [["core_ae"], "C"]] },
    FUNC: { nome: "Funcional", slots: [["agachar", "P"], ["pux_h", "P"], ["unilateral", "P"], ["emp_h", "A"], ["quadril", "A"], ["carregar", "A"], [["core_ar"], "C"]] },
    FUNC_B: { nome: "Funcional B", slots: [["quadril", "P"], ["emp_v", "P"], ["unilateral", "P"], ["pux_v", "A"], ["gluteo", "A"], ["carregar", "A"], [["core_ae"], "C"]] },
    CIRC: { nome: "Circuito", slots: [["agachar", "P"], ["emp_h", "P"], ["pux_h", "P"], ["unilateral", "A"], [["emp_v", "emp_h"], "A"], ["core_ae", "C"], ["quadril", "A"], ["core_ar", "C"]] },
    CIRC_B: { nome: "Circuito B", slots: [["quadril", "P"], ["pux_v", "P"], ["unilateral", "P"], ["emp_h", "A"], ["gluteo", "A"], ["core_ar", "C"], ["agachar", "A"], ["carregar", "C"]] },
    AUT: { nome: "Força e equilíbrio", slots: [["agachar", "P"], ["pux_h", "P"], ["emp_h", "P"], ["quadril", "A"], ["unilateral", "A"], ["core_ae", "C"]] },
    AUT_B: { nome: "Força e equilíbrio B", slots: [["unilateral", "P"], ["pux_v", "P"], ["emp_v", "A"], ["gluteo", "A"], ["panturrilha", "A"], ["core_ar", "C"]] }
  };
  const CORES_SESSAO = ["#D7263D", "#1B5FD1", "#E0A100", "#14935F", "#7A4DD8", "#2E3A59"];
  function calcIdade2(a) {
    if (a.nascimento) {
      const d = /* @__PURE__ */ new Date(a.nascimento + "T12:00:00");
      if (!isNaN(d)) {
        const ref = a.inicio ? /* @__PURE__ */ new Date(a.inicio + "T12:00:00") : /* @__PURE__ */ new Date();
        let id = ref.getFullYear() - d.getFullYear();
        const m = ref.getMonth() - d.getMonth();
        if (m < 0 || m === 0 && ref.getDate() < d.getDate()) id--;
        return id;
      }
    }
    return num(a.idade);
  }
  function rm12(carga, reps) {
    const c = num(carga), r = num(reps);
    if (!c || !r || r < 1 || r > 12) return null;
    return Math.round(c * (1 + r / 30));
  }
  function analisar2(a) {
    a = a || {};
    const ctx = { alertas: [], regras: [], excl: /* @__PURE__ */ new Set(), notas: [], perfis: [] };
    ctx.semNovos = !!a.semExerciciosExtras;
    ctx.anteriores = new Set(Array.isArray(a.exerciciosAnteriores) ? a.exerciciosAnteriores.filter((x) => typeof x === "string") : []);
    const push = (nivel, texto, ref) => ctx.alertas.push({ nivel, texto, ref });
    const regra = (texto, ref) => ctx.regras.push({ texto, ref });
    ctx.nome = (a.nome || "").trim() || "Aluno(a)";
    ctx.idade = calcIdade2(a);
    ctx.sexo = a.sexo || "";
    const peso = num(a.peso), alt = num(a.altura);
    ctx.peso = peso;
    ctx.altura = alt;
    ctx.imc = peso && alt ? peso / Math.pow(alt / 100, 2) : null;
    const cintura = num(a.cintura);
    ctx.rce = cintura && alt ? cintura / alt : null;
    ctx.fcRep = num(a.fcRep);
    ctx.paS = num(a.paS);
    ctx.paD = num(a.paD);
    const cond = a.condicoes || {};
    ctx.cond = cond;
    ctx.betabloq = !!a.betabloqueador;
    const objetivo = OBJETIVOS2[a.objetivo] ? a.objetivo : "saude";
    ctx.objetivo = objetivo;
    ctx.modalidade = ["corrida", "ambos"].includes(a.modalidade) ? a.modalidade : "musculacao";
    ctx.estrutura = ["repetir", "variar"].includes(a.estrutura) ? a.estrutura : "auto";
    ctx.periodizacao = ["ondulatoria", "fases"].includes(a.periodizacao) ? a.periodizacao : "auto";
    ctx.faseInicial = ["aa", "hip", "fm", "pot", "man"].includes(a.faseInicial) ? a.faseInicial : null;
    ctx.macroAnterior = Array.isArray(a.macroAnterior) ? a.macroAnterior.filter((c) => c && Array.isArray(c.fases)).map((c, i) => ({ ciclo: i + 1, fases: c.fases.map(String) })) : [];
    ctx.mobilidade = !!a.mobilidade;
    ctx.local = LOCAIS2[a.local] ? a.local : "academia";
    const eq = new Set(LOCAIS2[ctx.local].base);
    (a.equip || []).forEach((e) => {
      if (LOCAIS2[ctx.local].opcoes.includes(e)) eq.add(e);
    });
    ctx.eq = eq;
    ctx.dias = clamp(parseInt(a.dias, 10) || 3, 1, 6);
    ctx.duracao = clamp(parseInt(a.duracao, 10) || 60, 20, 120);
    ctx.semanas = clamp(parseInt(a.semanas, 10) || 8, 2, 24);
    ctx.inicio = a.inicio || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    ctx.metodo = a.metodo || "auto";
    ctx.prefTecnicas = a.tecnicas || "auto";
    ctx.prefCadencia = a.cadencia || "auto";
    ctx.hiitPref = a.hiit || "auto";
    ctx.evitar = (a.evitar || "").toLowerCase();
    if (ctx.idade == null) push("atencao", "Informe a idade ou a data de nascimento: ela define zonas de frequência cardíaca e regras para idosos e adolescentes.");
    if (ctx.idade != null && ctx.idade < 12) {
      push("bloqueio", "O app atende a partir de 12 anos. Para crianças, use atividades lúdicas com supervisão (ver seção 16).", "Seção 16");
      ctx.bloqueado = true;
    }
    const parq = (a.parq || []).map((v) => v === true || v === "sim");
    ctx.parqSim = parq.reduce((s, v) => s + (v ? 1 : 0), 0);
    ctx.liberado = !!a.liberacaoMedica;
    if (ctx.parqSim > 0) {
      if ((parq[1] || parq[2]) && !ctx.liberado) {
        push("bloqueio", "Dor no peito ou desmaio/tontura informados no PAR-Q+: encaminhe ao médico antes de qualquer treino.", "Seção 2");
        ctx.bloqueado = true;
      } else if (!ctx.liberado) {
        push("liberacao", `PAR-Q+ com ${ctx.parqSim} resposta(s) "sim": peça liberação médica antes de começar. A ficha foi montada em intensidade conservadora.`, "Seção 2");
        ctx.pendente = true;
      } else {
        push("info", 'PAR-Q+ com respostas "sim", mas a liberação médica foi registrada. Siga as restrições do laudo.', "Seção 2");
      }
    }
    ctx.hipertenso = !!cond.hipertensao || (ctx.paS >= 140 || ctx.paD >= 90);
    if (ctx.paS || ctx.paD) {
      if (ctx.paS >= 180 || ctx.paD >= 110) {
        push("bloqueio", `Pressão de ${ctx.paS || "?"}/${ctx.paD || "?"} mmHg (estágio 3): não treinar hoje e encaminhar ao médico.`, "Seção 14");
        ctx.bloqueado = true;
      } else if (ctx.paS >= 160 || ctx.paD >= 100) {
        if (!ctx.liberado) {
          push("liberacao", `Pressão de ${ctx.paS}/${ctx.paD} mmHg (estágio 2): só iniciar após liberação médica.`, "Seção 14");
          ctx.pendente = true;
        }
        ctx.paNaoControlada = true;
      } else if (ctx.paS >= 140 || ctx.paD >= 90) {
        push("atencao", `Pressão de ${ctx.paS}/${ctx.paD} mmHg (estágio 1): meça antes de cada treino e oriente acompanhamento médico.`, "Seção 14");
      }
    }
    if (ctx.hipertenso) {
      ctx.perfis.push("Hipertensão");
      ["valsalva", "invertido"].forEach((f) => ctx.excl.add(f));
      regra("Hipertensão: sem prender a respiração (Valsalva), RIR 2 ou mais e sem cabeça abaixo do coração.", "Seção 14");
      if (!ctx.paNaoControlada) regra("Isometria 3 vezes por semana (agachamento na parede ou preensão): foi o tipo de treino que mais baixou a pressão de repouso.", "Seção 14");
    }
    ctx.diabetes = cond.diabetes1 ? 1 : cond.diabetes2 ? 2 : 0;
    if (ctx.diabetes) {
      ctx.perfis.push(ctx.diabetes === 1 ? "Diabetes tipo 1" : "Diabetes tipo 2");
      push("atencao", "Diabetes: medir a glicemia antes do treino. Abaixo de 90 mg/dL, comer 15–30 g de carboidrato; acima de 250 mg/dL com sintomas ou cetonas, adiar.", "Seção 14");
      regra("Diabetes: aeróbio sem ficar 2 dias seguidos parado, força 2–3 vezes por semana e caminhada de 10 min após as refeições.", "Seção 14");
      if ((ctx.diabetes === 1 || a.insulina) && !ctx.liberado) {
        push("liberacao", "Uso de insulina ou diabetes tipo 1: confirme com o médico o ajuste de dose e o plano para hipoglicemia.", "Seção 14");
        ctx.pendente = true;
      }
    }
    if (cond.cardiopatia && !ctx.liberado) {
      push("liberacao", "Doença cardíaca informada: exige liberação médica e, de preferência, teste ergométrico antes de treinos vigorosos.", "Seção 2");
      ctx.pendente = true;
    }
    if (cond.cardiopatia) ctx.perfis.push("Cardiopatia");
    if (cond.renal) ctx.perfis.push("Doença renal");
    if (cond.asma) {
      ctx.perfis.push("Asma");
      push("info", "Asma: aquecimento longo (10–15 min), broncodilatador por perto conforme orientação médica.", "Seção 2");
    }
    ctx.doencaCMR = !!(cond.cardiopatia || ctx.diabetes || cond.renal);
    if (ctx.betabloq) push("info", "Usa betabloqueador: a frequência cardíaca fica mais baixa. Controle a intensidade pela PSE (0–10) e pelo teste da fala.", "Seção 2");
    const exp = a.experiencia || "nunca";
    let nv = { nunca: 0, menos6: 0, "6a24": 1, mais24: 2 }[exp] ?? 0;
    const parado = a.parado || "treinando";
    if (parado === "3a12m") nv = Math.max(0, nv - 1);
    if (parado === "mais12m") nv = 0;
    ctx.nivelBase = nv;
    ctx.idoso = ctx.idade != null && ctx.idade >= 60;
    ctx.adolescente = ctx.idade != null && ctx.idade >= 12 && ctx.idade < 18;
    if (ctx.adolescente) {
      ctx.perfis.push("Adolescente");
      nv = Math.min(nv, 1);
      regra("Adolescente: técnica antes de carga, 1–3 séries de 8–15 repetições com RIR 2–3, sem teste de 1RM máximo e com supervisão.", "Seção 16");
      push("info", "Adolescente: treino com responsável ciente e supervisão presencial de profissional.", "Seção 16");
    }
    const t = a.testes || {};
    ctx.testes = t;
    const tug = num(t.tug), sts5 = num(t.sts5), preensao = num(t.preensao);
    ctx.riscoQueda = !!a.queda12m || tug != null && tug >= 12;
    if (ctx.riscoQueda) {
      push("atencao", `Risco de queda (${a.queda12m ? "queda nos últimos 12 meses" : "TUG de " + tug + " s"}): equilíbrio em todas as sessões e exercícios com apoio.`, "Seção 12");
      ["equilibrio", "solo", "impacto"].forEach((f) => ctx.excl.add(f));
      nv = 0;
    }
    if (preensao != null && ctx.sexo && (ctx.sexo === "M" && preensao < 27 || ctx.sexo === "F" && preensao < 16)) {
      push("atencao", `Preensão de ${preensao} kg abaixo do ponto de corte (EWGSOP2): força baixa, provável sarcopenia. Priorize treino de força progressivo e oriente avaliação médica.`, "Seção 12");
    }
    if (sts5 != null && sts5 > 15) push("atencao", `5 levantadas da cadeira em ${sts5} s (acima de 15 s): força de pernas baixa. Comece com sentar e levantar e leg press.`, "Seção 12");
    if (ctx.idoso) {
      ctx.perfis.push("Idoso");
      regra("Idoso: treino multicomponente (força 2–3 vezes, potência a partir da 3ª semana, equilíbrio e aeróbio).", "Seção 12");
      if (ctx.idade >= 65 || ctx.riscoQueda) ctx.equilibrioSempre = true;
      ctx.excl.add("impacto");
      if (nv < 2) ctx.excl.add("axial");
    }
    if (cond.osteoporose) {
      ctx.perfis.push("Osteoporose");
      ["flexTronco", "rotacao", "impacto", "balistico"].forEach((f) => ctx.excl.add(f));
      regra("Osteoporose: sem flexão de tronco com carga, sem rotação forçada e sem movimentos balísticos com carga; força progressiva para estimular o osso.", "Seção 12");
    }
    if (cond.artrose) {
      ctx.perfis.push("Artrose");
      ctx.excl.add("impacto");
      regra("Artrose: baixo impacto e força progressiva; dor até 3/10 que passa em 24 h é aceitável.", "Seção 15");
      if (!Object.values(a.dores || {}).some((d) => d && d.on)) push("atencao", "Artrose marcada sem região: marque em Dores a articulação afetada (joelho, quadril, mão…) para o app adaptar os exercícios.", "Seção 15");
    }
    if (ctx.imc != null && ctx.imc >= 30) {
      ctx.obeso = true;
      ctx.perfis.push(ctx.imc >= 40 ? "Obesidade grau III" : ctx.imc >= 35 ? "Obesidade grau II" : "Obesidade grau I");
      if (ctx.imc >= 35) {
        ["impacto", "solo"].forEach((f) => ctx.excl.add(f));
        regra("IMC de 35 ou mais: sem saltos e corrida no início, e sem exercícios que exigem deitar e levantar do chão várias vezes.", "Seção 13");
      } else {
        ctx.excl.add("impacto");
        regra("Obesidade: aeróbio de baixo impacto no início (bicicleta, elíptico, caminhada).", "Seção 13");
      }
    }
    if (ctx.rce != null && ctx.rce > 0.5) push("info", `Relação cintura/estatura de ${ctx.rce.toFixed(2)} (acima de 0,5): risco cardiometabólico aumentado. Use a cintura para acompanhar o progresso.`, "Seção 18");
    ctx.estado = ctx.sexo === "F" ? a.estado || "nenhum" : "nenhum";
    if (ctx.estado === "gestante") {
      const sem = num(a.gestSemanas) || 0;
      ctx.gest = { semanas: sem, tri: sem < 14 ? 1 : sem < 28 ? 2 : 3, treinava: a.gestTreinava === "sim" };
      ctx.perfis.push(`Gestante (${sem} semanas)`);
      const abs = a.gestAbs || [];
      if (abs.length) {
        const nomes = GEST_ABSOLUTAS2.filter(([k]) => abs.includes(k)).map(([, v]) => v.toLowerCase());
        push("bloqueio", `Contraindicação absoluta ao exercício na gestação (${nomes.join("; ")}). Não prescrever: encaminhar ao pré-natal.`, "Seção 10");
        ctx.bloqueado = true;
      }
      const rel = a.gestRel || [];
      if (rel.filter((k) => k !== "dmg").length) {
        push("liberacao", "Contraindicação relativa na gestação: o pré-natal precisa liberar e definir limites.", "Seção 10");
        if (!a.gestLiberada) ctx.pendente = true;
      }
      if (rel.includes("dmg")) push("info", "Diabetes gestacional: exercício é parte do tratamento; caminhada após as refeições ajuda no controle.", "Seção 10");
      if (!a.gestLiberada) {
        push("liberacao", "Confirme com o pré-natal que não há contraindicações antes de começar.", "Seção 10");
        ctx.pendente = true;
      }
      ["impacto", "balistico", "invertido", "valsalva", "prono"].forEach((f) => ctx.excl.add(f));
      if (sem >= 14) ctx.excl.add("supino");
      if (sem >= 20) {
        ctx.excl.add("pressaoAbd");
        ctx.excl.add("flexTronco");
        ctx.excl.add("equilibrio");
      }
      if (!ctx.gest.treinava) ctx.excl.add("axial");
      nv = Math.min(nv, ctx.gest.treinava ? 1 : 0);
      regra('Gestação: 150 min/semana em 3 ou mais dias, PSE 12–14 (6–20) ou "consigo conversar", força com RIR 3 ou mais e assoalho pélvico todos os dias.', "Seção 10");
      if (sem >= 14) regra("A partir do 2º trimestre: exercícios deitados de costas trocados por versões inclinadas, sentadas ou em pé.", "Seção 10");
      ctx.maxForca = 3;
      ctx.rirMin = 3;
      ctx.semHIIT = true;
    }
    if (ctx.estado === "posparto") {
      const sem = num(a.ppSemanas) || 0;
      const sint = a.ppSintomas || [];
      const ces = a.ppTipo === "cesarea";
      let fase = sem < 6 ? 1 : sem < 12 ? 2 : 3;
      if (!a.ppRevisao && fase > 1) {
        push("liberacao", "Faça a revisão pós-parto com o obstetra antes de avançar além de caminhada e assoalho pélvico.", "Seção 11");
        ctx.pendente = true;
        fase = Math.min(fase, 2);
      }
      if (sint.length) {
        const nomes = { urina: "perda de urina", peso: "sensação de peso vaginal", dor: "dor pélvica ou na cicatriz", sangramento: "sangramento aumentado" };
        push("atencao", `Sintomas pélvicos (${sint.map((s) => nomes[s] || s).join(", ")}): avaliação com fisioterapeuta pélvica; a ficha fica na fase 2 até melhorar.`, "Seção 11");
        fase = Math.min(fase, 2);
        if (sint.includes("sangramento")) {
          push("liberacao", "Sangramento aumentado: procure o obstetra antes de seguir.", "Seção 11");
          ctx.pendente = true;
        }
      }
      if (a.ppDiastase === "abaulamento") {
        push("atencao", "Diástase com abaulamento: sem prancha frontal longa e sem abdominal; foco em respiração, core profundo e avaliação fisioterapêutica.", "Seção 11");
        ["pressaoAbd", "flexTronco"].forEach((f) => ctx.excl.add(f));
        fase = Math.min(fase, 2);
      }
      ctx.pos = { semanas: sem, fase, cesarea: ces, amamenta: !!a.ppAmamenta };
      ctx.perfis.push(`Pós-parto (${sem} semanas, fase ${fase})`);
      if (fase === 1) {
        regra("Pós-parto até 6 semanas: caminhada leve, respiração, assoalho pélvico e mobilidade.", "Seção 11");
        if (ces) regra("Cesárea: sem carga abdominal até a liberação do obstetra.", "Seção 11");
      } else if (fase === 2) {
        ["impacto", "balistico", "pressaoAbd", "axial", "valsalva"].forEach((f) => ctx.excl.add(f));
        regra("Pós-parto fase 2: força leve a moderada, core profundo e aeróbio de baixo impacto; sem saltos e corrida.", "Seção 11");
      } else {
        regra("Pós-parto a partir de 12 semanas e sem sintomas: progressão normal; impacto e corrida após os testes de carga e impacto.", "Seção 11");
        ctx.excl.add("impacto");
        ctx.testesImpacto = true;
      }
      if (fase < 3) {
        nv = 0;
        ctx.semHIIT = true;
      }
      if (ctx.pos.amamenta) push("info", "Amamentação: amamentar ou retirar o leite antes do treino aumenta o conforto; sutiã firme e hidratação extra.", "Seção 11");
      regra("Pós-parto: progressão gradual e guiada por sintomas até 120 min/semana, com assoalho pélvico diário.", "Seção 11");
    }
    const draResp = ctx.sexo === "F" && ctx.estado !== "gestante" ? a.ppDiastase || "nao" : "nao";
    if (draResp !== "nao") {
      const tt = a.testes || {};
      const medidas = { acima: num(tt.dra_acima), umbigo: num(tt.dra_umbigo), abaixo: num(tt.dra_abaixo) };
      const vals = Object.values(medidas).filter((v) => v != null);
      const larg = vals.length ? Math.max(...vals) : null;
      const firme = a.ppLinhaAlba === "firme";
      const macia = a.ppLinhaAlba === "macia";
      const abaul = draResp === "abaulamento";
      const fasePos = ctx.pos ? ctx.pos.fase : 3;
      const manual = parseInt(a.ppDiastaseEtapa, 10);
      let etapa;
      if (manual >= 1 && manual <= 4) etapa = manual;
      else if (fasePos === 1) etapa = 1;
      else if (abaul) etapa = ctx.pos && ctx.pos.semanas < 12 ? 1 : 2;
      else if (fasePos === 2) etapa = 2;
      else if (firme && (larg == null || larg <= 2)) etapa = 4;
      else if (firme) etapa = 3;
      else if (macia || larg != null && larg >= 3) etapa = 2;
      else etapa = 3;
      if (fasePos === 1 && etapa > 1) {
        etapa = 1;
        push("info", "Diástase: até 6 semanas após o parto o protocolo fica na etapa 1.", "Seção 11");
      }
      if (abaul && etapa > 2) {
        etapa = 2;
        push("atencao", 'Diástase com abaulamento: o protocolo fica até a etapa 2 enquanto a barriga formar "cone" no esforço.', "Seção 11");
      }
      ctx.dra = { etapa, larg, firme, macia, abaul, medidas };
      ctx.perfis.push(`Diástase (etapa ${etapa})`);
      if (etapa <= 2) ["pressaoAbd", "flexTronco", "valsalva"].forEach((f) => ctx.excl.add(f));
      else if (etapa === 3) ctx.excl.add("flexTronco");
      if (!ctx.pos && (abaul || larg != null && larg >= 4)) push("atencao", "Diástase larga ou com abaulamento: oriente avaliação com fisioterapeuta pélvica e, se houver caroço ao esforço, avaliação médica para descartar hérnia.", "Seção 11");
      regra(`Diástase na etapa ${etapa} (${DRA_ETAPAS2[etapa - 1].nome}): o foco é a função e a tensão da linha média; exercício reduz pouco a distância entre os retos, então a ficha não promete "fechar".`, "Seção 11");
      regra("Em toda a ficha: solte o ar no esforço e mantenha o transverso ativo; se a barriga abaular, reduza a carga ou volte uma variação.", "Seção 11");
    }
    const dores = a.dores || {};
    ctx.dores = {};
    Object.keys(DOR_REGIOES2).forEach((r) => {
      const d = dores[r];
      if (d && d.on) {
        const intens = clamp(num(d.int) ?? 3, 0, 10);
        const sev = d.aguda || intens >= 7 ? 3 : intens >= 4 ? 2 : 1;
        ctx.dores[r] = { int: intens, aguda: !!d.aguda, sev, max: SEV2[sev].max };
        ctx.perfis.push(`Dor ${DOR_REGIOES2[r].toLowerCase()} ${intens}/10${d.aguda ? " recente" : ""}`);
        if (sev === 3) push("atencao", `Dor ${DOR_REGIOES2[r].toLowerCase()} ${d.aguda ? "recente ou após trauma" : "forte"} (${intens}/10): encaminhe para avaliação de médico ou fisioterapeuta. A ficha só usa exercícios de baixa carga para a região.`, "Seção 15");
        FLAGS_REGIAO[r].forEach((f) => ctx.excl.add(f));
      }
    });
    if (ctx.dores.lombar) regra('Dor lombar: sem cargas axiais pesadas e sem abdominal tradicional no início; inclui o "Big 3" de McGill.', "Seção 15");
    if (ctx.dores.joelho) regra("Dor no joelho: sem saltos e sem agachamento profundo, com força de quadril e de posteriores; na bicicleta, banco mais alto e carga leve.", "Seção 15");
    if (ctx.dores.ombro) regra("Dor no ombro: sem cargas acima da cabeça; remadas, rotação externa e empurrar em amplitude curta.", "Seção 15");
    if (ctx.dores.punho) regra("Dor no punho: apoios nas mãos trocados por versões com antebraço, banco ou pegada neutra.", "Seção 15");
    if (ctx.dores.cervical) regra("Dor no pescoço: sem barra apoiada no pescoço e sem cargas acima da cabeça.", "Seção 15");
    if (Object.keys(ctx.dores).length) regra("Dor graduada: até 3/10 o treino segue com monitoramento; de 4 a 6/10 saem os exercícios de carga alta na região; com 7/10 ou mais, dor recente ou após trauma, ficam só os de carga baixa.", "Seção 15");
    const doresFortesInf = MEMBRO_INF.filter((r) => ctx.dores[r] && ctx.dores[r].sev === 3);
    if (doresFortesInf.length) {
      ctx.semHIIT = true;
      ctx.semCorrida = true;
      regra(`Dor forte ou recente (${doresFortesInf.map((r) => DOR_REGIOES2[r].toLowerCase()).join(", ")}): sem HIIT, corrida e saltos; aeróbio moderado de baixo impacto até a dor ficar em 3/10 ou menos.`, "Seção 15");
    }
    const txtDiag = String((a.cirurgias || "") + " " + (a.obsSaude || "")).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    if (txtDiag.trim()) {
      const faltam = DIAG_REG.filter(([r, re]) => re.test(txtDiag) && !ctx.dores[r]).map(([r]) => DOR_REGIOES2[r].toLowerCase());
      if (faltam.length) push("atencao", `A anamnese cita ${faltam.join(", ")} em cirurgias ou observações, mas a região não está marcada em Dores. Se houver dor ou limitação, marque a região (mesmo leve) para o app adaptar os exercícios.`, "Seção 15");
      if (/protese|artroplastia/.test(txtDiag)) push("atencao", "Prótese articular citada: siga as restrições do cirurgião (amplitudes e posições proibidas) antes de carregar essa articulação.", "Seção 15");
      if (/hernia (inguinal|umbilical|abdominal|incisional|na barriga)/.test(txtDiag)) {
        ["pressaoAbd", "valsalva"].forEach((f) => ctx.excl.add(f));
        push("atencao", "Hérnia abdominal ou inguinal citada: sem prender a respiração e sem exercícios de muita pressão na barriga; confirme os limites com o médico.", "Seção 15");
      }
      if (/glaucoma|retinopatia|descolamento de retina/.test(txtDiag)) {
        ["invertido", "valsalva"].forEach((f) => ctx.excl.add(f));
        push("atencao", "Problema nos olhos citado (glaucoma ou retina): sem cabeça abaixo do coração e sem prender a respiração; com retinopatia, evite também saltos e cargas máximas.", "Seção 14");
        if (/retinopatia|descolamento/.test(txtDiag)) ctx.excl.add("impacto");
      }
    }
    if (nv > ctx.nivelBase) nv = ctx.nivelBase;
    ctx.nv = clamp(nv, 0, 2);
    ctx.nivel = NIVEIS[ctx.nv];
    if (ctx.pendente) ctx.rirMin = Math.max(ctx.rirMin || 0, 3);
    if (ctx.hipertenso || ctx.idoso || ctx.adolescente) ctx.rirMin = Math.max(ctx.rirMin || 0, 2);
    if (ctx.nv === 0) ctx.rirMin = Math.max(ctx.rirMin || 0, 2);
    if (ctx.pendente || ctx.paNaoControlada || ctx.doencaCMR && !ctx.liberado || ctx.riscoQueda) ctx.semHIIT = true;
    if (ctx.hiitPref === "nao") ctx.semHIIT = true;
    if (ctx.idade != null) {
      ctx.fcMax = Math.round(208 - 0.7 * ctx.idade);
      if (ctx.fcRep) {
        const r = ctx.fcMax - ctx.fcRep;
        ctx.zonaMod = [Math.round(ctx.fcRep + 0.4 * r), Math.round(ctx.fcRep + 0.59 * r)];
        ctx.zonaVig = [Math.round(ctx.fcRep + 0.6 * r), Math.round(ctx.fcRep + 0.85 * r)];
        ctx.zonaMetodo = "FC de reserva (Karvonen)";
      } else {
        ctx.zonaMod = [Math.round(ctx.fcMax * 0.64), Math.round(ctx.fcMax * 0.76)];
        ctx.zonaVig = [Math.round(ctx.fcMax * 0.77), Math.round(ctx.fcMax * 0.9)];
        ctx.zonaMetodo = "% da FCmáx (208 − 0,7 × idade)";
      }
    }
    ctx.usarSoPSE = ctx.betabloq || ctx.estado === "gestante";
    const rmIn = a.rm || {};
    ctx.rm = {};
    ["agachamento", "supino", "terra", "remada", "legpress"].forEach((k) => {
      const v = rmIn[k] ? rm12(rmIn[k].carga, rmIn[k].reps) : null;
      if (v) ctx.rm[k] = v;
    });
    ctx.usaPct = ctx.nv >= 1 && !ctx.adolescente && !ctx.estado.match(/gestante|posparto/) && Object.keys(ctx.rm).length > 0;
    ctx.evitarIds = /* @__PURE__ */ new Set();
    if (ctx.evitar) {
      const termos = ctx.evitar.split(/[,;\n]+/).map((s) => s.trim()).filter((s) => s.length >= 4);
      EX2.forEach((e) => {
        const nm = e.n.toLowerCase();
        if (termos.some((t2) => nm.includes(t2))) ctx.evitarIds.add(e.id);
      });
    }
    return ctx;
  }
  function temEq2(e, eqSet) {
    if (!e.eq) return true;
    return e.eq.split("|").some((alt) => alt.split("+").every((tok) => eqSet.has(tok)));
  }
  function permitido2(e, ctx, relax) {
    if (e.novo && ctx.semNovos) return false;
    if (!temEq2(e, ctx.eq)) return false;
    if (e.f.some((f) => ctx.excl.has(f))) return false;
    if (ctx.evitarIds.has(e.id)) return false;
    if (ctx.local === "academia" && !ctx.aceitaImprovisado && foraDaAcademia(e)) return false;
    if (ctx.dores) for (const r in ctx.dores) {
      if (cargaEm2(e, r) > ctx.dores[r].max) return false;
    }
    const maxLv = Math.min(3, ctx.nv + 1 + (relax ? 1 : 0));
    if (e.lv > maxLv) return false;
    if (ctx.nivelBase === 0 && (e.f.includes("axial") || e.f.includes("valsalva")) && e.lv >= 2) return false;
    return true;
  }
  function candidatos(padroes, ctx) {
    const ps = Array.isArray(padroes) ? padroes : [padroes];
    const estrito = EX2.filter((e) => ps.includes(e.p) && permitido2(e, ctx, false));
    if (estrito.length) return estrito;
    return EX2.filter((e) => ps.includes(e.p) && permitido2(e, ctx, true));
  }
  const PENA_ANTERIOR = 8;
  function pontuar(e, ctx, papel, usados) {
    let s = e.pr * 2;
    const alvoLv = ctx.nv === 0 ? 1 : ctx.nv === 1 ? 1.6 : 2.3;
    s -= Math.abs(e.lv - alvoLv) * 1.5;
    s -= (usados[e.id] || 0) * (ctx.nv === 0 ? 2.5 : 6);
    if (papel === "A" && ctx.anteriores && ctx.anteriores.has(e.id)) s -= PENA_ANTERIOR;
    const fragil = ctx.idoso || ctx.riscoQueda || ctx.imc != null && ctx.imc >= 35 || ctx.estado !== "nenhum";
    if (e.reg) s += fragil ? 1.5 : -2.5;
    const eqs = e.eq.split(/[|+]/).filter(Boolean);
    const pesado = eqs.some((q) => ["barra", "maquina", "cabo"].includes(q));
    const forcaObj = ["hipertrofia", "forca"].includes(ctx.objetivo);
    if (ctx.local === "academia") {
      if (!e.eq) s -= papel === "C" ? 0 : forcaObj && papel === "P" ? 3 : 1.5;
      if (forcaObj && pesado && papel === "P") s += 1.5;
      if ((ctx.idoso || ctx.obeso || ctx.estado !== "nenhum" || ctx.nv === 0) && eqs.includes("maquina")) s += 1.2;
      if (ctx.nv === 0 && eqs.includes("barra")) s -= 1;
    } else {
      if (e.eq) s += 0.8;
    }
    if (ctx.objetivo === "funcional" && eqs.includes("maquina")) s -= 2;
    if (ctx.objetivo === "funcional" && (eqs.includes("kettlebell") || eqs.includes("halter") || !e.eq)) s += 0.8;
    for (const r in ctx.dores) {
      if ((PRIOR_REG[r] || []).includes(e.id)) s += r === "lombar" ? 3 : 2;
      const c = cargaEm2(e, r);
      if (c && ctx.dores[r].sev >= 2) s -= c * 0.8;
    }
    if (ctx.riscoQueda && ["agach_cadeira", "leg_press", "leg_press_uni", "afundo_apoio", "supino_maquina", "remada_baixa"].includes(e.id)) s += 2.5;
    if (ctx.estado === "gestante" && ["supino_incl_halter", "supino_maquina", "remada_baixa", "bird_dog", "prancha_incl", "agach_goblet", "ostra"].includes(e.id)) s += 1.5;
    return s;
  }
  function escolher(padroes, ctx, papel, usados, evitarNaSessao) {
    const cands = candidatos(padroes, ctx).filter((e) => !evitarNaSessao.has(e.id));
    if (!cands.length) return null;
    cands.sort((x, y) => pontuar(y, ctx, papel, usados) - pontuar(x, ctx, papel, usados));
    return cands[0];
  }
  function escolherSeguro(padroes, ctx, papel, usados, evitarNaSessao) {
    const e = escolher(padroes, ctx, papel, usados, evitarNaSessao);
    if (e) return e;
    const ps = Array.isArray(padroes) ? padroes : [padroes];
    for (const p of ps) {
      for (const alt of PLANO_B[p] || []) {
        const e2 = escolher(alt, ctx, papel, usados, evitarNaSessao);
        if (e2) {
          ctx.trocasPadrao = ctx.trocasPadrao || {};
          ctx.trocasPadrao[p + ">" + alt] = `${PADROES2[p]} → ${PADROES2[alt]}`;
          return e2;
        }
      }
    }
    if (ctx.local === "academia" && !ctx.aceitaImprovisado) {
      ctx.aceitaImprovisado = true;
      const e3 = escolher(padroes, ctx, papel, usados, evitarNaSessao);
      ctx.aceitaImprovisado = false;
      if (e3) return e3;
    }
    return null;
  }
  function substitutos2(exId, ctx, limite) {
    const e = EXI2[exId];
    if (!e) return [];
    const lim = limite || 6;
    let lista = candidatos(e.p, ctx).filter((x) => x.id !== exId).sort((x, y) => pontuar(y, ctx, "A", {}) - pontuar(x, ctx, "A", {}));
    if (lista.length < 3) (PLANO_B[e.p] || []).forEach((alt) => {
      lista = lista.concat(candidatos(alt, ctx).filter((x) => x.id !== exId && !lista.includes(x)).sort((x, y) => pontuar(y, ctx, "A", {}) - pontuar(x, ctx, "A", {})).slice(0, 3));
    });
    return lista.slice(0, lim).map((x) => x.id);
  }
  function divisao(ctx) {
    const o = ctx.objetivo;
    const maxPorObj = { hipertrofia: 6, forca: 5, emagrecimento: 4, condicionamento: 4, funcional: 4, saude: 3, autonomia: 3 }[o];
    let maxForca = Math.min(maxPorObj, ctx.maxForca || 6);
    if (ctx.idoso) maxForca = Math.min(maxForca, 3);
    if (ctx.adolescente) maxForca = Math.min(maxForca, 4);
    if (ctx.nv === 0) maxForca = Math.min(maxForca, 4);
    const n = Math.min(ctx.dias, maxForca);
    let metodo = ctx.metodo;
    if (metodo === "auto") metodo = o === "condicionamento" ? "circuito" : o === "funcional" ? "funcional" : "tradicional";
    if (metodo === "biset") {
      metodo = "tradicional";
      ctx.bisetPedido = true;
    }
    if (o === "autonomia") metodo = "autonomia";
    ctx.metodoFinal = metodo;
    let seq;
    if (ctx.pos && ctx.pos.fase === 1) seq = Array(Math.min(ctx.dias, 3)).fill("REC");
    else if (metodo === "circuito") seq = ["CIRC", "CIRC_B", "CIRC", "CIRC_B", "CIRC", "CIRC_B"].slice(0, n);
    else if (metodo === "funcional") seq = ["FUNC", "FUNC_B", "FUNC", "FUNC_B", "FUNC", "FUNC_B"].slice(0, n);
    else if (metodo === "autonomia") seq = ["AUT", "AUT_B", "AUT"].slice(0, n);
    else {
      const special = ctx.estado !== "nenhum" || ctx.idoso || ctx.riscoQueda;
      if (n === 1) seq = ["FB_A"];
      else if (n === 2) seq = ["FB_A", "FB_B"];
      else if (n === 3) seq = ["FB_A", "FB_B", "FB_C"];
      else if (n === 4) seq = special ? ["FB_A", "FB_B", "FB_C", "FB_A"] : ["SUP_A", "INF_A", "SUP_B", "INF_B"];
      else if (n === 5) seq = ctx.nv >= 1 && o === "hipertrofia" ? ["EMP", "PUX", "PER", "SUP_A", "INF_A"] : ["SUP_A", "INF_A", "SUP_B", "INF_B", "FB_A"];
      else seq = ["EMP", "PUX", "PER", "EMP", "PUX", "PER"];
    }
    const nCond = Math.max(0, ctx.dias - seq.length);
    return { seq, nCond };
  }
  const DIAS_SEM2 = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
  const PADRAO_DIAS = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
  function faixaReps(ctx, papel, e) {
    const P = PRESC[ctx.objetivo];
    let r = (papel === "P" ? P.repsP : P.repsA)[ctx.nv].slice();
    if (ctx.estado === "gestante" || ctx.pos && ctx.pos.fase < 3) r = [10, 15];
    if (ctx.adolescente) r = [Math.max(8, r[0]), Math.max(12, Math.min(15, r[1]))];
    if (ctx.idoso && ctx.objetivo !== "forca") r = [Math.max(8, r[0]), Math.max(12, r[1])];
    if (!e.eq && ["agachar", "unilateral", "emp_h", "gluteo", "quadril", "pux_h", "emp_v", "triceps", "biceps", "panturrilha", "quad_iso"].includes(e.p) && ctx.local !== "academia") {
      r = [Math.max(r[0], 10), Math.max(r[1], 20)];
    }
    return r;
  }
  function seriesBase(ctx, papel, nSessoesMusculo) {
    const P = PRESC[ctx.objetivo];
    const [vMin, vMax] = P.vol[ctx.nv];
    const alvo = (vMin + vMax) / 2;
    let s = Math.round(alvo / Math.max(1, nSessoesMusculo * 1.6));
    if (papel === "P") s += ctx.objetivo === "forca" ? 1 : 0;
    if (papel === "C") s = 2;
    const max = papel === "A" ? ctx.nv === 2 ? 4 : 3 : ctx.nv === 2 ? 5 : ctx.nv === 1 ? 4 : 3;
    return clamp(s, 2, max);
  }
  function pctDeRIR(reps, rir) {
    return Math.round(100 / (1 + (reps + rir) / 30));
  }
  const RM_MAP = { agach_barra: "agachamento", agach_smith: "agachamento", agach_frontal: "agachamento", supino_barra: "supino", terra: "terra", rdl_barra: "terra", remada_curvada: "remada", remada_baixa: "remada", leg_press: "legpress" };
  function montarItem2(e, papel, ctx, nSessMusc, zona) {
    const P = PRESC[ctx.objetivo];
    let series = seriesBase(ctx, papel, nSessMusc);
    let reps = faixaReps(ctx, papel, e);
    const ZR = {
      hipertrofia: { pesado: { P: [6, 8], A: [8, 12] }, volume: { P: [8, 12], A: [10, 15] }, metabolico: { P: [12, 15], A: [15, 20] } },
      forca: { pesado: { P: [3, 5], A: [6, 8] }, volume: { P: [5, 8], A: [8, 10] } }
    };
    if (zona && ZR[ctx.objetivo] && ZR[ctx.objetivo][zona] && papel !== "C" && e.u === "r" && !["potencia", "equilibrio", "isometria"].includes(e.p)) reps = ZR[ctx.objetivo][zona][papel].slice();
    let rir = Math.max(P.rir[ctx.nv], ctx.rirMin || 0);
    let pausa = papel === "P" ? P.pausaP : P.pausaA;
    if (zona === "volume" && papel === "P") pausa = Math.min(pausa, ctx.objetivo === "forca" ? 150 : 90);
    if (zona === "metabolico") pausa = 60;
    if (ctx.estado === "gestante" || ctx.idoso) pausa = Math.max(pausa, 75);
    let repsTxt;
    if (e.u === "s") {
      repsTxt = ctx.nv === 0 ? "20–30 s" : ctx.nv === 1 ? "30–45 s" : "40–60 s";
      if (e.p === "isometria") repsTxt = "2 min";
    } else if (e.u === "m") repsTxt = "20–30 m ou 30 s";
    else if (e.u === "p") repsTxt = "10–20 passos";
    else if (e.p === "potencia") repsTxt = ctx.idoso ? "6–8 rápidas" : "4–6";
    else if (e.p === "equilibrio") repsTxt = "20–30 s cada lado";
    else repsTxt = `${reps[0]}–${reps[1]}`;
    if (e.id === "bird_dog" || e.id === "curl_up") repsTxt = "6–8 (segurar 8–10 s)";
    if (e.p === "assoalho") {
      repsTxt = "10 lentas + 10 rápidas";
      series = 2;
    }
    if (e.p === "respiracao") {
      repsTxt = "6–10 respirações";
      series = 2;
    }
    if (e.p === "core_prof") {
      repsTxt = "8–10 (segurar 5–10 s)";
      series = 2;
    }
    if (e.p === "isometria") {
      series = 4;
      pausa = 60;
      rir = null;
    }
    if (e.p === "equilibrio") {
      series = 2;
      pausa = 30;
      rir = null;
    }
    if (e.p === "potencia") {
      series = Math.min(series, 3);
      pausa = 90;
    }
    if (["assoalho", "respiracao", "core_prof"].includes(e.p)) pausa = 30;
    let esforco = rir != null ? `RIR ${rir}${rir < 4 ? "–" + Math.min(rir + 1, 5) : ""}` : "";
    if (e.p === "potencia") esforco = "Máxima velocidade, técnica perfeita";
    if (e.p === "isometria") esforco = "Moderado (PSE 6–7/10), respirando";
    if (["assoalho", "respiracao", "core_prof"].includes(e.p)) esforco = "Leve, controle total";
    if (e.p === "equilibrio") esforco = "Apoio por perto";
    if (papel === "C" && ["core_ae", "core_ar", "core_flex", "carregar"].includes(e.p)) {
      esforco = e.u === "s" ? "Contração firme, sem perder a postura" : e.p === "carregar" ? "Peso desafiador, postura alta" : "Controle total do movimento";
      pausa = 45;
    }
    let pct = null, kg = null;
    if (ctx.usaPct && RM_MAP[e.id] && ctx.rm[RM_MAP[e.id]] && e.u === "r") {
      const repRef = Math.round((reps[0] + reps[1]) / 2);
      pct = pctDeRIR(repRef, rir || 2);
      kg = round(ctx.rm[RM_MAP[e.id]] * pct / 100, 2.5);
    }
    const cuidado = Object.keys(ctx.dores || {}).filter((r) => {
      const c = cargaEm2(e, r), d = ctx.dores[r];
      return c > 0 && c >= (d.sev === 3 ? 1 : 2);
    }).map((r) => CUIDADO_REG[r]).join(" · ");
    const acad = ctx.local === "academia";
    const it = { id: e.id, nome: acad && NOME_ACADEMIA[e.id] || e.n, p: e.p, papel, series, reps: repsTxt, esforco, pausa, pct, kg, dica: acad && DICA_ACADEMIA[e.id] || e.d, m: e.m, s: e.s };
    if (cuidado) it.cuidado = cuidado;
    return it;
  }
  function aquecimento(ctx, padroes, cardioNome) {
    const itens = [`Aeróbio leve 3–5 min (${cardioNome.toLowerCase()})`];
    const solo = !ctx.excl.has("solo");
    const sevD = (r) => ctx.dores && ctx.dores[r] ? ctx.dores[r].sev : 0;
    const apoioMaos = solo && !sevD("punho");
    if (padroes.some((p) => ["agachar", "unilateral", "quadril", "gluteo"].includes(p))) {
      itens.push("Balanço de perna à frente e ao lado (10 cada)");
      if (sevD("joelho") >= 2 || sevD("quadril") >= 2) itens.push(solo ? "Ponte de glúteo lenta (10)" : "Extensão de quadril em pé, com apoio (10 cada)");
      else if (padroes.includes("quadril")) itens.push(sevD("lombar") >= 2 ? "Hip hinge com bastão, devagar (8)" : "Bom-dia sem carga (8)");
      else itens.push("Agachamento lento sem carga com pausa embaixo (8)");
      itens.push(sevD("tornozelo") >= 2 ? "Círculos de tornozelo sentado (10 cada lado)" : "Mobilidade de tornozelo com joelho na parede (8 cada)");
    }
    if (padroes.some((p) => ["emp_h", "emp_v", "pux_h", "pux_v"].includes(p))) {
      itens.push(sevD("ombro") >= 2 ? "Círculos pequenos de ombro e retração das escápulas, sem dor (10)" : "Círculos de braço e abertura de peito (10)");
      itens.push(apoioMaos && ctx.estado !== "gestante" ? "Rotação torácica em 4 apoios (6 cada lado)" : "Rotação de tronco em pé com braços cruzados (6 cada lado)");
    }
    if (solo) itens.push(apoioMaos ? "Gato-camelo (8)" : "Gato-camelo sentado, mãos nos joelhos (8)");
    itens.push("1–2 séries leves do primeiro exercício (cerca de 50% da carga)");
    return itens.slice(0, 7);
  }
  function voltaCalma(ctx) {
    const v = ["Caminhada leve 2–3 min", "Respiração diafragmática 1 min"];
    v.push("Alongamento leve de flexores do quadril e peitoral (30 s cada)");
    if (!ctx.excl.has("solo") && ctx.estado !== "gestante") v.push("Postura da criança (30–60 s)");
    return v;
  }
  function escolherCardio(ctx, intenso) {
    const evitaImp = ctx.excl.has("impacto") || ctx.semCorrida || ctx.obeso || ctx.dra && ctx.dra.etapa <= 2;
    const ordem = ctx.local === "academia" ? evitaImp || ctx.dores.joelho ? ["bike", "eliptico", "caminhada_incl", "remo"] : intenso ? ["bike", "remo", "corrida", "eliptico"] : ["caminhada_incl", "bike", "eliptico", "remo"] : ctx.local === "ar_livre" ? evitaImp ? ["caminhada", "escada"] : intenso ? ["corrida", "escada", "caminhada"] : ["caminhada", "corrida"] : evitaImp ? ["bike", "circuito_baixo", "caminhada"] : intenso ? ctx.nv === 0 ? ["bike", "circuito_baixo"] : ["bike", "corda", "burpee", "circuito_baixo"] : ["bike", "caminhada", "circuito_baixo"];
    for (const id of ordem) {
      const c = CARDIO2.find((x) => x.id === id);
      if (!c) continue;
      if (c.eq && !ctx.eq.has(c.eq)) continue;
      if (c.imp && evitaImp) continue;
      if (Object.keys(ctx.dores).some((r) => c[r])) continue;
      return c;
    }
    return CARDIO2[0];
  }
  function intensidadeAerobia(ctx, tipo) {
    if (ctx.estado === "gestante") return "PSE 12–14 na escala 6–20 (ou 5–6/10): consegue conversar, mas não cantar";
    const pse = tipo === "vig" ? "PSE 7–8/10" : "PSE 5–6/10, consegue conversar";
    if (ctx.usarSoPSE || !ctx.zonaMod) return pse;
    const z = tipo === "vig" ? ctx.zonaVig : ctx.zonaMod;
    return `${pse} · FC ${z[0]}–${z[1]} bpm`;
  }
  function protocoloHIIT(ctx) {
    const cardio = escolherCardio(ctx, true);
    const teto = Math.max(10, Math.round(ctx.duracao * 0.32 / 5) * 5);
    if (ctx.duracao < 45) return { nome: "Intervalado curto", desc: ctx.nv === 0 ? "6 × 30 s moderado-forte (PSE 7) / 60 s leve" : "8 × 30 s forte (PSE 8) / 45 s leve", min: 10, cardio: cardio.n };
    if (ctx.nv === 0 || ctx.idoso || ctx.obeso) {
      const min = Math.min(20, teto);
      const r = Math.max(4, Math.floor((min - 2) / 3));
      return { nome: "Intervalado leve", desc: `${r} × 1 min moderado-forte (PSE 6–7) / 2 min leve`, min, cardio: cardio.n };
    }
    if (ctx.nv === 1 || teto < 28) {
      const min = Math.min(22, teto);
      const r = Math.max(5, Math.floor(min / 2) - 1);
      return { nome: "HIIT 1:1", desc: `${r} × 1 min forte (PSE 8) / 1 min leve`, min, cardio: cardio.n };
    }
    return { nome: "HIIT 4 × 4", desc: `4 × 4 min a 85–95% da FCmáx${ctx.fcMax ? " (" + Math.round(ctx.fcMax * 0.85) + "–" + Math.round(ctx.fcMax * 0.95) + " bpm)" : ""} / 3 min leve`, min: 28, cardio: cardio.n };
  }
  function blocoDiastase(ctx, idx) {
    const E = DRA_ETAPAS2[ctx.dra.etapa - 1];
    const fix = ctx.dra.etapa <= 3 ? [["assoalho", 2, "10 lentas + 10 rápidas"]] : [];
    const cand = E.itens.filter(([id]) => EXI2[id] && permitido2(EXI2[id], ctx, true));
    const n = (ctx.duracao <= 45 ? 3 : 4) - fix.length;
    const escolhidos = [];
    for (let k = 0; k < cand.length && escolhidos.length < n; k++) escolhidos.push(cand[(idx * 2 + k) % cand.length]);
    const lista = [...fix, ...escolhidos.filter((x, j, arr) => arr.findIndex((y) => y[0] === x[0]) === j)];
    const itens = lista.map(([id, series, reps]) => {
      const it = montarItem2(EXI2[id], "C", ctx, 1);
      it.series = series;
      it.reps = reps;
      it.pausa = 30;
      it.esforco = id === "assoalho" ? "Leve, sem prender a respiração" : "Sem abaulamento; solte o ar no esforço";
      return it;
    });
    return { tipo: "diastase", titulo: `Diástase · etapa ${E.n}: ${E.nome}`, itens };
  }
  function sessaoRecuperacao(ctx) {
    const ids = ["resp_360", "assoalho", ctx.pos && ctx.pos.cesarea ? "transverso_sent" : "transverso", "ponte", "ostra", "heel_slide"].slice(0, ctx.duracao <= 35 ? 4 : 6);
    const itens = ids.map((id) => EXI2[id]).filter((e) => e && !e.f.some((f) => ["pressaoAbd", "flexTronco"].includes(f)) && (temEq2(e, ctx.eq) || e.id === "ostra")).map((e) => {
      const it = montarItem2(e, "C", ctx, 1);
      if (e.id === "ostra" && !ctx.eq.has("elastico")) {
        it.nome = "Ostra (deitada de lado, sem elástico)";
      }
      if (e.id === "ponte") {
        it.series = 2;
        it.reps = "8–10 lentas";
        it.esforco = "Leve";
      }
      if (e.id === "ostra") {
        it.series = 2;
        it.reps = "10–12 cada lado";
        it.esforco = "Leve";
      }
      it.pausa = 30;
      return it;
    });
    return {
      tipo: "REC",
      nome: "Recuperação pós-parto",
      cor: "#C2477E",
      blocos: [{ tipo: ctx.dra ? "diastase" : "core", titulo: ctx.dra ? "Respiração, assoalho e core profundo · diástase etapa 1" : "Respiração, assoalho pélvico e core profundo", itens }],
      cardio: { tipo: "mod", nome: "Caminhada", min: "10–30 min (aumente 5 min por semana)", intensidade: "Leve a moderada, sem dor ou sensação de peso" }
    };
  }
  function gerarSessoes(ctx, seq, seqFreq) {
    let fixosP = null;
    if (ctx.anteriores && ctx.anteriores.size) {
      const ant = ctx.anteriores, trocas = ctx.trocasPadrao;
      ctx.anteriores = /* @__PURE__ */ new Set();
      if (trocas) ctx.trocasPadrao = Object.assign({}, trocas);
      ctx.escolhasP = [];
      gerarSessoes(ctx, seq, seqFreq);
      fixosP = ctx.escolhasP;
      delete ctx.escolhasP;
      ctx.anteriores = ant;
      if (trocas) ctx.trocasPadrao = trocas;
      else delete ctx.trocasPadrao;
    }
    const usados = {};
    const contMusc = {};
    (seqFreq || seq).forEach((tp) => {
      const T = TEMPLATES2[tp];
      if (T) T.slots.forEach(([p]) => (Array.isArray(p) ? p : [p]).forEach((pp) => {
        contMusc[pp] = (contMusc[pp] || 0) + 1 / (Array.isArray(p) ? p.length : 1);
      }));
    });
    const vezesTpl = {};
    const sess = [];
    const cardioMod = escolherCardio(ctx, false);
    seq.forEach((tp, i) => {
      const escolhasP = [];
      if (ctx.escolhasP) ctx.escolhasP[i] = escolhasP;
      if (tp === "REC") {
        sess.push(sessaoRecuperacao(ctx));
        return;
      }
      const T = TEMPLATES2[tp];
      vezesTpl[tp] = (vezesTpl[tp] || 0) + 1;
      const naSessao = /* @__PURE__ */ new Set();
      const fixos = fixosP && fixosP[i] || [];
      let kP = 0;
      let zona = null;
      if (!ctx.semZonas && ctx.nv >= 1 && ["hipertrofia", "forca"].includes(ctx.objetivo) && ctx.estado === "nenhum" && seq.length >= 2) {
        const n = seq.length;
        const metade = Math.ceil(n / 2);
        zona = i < metade ? "pesado" : "volume";
        if (ctx.objetivo === "hipertrofia" && ctx.nv === 2 && i === n - 1 && n >= 3) zona = "metabolico";
      }
      const itens = [];
      const nomes = [];
      T.slots.forEach(([p, papel]) => {
        let e = null;
        if (papel === "P") {
          const fixo = fixos[kP++] ? EXI2[fixos[kP - 1]] : null;
          if (fixo && !naSessao.has(fixo.id)) e = fixo;
        }
        const evitar = fixos.length ? /* @__PURE__ */ new Set([...naSessao, ...fixos.slice(kP)]) : naSessao;
        if (!e) e = escolherSeguro(p, ctx, papel, usados, papel === "P" ? naSessao : evitar);
        if (papel === "P") escolhasP.push(e ? e.id : null);
        if (!e) return;
        naSessao.add(e.id);
        usados[e.id] = (usados[e.id] || 0) + 1;
        const freq = Math.max(1, Math.round(contMusc[e.p] || 1));
        itens.push(montarItem2(e, papel, ctx, freq, zona));
        nomes.push(e.p);
      });
      const blocos = [];
      const principal = itens.filter((x) => x.papel !== "C");
      const core = itens.filter((x) => x.papel === "C");
      if (ctx.metodoFinal === "circuito") {
        const voltas = ctx.nv === 0 ? 2 : ctx.nv === 1 ? 3 : 4;
        const est = ctx.nv === 0 ? 30 : 40;
        itens.forEach((it) => {
          it.series = voltas;
          it.reps = EXI2[it.id].u === "s" ? `${est} s` : `${est} s (ou ${ctx.nv === 0 ? "10–12" : "12–15"} repetições)`;
          it.pausa = 20;
          it.esforco = ctx.rirMin >= 3 ? "PSE 5–6/10" : "PSE 7/10, sem perder a técnica";
        });
        const b = { tipo: "circuito", voltas, estacaoSeg: est, transSeg: 20, pausaVoltaSeg: 90, itens };
        b.titulo = tituloCircuito(b);
        blocos.push(b);
      } else blocos.push({ tipo: "forca", titulo: "Força", itens: principal });
      if (ctx.metodoFinal !== "circuito" && core.length) blocos.push({ tipo: "core", titulo: "Core", itens: core });
      const querPot = (ctx.idoso || ctx.objetivo === "funcional" || ctx.adolescente || ctx.nv === 2 && ctx.objetivo !== "hipertrofia" || ctx.objetivo === "autonomia") && ctx.estado === "nenhum";
      if (querPot) {
        const pot = escolher("potencia", ctx, "A", usados, naSessao);
        if (pot) {
          usados[pot.id] = (usados[pot.id] || 0) + 1;
          blocos.unshift({ tipo: "potencia", titulo: "Potência (antes da força, sem fadiga)", itens: [montarItem2(pot, "A", ctx, 1)], aPartirSemana: ctx.idoso || ctx.nv === 0 ? 3 : 1 });
        }
      }
      if (ctx.equilibrioSempre || ctx.objetivo === "autonomia" || ctx.objetivo === "funcional" || ctx.riscoQueda) {
        const eqIds = candidatos("equilibrio", ctx).sort((x, y) => pontuar(y, ctx, "C", usados) - pontuar(x, ctx, "C", usados)).slice(0, ctx.riscoQueda || ctx.objetivo === "autonomia" ? 3 : 2);
        eqIds.forEach((e) => {
          usados[e.id] = (usados[e.id] || 0) + 1;
        });
        if (eqIds.length) blocos.push({ tipo: "equilibrio", titulo: "Equilíbrio", itens: eqIds.map((e) => montarItem2(e, "C", ctx, 1)) });
      }
      if (ctx.dra) {
        const ci = blocos.findIndex((x) => x.tipo === "core");
        if (ci >= 0) blocos.splice(ci, 1);
        blocos.push(blocoDiastase(ctx, i));
      } else if (ctx.estado !== "nenhum") {
        blocos.push({ tipo: "assoalho", titulo: "Assoalho pélvico e respiração", itens: ["resp_360", "assoalho"].map((id) => montarItem2(EXI2[id], "C", ctx, 1)) });
      }
      if (ctx.hipertenso && !ctx.paNaoControlada && sess.filter((s) => s.blocos && s.blocos.some((b) => b.tipo === "isometria")).length < 3) {
        blocos.push({ tipo: "isometria", titulo: "Isometria para a pressão arterial", itens: [montarItem2(EXI2.iso_parede, "C", ctx, 1)] });
      }
      sess.push({ tipo: tp, nome: T.nome, zona, blocos, padroes: nomes });
    });
    const vistos = {};
    sess.forEach((s2) => {
      vistos[s2.tipo] = (vistos[s2.tipo] || 0) + 1;
      if (vistos[s2.tipo] > 1 && TEMPLATES2[s2.tipo]) s2.nome = s2.nome + " (" + vistos[s2.tipo] + ")";
    });
    sess.forEach((s, i) => {
      s.letra = String.fromCharCode(65 + i);
      s.cor = s.cor || CORES_SESSAO[i % CORES_SESSAO.length];
      s.titulo = `Treino ${s.letra} — ${s.nome}${s.zona ? " · " + { pesado: "dia pesado", volume: "dia de volume", metabolico: "dia metabólico" }[s.zona] : ""}`;
      const padroes = s.padroes || [];
      s.aquecimento = aquecimento(ctx, padroes, cardioMod.n);
      s.voltaCalma = voltaCalma(ctx);
    });
    return sess;
  }
  function segTrabalho(it) {
    const r = String(it.reps);
    if (/min/.test(r)) return (parseFloat(r) || 2) * 60;
    if (/lentas/.test(r)) return 120;
    if (/respira/.test(r)) return 60;
    if (/passos| m ou/.test(r)) return 30;
    const m = r.match(/(\d+)(?:–(\d+))?/);
    if (!m) return 40;
    const mid = (+m[1] + +(m[2] || m[1])) / 2;
    if (/\d\s*s\b/.test(r)) return mid;
    if (/segurar/.test(r)) return mid * 9;
    return mid * 3.2;
  }
  function minutosItem(it) {
    const lados = /cada lado/.test(it.reps) || it.p === "unilateral" ? 1.6 : 1;
    return it.series * (segTrabalho(it) * lados + (it.pausa || 60)) / 60 + 0.8;
  }
  function minutosCardio(c) {
    if (!c) return 0;
    const m = String(c.min).match(/(\d+)/);
    return m ? +m[1] : 0;
  }
  function minutosPar(a, b) {
    const lados = (it) => /cada lado/.test(it.reps) || it.p === "unilateral" ? 1.6 : 1;
    const ta = segTrabalho(a) * lados(a), tb = segTrabalho(b) * lados(b);
    const juntas = Math.min(a.series, b.series);
    const sobraA = a.series - juntas, sobraB = b.series - juntas;
    return (juntas * (ta + a.pausa + tb + b.pausa) + sobraA * (ta + b.pausa) + sobraB * (tb + b.pausa)) / 60 + 1.6;
  }
  function minutosSessao(s, ctx) {
    const aq = ctx.duracao <= 35 ? 5 : 8, vc = ctx.duracao <= 35 ? 3 : 5;
    let t = aq + vc + minutosCardio(s.cardio);
    (s.blocos || []).forEach((b) => {
      if (b.tipo === "circuito") t += b.voltas * b.itens.length * (b.estacaoSeg + b.transSeg) / 60 + (b.voltas - 1) * (b.pausaVoltaSeg / 60);
      else b.itens.forEach((it, k) => {
        if (it.par && /2$/.test(it.par) && k > 0 && b.itens[k - 1].par === it.par.slice(0, -1) + "1") return;
        if (it.par && /1$/.test(it.par) && b.itens[k + 1] && b.itens[k + 1].par === it.par.slice(0, -1) + "2") {
          t += minutosPar(it, b.itens[k + 1]);
          return;
        }
        t += minutosItem(it);
      });
    });
    return Math.round(t);
  }
  function tituloCircuito(b) {
    return `Circuito: ${b.voltas} voltas · ${b.estacaoSeg} s por estação, ${b.transSeg} s para trocar, ${Math.round(b.pausaVoltaSeg / 60 * 10) / 10} min entre voltas`;
  }
  function ajustarTempo(s, ctx) {
    if (!s.blocos) return;
    if (s.tipo === "REC") {
      s.minutos = minutosSessao(s, ctx);
      return;
    }
    const manterPot = ctx.idoso || ctx.adolescente || ctx.objetivo === "autonomia";
    const minEq = ctx.riscoQueda || ctx.objetivo === "autonomia" ? 2 : 1;
    let guard = 0;
    while ((formarBisets(s, ctx), minutosSessao(s, ctx)) > ctx.duracao + 2 && guard++ < 60) {
      const fb = s.blocos.find((b) => b.tipo === "forca");
      const circ2 = s.blocos.find((b) => b.tipo === "circuito");
      const iso = s.blocos.find((b) => b.tipo === "isometria");
      const eqb = s.blocos.find((b) => b.tipo === "equilibrio");
      const core = s.blocos.find((b) => b.tipo === "core");
      const draB = s.blocos.find((b) => b.tipo === "diastase");
      const potI = s.blocos.findIndex((b) => b.tipo === "potencia");
      const idxA = fb ? fb.itens.map((x, k) => x.papel === "A" ? k : -1).filter((k) => k >= 0) : [];
      const aGrande = fb && fb.itens.find((x) => x.papel === "A" && x.series > 3);
      if (aGrande) {
        aGrande.series--;
        continue;
      }
      if (s.cardio && s.cardio.tipo === "mod" && minutosCardio(s.cardio) > 10) {
        s.cardio.min = minutosCardio(s.cardio) - 5 + " min";
        continue;
      }
      if (iso && iso.itens[0].series > 3) {
        iso.itens[0].series--;
        continue;
      }
      if (circ2) {
        if (circ2.voltas > 2) {
          circ2.voltas--;
          circ2.itens.forEach((it) => {
            it.series = circ2.voltas;
          });
          continue;
        }
        if (circ2.itens.length > 5) {
          circ2.itens.pop();
          continue;
        }
      }
      const pGrande = fb && fb.itens.filter((x) => x.series > 2).sort((x, y) => y.series - x.series)[0];
      if (ctx.maisEx && contarEx(s) <= alvoEx(ctx)) {
        const ac = fb && fb.itens.filter((x) => x.papel === "A" && x.series > 2).sort((x, y) => y.series - x.series)[0];
        if (ac) {
          ac.series--;
          continue;
        }
        if (pGrande && pGrande.series > 3) {
          pGrande.series--;
          continue;
        }
        if (["hipertrofia", "forca"].includes(ctx.objetivo) && ctx.duracao >= 40 && s.cardio && s.cardio.tipo === "mod" && contarEx(s) <= 5) {
          s.cardio = null;
          continue;
        }
      }
      if (ctx.repetir && pGrande && pGrande.series > 3) {
        pGrande.series--;
        continue;
      }
      if (fb && idxA.length > 1) {
        fb.itens.splice(idxA[idxA.length - 1], 1);
        continue;
      }
      if (pGrande && pGrande.series > 3) {
        pGrande.series--;
        continue;
      }
      if (core && core.itens.length > 1) {
        core.itens.pop();
        continue;
      }
      if (draB && draB.itens.length > 3) {
        draB.itens.pop();
        continue;
      }
      if (eqb && eqb.itens.length > minEq) {
        eqb.itens.pop();
        continue;
      }
      if (potI >= 0 && !manterPot) {
        s.blocos.splice(potI, 1);
        continue;
      }
      if (pGrande) {
        pGrande.series--;
        continue;
      }
      if (fb && idxA.length === 1 && fb.itens.length > 3) {
        fb.itens.splice(idxA[0], 1);
        continue;
      }
      if (s.cardio && s.cardio.tipo === "mod") {
        s.cardio = null;
        continue;
      }
      if (eqb && eqb.itens.length > 1) {
        eqb.itens.pop();
        continue;
      }
      if (potI >= 0) {
        s.blocos.splice(potI, 1);
        continue;
      }
      break;
    }
    const circ = s.blocos.find((b) => b.tipo === "circuito");
    if (circ) circ.titulo = tituloCircuito(circ);
    s.minutos = minutosSessao(s, ctx);
  }
  function adultoSemCondicao(ctx) {
    return ctx.estado === "nenhum" && !ctx.pos && !ctx.dra && !ctx.idoso && !ctx.adolescente && !ctx.riscoQueda && !ctx.pendente && !ctx.paNaoControlada;
  }
  function podeMaisEx(a, ctx) {
    return !a.semExerciciosExtras && ctx.metodoFinal === "tradicional" && adultoSemCondicao(ctx);
  }
  function alvoEx(ctx) {
    const d = ctx.duracao;
    const n = d <= 35 ? 4 : d <= 50 ? 5 : d <= 65 ? 7 : d <= 80 ? 8 : 9;
    const extraBiset = ctx.biset ? 1 : 0;
    return (d > 35 && d <= 80 && ctx.objetivo === "forca" ? n - 1 : n) + extraBiset;
  }
  const GRUPO_BISET = {
    emp_h: "emp",
    emp_v: "emp",
    peito_iso: "emp",
    ombro_iso: "emp",
    triceps: "emp",
    pux_h: "pux",
    pux_v: "pux",
    ombro_post: "pux",
    biceps: "pux",
    trapezio: "pux",
    agachar: "inf",
    quadril: "inf",
    unilateral: "inf",
    gluteo: "inf",
    quad_iso: "inf",
    post_iso: "inf",
    panturrilha: "inf",
    adutor: "inf"
  };
  const TROCA_BISET = 15;
  const PAUSA_ORIGINAL = /* @__PURE__ */ new WeakMap();
  function podeBiset(a, ctx) {
    if (!ctx.maisEx) return false;
    if (ctx.bisetPedido) return true;
    return ctx.metodo === "auto" && (ctx.duracao <= 45 || ctx.local === "casa");
  }
  function formarBisets(s, ctx) {
    if (!ctx.biset || !s.blocos) return;
    const fb = s.blocos.find((b) => b.tipo === "forca");
    if (!fb) return;
    fb.itens.forEach((it) => {
      if (PAUSA_ORIGINAL.has(it)) it.pausa = PAUSA_ORIGINAL.get(it);
      if (it.par) {
        delete it.par;
        delete it.pausaSolo;
      }
    });
    const sozinho = (it) => !GRUPO_BISET[it.p] || it.papel === "P" && ctx.objetivo === "forca";
    const resto = fb.itens.slice();
    const nova = [];
    let k = 0;
    while (resto.length) {
      const a = resto.shift();
      const j = sozinho(a) ? -1 : resto.findIndex((b2) => !sozinho(b2) && GRUPO_BISET[b2.p] !== GRUPO_BISET[a.p]);
      if (j < 0) {
        nova.push(a);
        continue;
      }
      const b = resto.splice(j, 1)[0];
      const L = String.fromCharCode(65 + k++);
      [a, b].forEach((it) => {
        if (!PAUSA_ORIGINAL.has(it)) PAUSA_ORIGINAL.set(it, it.pausa);
      });
      const descanso = Math.max(a.pausa, b.pausa);
      a.par = L + "1";
      b.par = L + "2";
      a.pausaSolo = a.pausa;
      b.pausaSolo = b.pausa;
      a.pausa = TROCA_BISET;
      b.pausa = descanso;
      nova.push(a, b);
    }
    fb.itens.splice(0, fb.itens.length, ...nova);
  }
  function soltarPares2(itens, todos) {
    const solto = itens.map((it, k) => {
      if (!it.par) return false;
      const um = it.par.endsWith("1"), outro = itens[um ? k + 1 : k - 1];
      return !!todos || !outro || outro.par !== it.par.slice(0, -1) + (um ? "2" : "1");
    });
    itens.forEach((it, k) => {
      if (!solto[k]) return;
      if (it.pausaSolo) it.pausa = it.pausaSolo;
      else if (it.par.endsWith("1")) it.pausa = it.papel === "P" ? 120 : 90;
      delete it.par;
      delete it.pausaSolo;
    });
  }
  function contarEx(s) {
    return (s.blocos || []).filter((b) => b.tipo === "forca" || b.tipo === "core").reduce((t, b) => t + b.itens.length, 0);
  }
  const EXTRAS_SESSAO = {
    FB: ["quad_iso", "post_iso", "gluteo", "panturrilha", "peito_iso", "pux_h", "ombro_iso", "ombro_post", "biceps", "triceps"],
    SU: ["peito_iso", "pux_h", "pux_v", "ombro_post", "ombro_iso", "biceps", "triceps", "core_ar"],
    IN: ["post_iso", "quad_iso", "gluteo", "panturrilha", "unilateral", "core_ar"],
    EM: ["peito_iso", "ombro_iso", "emp_v", "triceps", "core_ae"],
    PU: ["pux_h", "pux_v", "ombro_post", "biceps", "core_ar"],
    PE: ["post_iso", "quad_iso", "gluteo", "panturrilha", "unilateral"]
  };
  function completarSessao(s, ctx, sessoes, pesos) {
    const padroes = EXTRAS_SESSAO[String(s.tipo).slice(0, 2)];
    const fb = s.blocos && s.blocos.find((b) => b.tipo === "forca");
    if (!padroes || !fb) return;
    const w = pesos ? pesos[sessoes.indexOf(s)] : 1;
    const vMax = PRESC[ctx.objetivo].vol[ctx.nv][1];
    for (let k = 0; k < 2 && contarEx(s) < alvoEx(ctx); k++) {
      const vol = volumeSemanal2(sessoes, pesos);
      const usados = {};
      sessoes.forEach((x) => (x.blocos || []).forEach((b) => b.itens.forEach((it) => {
        usados[it.id] = (usados[it.id] || 0) + 1;
      })));
      const itensSessao = s.blocos.flatMap((b) => b.itens);
      const naSessao = new Set(itensSessao.map((it) => it.id));
      const opcoes = padroes.map((p) => {
        const e = escolher(p, ctx, "A", usados, naSessao);
        if (!e || !permitido2(e, ctx, false) || e.m.some((m) => vol[m] + 2 * w > vMax)) return null;
        const repetido = itensSessao.filter((it) => it.p === p).length;
        return { e, nota: Math.max(...e.m.map((m) => vol[m])) + repetido * 8 };
      }).filter(Boolean).sort((x, y) => x.nota - y.nota);
      let entrou = false;
      for (const { e } of opcoes) {
        const ehCore = e.p.startsWith("core");
        const it = montarItem2(e, ehCore ? "C" : "A", ctx, 2, s.zona);
        it.series = e.m.every((m) => vol[m] + 3 * w <= vMax) ? clamp(it.series, 2, 3) : 2;
        let bloco = ehCore ? s.blocos.find((b) => b.tipo === "core") : fb;
        const novoBloco = !bloco;
        if (novoBloco) {
          bloco = { tipo: "core", titulo: "Core", itens: [] };
          s.blocos.splice(s.blocos.indexOf(fb) + 1, 0, bloco);
        }
        bloco.itens.push(it);
        formarBisets(s, ctx);
        if (minutosSessao(s, ctx) > ctx.duracao + 2) it.series = 2;
        if (minutosSessao(s, ctx) <= ctx.duracao + 2) {
          entrou = true;
          break;
        }
        if (ctx.biset && ["hipertrofia", "forca"].includes(ctx.objetivo) && s.cardio && s.cardio.tipo === "mod") {
          const cardio = s.cardio;
          s.cardio = null;
          if (minutosSessao(s, ctx) <= ctx.duracao + 2) {
            entrou = true;
            break;
          }
          s.cardio = cardio;
        }
        bloco.itens.splice(bloco.itens.indexOf(it), 1);
        if (novoBloco) s.blocos.splice(s.blocos.indexOf(bloco), 1);
        formarBisets(s, ctx);
      }
      if (!entrou) break;
    }
    s.minutos = minutosSessao(s, ctx);
  }
  const TECNICAS2 = {
    drop: { texto: "Última série: drop-set (−25% e continue)", como: "Ao chegar perto da falha, tire de 20% a 30% da carga e continue até perto da falha, sem descanso." },
    restpause: { texto: "Última série: rest-pause (15–20 s e mais repetições)", como: "Ao chegar perto da falha, descanse 15 a 20 s e faça mais repetições; repita 1 ou 2 vezes." }
  };
  const QUANDO_TECNICA = "só nas semanas de progressão e pico";
  function podeTecnicas(ctx) {
    if (ctx.semNovos) return false;
    const pref = ctx.prefTecnicas;
    if (pref === "nao") return false;
    if (pref === "auto" && ctx.objetivo !== "hipertrofia") return false;
    if (["saude", "autonomia"].includes(ctx.objetivo)) return false;
    return ctx.nv >= 1 && !ctx.idoso && !ctx.adolescente && ctx.estado === "nenhum" && !ctx.pos && !ctx.dra && !ctx.hipertenso && !ctx.pendente && !ctx.bloqueado;
  }
  function aceitaTecnica(it, ctx) {
    const e = EXI2[it.id];
    if (!e || it.papel !== "A" || it.par || e.u === "s") return false;
    if (/^core|equilibrio|potencia|isometria|carregar|assoalho|respiracao/.test(e.p)) return false;
    const ops = String(e.eq || "").split("|");
    if (!e.eq || !ops.every((o) => o === "maquina" || o === "cabo") || !ops.some((o) => ctx.eq.has(o))) return false;
    return !Object.keys(ctx.dores || {}).some((r) => cargaEm2(e, r) > 0);
  }
  function aplicarTecnicas(sessoes, ctx) {
    let k = 0;
    sessoes.forEach((s) => {
      const fb = (s.blocos || []).find((b) => b.tipo === "forca");
      const cand = fb ? fb.itens.filter((it2) => aceitaTecnica(it2, ctx)) : [];
      const it = cand[cand.length - 1];
      if (!it) return;
      const tipo = k++ % 2 === 0 ? "drop" : "restpause";
      it.tecnica = { tipo, texto: TECNICAS2[tipo].texto, como: TECNICAS2[tipo].como, quando: QUANDO_TECNICA };
    });
    return k;
  }
  function semanaComTecnica(semana, prog, ff) {
    if (!semana || semana === 1) return false;
    if (ff) return ["hip", "fm", "man"].includes(ff.fase);
    const f = prog && prog.fase;
    return f === "Progressão" || f === "Pico";
  }
  function tecnicaNaSemana2(t) {
    return !!t && !t.deload && semanaComTecnica(t.semana, t.prog, t.faseForca);
  }
  const CADENCIA = "Desça em 3 s";
  const CADENCIA_DOR = "Desça em 3 s, sem dor";
  const CADENCIA_FM = "Desça controlado";
  function aptoCadencia(it) {
    const e = EXI2[it.id];
    if (!e || e.u === "s") return false;
    return !/^(potencia|equilibrio|isometria|carregar|assoalho|respiracao|core_prof)$/.test(e.p);
  }
  function semanasDaFase(plano, k) {
    const out = [];
    (plano.fasesForca || []).forEach((b) => {
      if (b.fase === k) for (let w = b.de; w <= b.ate; w++) out.push(w);
    });
    return out;
  }
  function marcarCadencia(it, plano, ctx) {
    if (it.cadencia) delete it.cadencia;
    if (ctx.semNovos || ctx.prefCadencia === "nao" || !aptoCadencia(it)) return false;
    const e = EXI2[it.id];
    const dor = Object.keys(ctx.dores || {}).some((r) => {
      const d = ctx.dores[r];
      return cargaEm2(e, r) > 0 && !d.aguda && d.int >= 1 && d.int <= 6;
    });
    let semanas = null;
    if (ctx.prefCadencia !== "sim" && !dor) {
      semanas = semanasDaFase(plano, "aa");
      if (ctx.nv === 0) for (const r of plano.progressao || []) {
        if (/deload|pico/i.test(r.fase)) break;
        if (!semanas.includes(r.semana)) semanas.push(r.semana);
      }
      semanas.sort((x, y) => x - y);
    }
    const fora = (it.tecnica && plano.tecnicas ? plano.tecnicas.semanas : []).concat(it.papel === "P" ? semanasDaFase(plano, "pot") : []);
    if (fora.length) semanas = (semanas || Array.from({ length: ctx.semanas }, (_, k) => k + 1)).filter((w) => !fora.includes(w));
    if (semanas && !semanas.length) return false;
    it.cadencia = { texto: dor ? CADENCIA_DOR : CADENCIA, motivo: dor ? "dor" : ctx.prefCadencia === "sim" ? "escolha" : ctx.nv === 0 ? "iniciante" : "adaptacao" };
    if (semanas) it.cadencia.semanas = semanas;
    const fm = semanasDaFase(plano, "fm").filter((w) => !semanas || semanas.includes(w));
    if (fm.length) it.cadencia.fm = fm;
    return true;
  }
  function cadenciaNoDia2(it, t) {
    const c = it && it.cadencia;
    if (!c || !t || c.semanas && !c.semanas.includes(t.semana)) return null;
    return t.faseForca && t.faseForca.fase === "fm" ? CADENCIA_FM : c.texto;
  }
  const REGRA_TECNICAS = "Técnicas de intensidade: ", REGRA_CADENCIA = "Cadência controlada: ";
  function ajustarParaAluno2(plano, ctx) {
    const sessoes = plano.sessoes || [];
    const itensDe = (tipos) => sessoes.filter((s) => s.tipo !== "REC").flatMap((s) => (s.blocos || []).filter((b) => tipos.includes(b.tipo)).flatMap((b) => b.itens));
    sessoes.forEach((s) => (s.blocos || []).forEach((b) => {
      b.itens.forEach((it) => {
        if (it.tecnica) delete it.tecnica;
        if (it.cadencia) delete it.cadencia;
      });
      soltarPares2(b.itens, !adultoSemCondicao(ctx));
    }));
    delete plano.tecnicas;
    for (let k = plano.regras.length - 1; k >= 0; k--) if (plano.regras[k].texto.startsWith(REGRA_TECNICAS) || plano.regras[k].texto.startsWith(REGRA_CADENCIA)) plano.regras.splice(k, 1);
    if (podeTecnicas(ctx)) {
      const semanas = (plano.progressao || []).filter((r) => semanaComTecnica(r.semana, r, (plano.fasesForca || []).find((b) => r.semana >= b.de && r.semana <= b.ate))).map((r) => r.semana);
      if (semanas.length && aplicarTecnicas(sessoes, ctx)) {
        plano.tecnicas = { semanas };
        plano.regras.push({ texto: `${REGRA_TECNICAS}drop-set e rest-pause só na última série de um acessório em máquina ou cabo por treino, nas semanas ${semanas.join(", ")}. Nunca na 1ª semana, no deload, na adaptação anatômica nem na potência.`, ref: "Seção 17" });
      }
    }
    const marcados = itensDe(["forca", "core"]).filter((it) => marcarCadencia(it, plano, ctx)).length;
    const NOTA_FM = ' Na força máxima, troque o "desça em 3 s" por "desça controlado".';
    sessoes.forEach((s) => {
      if (!s.notaFases) return;
      s.notaFases = s.notaFases.replace(NOTA_FM, "");
      if ((s.blocos || []).some((b) => b.itens.some((it) => it.cadencia && it.cadencia.fm))) s.notaFases += NOTA_FM;
    });
    if (marcados) plano.regras.push({ texto: `${REGRA_CADENCIA}descida em cerca de 3 s, sem mudar séries nem repetições, para aprender a técnica, para dor leve ou moderada na região do exercício e na adaptação anatômica. Na força máxima, só "desça controlado".`, ref: "Seção 17" });
  }
  function herdarExtras2(novo, antigo, plano, ctx) {
    if (antigo.par && GRUPO_BISET[novo.p] && GRUPO_BISET[novo.p] === GRUPO_BISET[antigo.p]) {
      novo.par = antigo.par;
      novo.pausaSolo = novo.pausa;
      novo.pausa = antigo.pausa;
    }
    if (antigo.tecnica && podeTecnicas(ctx) && aceitaTecnica(novo, ctx)) novo.tecnica = Object.assign({}, antigo.tecnica);
    if ((plano.regras || []).some((r) => r.texto.startsWith(REGRA_CADENCIA))) marcarCadencia(novo, plano, ctx);
    return novo;
  }
  function planoAerobio(ctx, sessoes, nCond) {
    const P = PRESC[ctx.objetivo];
    let alvo = P.aerob;
    if (ctx.estado === "gestante") alvo = 150;
    if (ctx.pos) alvo = 120;
    if (ctx.idoso || ctx.hipertenso || ctx.diabetes) alvo = Math.max(alvo, 150);
    if (ctx.obeso && ctx.objetivo === "emagrecimento") alvo = 250;
    const inicial = ctx.nv === 0 || ctx.pendente ? Math.round(alvo * 0.6 / 10) * 10 : Math.round(alvo * 0.8 / 10) * 10;
    const hiitOk = !ctx.hiitPorCorrida && (!ctx.semHIIT && ["emagrecimento", "condicionamento", "funcional"].includes(ctx.objetivo) || !ctx.semHIIT && ctx.hiitPref === "sim");
    const hiit = hiitOk ? protocoloHIIT(ctx) : null;
    const nHiit = hiit ? ctx.nv === 0 ? 1 : ctx.objetivo === "condicionamento" ? 2 : 1 : 0;
    const cardio = escolherCardio(ctx, false);
    const nForca = sessoes.length;
    const durCond = Math.min(ctx.duracao, 50);
    const minCond = nCond * durCond;
    const restante = Math.max(0, alvo - minCond - nHiit * (hiit ? hiit.min : 0));
    const maxPos = Math.max(0, Math.round(ctx.duracao * 0.35 / 5) * 5);
    const posTreino = nForca ? clamp(Math.ceil(restante / nForca / 5) * 5, 0, maxPos) : 0;
    sessoes.forEach((s, i) => {
      if (s.tipo === "REC") return;
      const temHiitAqui = hiit && nCond === 0 && i < nHiit;
      s.cardio = temHiitAqui ? { tipo: "hiit", nome: `${hiit.nome} (${hiit.cardio.toLowerCase()})`, min: `${hiit.min} min`, intensidade: hiit.desc, aPartirSemana: ctx.nv === 0 ? 3 : 1 } : posTreino > 0 ? { tipo: "mod", nome: cardio.n, min: `${posTreino} min`, intensidade: intensidadeAerobia(ctx, "mod") } : null;
    });
    const diasExtras = [];
    for (let k = 0; k < nCond; k++) {
      const ehHiit = hiit && k < nHiit;
      diasExtras.push(ehHiit ? { tipo: "hiit", titulo: `Condicionamento ${k + 1} — ${hiit.nome}`, nome: hiit.cardio, min: `${hiit.min + 15} min com aquecimento`, intensidade: hiit.desc, aPartirSemana: ctx.nv === 0 ? 3 : 1 } : { tipo: "mod", titulo: `Condicionamento ${k + 1} — Aeróbio${ctx.objetivo === "funcional" || ctx.equilibrioSempre ? " + mobilidade" : ""}`, nome: cardio.n, min: `${durCond} min`, intensidade: intensidadeAerobia(ctx, "mod") });
    }
    return { alvo, inicial, hiit, nHiit, cardio: cardio.n, diasExtras, posTreino };
  }
  function progressao(ctx, aer, sessoes) {
    const N = ctx.semanas;
    const temPot = sessoes.some((s) => (s.blocos || []).some((b) => b.tipo === "potencia" && b.aPartirSemana > 1));
    const temHiit = sessoes.some((s) => s.cardio && s.cardio.tipo === "hiit") || (aer.diasExtras || []).some((d) => d.tipo === "hiit");
    if (ctx.pos && ctx.pos.fase === 1) {
      const linhas2 = [];
      for (let w = 1; w <= N; w++) {
        const p = ctx.pos.semanas + (w - 1);
        const ex = [];
        if (p === 6) ex.push("6 semanas pós-parto: revisão com o obstetra; com liberação e sem sintomas, gere uma nova ficha (fase 2)");
        linhas2.push({ semana: w, fase: p >= 6 ? "Transição" : "Recuperação", series: "2 séries leves", rir: "Leve, sem dor", aerobio: `${Math.min(30, 10 + (w - 1) * 5)} min por dia de caminhada`, nota: ["Assoalho pélvico todos os dias.", ...ex].join(" · ") });
      }
      return linhas2;
    }
    const bloco = ctx.estado !== "nenhum" || ctx.idoso || ctx.nv === 0 ? 4 : ctx.nv === 1 ? 5 : 6;
    const P = PRESC[ctx.objetivo];
    const rirBase = Math.max(P.rir[ctx.nv], ctx.rirMin || 0);
    const rirMin = ctx.rirMin != null ? ctx.rirMin : 0;
    const linhas = [];
    for (let w = 1; w <= N; w++) {
      const pos = (w - 1) % bloco + 1;
      const ultima = w === N;
      let fase, series, rir, nota = "";
      if (ultima && N >= 4) {
        fase = N >= 6 ? "Deload e reavaliação" : "Deload";
        series = "Metade das séries";
        rir = "4 ou mais";
        nota = N >= 6 ? "Refaça os testes da avaliação no fim da semana." : "";
      } else if (pos === bloco) {
        fase = "Deload";
        series = "Metade das séries";
        rir = "4 ou mais";
        nota = "Mesma técnica, carga um pouco menor.";
      } else if (w === 1) {
        fase = "Adaptação";
        series = "Base −1 série (mínimo 1)";
        rir = String(Math.min(rirBase + 1, 5));
        nota = "Aprender a técnica e ajustar as cargas.";
      } else if (pos === bloco - 1 && ctx.estado === "nenhum") {
        fase = "Pico";
        series = "Base +1 série nos exercícios principais";
        rir = String(Math.max(rirBase - 1, rirMin));
        nota = "Semana mais exigente do bloco.";
      } else {
        fase = ctx.estado === "gestante" ? "Manutenção" : "Progressão";
        series = "Base";
        rir = String(rirBase);
        nota = "Dupla progressão: bateu o topo da faixa em todas as séries? Suba 2–5% a carga.";
      }
      const frac = N > 1 ? (w - 1) / (N - 1) : 1;
      let min = Math.round((aer.inicial + (aer.alvo - aer.inicial) * Math.min(1, frac * 1.3)) / 10) * 10;
      if (fase.startsWith("Deload")) min = Math.round(min * 0.7 / 10) * 10;
      const extras2 = [];
      if (temHiit && ctx.nv === 0 && w === 3) extras2.push("HIIT entra nesta semana");
      if (temPot && w === 3) extras2.push("Potência entra nesta semana");
      if (ctx.gest) {
        const g = ctx.gest.semanas + (w - 1);
        if (ctx.gest.semanas < 14 && g === 14) extras2.push("14ª semana de gestação: trocar exercícios deitados de costas");
        if (ctx.gest.semanas < 20 && g === 20) extras2.push("20ª semana: prancha frontal vira prancha inclinada");
        if (ctx.gest.semanas < 20 && g === 20) extras2.push("20ª semana: exercícios de equilíbrio sem apoio saem da ficha");
      }
      if (ctx.dra && !fase.startsWith("Deload") && w === Math.min(3, N - 1) && ctx.dra.etapa < 4) extras2.push(`Diástase: cumpriu o critério da etapa ${ctx.dra.etapa} por 2 semanas? Mude para a etapa ${ctx.dra.etapa + 1} na anamnese e gere nova ficha`);
      if (ctx.dra && ultima) extras2.push("Diástase: refaça a medida em dedos e a tensão da linha média");
      const doresSig = Object.keys(ctx.dores || {}).filter((r) => ctx.dores[r].sev >= 2);
      if (doresSig.length && N >= 3 && w === 2) extras2.push(`Dor (${doresSig.map((r) => DOR_REGIOES2[r].toLowerCase()).join(", ")}): reavalie de 0 a 10; se baixou, atualize a anamnese e gere nova ficha para liberar mais exercícios`);
      if (ctx.pos) {
        const p = ctx.pos.semanas + (w - 1);
        if (ctx.pos.semanas < 6 && p === 6) extras2.push("6 semanas pós-parto: revisão com obstetra antes da fase 2");
        if (ctx.pos.semanas < 12 && p === 12) extras2.push("12 semanas pós-parto: testes de carga e impacto antes de corrida e saltos");
      }
      linhas.push({ semana: w, fase, series, rir: ctx.estado === "gestante" ? `${rir} (PSE 12–14)` : rir, aerobio: `${min} min`, nota: [nota, ...extras2].filter(Boolean).join(" · ") });
    }
    return linhas;
  }
  function volumeSemanal2(sessoes, pesos) {
    const v = {};
    Object.keys(MUSCULOS2).forEach((k) => {
      v[k] = 0;
    });
    sessoes.forEach((s, si) => (s.blocos || []).forEach((b) => {
      if (!["forca", "circuito", "core", "diastase"].includes(b.tipo)) return;
      const w = pesos ? pesos[si] : 1;
      b.itens.forEach((it) => {
        (it.m || []).forEach((m) => {
          v[m] += it.series * w;
        });
        (it.s || []).forEach((m) => {
          v[m] += it.series * 0.5 * w;
        });
      });
    }));
    Object.keys(v).forEach((k) => {
      v[k] = Math.round(v[k] * 2) / 2;
    });
    return v;
  }
  function estruturaRepetida2(seq, ctx) {
    if (!seq.length || seq[0] === "REC") return null;
    const n = seq.length;
    if (n <= 2) return null;
    let base;
    if (seq.includes("EMP") && n >= 5) base = ["EMP", "PUX", "PER"];
    else if (seq.includes("SUP_A")) base = ["SUP_A", "INF_A"];
    else if (seq[0] === "FB_A") base = ["FB_A", "FB_B"];
    else base = uniq(seq).slice(0, 2);
    const m = base.length;
    return { base, slots: n, m, alterna: n % m !== 0, seqFreq: Array.from({ length: n }, (_, k) => base[k % m]) };
  }
  const FASES_FORCA2 = {
    aa: { nome: "Adaptação anatômica", repsP: "12–15", repsA: "12–15", rir: "3", series: "Base −1 série", pausa: "60 s", foco: "Técnica, tendões e equilíbrio entre os músculos; pode ser em circuito" },
    hip: { nome: "Hipertrofia", repsP: "6–10", repsA: "8–12", rir: "1–2", series: "Base", pausa: "90–120 s", foco: "Volume alto, perto da falha, com progressão de carga" },
    fm: { nome: "Força máxima", repsP: "3–6", repsA: "6–10", rir: "2", series: "Base (−1 nos acessórios)", pausa: "2–3 min nos principais", foco: "Cargas altas nos exercícios principais, técnica impecável" },
    pot: { nome: "Conversão em potência", repsP: "3–5 rápidas (30–60% de 1RM)", repsA: "6–10", rir: "3 ou mais", series: "Base −1", pausa: "2–3 min", foco: "Máxima velocidade em cada repetição, sem fadiga" },
    man: { nome: "Manutenção", repsP: "6–10", repsA: "8–12", rir: "2", series: "Base −1", pausa: "90 s", foco: "Manter os ganhos com menos volume" },
    del: { nome: "Deload", repsP: "mesmas da fase anterior", repsA: "mesmas da fase anterior", rir: "4 ou mais", series: "Metade das séries", pausa: "normal", foco: "Recuperar: mesma técnica, carga um pouco menor" }
  };
  function usarFasesForca2(ctx) {
    if (ctx.periodizacao === "ondulatoria") return false;
    const seguro = ctx.estado === "nenhum" && !ctx.adolescente && !ctx.pos && ctx.objetivo !== "autonomia";
    if (ctx.faseInicial) return seguro && ctx.semanas >= 4;
    const pode = seguro && ctx.semanas >= 8;
    if (ctx.periodizacao === "fases") return pode;
    return pode && ctx.semanas >= 12 && ["hipertrofia", "forca"].includes(ctx.objetivo) && ctx.nv >= 1 && !ctx.idoso;
  }
  const ORDEM_FASES = { forca: ["aa", "hip", "fm", "pot"], outros: ["aa", "hip", "fm", "man"] };
  const ordemDasFases = (objetivo) => objetivo === "forca" ? ORDEM_FASES.forca : ORDEM_FASES.outros;
  function faseSeguinte(ultima, objetivo) {
    const ordem = ordemDasFases(objetivo);
    const i = ordem.indexOf(ultima);
    return i === -1 || i === ordem.length - 1 ? "hip" : ordem[i + 1];
  }
  function fasesDesde(ctx) {
    const N = ctx.semanas;
    const forca = ctx.objetivo === "forca";
    const ordem = ordemDasFases(ctx.objetivo);
    const i = ordem.indexOf(ctx.faseInicial);
    let resto = i === -1 ? [ctx.faseInicial] : ordem.slice(i);
    if (resto.length === 1 && N >= 6) resto = [resto[0], "hip", "fm"];
    const pesosBase = forca ? { aa: 0.15, hip: 0.27, fm: 0.4, pot: 0.18, man: 0.18 } : { aa: 0.18, hip: 0.45, fm: 0.2, pot: 0.17, man: 0.17 };
    const minimo = (k) => k === "hip" ? 3 : 2;
    let dls = N >= 10 && resto.length >= 2 ? 2 : 1;
    let ef = N - dls;
    while (resto.length > 1 && resto.reduce((s, k) => s + minimo(k), 0) > ef) resto = resto.slice(0, -1);
    if (resto.length < 2 && dls === 2) {
      dls = 1;
      ef = N - 1;
    }
    const soma = resto.reduce((s, k) => s + pesosBase[k], 0);
    const sem = resto.map((k) => Math.max(1, Math.round(ef * pesosBase[k] / soma)));
    let dif = ef - sem.reduce((s, x) => s + x, 0);
    while (dif !== 0) {
      const j = dif > 0 ? sem.indexOf(Math.min(...sem)) : sem.indexOf(Math.max(...sem));
      sem[j] += dif > 0 ? 1 : -1;
      dif += dif > 0 ? -1 : 1;
    }
    const seq = [];
    resto.forEach((k, j) => {
      if (dls === 2 && j === Math.ceil(resto.length / 2)) seq.push("del");
      for (let n = 0; n < sem[j]; n++) seq.push(k);
    });
    seq.push("del");
    return seq;
  }
  function fasesForca2(ctx) {
    if (ctx.faseInicial) {
      const seq2 = fasesDesde(ctx);
      const blocos2 = [];
      seq2.forEach((k, i) => {
        const u = blocos2[blocos2.length - 1];
        if (u && u.fase === k) u.ate = i + 1;
        else blocos2.push(Object.assign({ fase: k, de: i + 1, ate: i + 1 }, FASES_FORCA2[k]));
      });
      return { semanas: seq2, blocos: blocos2 };
    }
    const N = ctx.semanas;
    const forca = ctx.objetivo === "forca";
    const ultima = forca ? "pot" : "man";
    const pesos = forca ? { aa: 0.15, hip: 0.27, fm: 0.4, fim: 0.18 } : { aa: 0.18, hip: 0.45, fm: 0.2, fim: 0.17 };
    const dls = N >= 10 ? 2 : 1;
    const ef = N - dls;
    let aa = Math.max(2, Math.round(ef * pesos.aa)), hip = Math.max(3, Math.round(ef * pesos.hip)), fm = Math.max(2, Math.round(ef * pesos.fm));
    let fim = ef - aa - hip - fm;
    while (fim < 1 && hip > 3) {
      hip--;
      fim++;
    }
    while (fim < 1 && fm > 2) {
      fm--;
      fim++;
    }
    const seq = [];
    const add = (k, n) => {
      for (let i = 0; i < n; i++) seq.push(k);
    };
    add("aa", aa);
    add("hip", hip);
    if (dls === 2) add("del", 1);
    add("fm", fm);
    add(ultima, Math.max(0, fim));
    add("del", 1);
    while (seq.length > N) seq.splice(seq.lastIndexOf("fm"), 1);
    while (seq.length < N) seq.splice(seq.indexOf("del"), 0, "hip");
    const blocos = [];
    seq.forEach((k, i) => {
      const u = blocos[blocos.length - 1];
      if (u && u.fase === k) u.ate = i + 1;
      else blocos.push(Object.assign({ fase: k, de: i + 1, ate: i + 1 }, FASES_FORCA2[k]));
    });
    return { semanas: seq, blocos };
  }
  function proximaFase2(planoAnterior, anamnese) {
    const ff = planoAnterior && Array.isArray(planoAnterior.fasesForca) ? planoAnterior.fasesForca : null;
    const feitas = ff ? ff.filter((b) => b && b.fase !== "del" && FASES_FORCA2[b.fase]) : [];
    if (!feitas.length) return null;
    const ultima = feitas[feitas.length - 1].fase;
    const objetivo = anamnese && anamnese.objetivo || "hipertrofia";
    const fase = faseSeguinte(ultima, objetivo);
    const ciclos = planoAnterior.macro && Array.isArray(planoAnterior.macro.ciclos) && planoAnterior.macro.ciclos.length ? planoAnterior.macro.ciclos.map((c) => ({ ciclo: c.ciclo, fases: c.fases.slice() })) : [{ ciclo: 1, fases: feitas.map((b) => b.nome) }];
    const novo = fase === "hip" && ultima !== "aa";
    const motivo = novo ? `O macrociclo anterior terminou em ${FASES_FORCA2[ultima].nome}; começa um novo, já na hipertrofia (a adaptação anatômica não se repete).` : `A ficha anterior terminou em ${FASES_FORCA2[ultima].nome}.`;
    return { fase, nome: FASES_FORCA2[fase].nome, ultima, ultimaNome: FASES_FORCA2[ultima].nome, ciclo: ciclos.length + 1, novoMacro: novo, motivo, ciclos };
  }
  function sessaoMobilidade2(ctx) {
    const deitadoOk = !(ctx.estado === "gestante" && ctx.gest && ctx.gest.semanas >= 20);
    const itens = [
      [deitadoOk ? "Respiração diafragmática deitado" : "Respiração diafragmática sentado", "1 min"],
      ["Gato-camelo", "8 repetições lentas"],
      ["Rotação torácica (em 4 apoios ou sentado)", "6 de cada lado"],
      ["Mobilidade de quadril 90/90 (sentado no chão)", "6 de cada lado"],
      ["Alongamento do flexor do quadril em afundo", "30 s cada lado"],
      [deitadoOk ? "Alongamento de posteriores deitado, com faixa ou corda" : "Alongamento de posteriores em pé, com o pé num degrau", "30 s cada lado"],
      ["Mobilidade de tornozelo com joelho na parede", "8 de cada lado"],
      ["Deslizamento de braços na parede (ombros)", "8 repetições"],
      ["Alongamento de peitoral no batente da porta", "30 s cada lado"],
      ["Postura da criança com braços estendidos", "45 s"]
    ];
    return { titulo: "Mobilidade e alongamento", duracao: "20–30 min", nota: "Movimentos lentos, sem dor, respirando fundo; 1 a 2 voltas.", itens: itens.map(([nome, dose]) => ({ nome, dose })) };
  }
  function extras(ctx) {
    const habitos = [];
    habitos.push(ctx.adolescente ? "Sono: 8–10 h por noite." : "Sono: 7–9 h por noite; dormir mal reduz o rendimento e a recuperação.");
    habitos.push(ctx.idoso ? "Passos: 6.000–8.000 por dia, aumentando aos poucos." : "Passos: 8.000–10.000 por dia, aumentando aos poucos.");
    if (ctx.peso) habitos.push(`Água: cerca de ${(ctx.peso * 0.035).toFixed(1).replace(".", ",")} L por dia (35 ml/kg), mais 500 ml por hora de treino.`);
    if (ctx.peso && ctx.estado === "nenhum" && !ctx.cond.renal) {
      const [a, b] = ctx.idoso ? [1, 1.2] : [1.2, 1.6];
      habitos.push(`Proteína: cerca de ${Math.round(ctx.peso * a)}–${Math.round(ctx.peso * b)} g por dia, divididas nas refeições (orientação geral; o plano alimentar é com nutricionista).`);
    } else if (ctx.estado !== "nenhum" || ctx.cond.renal) habitos.push("Alimentação e proteína: siga a orientação do pré-natal, do médico ou do nutricionista.");
    habitos.push("Tempo sentado: levante e caminhe 2–3 min a cada 30–60 min.");
    if (ctx.diabetes) habitos.push("Caminhe 10 min após as principais refeições e confira os pés todos os dias.");
    if (ctx.hipertenso) habitos.push("Meça a pressão antes do treino; reduza sal e álcool conforme orientação médica.");
    const alerta = ["Dor ou aperto no peito, falta de ar fora do normal, tontura ou desmaio, palpitação forte: pare na hora e procure atendimento.", "Dor articular aguda ou que piora a cada treino: pare o exercício e reavalie."];
    if (ctx.estado === "gestante") alerta.push("Gestação: pare e procure o pré-natal se houver sangramento vaginal, contrações dolorosas regulares, perda de líquido, falta de ar antes do esforço, dor de cabeça, dor no peito, fraqueza que afete o equilíbrio ou dor e inchaço na panturrilha.");
    if (ctx.pos) alerta.push("Pós-parto: aumento de sangramento, perda de urina, sensação de peso vaginal ou dor na cicatriz são sinais para reduzir e procurar avaliação.");
    if (ctx.diabetes) alerta.push("Hipoglicemia (tremor, suor frio, fome súbita, confusão): pare, coma 15 g de carboidrato rápido e meça de novo em 15 min.");
    if (ctx.hipertenso) alerta.push("Pressão: dor de cabeça forte, visão turva ou pressão de 160/100 ou mais antes do treino: não treine nesse dia.");
    if (ctx.idoso) alerta.push("Tontura ao levantar do chão ou da cadeira: levante em etapas e treine perto de apoio.");
    if (ctx.dra) alerta.push("Diástase: abaulamento que não melhora, dor na linha média ou um caroço que aparece no esforço pedem avaliação de fisioterapeuta pélvica ou médico.");
    const ini = /* @__PURE__ */ new Date(ctx.inicio + "T12:00:00");
    const reav = new Date(ini.getTime() + (ctx.semanas * 7 - 3) * 864e5);
    const testes = ["Peso, cintura e pressão arterial"];
    if (ctx.estado === "gestante") testes.splice(0, 1, "Bem-estar, PSE nas sessões e revisão com o pré-natal");
    else {
      if (ctx.idoso) testes.push("TUG, sentar e levantar 30 s, preensão manual, caminhada de 6 min");
      else if (ctx.pos) testes.push("Testes de carga e impacto (caminhada 30 min, equilíbrio e agachamento unipodal, corrida parada, saltos), sem sintomas");
      else testes.push("Flexão de braço, prancha e sentar e levantar 30 s");
      if (ctx.obeso) testes.push("Caminhada de 6 minutos");
      if (ctx.nv >= 1 && !ctx.adolescente) testes.push("1RM estimado (3–10 repetições) nos exercícios principais");
    }
    if (ctx.dra) testes.push("Diástase: largura em dedos acima, na altura e abaixo do umbigo, tensão da linha média e abaulamento no esforço");
    return { habitos, alerta, reavaliacao: { data: reav.toISOString().slice(0, 10), testes } };
  }
  function segurancaDores2(ctx) {
    return Object.keys(ctx.dores || {}).map((r) => {
      const d = ctx.dores[r];
      const flags = FLAGS_REGIAO[r] || [];
      const maxLv = Math.min(3, ctx.nv + 2);
      const fora = EX2.filter((e) => !(e.novo && ctx.semNovos) && temEq2(e, ctx.eq) && e.lv <= maxLv && (cargaEm2(e, r) > d.max || e.f.some((f) => flags.includes(f)))).sort((x, y) => cargaEm2(y, r) - cargaEm2(x, r));
      const nomes = uniq(fora.map((e) => e.n.replace(/\s*\(.*?\)/g, "")));
      const prior = (PRIOR_REG[r] || []).map((id) => EXI2[id]).filter((e) => e && permitido2(e, ctx, true)).map((e) => e.n.replace(/\s*\(.*?\)/g, ""));
      return {
        regiao: r,
        nome: DOR_REGIOES2[r],
        int: d.int,
        aguda: d.aguda,
        sev: d.sev,
        sevNome: SEV2[d.sev].nome,
        orientacao: SEV2[d.sev].orient,
        removidos: nomes.slice(0, 10),
        totalRemovidos: nomes.length,
        priorizados: prior.slice(0, 5)
      };
    });
  }
  const vo2Vel = (v) => -4.6 + 0.182258 * v + 104e-6 * v * v;
  const fracVo2 = (t) => 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t);
  const vdotDe2 = (m, min) => m > 0 && min > 0 ? vo2Vel(m / min) / fracVo2(min) : null;
  const velDeVo2 = (vo2) => {
    const a = 104e-6, b = 0.182258, c = -4.6 - vo2;
    return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  };
  const tempoPrevisto2 = (vd, m) => {
    let lo = m / 800, hi = m / 40;
    for (let i = 0; i < 70; i++) {
      const mid = (lo + hi) / 2;
      if (vdotDe2(m, mid) > vd) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  const lerTempo2 = (txt) => {
    const p = String(txt || "").trim().replace(/[hH]/g, ":").replace(/[^\d:]/g, "").split(":").filter((x) => x !== "").map(Number);
    if (!p.length || p.some((x) => !isFinite(x))) return null;
    const seg = p.length >= 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0] * 60;
    return seg > 0 ? seg / 60 : null;
  };
  const DIST_CORRIDA = { 1609: "1 milha", 3e3: "3 km", 5e3: "5 km", 1e4: "10 km", 21097: "meia maratona", 42195: "maratona" };
  const fmtRitmo = (segKm) => {
    const x = Math.round(segKm);
    return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}`;
  };
  const fmtDur = (min) => {
    const x = Math.round(min * 60);
    const h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), ss = x % 60;
    return h ? `${h}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}` : `${m}:${String(ss).padStart(2, "0")}`;
  };
  const ritmoFrac = (vd, f) => 6e4 / velDeVo2(vd * f);
  const FRAC = { Elento: 0.65, Erapido: 0.74, T: 0.88, I: 0.975, R: 1.055 };
  function ritmosCorrida(vd, ctx) {
    if (vd) {
      const E1 = ritmoFrac(vd, FRAC.Elento), E2 = ritmoFrac(vd, FRAC.Erapido), M = tempoPrevisto2(vd, 42195) * 60 / 42.195;
      const T = ritmoFrac(vd, FRAC.T), I = ritmoFrac(vd, FRAC.I), R = ritmoFrac(vd, FRAC.R);
      return [
        { k: "E", nome: "Fácil", ritmo: `${fmtRitmo(E1)}–${fmtRitmo(E2)} /km`, uso: "Leves, longão, aquecimento e volta à calma; dá para conversar" },
        { k: "M", nome: "Maratona", ritmo: `${fmtRitmo(M)} /km`, uso: "Ritmo de maratona; usado no fim do longão de quem treina meia ou maratona" },
        { k: "T", nome: "Limiar", ritmo: `${fmtRitmo(T)} /km`, uso: '"Confortavelmente difícil": 20 min contínuos ou blocos de 5 a 10 min' },
        { k: "I", nome: "Intervalado", ritmo: `${fmtRitmo(I)} /km (400 m em ${Math.round(I * 0.4)} s)`, uso: "Forte: tiros de 3 a 5 min com trote de igual duração" },
        { k: "R", nome: "Repetição", ritmo: `${fmtRitmo(R)} /km (200 m em ${Math.round(R * 0.2)} s)`, uso: "Rápido e solto: tiros curtos com recuperação completa, para técnica e economia" }
      ];
    }
    if (ctx.usarSoPSE || !ctx.fcMax) {
      return [
        { k: "E", nome: "Fácil", ritmo: "PSE 3–4/10", uso: "Dá para conversar frases inteiras" },
        { k: "M", nome: "Maratona", ritmo: "PSE 5–6/10", uso: "Fala frases curtas" },
        { k: "T", nome: "Limiar", ritmo: "PSE 6–7/10", uso: '"Confortavelmente difícil"; fala poucas palavras' },
        { k: "I", nome: "Intervalado", ritmo: "PSE 8–9/10", uso: "Forte; não dá para falar" },
        { k: "R", nome: "Repetição", ritmo: "Rápido e solto", uso: "Tiros curtos com recuperação completa" }
      ];
    }
    const fc = (a, b) => `FC ${a}–${b}% da máxima (${Math.round(ctx.fcMax * a / 100)}–${Math.round(ctx.fcMax * b / 100)} bpm)`;
    return [
      { k: "E", nome: "Fácil", ritmo: fc(65, 79), uso: "Leves, longão e aquecimento; dá para conversar" },
      { k: "M", nome: "Maratona", ritmo: fc(80, 90), uso: "Fim do longão de quem treina meia ou maratona" },
      { k: "T", nome: "Limiar", ritmo: fc(88, 92), uso: '"Confortavelmente difícil": 20 min contínuos ou blocos de 5 a 10 min' },
      { k: "I", nome: "Intervalado", ritmo: fc(98, 100), uso: "Forte: tiros de 3 a 5 min; a FC sobe até o fim de cada tiro" },
      { k: "R", nome: "Repetição", ritmo: "Rápido e solto (não use FC)", uso: "Tiros curtos com recuperação completa" }
    ];
  }
  const PAPEIS = { 1: ["L"], 2: ["L", "Q1"], 3: ["L", "Q1", "E"], 4: ["L", "Q1", "E", "Q2"], 5: ["L", "Q1", "E", "Q2", "E"], 6: ["L", "Q1", "E", "Q2", "E", "E"] };
  const NOME_PAPEL = { L: "Longão", Q1: "Principal", Q2: "Principal 2", E: "Leve", R: "Repetições" };
  const FASE_CORRIDA = {
    base: { nome: "Base aeróbia", foco: "Volume em ritmo fácil, longão e acelerações curtas (Lydiard)" },
    subidas: { nome: "Subidas", foco: "Força e elasticidade de perna em ladeira, mantendo o volume (Lydiard)" },
    qualidade: { nome: "Qualidade", foco: "Limiar e intervalado nos ritmos do VDOT, indo do geral ao específico da prova (Daniels; Magness)" },
    polimento: { nome: "Polimento", foco: "Menos volume e a mesma intensidade, para chegar descansado à prova" },
    pos: { nome: "Pós-prova", foco: "Só corridas leves até recuperar" },
    leve: { nome: "Base em ritmo leve", foco: "Só ritmo fácil, com volume progressivo e monitoramento" },
    alternativo: { nome: "Aeróbio sem impacto", foco: "Bicicleta ou elíptico no lugar da corrida até a liberação" }
  };
  function planoCorrida2(a, ctx) {
    const N = ctx.semanas;
    const d = clamp(Math.round(num(a.corridaDias) || 3), 1, 6);
    const km0 = num(a.corridaKm) > 0 ? Math.round(num(a.corridaKm)) : null;
    const cond = a.condicoes || {};
    let vd = null, fonte = "";
    const dist = num(a.provaDist), tp = lerTempo2(a.provaTempo);
    if (dist && tp) {
      vd = vdotDe2(dist, tp);
      fonte = `${DIST_CORRIDA[dist] || dist + " m"} em ${fmtDur(tp)}`;
    } else {
      const c = num((a.testes || {}).cooper);
      if (c && c >= 1e3) {
        vd = vdotDe2(c, 12);
        fonte = `teste de Cooper (${c} m em 12 min)`;
      }
    }
    if (vd != null && (vd < 20 || vd > 85)) {
      vd = null;
      fonte = "";
    }
    let modo = "completo", motivo = "";
    const pausa = (m) => {
      if (modo !== "pausado") {
        modo = "pausado";
        motivo = m;
      }
    };
    const leve = (m) => {
      if (modo === "completo") {
        modo = "leve";
        motivo = m;
      }
    };
    const doresMI = MEMBRO_INF.filter((r) => ctx.dores[r]);
    if (ctx.semCorrida) pausa(`dor forte ou recente (${doresMI.filter((r) => ctx.dores[r].sev === 3).map((r) => DOR_REGIOES2[r].toLowerCase()).join(", ")}); volte a correr quando a dor ficar em 3/10 ou menos`);
    else if (ctx.pendente) pausa("falta a liberação médica pedida na triagem");
    else if (ctx.paNaoControlada) pausa("pressão arterial não controlada");
    else if (ctx.doencaCMR && !ctx.liberado) pausa("doença cardiovascular ou metabólica sem liberação médica");
    else if (ctx.riscoQueda) pausa("risco de queda");
    else if (ctx.estado === "gestante" && !(ctx.gest && ctx.gest.treinava)) pausa("na gestação, só continua correndo quem já corria antes");
    else if (ctx.pos && (ctx.pos.semanas < 12 || ctx.pos.fase < 3)) pausa("no pós-parto, a corrida volta a partir de 12 semanas e sem sintomas (seção 11)");
    else if (ctx.imc != null && ctx.imc >= 35) pausa("com IMC de 35 ou mais, comece pelo aeróbio sem impacto");
    const iniciante = !km0 && ctx.nv === 0;
    if (modo === "completo") {
      if (doresMI.length) leve(`dor (${doresMI.map((r) => DOR_REGIOES2[r].toLowerCase()).join(", ")}): só ritmo fácil, com dor de até 3/10 durante e normal na manhã seguinte`);
      else if (ctx.estado === "gestante") leve("gestação: só ritmo leve, no teste da fala");
      else if (ctx.obeso) leve("obesidade: corrida alternada com caminhada e só ritmo leve no início");
      else if (cond.osteoporose || cond.artrose) leve("osteoporose ou artrose: só ritmo leve, com volume progressivo");
      else if (ctx.idoso && !km0) leve("começando a correr depois dos 60: corrida alternada com caminhada");
      else if (iniciante) leve("iniciante: corrida alternada com caminhada antes de treinos fortes");
    }
    const corridaCaminhada = modo === "leve" && !km0 && (iniciante || ctx.obeso || ctx.idoso);
    const ini = /* @__PURE__ */ new Date(ctx.inicio + "T12:00:00");
    let semProva = null;
    if (a.provaData) {
      const dt = /* @__PURE__ */ new Date(a.provaData + "T12:00:00");
      const w = Math.floor((dt - ini) / 864e5 / 7) + 1;
      if (!isNaN(w) && w >= 1 && w <= N) semProva = w;
    }
    const alvo = num(a.provaAlvo) || null;
    const fases = [];
    if (modo === "pausado") for (let w = 1; w <= N; w++) fases.push("alternativo");
    else if (modo === "leve") for (let w = 1; w <= N; w++) fases.push("leve");
    else {
      const taper = semProva ? semProva >= 6 && N >= 6 ? 2 : 1 : 0;
      const pre = semProva ? Math.max(0, semProva - taper) : N;
      let nb = pre <= 2 ? pre : Math.max(1, Math.round(pre * 0.45));
      let ns = pre >= 4 ? Math.max(1, Math.round(pre * 0.2)) : 0;
      let nq = Math.max(0, pre - nb - ns);
      if (pre >= 3 && nq === 0) {
        nq = 1;
        nb = Math.max(1, nb - 1);
      }
      for (let w = 1; w <= N; w++) {
        if (semProva && w > semProva) fases.push("pos");
        else if (semProva && w > pre) fases.push("polimento");
        else if (w <= nb) fases.push("base");
        else if (w <= nb + ns) fases.push("subidas");
        else fases.push("qualidade");
      }
    }
    const cada = ctx.estado !== "nenhum" || ctx.idoso || ctx.nv === 0 ? 4 : ctx.nv === 1 ? 5 : 6;
    const semanas = [];
    const segEm = vd ? (ritmoFrac(vd, FRAC.Elento) + ritmoFrac(vd, FRAC.Erapido)) / 2 : null;
    const minE0 = [25, 35, 45][ctx.nv], minL0 = [40, 55, 70][ctx.nv];
    const volEstimado = !km0 && vd && modo !== "pausado" && !corridaCaminhada ? Math.round((minL0 + (d - 1) * minE0) * 60 / segEm) : null;
    let vol = km0 || volEstimado;
    const volPlano = [], volSemana = [];
    for (let w = 1; w <= N; w++) {
      const f = fases[w - 1];
      if (vol && w > 1 && (w - 1) % 3 === 0 && !["polimento", "pos", "alternativo"].includes(f)) vol = Math.round(vol + Math.min(1.6 * d, vol * 0.15));
      const recup = w % cada === 0 && !["polimento", "pos"].includes(f) && w !== N;
      let v = vol;
      if (v != null) {
        if (recup) v = Math.round(v * 0.75);
        if (f === "polimento") v = Math.round(vol * (semProva && w === semProva ? 0.5 : 0.7));
        if (f === "pos") v = Math.round(vol * 0.5);
      }
      const notas2 = [];
      if (recup) notas2.push("Semana de recuperação: cerca de 25% menos volume e principais mais curtos");
      if (semProva && w === semProva) notas2.push(`Prova${alvo ? " (" + DIST_CORRIDA[alvo] + ")" : ""} em ${String(a.provaData).split("-").reverse().join("/")}: nos 2 ou 3 dias antes, só trote leve com acelerações`);
      if (f === "subidas" && fases[w - 2] !== "subidas") notas2.push("Começam as subidas");
      if (f === "qualidade" && fases[w - 2] !== "qualidade") notas2.push("Começam limiar e intervalado");
      if (corridaCaminhada) notas2.push(corridaCaminhadaTxt(w, N));
      if (!vd && w === Math.min(N, 4) && modo !== "pausado") notas2.push("Faça o teste de Cooper ou uma prova de 5 km para calcular os ritmos");
      if (vd && w === N) notas2.push("Refaça o teste ou uma prova para atualizar o VDOT");
      volPlano.push(vol);
      volSemana.push(v);
      semanas.push({ semana: w, fase: f, faseNome: FASE_CORRIDA[f].nome, volume: v != null ? `${v} km` : "", longao: v != null ? `${Math.max(3, Math.round(v * 0.25))} km` : "", recuperacao: recup, nota: notas2.join(" · ") });
    }
    const durE = ["20–30 min", "30–40 min", "40–50 min"][ctx.nv], durL = ["35–45 min", "50–60 min", "60–75 min"][ctx.nv];
    const longaoTxt = km0 ? "distância indicada para a semana" : durL;
    const desc = (f, papel, k) => {
      if (f === "alternativo") return papel === "L" ? "Bicicleta ou elíptico 40–50 min em ritmo moderado, sem dor" : "Bicicleta, elíptico ou caminhada 30–40 min em ritmo moderado, sem dor";
      if (f === "leve") {
        if (corridaCaminhada) return papel === "L" ? "Corrida alternada com caminhada, como na nota da semana, com 1 ou 2 blocos a mais" : "Corrida alternada com caminhada, como na nota da semana";
        return papel === "L" ? `Em E: ${longaoTxt}, sem dor` : `Em E: ${durE}`;
      }
      if (f === "pos") return papel === "L" ? "Um pouco mais longo, em E, só se estiver recuperado" : `Em E: ${durE}, sem relógio`;
      if (papel === "L") {
        if (f === "polimento") return "Reduzido, em E (cerca de 60% do habitual)";
        if (f === "qualidade" && alvo && alvo >= 21097) return `Em E (${longaoTxt}), com os últimos 15–20 min em ritmo M`;
        return `Em E: ${longaoTxt}`;
      }
      if (papel === "E") return `Em E: ${durE}`;
      if (f === "base") return `Leve em E: ${durE} + 6 acelerações de 20 s (soltas, sem sprint)`;
      if (f === "subidas") return papel === "Q1" ? "Subidas: aquecer 15 min em E; 6 a 10 subidas de 60–90 s em esforço forte (como no ritmo I), descendo em trote; soltar 10 min" : `Leve em E: ${durE} + 6 acelerações de 20 s`;
      if (f === "polimento") return papel === "Q1" ? alvo ? "Ritmo de prova: aquecer; 3 ou 4 × 1 km no ritmo da prova com 2 min de trote; soltar" : "Limiar curto: aquecer; 2 ou 3 × 5 min em T com 1 min de trote; soltar" : "Leve curto em E + 4 acelerações";
      const T = "Limiar (T): aquecer 15 min em E; 20 min contínuos em T ou 4 a 5 × 5 min em T com 1 min de trote; soltar 10 min";
      const I = "Intervalado (I): aquecer 15 min em E; 5 a 6 × 3 min (ou 800–1000 m) em I com trote de mesma duração; soltar 10 min";
      if (papel === "Q1") return d === 3 ? `${T}. Semana sim, semana não, troque pelo intervalado: 5 a 6 × 3 min em I com trote de mesma duração` : T;
      if (papel === "Q2") return I;
      if (papel === "R") return "Repetições (R): aquecer; 8 a 10 × 200 m em R com 200 m de trote; soltar";
      return `Em E: ${durE}`;
    };
    let papeis = PAPEIS[d].slice();
    if (d >= 5 && modo === "completo" && (!alvo || alvo <= 1e4)) papeis[papeis.lastIndexOf("E")] = "R";
    if (modo !== "completo") papeis = papeis.map((p) => p === "L" ? "L" : "E");
    const fasesUsadas = uniq(fases);
    const sessoesPorFase = {};
    fasesUsadas.forEach((f) => {
      sessoesPorFase[f] = papeis.map((p, k) => ({ papel: p, titulo: f === "alternativo" ? p === "L" ? "Aeróbio longo" : "Aeróbio" : f !== "qualidade" && p === "R" ? "Leve" : NOME_PAPEL[p], desc: desc(f, f !== "qualidade" && p === "R" ? "E" : p, k) }));
    });
    const blocosFase = [];
    fases.forEach((f, i) => {
      const u = blocosFase[blocosFase.length - 1];
      if (u && u.fase === f) u.ate = i + 1;
      else blocosFase.push({ fase: f, nome: FASE_CORRIDA[f].nome, foco: FASE_CORRIDA[f].foco, de: i + 1, ate: i + 1 });
    });
    const limites = modo === "completo" ? [
      "Longão: cerca de 25–30% do volume da semana (um pouco mais com só 3 corridas) e no máximo 2 h 30 min",
      "Limiar (T): até 10% do volume da semana por sessão",
      "Intervalado (I): até 8% do volume da semana e 10 km por sessão",
      "Repetições (R): até 5% do volume da semana e 8 km por sessão",
      "Aumento de volume: até 1,6 km por corrida da semana, mantendo o novo volume por 3 a 4 semanas"
    ] : [];
    const notas = [];
    if (ctx.modalidade === "ambos") notas.push("Musculação e corrida juntas: faça limiar, intervalado e subidas longe do treino de pernas (outro dia ou com 6 h de intervalo) e deixe o longão para um dia sem pernas pesadas.");
    if (vd) notas.push(`Ritmos calculados pelas equações de Daniels e Gilbert a partir de ${fonte}.`);
    else if (modo !== "pausado") notas.push("Sem prova recente nem teste de Cooper: os ritmos estão por frequência cardíaca ou esforço. Com o teste, o app calcula o ritmo em min/km.");
    if (modo === "completo" && fases.includes("qualidade") && ctx.hiitPref === "nao") notas.push('Na anamnese o HIIT está desligado para a musculação; o intervalado da corrida continua no plano. Se não quiser, troque o "Principal 2" por um leve.');
    const previsoes = vd ? [5e3, 1e4, 21097, 42195].map((m) => ({ dist: DIST_CORRIDA[m], tempo: fmtDur(tempoPrevisto2(vd, m)) })) : [];
    return {
      modo,
      motivo,
      dias: d,
      kmSemana: km0,
      vdot: vd ? Math.round(vd * 10) / 10 : null,
      fonte,
      ritmos: modo === "completo" ? ritmosCorrida(vd, ctx) : modo === "leve" ? ritmosCorrida(vd, ctx).filter((r) => r.k === "E") : [],
      previsoes,
      fases: blocosFase,
      semanas,
      sessoesPorFase,
      papeis,
      limites,
      notas,
      alvo: alvo ? DIST_CORRIDA[alvo] : null,
      semanaProva: semProva,
      corridaCaminhada,
      volumeEstimado: !!volEstimado,
      det: {
        seg: vd ? { E1: ritmoFrac(vd, FRAC.Elento), E2: ritmoFrac(vd, FRAC.Erapido), Em: segEm, M: tempoPrevisto2(vd, 42195) * 60 / 42.195, T: ritmoFrac(vd, FRAC.T), I: ritmoFrac(vd, FRAC.I), R: ritmoFrac(vd, FRAC.R), prova: alvo ? tempoPrevisto2(vd, alvo) * 60 / (alvo / 1e3) : null, provaMin: alvo ? tempoPrevisto2(vd, alvo) : null } : null,
        fc: Object.fromEntries(ritmosCorrida(null, ctx).map((r) => [r.k, r.ritmo])),
        vol: volSemana,
        volPlano,
        fases,
        recup: semanas.map((w) => w.recuperacao),
        minE0,
        minL0,
        nv: ctx.nv,
        alvo,
        provaDia: semProva && a.provaData ? ((/* @__PURE__ */ new Date(a.provaData + "T12:00:00")).getDay() + 6) % 7 : null,
        zona: ctx.zonaMod || null
      }
    };
  }
  function detalharCorrida2(c, semana) {
    const D = c.det;
    if (!D) return c;
    const dias = semana.map((dd, i) => dd.corrida ? { i, dia: dd.dia, papel: dd.corrida.papel || "E" } : null).filter(Boolean);
    if (!dias.length) return c;
    const S = D.seg;
    const r05 = (x) => Math.max(0.5, Math.round(x * 2) / 2);
    const kmT = (x) => `${String(Math.round(x * 10) / 10).replace(".", ",")} km`;
    const pace = (k) => {
      if (S) return k === "E" ? `${fmtRitmo(S.E1)}–${fmtRitmo(S.E2)}/km` : `${fmtRitmo(S[k])}/km`;
      const t = D.fc[k] || "";
      const m = t.match(/\((\d+–\d+ bpm)\)/);
      return m ? "FC " + m[1] : t;
    };
    const minDe = (km, k) => S ? km * (k === "E" ? S.Em : S[k]) / 60 : null;
    const aq = D.nv === 2 ? 2 : 1.5, dq = D.nv === 2 ? 1.5 : 1;
    const recKm = (seg) => S ? seg / S.Em : seg / 400;
    const progDe = (w) => {
      const f = D.fases[w - 1];
      let k = 0, len = 0;
      D.fases.forEach((x, j) => {
        if (x === f) {
          len++;
          if (j < w - 1) k++;
        }
      });
      return len > 1 ? k / (len - 1) : 1;
    };
    const ACEL = { txt: "+ 6 acelerações de 20 s (cerca de 100 m, soltas, sem sprint), com 1 min andando entre elas", km: 0.6, min: 8 };
    const sess = (tipo, titulo, partes, km, min) => ({ tipo, titulo, partes, km: km != null ? Math.round(km * 10) / 10 : null, min: min != null ? Math.round(min) : null });
    const aqTxt = (porKm) => porKm ? `Aquecimento: ${kmT(aq)} em ritmo E (${pace("E")})` : `Aquecimento: 15 min em ritmo E (${pace("E")})`;
    const dqTxt = (porKm) => porKm ? `Volta à calma: ${kmT(dq)} em ritmo E` : "Volta à calma: 10 min em ritmo E";
    const fracL = { 1: 1, 2: 0.5, 3: 0.38, 4: 0.32, 5: 0.28, 6: 0.26 }[dias.length] || 0.3;
    c.semanas.forEach((W, wi) => {
      const w = wi + 1, f = D.fases[wi], V = D.vol[wi], porKm = V != null, p = progDe(w), rec = D.recup[wi];
      const red = rec ? 0.7 : 1;
      const lista = [];
      const leves = [];
      dias.forEach((dd) => {
        const pp = dd.papel;
        let x = null;
        if (f === "alternativo") {
          const z = D.zona ? ` (FC ${D.zona[0]}–${D.zona[1]} bpm)` : "";
          x = sess("X", pp === "L" ? "Aeróbio longo" : "Aeróbio", [`${pp === "L" ? "40–50" : "30–40"} min de bicicleta ou elíptico em ritmo moderado${z}, sem dor`], null, pp === "L" ? 45 : 35);
        } else if (c.corridaCaminhada) {
          const txt = corridaCaminhadaTxt(w, c.semanas.length).replace("Corrida e caminhada: ", "");
          const mins2 = { "1 min": 24, "2 min": 24, "4 min": 25, "8 min": 27, "20 a": 23 }[Object.keys({ "1 min": 1, "2 min": 1, "4 min": 1, "8 min": 1, "20 a": 1 }).find((k) => txt.startsWith(k))] || 25;
          x = sess("E", pp === "L" ? "Corrida e caminhada (mais longa)" : "Corrida e caminhada", ["Aquecimento: 5 min de caminhada", `${txt}${pp === "L" ? ", com 1 ou 2 blocos a mais" : ""}, correndo em ritmo de conversa`, "Volta à calma: 5 min de caminhada"], null, mins2 + 10 + (pp === "L" ? 5 : 0));
        } else if (pp === "L") {
          const base = porKm ? D.volPlano[wi] || V : null;
          if (porKm) {
            let L = Math.min(r05(V * fracL), S ? r05(150 * 60 / S.Em) : 30);
            if (f === "polimento") L = r05(base * fracL * 0.6);
            if (f === "pos") L = r05(V / Math.max(1, dias.length) * 1.2);
            L = Math.max(L, 4);
            if (f === "qualidade" && D.alvo && D.alvo >= 21097 && S) {
              const m = Math.min(6, Math.max(2, r05(L * 0.25)));
              x = sess("L", "Longão com final em M", [`${kmT(L - m)} em ritmo E (${pace("E")})`, `+ ${kmT(m)} em ritmo M (${pace("M")}) no final`], L, minDe(L - m, "E") + minDe(m, "M"));
            } else x = sess("L", "Longão", [`${kmT(L)} em ritmo E (${pace("E")})${c.modo === "leve" ? ", sem dor" : ""}`], L, minDe(L, "E"));
          } else {
            const mins2 = Math.round((f === "polimento" ? 0.6 : f === "pos" ? 0.7 : 1) * (D.minL0 + 5 * Math.floor((w - 1) / 3)));
            x = sess("L", "Longão", [`${mins2} min em ritmo E (${pace("E")})`], null, mins2);
          }
        } else if (c.modo === "completo" && (f === "qualidade" || f === "subidas" || f === "polimento") && pp !== "E") {
          const tipoQ = f === "subidas" ? pp === "Q1" ? "S" : "Ea" : f === "polimento" ? pp === "Q1" ? "P" : "Ea" : pp === "Q2" ? "I" : pp === "R" ? "R" : dias.filter((y) => y.papel !== "E" && y.papel !== "L").length === 1 && w % 2 === 0 ? "I" : "T";
          if (tipoQ === "T") {
            if (porKm) {
              const T = Math.min(10, Math.max(3, r05(V * (0.08 + 0.02 * p) * red)));
              const rp = T >= 6 ? 2 : 1, n = Math.max(3, Math.round(T / rp)), rk = recKm(60) * (n - 1);
              x = sess("T", "Limiar (T)", [aqTxt(true), `${n} × ${kmT(rp)} em ritmo T (${pace("T")}), com 1 min de trote entre eles`, dqTxt(true)], aq + n * rp + rk + dq, S ? minDe(aq, "E") + minDe(n * rp, "T") + (n - 1) + minDe(dq, "E") : null);
            } else {
              const n = rec ? 3 : 4 + Math.round(p);
              x = sess("T", "Limiar (T)", [aqTxt(false), `${n} × 5 min em ritmo T (${pace("T")}), com 1 min de trote entre eles`, dqTxt(false)], null, 25 + n * 6);
            }
          } else if (tipoQ === "I") {
            if (porKm) {
              const I = Math.min(10, Math.max(2.4, r05(Math.min(V * 0.08, 10) * (0.75 + 0.25 * p) * red)));
              const rp = I < 4.5 ? 0.8 : 1, n = Math.max(4, Math.round(I / rp)), tr = S ? rp * S.I : null;
              const det = S ? ` (${pace("I")}; cada ${rp === 1 ? "1.000" : "800"} m em ${fmtDur(tr / 60)}), com ${fmtDur(tr / 60)} de trote entre eles` : ` (${pace("I")}), com trote de mesma duração entre eles`;
              const rk = S ? recKm(tr) * (n - 1) : rp * 0.5 * (n - 1);
              x = sess("I", "Intervalado (I)", [aqTxt(true), `${n} × ${rp === 1 ? "1.000" : "800"} m em ritmo I${det}`, dqTxt(true)], aq + n * rp + rk + dq, S ? minDe(aq, "E") + 2 * n * tr / 60 + minDe(dq, "E") : null);
            } else {
              const n = rec ? 4 : 5;
              x = sess("I", "Intervalado (I)", [aqTxt(false), `${n} × 3 min em ritmo I (${pace("I")}), com 3 min de trote entre eles`, dqTxt(false)], null, 25 + n * 6);
            }
          } else if (tipoQ === "R") {
            if (porKm) {
              const R = Math.min(8, Math.max(1.6, Math.min(V * 0.05, 8) * (0.75 + 0.25 * p)));
              const n = Math.max(6, Math.min(16, Math.round(R / 0.2 * red)));
              x = sess("R", "Repetições (R)", [aqTxt(true), `${n} × 200 m em ritmo R (${S ? Math.round(S.R * 0.2) + " s cada, " + pace("R") : pace("R")}), com 200 m de trote entre eles`, dqTxt(true)], aq + n * 0.4 + dq, S ? minDe(aq, "E") + n * (S.R * 0.2 + 0.2 * S.Em) / 60 + minDe(dq, "E") : null);
            } else x = sess("R", "Repetições (R)", [aqTxt(false), "8 × 30 s rápido e solto, com 90 s de trote entre eles", dqTxt(false)], null, 41);
          } else if (tipoQ === "S") {
            const n = Math.max(4, 6 + Math.round(4 * p) - (rec ? 2 : 0));
            x = sess("S", "Subidas", [aqTxt(porKm), `${n} subidas de 60–90 s em ladeira moderada, em esforço forte (como no ritmo I), descendo em trote`, dqTxt(porKm)], porKm ? aq + n * 0.5 + dq : null, porKm && S ? minDe(aq, "E") + n * 3 + minDe(dq, "E") : 25 + n * 3);
          } else if (tipoQ === "P") {
            if (D.alvo && S && S.prova) x = sess("P", "Ritmo de prova", [aqTxt(true), `3 × 1 km no ritmo da prova (${fmtRitmo(S.prova)}/km), com 2 min de trote entre eles`, dqTxt(true)], aq + 3 + recKm(120) * 2 + dq, minDe(aq, "E") + 3 * S.prova / 60 + 4 + minDe(dq, "E"));
            else x = sess("T", "Limiar curto", [aqTxt(porKm), porKm ? `2 × 1,5 km em ritmo T (${pace("T")}), com 1 min de trote` : `2 × 5 min em ritmo T (${pace("T")}), com 1 min de trote`, dqTxt(porKm)], porKm ? aq + 3.2 + dq : null, porKm && S ? minDe(aq, "E") + minDe(3, "T") + 1 + minDe(dq, "E") : 32);
          } else {
            leves.push({ dd, acel: true });
            return;
          }
        } else {
          leves.push({ dd, acel: c.modo === "completo" && f === "base" && pp !== "E" });
          return;
        }
        lista.push({ i: dd.i, dia: dd.dia, ...x });
      });
      if (leves.length) {
        const usado = lista.reduce((t, x) => t + (x.km || 0), 0);
        const resto = porKm ? Math.max(0, V - usado) : 0;
        const longao = lista.find((x) => x.tipo === "L");
        const tetoE = longao && longao.km ? Math.max(3, r05(longao.km * 0.8)) : 99;
        leves.forEach(({ dd, acel }) => {
          let x;
          if (porKm) {
            const e = Math.min(tetoE, Math.max(3, r05(resto / leves.length - (acel ? ACEL.km : 0))));
            x = sess("E", acel ? "Leve com acelerações" : "Leve", [`${kmT(e)} em ritmo E (${pace("E")})${c.modo === "leve" ? ", sem dor" : ""}`, ...acel ? [ACEL.txt] : []], e + (acel ? ACEL.km : 0), S ? minDe(e, "E") + (acel ? ACEL.min : 0) : null);
          } else {
            const mins2 = Math.round((f === "polimento" || f === "pos" ? 0.7 : 1) * (D.minE0 + 5 * Math.floor((w - 1) / 3)));
            x = sess("E", acel ? "Leve com acelerações" : "Leve", [`${mins2} min em ritmo E (${pace("E")})`, ...acel ? [ACEL.txt] : []], null, mins2 + (acel ? ACEL.min : 0));
          }
          lista.push({ i: dd.i, dia: dd.dia, ...x });
        });
      }
      if (c.semanaProva === w && D.provaDia != null) {
        const pd = D.provaDia, nomeDia = semana[pd].dia;
        const prova = sess("P", `Prova: ${c.alvo || "prova-alvo"}`, ["Aquecimento: 10–15 min de trote leve + 4 acelerações", S && S.prova ? `Prova no ritmo de ${fmtRitmo(S.prova)}/km (tempo previsto: ${fmtDur(S.provaMin)}); comece controlado e acelere no fim` : "Comece controlado e acelere no fim"], D.alvo ? D.alvo / 1e3 + 2 : null, S && S.provaMin ? S.provaMin + 15 : null);
        for (let k = lista.length - 1; k >= 0; k--) {
          const x = lista[k];
          if (x.i === pd) lista.splice(k, 1);
          else if (x.i === pd - 1) lista[k] = { i: x.i, dia: x.dia, ...sess("E", "Véspera da prova", ["20 min de trote bem leve + 4 acelerações de 20 s"], null, 25) };
          else if (x.i > pd) lista[k] = { i: x.i, dia: x.dia, ...sess("E", "Depois da prova", ["Descanso ou 20 min de trote bem leve"], null, 20) };
        }
        lista.push({ i: pd, dia: nomeDia, ...prova });
      }
      lista.sort((x, y) => x.i - y.i);
      W.treinos = lista;
      const kms = lista.map((x) => x.km).filter((x) => x != null);
      W.totalKm = kms.length === lista.length && kms.length ? Math.round(kms.reduce((t, x) => t + x, 0) * 10) / 10 : null;
      const mins = lista.map((x) => x.min).filter((x) => x != null);
      W.totalMin = mins.length === lista.length && mins.length ? Math.round(mins.reduce((t, x) => t + x, 0)) : null;
    });
    return c;
  }
  function corridaCaminhadaTxt(w, N) {
    const etapas = ["1 min correndo + 2 min andando, 8 vezes", "2 min correndo + 1 min andando, 8 vezes", "4 min correndo + 1 min andando, 5 vezes", "8 min correndo + 1 min andando, 3 vezes", "20 a 25 min correndo leve"];
    const k = N <= 1 ? 0 : Math.min(etapas.length - 1, Math.floor((w - 1) / (N - 1) * (etapas.length - 1) + 1e-4));
    return "Corrida e caminhada: " + etapas[k];
  }
  const distDia = (x, y) => {
    const k = Math.abs(x - y);
    return Math.min(k, 7 - k);
  };
  function encaixarCorridas(semana, papeis, sessoes, alternativo) {
    const pernas = new Set(sessoes.filter((s) => (s.padroes || []).some((p) => ["agachar", "quadril", "unilateral"].includes(p))).map((s) => s.letra));
    const usado = /* @__PURE__ */ new Set();
    const temPernas = (i) => semana[i] && semana[i].treino && pernas.has(semana[i].treino.rotulo);
    const ordem = papeis.map((p, k) => ({ p, k })).sort((x, y) => ({ L: 0, Q1: 1, Q2: 2, R: 3, E: 4 })[x.p] - { L: 0, Q1: 1, Q2: 2, R: 3, E: 4 }[y.p]);
    const pos = {};
    const leveRot = sessoes.some((s) => s.letra === "E") ? "Lv" : "E";
    ordem.forEach(({ p }) => {
      let melhor = -1, ms = Infinity;
      for (let i = 0; i < 7; i++) {
        if (usado.has(i)) continue;
        let sc = semana[i].treino ? 3 : 0;
        if (p === "L") sc += i === 6 ? 0 : i === 5 ? 0.5 : 2;
        if (p === "Q1" || p === "Q2" || p === "R") {
          if (temPernas(i)) sc += 2;
          if (i > 0 && temPernas(i - 1)) sc += 1;
          ["L", "Q1", "Q2", "R"].forEach((q) => {
            if (pos[q] != null && distDia(pos[q], i) <= 1) sc += 2.5;
          });
        }
        if (p === "E") usado.forEach((j) => {
          if (distDia(j, i) <= 1) sc += 1;
        });
        if (sc < ms) {
          ms = sc;
          melhor = i;
        }
      }
      if (melhor < 0) return;
      usado.add(melhor);
      if (p !== "E") pos[p] = melhor;
      semana[melhor].corrida = alternativo ? { rotulo: "Ae", nome: p === "L" ? "Aeróbio longo" : "Aeróbio", cor: "#5B6683", papel: p } : { rotulo: p === "L" ? "L" : p === "E" ? leveRot : p === "R" ? "R" : "Q", nome: NOME_PAPEL[p], cor: "#0E9AA7", papel: p };
    });
    return semana;
  }
  function gerarSoCorrida(plano, ctx, c) {
    plano.metodo = "corrida";
    plano.dias = c.dias;
    plano.duracao = null;
    plano.sessoes = [];
    plano.condicionamento = [];
    plano.aerobio = null;
    plano.corrida = c;
    plano.parametros = {
      volume: c.kmSemana ? `${c.kmSemana} km por semana no início` : `${c.dias} corridas por semana`,
      reps: c.vdot ? `VDOT ${String(c.vdot).replace(".", ",")}` : "Ritmo por FC ou esforço",
      esforco: c.modo === "completo" ? "E, M, T, I e R" : c.modo === "leve" ? "Só ritmo fácil (E)" : "Sem corrida por enquanto",
      pausa: c.alvo ? `Prova: ${c.alvo}` : "Sem prova-alvo",
      aerobio: c.fases.map((f) => f.nome).join(" → ")
    };
    plano.semana = encaixarCorridas(DIAS_SEM2.map((dd) => ({ dia: dd, treino: null })), c.papeis, [], c.modo === "pausado");
    detalharCorrida2(c, plano.semana);
    plano.progressao = [];
    plano.volume = {};
    plano.volumeAlvo = null;
    plano.extras = extras(ctx);
    if (plano.extras && plano.extras.reavaliacao) plano.extras.reavaliacao.testes = ["Peso, cintura e pressão arterial", "Teste de Cooper ou prova de 5 km para atualizar os ritmos", "Frequência cardíaca de repouso"];
    plano.usaPct = false;
    plano.seguranca = segurancaDores2(ctx);
    plano.regras.push({ texto: `Corrida ${c.dias}× por semana: ${c.modo === "completo" ? "fases de Lydiard (base, subidas, qualidade" + (c.semanaProva ? ", polimento" : "") + ") com ritmos de Daniels" : c.modo === "leve" ? "só ritmo leve, porque " + c.motivo : "pausada, porque " + c.motivo}.`, ref: "Seção 5" });
    plano.regras.push({ texto: 'Musculação não incluída nesta ficha. Duas sessões de força por semana ajudam a prevenir lesão e melhoram a economia de corrida; para incluir, escolha "Musculação + corrida".', ref: "Seção 5" });
    return { plano, ctx };
  }
  function treinoDoDia2(pl, iso) {
    if (!pl || !pl.inicio || !pl.semana) return null;
    const ini = /* @__PURE__ */ new Date(pl.inicio + "T12:00:00"), dt = /* @__PURE__ */ new Date(iso + "T12:00:00");
    const n = Math.round((dt - ini) / 864e5);
    if (isNaN(n) || n < 0 || n >= pl.semanas * 7) return null;
    const w = Math.floor(n / 7) + 1;
    const idx = (dt.getDay() + 6) % 7;
    const modelo = pl.semana[idx] || {};
    const ehForca = (d) => d && d.treino && /^[A-F]$/.test(d.treino.rotulo);
    let forca = null;
    if (ehForca(modelo) && (pl.sessoes || []).length) {
      let letra = modelo.treino.rotulo;
      const contar = (ate) => {
        let t = 0;
        for (let k = 0; k < ate; k++) {
          const d = new Date(ini.getTime() + k * 864e5);
          if (ehForca(pl.semana[(d.getDay() + 6) % 7])) t++;
        }
        return t;
      };
      if (pl.rotacao) letra = pl.sessoes[contar(n) % pl.rotacao.treinos].letra;
      const s = pl.sessoes.find((x) => x.letra === letra) || pl.sessoes[0];
      let vez = 1;
      for (let k = (w - 1) * 7; k < n; k++) {
        const d = new Date(ini.getTime() + k * 864e5), m = pl.semana[(d.getDay() + 6) % 7];
        if (!ehForca(m)) continue;
        const l = pl.rotacao ? pl.sessoes[contar(k) % pl.rotacao.treinos].letra : m.treino.rotulo;
        if (l === letra) vez++;
      }
      forca = { letra: s.letra, nome: s.nome, cor: s.cor, sessao: pl.sessoes.indexOf(s), vez, volume: vez >= 2 && /dia de volume/.test(s.repeticao || "") };
    }
    const cond = modelo.treino && /^C\d/.test(modelo.treino.rotulo) ? modelo.treino : null;
    const corrida = pl.corrida && pl.corrida.semanas && pl.corrida.semanas[w - 1] ? (pl.corrida.semanas[w - 1].treinos || []).find((t) => t.dia === DIAS_SEM2[idx]) || null : null;
    const prog = (pl.progressao || [])[w - 1] || null;
    const ff = (pl.fasesForca || []).find((b) => w >= b.de && w <= b.ate) || null;
    const fc = pl.corrida && pl.corrida.semanas && pl.corrida.semanas[w - 1] ? pl.corrida.semanas[w - 1] : null;
    return {
      data: iso,
      semana: w,
      dia: DIAS_SEM2[idx],
      forca,
      cond,
      corrida,
      mob: !!modelo.mob && !forca,
      fase: ff ? ff.nome : prog ? prog.fase : null,
      faseForca: ff,
      prog,
      faseCorrida: fc ? fc.faseNome : null,
      deload: prog ? /deload/i.test(prog.fase) : false,
      reavaliacao: !!(pl.extras && pl.extras.reavaliacao && pl.extras.reavaliacao.data === iso),
      descanso: !forca && !cond && !corrida && !modelo.mob
    };
  }
  function feriados2(ano) {
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = (h + l - 7 * m + 114) % 31 + 1;
    const pascoa = new Date(Date.UTC(ano, mes - 1, dia));
    const rel = (dd) => {
      const x = new Date(pascoa.getTime() + dd * 864e5);
      return x.toISOString().slice(0, 10);
    };
    const fx = (mm, dd) => `${ano}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
    return {
      [fx(1, 1)]: "Confraternização",
      [rel(-48)]: "Carnaval",
      [rel(-47)]: "Carnaval",
      [rel(-2)]: "Sexta-feira Santa",
      [fx(4, 21)]: "Tiradentes",
      [fx(5, 1)]: "Dia do Trabalho",
      [rel(60)]: "Corpus Christi",
      [fx(9, 7)]: "Independência",
      [fx(10, 12)]: "N. Sra. Aparecida",
      [fx(11, 2)]: "Finados",
      [fx(11, 15)]: "Proclamação da República",
      [fx(11, 20)]: "Consciência Negra",
      [fx(12, 25)]: "Natal"
    };
  }
  function sugestaoCarga2(it, ult) {
    if (!it || !ult) return null;
    const kg = parseFloat(String(ult.kg || "").replace(",", "."));
    const feitas = String(ult.reps || "").split(/[^\d]+/).map(Number).filter((n) => n > 0);
    const faixa = String(it.reps || "").match(/(\d+)\s*[–-]\s*(\d+)/);
    const lo = faixa ? +faixa[1] : parseInt(it.reps, 10), hi = faixa ? +faixa[2] : parseInt(it.reps, 10);
    if (!feitas.length || !hi) return null;
    const rir = ult.rir === "" || ult.rir == null ? null : parseFloat(String(ult.rir).replace(",", "."));
    const min = Math.min(...feitas);
    const inf = /agach|terra|leg|stiff|afundo|búlgaro|hip|elevação pélvica|panturrilha|extensora|flexora|cadeira|passada|levantamento|step/i.test(it.nome || "");
    const passo = (k) => {
      const pc = k * (inf ? 0.05 : 0.025);
      const st = k >= 20 ? inf ? 2.5 : 1 : 0.5;
      return Math.max(inf ? 2 : 1, Math.round(pc / st) * st);
    };
    const fmt = (n) => String(Math.round(n * 10) / 10).replace(".", ",");
    if (min >= hi && (rir == null || rir >= 1)) {
      if (!kg) return { tipo: "sobe", texto: `Bateu ${hi} em todas: aumente a carga e volte para ${lo} repetições` };
      return { tipo: "sobe", kg: kg + passo(kg), texto: `Próxima: ${fmt(kg + passo(kg))} kg, ${lo}–${hi} rep.` };
    }
    if (rir != null && rir <= 0 && min < lo) return { tipo: "desce", kg: kg ? kg - passo(kg) : null, texto: kg ? `Ficou pesado: ${fmt(kg - passo(kg))} kg e busque ${lo}` : `Ficou pesado: reduza um pouco a carga` };
    return { tipo: "mantem", kg: kg || null, texto: kg ? `Próxima: ${fmt(kg)} kg, buscar +1 rep. (até ${hi})` : `Mantenha a carga e busque +1 repetição` };
  }
  function lerResumoAluno2(texto, pl) {
    const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    const itensPorNome = {};
    (pl.sessoes || []).forEach((s) => (s.blocos || []).forEach((b) => b.itens.forEach((it) => {
      itensPorNome[s.letra + "|" + norm(it.nome)] = it;
      itensPorNome["*|" + norm(it.nome)] = itensPorNome["*|" + norm(it.nome)] || it;
    })));
    const ini = pl.inicio || "";
    const anoDe = (d, m) => {
      const y0 = +(ini.slice(0, 4) || (/* @__PURE__ */ new Date()).getFullYear());
      const cands = [y0 - 1, y0, y0 + 1].map((y) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
      const ref = (/* @__PURE__ */ new Date((ini || cands[1]) + "T12:00:00")).getTime() + (pl.semanas || 12) * 3.5 * 864e5;
      return cands.sort((a, b) => Math.abs(/* @__PURE__ */ new Date(a + "T12:00:00") - ref) - Math.abs(/* @__PURE__ */ new Date(b + "T12:00:00") - ref))[0];
    };
    const regs = [], avisos = [];
    let atual = null;
    const linhas = String(texto || "").replace(/\r/g, "").split("\n");
    for (let raw of linhas) {
      const l = raw.replace(/^[*_~\s]+|[*_~\s]+$/g, "").trim();
      if (!l) continue;
      const h = l.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*(?:\([^)]*\))?\s*[·\-–]\s*(treino\s+([a-f])|corrida|mobilidade)(.*)$/i);
      if (h) {
        let data = h[3] ? `${h[3].length === 2 ? "20" + h[3] : h[3]}-${h[2].padStart(2, "0")}-${h[1].padStart(2, "0")}` : anoDe(+h[1], +h[2]);
        const resto = h[6] || "";
        const tipo = /^corrida/i.test(h[4]) ? "corrida" : /^mobilidade/i.test(h[4]) ? "mob" : "forca";
        atual = { data, tipo, letra: tipo === "forca" ? h[5].toUpperCase() : void 0, itens: [], pse: "", nota: "" };
        const pse = resto.match(/PSE\s*(\d{1,2})/i);
        if (pse) atual.pse = pse[1];
        if (tipo === "corrida") {
          const km = resto.match(/([\d]+(?:[.,]\d+)?)\s*km/i);
          if (km) atual.km = parseFloat(km[1].replace(",", "."));
          const tp = resto.match(/em\s+(\d{1,3}:\d{2}(?::\d{2})?)/i);
          if (tp) atual.tempo = tp[1];
        }
        if (/incompleto/i.test(resto)) atual.nota = "Marcado como incompleto pelo aluno.";
        if (tipo === "forca" && !(pl.sessoes || []).some((s) => s.letra === atual.letra)) avisos.push(`${data}: a ficha não tem treino ${atual.letra}.`);
        regs.push(atual);
        continue;
      }
      if (!atual) continue;
      const ob = l.match(/^obs\s*:\s*(.*)$/i);
      if (ob) {
        atual.nota = [atual.nota, ob[1].trim()].filter(Boolean).join(" ");
        continue;
      }
      const it = l.match(/^[-•]\s*(.+?)\s*:\s*(.*)$/);
      if (it && atual.tipo === "forca") {
        const nome = it[1].trim(), val = it[2].trim();
        const ref = itensPorNome[atual.letra + "|" + norm(nome)] || itensPorNome["*|" + norm(nome)];
        const kg = val.match(/([\d]+(?:[.,]\d+)?)\s*kg/i);
        let reps = val.replace(/([\d]+(?:[.,]\d+)?)\s*kg\s*(x|×)?\s*/i, "").trim();
        if (/^feito$/i.test(reps)) reps = "";
        atual.itens.push({ id: ref ? ref.id : null, nome: ref ? ref.nome : nome, kg: kg ? kg[1].replace(",", ".") : "", reps, rir: "" });
        if (!ref) avisos.push(`${atual.data}: "${nome}" não está na ficha; foi guardado com o nome enviado.`);
      }
    }
    return { regs, avisos };
  }
  function gerar2(a) {
    const ctx = analisar2(a);
    const plano = {
      versao: 1,
      geradoEm: (/* @__PURE__ */ new Date()).toISOString(),
      aluno: ctx.nome,
      idade: ctx.idade,
      sexo: ctx.sexo,
      objetivo: ctx.objetivo,
      objetivoNome: OBJETIVOS2[ctx.objetivo],
      nivel: ctx.nivel,
      nivelNome: NIVEL_NOME2[ctx.nivel],
      local: ctx.local,
      localNome: LOCAIS2[ctx.local].nome,
      dias: ctx.dias,
      duracao: ctx.duracao,
      semanas: ctx.semanas,
      inicio: ctx.inicio,
      perfis: ctx.perfis,
      alertas: ctx.alertas,
      regras: ctx.regras,
      bloqueado: !!ctx.bloqueado,
      pendente: !!ctx.pendente,
      imc: ctx.imc ? Math.round(ctx.imc * 10) / 10 : null,
      fcMax: ctx.fcMax || null,
      zonaMod: ctx.zonaMod || null,
      zonaVig: ctx.zonaVig || null,
      zonaMetodo: ctx.zonaMetodo || null,
      rm: ctx.rm
    };
    plano.modalidade = ctx.modalidade;
    if (ctx.bloqueado) {
      plano.sessoes = [];
      plano.extras = extras(ctx);
      return { plano, ctx };
    }
    const corrida = ctx.modalidade !== "musculacao" ? planoCorrida2(a, ctx) : null;
    if (ctx.modalidade === "corrida") return gerarSoCorrida(plano, ctx, corrida);
    if (corrida && corrida.modo === "completo") ctx.hiitPorCorrida = true;
    const div = divisao(ctx);
    const seqDiv = div.seq, nCond = corrida && corrida.modo !== "pausado" ? 0 : div.nCond;
    const repet = ctx.estrutura === "repetir" ? estruturaRepetida2(seqDiv, ctx) : null;
    const usaFases = usarFasesForca2(ctx);
    if (repet || usaFases) ctx.semZonas = true;
    if (repet) ctx.repetir = true;
    const seq = repet ? repet.base : seqDiv;
    const sessoes = gerarSessoes(ctx, seq, repet ? repet.seqFreq : null);
    const aer = planoAerobio(ctx, sessoes, nCond);
    ctx.maisEx = podeMaisEx(a, ctx);
    ctx.biset = podeBiset(a, ctx);
    if (ctx.bisetPedido && !ctx.biset && !ctx.semNovos) ctx.regras.push({ texto: "Biset pedido, mas a ficha ficou em séries normais: o biset só entra na musculação de adultos sem condição especial nem liberação pendente.", ref: "Seção 17" });
    sessoes.forEach((s) => ajustarTempo(s, ctx));
    if (ctx.maisEx) {
      const vezes = repet ? sessoes.map((_, i) => repet.seqFreq.filter((t) => t === repet.base[i]).length) : null;
      sessoes.forEach((s) => completarSessao(s, ctx, sessoes, vezes));
    }
    const P = PRESC[ctx.objetivo];
    plano.metodo = ctx.biset ? "biset" : ctx.metodoFinal;
    if (ctx.biset) ctx.regras.push({ texto: `Biset (supersérie): exercícios que não competem (empurrar com puxar, superior com inferior) saem em pares (A1/A2). Faça A1, troque em ~${TROCA_BISET} s, faça A2 e só então descanse.${ctx.objetivo === "forca" ? " Os principais de força ficam fora dos pares, com pausa completa." : ""}`, ref: "Seção 17" });
    plano.sessoes = sessoes;
    plano.condicionamento = aer.diasExtras;
    const entregue = sessoes.reduce((t, s) => t + (s.cardio && s.tipo !== "REC" ? minutosCardio(s.cardio) : 0), 0) + aer.diasExtras.reduce((t, d) => t + minutosCardio(d), 0);
    const complemento = Math.max(0, aer.alvo - entregue);
    plano.aerobio = {
      alvo: aer.alvo,
      inicial: aer.inicial,
      modalidade: aer.cardio,
      hiit: aer.hiit,
      intensidade: intensidadeAerobia(ctx, "mod"),
      entregue,
      complemento,
      complementoTxt: complemento > 0 ? `Complete cerca de ${complemento} min por semana com caminhadas de 20–30 min (ou ${aer.cardio.toLowerCase()}) nos dias sem treino, chegando a ${aer.alvo} min no fim do ciclo.` : ""
    };
    plano.parametros = {
      volume: ctx.pos && ctx.pos.fase === 1 ? "Sem volume de força (fase de recuperação)" : `${P.vol[ctx.nv][0]}–${P.vol[ctx.nv][1]} séries por grupo muscular por semana`,
      reps: ctx.pos && ctx.pos.fase === 1 ? "—" : (() => {
        const s = sessoes.find((x) => x.blocos && x.blocos[0]);
        const it = s && s.blocos.flatMap((b) => b.itens).find((x) => x.papel === "P");
        return it ? `${it.reps} nos principais` : "—";
      })(),
      esforco: `RIR ${Math.max(P.rir[ctx.nv], ctx.rirMin || 0)} na base${ctx.usaPct ? " · %1RM nos principais" : ""}`,
      pausa: `${Math.round(P.pausaP / 15) * 15} s nos principais, ${P.pausaA} s nos demais${ctx.biset ? " · no biset, descanso só depois do par" : ""}`,
      aerobio: `${aer.inicial} → ${aer.alvo} min por semana`
    };
    plano.semana = (() => {
      const unicas = sessoes.map((x) => ({ rotulo: x.letra, nome: x.nome, cor: x.cor }));
      const forca = repet ? Array.from({ length: repet.slots }, (_, k) => unicas[k % repet.m]) : unicas;
      const cond = aer.diasExtras.map((d, k) => ({ rotulo: "C" + (k + 1), nome: d.tipo === "hiit" ? "HIIT" : "Aeróbio", cor: "#5B6683" }));
      const total = clamp(forca.length + cond.length, 1, 6);
      const idx = PADRAO_DIAS[total];
      const ord = [];
      let fi = 0, ci = 0;
      for (let k = 0; k < total; k++) {
        if (ci < cond.length && (fi >= forca.length || k % 2 === 1)) ord.push(cond[ci++]);
        else ord.push(forca[fi++]);
      }
      return DIAS_SEM2.map((d, i) => {
        const k = idx.indexOf(i);
        return { dia: d, treino: k >= 0 ? ord[k] || null : null };
      });
    })();
    if (corrida) {
      plano.corrida = corrida;
      if (corrida.modo !== "pausado") {
        plano.aerobio.complemento = 0;
        plano.aerobio.complementoTxt = "As corridas da semana entram na meta de aeróbio; nos dias de musculação, o aeróbio no fim da sessão é opcional.";
      }
      if (corrida.modo !== "pausado") {
        encaixarCorridas(plano.semana, corrida.papeis, sessoes);
        detalharCorrida2(corrida, plano.semana);
      }
      plano.regras.push({ texto: `Corrida junto com a musculação (${corrida.dias}× por semana, ${corrida.modo === "completo" ? "plano por fases" : corrida.modo === "leve" ? "só ritmo leve" : "pausada"}); ${corrida.modo === "completo" ? "o HIIT da academia sai, porque a intensidade vem do limiar e do intervalado." : corrida.motivo + "."}`, ref: "Seção 5" });
    }
    plano.progressao = progressao(ctx, aer, sessoes);
    const pesos = repet ? sessoes.map((_, i) => repet.seqFreq.filter((t) => t === repet.base[i]).length) : null;
    plano.volume = volumeSemanal2(sessoes, pesos);
    if (repet) {
      plano.rotacao = { treinos: repet.m, porSemana: repet.slots, alterna: repet.alterna };
      const vol = ["hipertrofia", "forca"].includes(ctx.objetivo) && ctx.nv >= 1 && ctx.estado === "nenhum" && !usaFases;
      sessoes.forEach((x, i) => {
        if (pesos[i] >= 2 || repet.alterna) x.repeticao = vol ? `Este treino se repete na semana. No 1º dia, faça a faixa indicada (dia pesado); no 2º, faça 3 a 4 repetições a mais por série com cerca de 10% menos carga (dia de volume).` : `Este treino se repete na semana: no 2º dia, tente a mesma carga com 1 repetição a mais.`;
      });
      plano.regras.push({ texto: `Estrutura AB repetida: ${repet.m} treinos (${sessoes.map((x) => x.letra).join(", ")}) em ${repet.slots} dias${repet.alterna ? ", alternando a ordem a cada semana" : ""}; cada músculo continua treinando 2 vezes por semana, o que mais pesa para hipertrofia.`, ref: "Seção 3" });
    }
    if (usaFases) {
      const ff = fasesForca2(ctx);
      plano.fasesForca = ff.blocos;
      plano.progressao = plano.progressao.map((r, i) => {
        const F = FASES_FORCA2[ff.semanas[i]];
        return Object.assign({}, r, { fase: F.nome, series: F.series, rir: F.rir, nota: ff.semanas[i] === "del" ? F.foco : `Principais ${F.repsP} rep. · acessórios ${F.repsA} · pausa ${F.pausa}. ${F.foco}.` });
      });
      sessoes.forEach((x) => {
        x.notaFases = 'As repetições, o RIR e as pausas mudam a cada fase: veja "Fases da musculação" e o calendário.';
      });
      plano.regras.push({ texto: `Periodização por fases (Bompa) em ${ctx.semanas} semanas: ${ff.blocos.map((b) => `${b.nome} (${b.de === b.ate ? "sem. " + b.de : "sem. " + b.de + "–" + b.ate})`).join(" → ")}.`, ref: "Seção 4" });
      if (!ctx.semNovos) {
        const feitas = ff.blocos.filter((b) => b.fase !== "del");
        const ciclos = ctx.faseInicial ? ctx.macroAnterior : [];
        const atual = { ciclo: ciclos.length + 1, fases: feitas.map((b) => b.nome) };
        const prox = faseSeguinte(feitas[feitas.length - 1].fase, ctx.objetivo);
        plano.macro = { ciclos: ciclos.concat([atual]), proxima: { fase: prox, nome: FASES_FORCA2[prox].nome } };
        if (ciclos.length) plano.regras.push({ texto: `Macrociclo: ciclo ${atual.ciclo}, que continua o anterior (${ciclos[ciclos.length - 1].fases.join(" → ")}). Próxima fase sugerida: ${FASES_FORCA2[prox].nome}.`, ref: "Seção 4" });
      }
    }
    if (!ctx.semNovos) ajustarParaAluno2(plano, ctx);
    if (ctx.mobilidade) {
      plano.mobilidade = sessaoMobilidade2(ctx);
      const livres = plano.semana.map((d, i) => ({ d, i })).filter(({ d }) => !d.treino && !d.corrida);
      const ocupados = plano.semana.map((d, i) => ({ d, i })).filter(({ d }) => !d.treino && d.corrida && d.corrida.rotulo !== "L");
      const alvo = (livres.find(({ i }) => i === 2 || i === 5) || livres[0] || ocupados[0] || { i: 6 }).i;
      plano.semana[alvo].mob = true;
    }
    plano.volumeAlvo = P.vol[ctx.nv];
    plano.extras = extras(ctx);
    plano.usaPct = ctx.usaPct;
    plano.seguranca = segurancaDores2(ctx);
    if (ctx.trocasPadrao) plano.trocasPadrao = Object.values(ctx.trocasPadrao);
    if (ctx.dra) plano.diastase = { etapa: ctx.dra.etapa, larg: ctx.dra.larg, medidas: ctx.dra.medidas, tensao: ctx.dra.firme ? "firme" : ctx.dra.macia ? "macia" : "", abaulamento: ctx.dra.abaul, etapas: DRA_ETAPAS2.map((e) => ({ n: e.n, nome: e.nome, objetivo: e.objetivo, criterio: e.criterio })) };
    plano.regras.push({ texto: `Divisão escolhida para ${ctx.dias} dia(s): ${(repet ? repet.seqFreq : seq).map((t) => TEMPLATES2[t] ? TEMPLATES2[t].nome : "Recuperação").join(", ")}${aer.diasExtras.length ? " + " + aer.diasExtras.length + " dia(s) de condicionamento" : ""}.`, ref: "Seção 3" });
    plano.regras.push({ texto: `Nível ${NIVEL_NOME2[ctx.nivel].toLowerCase()}: volume de ${P.vol[ctx.nv][0]}–${P.vol[ctx.nv][1]} séries por grupo por semana para ${OBJETIVOS2[ctx.objetivo].toLowerCase()}.`, ref: "Seção 19" });
    plano.regras.push({ texto: `Deload a cada ${ctx.estado !== "nenhum" || ctx.idoso || ctx.nv === 0 ? 4 : ctx.nv === 1 ? 5 : 6} semanas, reduzindo séries em vez de parar.`, ref: "Seção 4" });
    if (aer.hiit) plano.regras.push({ texto: `HIIT (${aer.hiit.nome}) liberado pela triagem; entra ${ctx.nv === 0 ? "na 3ª semana" : "desde a 1ª semana"}.`, ref: "Seção 5" });
    else if (["emagrecimento", "condicionamento"].includes(ctx.objetivo)) plano.regras.push({ texto: "HIIT não incluído: a triagem pede intensidade moderada por enquanto.", ref: "Seção 5" });
    return { plano, ctx };
  }
  function permitidosPorPadrao2(ctx, padroes) {
    const out = {};
    uniq(padroes).forEach((p) => {
      out[p] = candidatos(p, ctx).map((e) => e.id);
    });
    return out;
  }
  const API = { ajustarParaAluno: ajustarParaAluno2, herdarExtras: herdarExtras2, soltarPares: soltarPares2, cadenciaNoDia: cadenciaNoDia2, tecnicaNaSemana: tecnicaNaSemana2, TECNICAS: TECNICAS2, lerResumoAluno: lerResumoAluno2, sugestaoCarga: sugestaoCarga2, treinoDoDia: treinoDoDia2, feriados: feriados2, DIAS_SEM: DIAS_SEM2, FASES_FORCA: FASES_FORCA2, fasesForca: fasesForca2, usarFasesForca: usarFasesForca2, proximaFase: proximaFase2, estruturaRepetida: estruturaRepetida2, sessaoMobilidade: sessaoMobilidade2, detalharCorrida: detalharCorrida2, planoCorrida: planoCorrida2, vdotDe: vdotDe2, tempoPrevisto: tempoPrevisto2, lerTempo: lerTempo2, CARGA: CARGA2, SEV: SEV2, cargaEm: cargaEm2, segurancaDores: segurancaDores2, nomeExercicio: nomeExercicio2, DRA_ETAPAS: DRA_ETAPAS2, volumeSemanal: volumeSemanal2, EX: EX2, EXI: EXI2, CARDIO: CARDIO2, LOCAIS: LOCAIS2, EQ_NOMES: EQ_NOMES2, MUSCULOS: MUSCULOS2, PADROES: PADROES2, OBJETIVOS: OBJETIVOS2, GEST_ABSOLUTAS: GEST_ABSOLUTAS2, GEST_RELATIVAS: GEST_RELATIVAS2, PARQ: PARQ2, DOR_REGIOES: DOR_REGIOES2, NIVEL_NOME: NIVEL_NOME2, TEMPLATES: TEMPLATES2, analisar: analisar2, gerar: gerar2, substitutos: substitutos2, montarItem: montarItem2, permitidosPorPadrao: permitidosPorPadrao2, rm1: rm12, calcIdade: calcIdade2, temEq: temEq2, permitido: permitido2 };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  root.PTP = API;
})(typeof window !== "undefined" ? window : globalThis);
var PTP = globalThis.PTP;
var { ajustarParaAluno, herdarExtras, soltarPares, cadenciaNoDia, tecnicaNaSemana, TECNICAS, lerResumoAluno, sugestaoCarga, treinoDoDia, feriados, DIAS_SEM, FASES_FORCA, fasesForca, usarFasesForca, proximaFase, estruturaRepetida, sessaoMobilidade, detalharCorrida, planoCorrida, vdotDe, tempoPrevisto, lerTempo, CARGA, SEV, cargaEm, segurancaDores, nomeExercicio, DRA_ETAPAS, volumeSemanal, EX, EXI, CARDIO, LOCAIS, EQ_NOMES, MUSCULOS, PADROES, OBJETIVOS, GEST_ABSOLUTAS, GEST_RELATIVAS, PARQ, DOR_REGIOES, NIVEL_NOME, TEMPLATES, analisar, gerar, substitutos, montarItem, permitidosPorPadrao, rm1, calcIdade, temEq, permitido } = PTP;

// funcoes-fonte/cifra.ts
var te = new TextEncoder();
var paraB64url = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function deB64url(t) {
  const b = atob(t.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
function juntar(...partes) {
  const r = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) {
    r.set(p, i);
    i += p.length;
  }
  return r;
}
async function hmac(chave, dados) {
  const k = await crypto.subtle.importKey("raw", chave, { name: "HMAC", hash: "SHA-256" }, false, [
    "sign"
  ]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, dados));
}
var CURVA = { name: "ECDH", namedCurve: "P-256" };
async function novoParServidor() {
  const par = await crypto.subtle.generateKey(CURVA, true, ["deriveBits"]);
  return {
    privada: par.privateKey,
    publica: new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey))
  };
}
async function cifrar(texto, p256dh, auth, par, sal = crypto.getRandomValues(new Uint8Array(16))) {
  const uaPublica = deB64url(p256dh);
  const segredo = deB64url(auth);
  const as = par ?? await novoParServidor();
  const chaveUa = await crypto.subtle.importKey("raw", uaPublica, CURVA, false, []);
  const ecdh = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: chaveUa }, as.privada, 256)
  );
  const prkChave = await hmac(segredo, ecdh);
  const ikm = await hmac(
    prkChave,
    juntar(te.encode("WebPush: info\0"), uaPublica, as.publica, new Uint8Array([1]))
  );
  const prk = await hmac(sal, ikm);
  const cek = (await hmac(prk, juntar(te.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, juntar(te.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const chave = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce },
      chave,
      juntar(te.encode(texto), new Uint8Array([2]))
    )
  );
  const cabecalho = new Uint8Array(21);
  cabecalho.set(sal, 0);
  new DataView(cabecalho.buffer).setUint32(16, 4096);
  cabecalho[20] = as.publica.length;
  return juntar(cabecalho, as.publica, cifrado);
}

// funcoes-fonte/avisos.ts
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
var MSG_ANAMNESE = {
  titulo: "Ápice: novidade de aluno",
  texto: "Um aluno terminou a anamnese e espera você. Toque para ver."
};
var MSG_DOR = {
  titulo: "Ápice: aluno com dor",
  texto: "Um aluno registrou dor no treino. Toque para ver."
};
function enderecoPermitido(endereco) {
  try {
    const u = new URL(endereco);
    return u.protocol === "https:" && !u.port && /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(
      u.hostname
    );
  } catch {
    return false;
  }
}
var CURVA2 = { name: "ECDSA", namedCurve: "P-256" };
async function assinar(privada, destino, agora) {
  const chave = await crypto.subtle.importKey("jwk", privada, CURVA2, false, ["sign"]);
  const parte = (o) => paraB64url(new TextEncoder().encode(JSON.stringify(o)));
  const texto = parte({ typ: "JWT", alg: "ES256" }) + "." + parte({
    aud: new URL(destino).origin,
    exp: Math.floor(agora.getTime() / 1e3) + 12 * 3600,
    sub: "https://lucasportelasgt-sys.github.io/apice/"
  });
  const assinatura = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    chave,
    new TextEncoder().encode(texto)
  );
  return texto + "." + paraB64url(assinatura);
}
function agoraEmBrasilia(d) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(d).map((x) => [x.type, x.value])
  );
  return { data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}
var minutos = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
function naHora(horaLembrete, agora) {
  const d = minutos(agora) - minutos(horaLembrete);
  return d >= 0 && d <= 120;
}
function textoDoLembrete(plano, data) {
  const t = treinoDoDia(plano, data);
  if (!t || t.descanso) return null;
  const titulo = "Ápice: hora do treino";
  if (t.forca) return { titulo, texto: `Hoje é Treino ${t.forca.letra}. Bora?` };
  if (t.corrida) return { titulo, texto: "Hoje tem corrida. Bora?" };
  if (t.cond) return { titulo, texto: "Hoje tem condicionamento. Bora?" };
  if (t.mob) return { titulo, texto: "Hoje tem mobilidade. Bora?" };
  return null;
}
function criarAtendente(amb, buscar, agora = () => /* @__PURE__ */ new Date()) {
  async function db(metodo, caminho, corpo, prefer = "") {
    const r = await buscar(`${amb.SUPABASE_URL}/rest/v1/${caminho}`, {
      method: metodo,
      headers: {
        apikey: amb.chaveSecreta,
        Authorization: `Bearer ${amb.chaveSecreta}`,
        "Content-Type": "application/json",
        ...prefer ? { Prefer: prefer } : {}
      },
      body: corpo ? JSON.stringify(corpo) : void 0
    });
    const texto = await r.text();
    if (!r.ok) throw new Error(`banco ${r.status} em ${caminho.split("?")[0]}: ${texto}`);
    return texto ? JSON.parse(texto) : null;
  }
  async function chave() {
    const ler = () => db("GET", "avisos_chave?id=eq.1&select=publica,privada");
    const [tem] = await ler();
    if (tem) return tem;
    const par = await crypto.subtle.generateKey(CURVA2, true, ["sign", "verify"]);
    await db(
      "POST",
      "avisos_chave?on_conflict=id",
      {
        id: 1,
        publica: paraB64url(await crypto.subtle.exportKey("raw", par.publicKey)),
        privada: await crypto.subtle.exportKey("jwk", par.privateKey)
      },
      "resolution=ignore-duplicates"
    );
    return (await ler())[0];
  }
  async function enviar(tabela, aparelhos, msg) {
    const validos = aparelhos.filter((a) => enderecoPermitido(a.endereco));
    if (!validos.length) return 0;
    const { publica, privada } = await chave();
    const texto = JSON.stringify(msg);
    const enviados = await Promise.all(
      validos.map(async (a) => {
        try {
          const corpo = a.p256dh && a.auth ? await cifrar(texto, a.p256dh, a.auth) : void 0;
          const r = await buscar(a.endereco, {
            method: "POST",
            headers: {
              Authorization: `vapid t=${await assinar(privada, a.endereco, agora())}, k=${publica}`,
              TTL: "86400",
              Urgency: "high",
              ...corpo ? { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream" } : {}
            },
            body: corpo
          });
          if (r.status === 404 || r.status === 410)
            await db("DELETE", `${tabela}?endereco=eq.${encodeURIComponent(a.endereco)}`);
          else if (!r.ok) console.error("aviso recusado", r.status, await r.text());
          return r.ok;
        } catch (e) {
          console.error("aviso", e);
          return false;
        }
      })
    );
    return enviados.filter(Boolean).length;
  }
  async function avisarInstrutor(instrutorId, msg, soDor = false) {
    const aparelhos = await db(
      "GET",
      `avisos_aparelhos?instrutor_id=eq.${instrutorId}${soDor ? "&dor=eq.true" : ""}&select=*&limit=20`
    );
    return enviar("avisos_aparelhos", aparelhos, msg);
  }
  async function rodar() {
    const { data, hora } = agoraEmBrasilia(agora());
    const pendentes = (await db(
      "GET",
      `lembretes_aparelhos?select=endereco,p256dh,auth,aluno_id,hora&hora=lte.${hora}:59&or=(ultimo_envio.is.null,ultimo_envio.lt.${data})&limit=500`
    )).filter((l) => naHora(l.hora, hora));
    let lembretes = 0;
    if (pendentes.length) {
      const ids = [...new Set(pendentes.map((l) => l.aluno_id))].join(",");
      const [alunos, fichas, feitos] = await Promise.all([
        db("GET", `alunos?id=in.(${ids})&select=id,status`),
        db(
          "GET",
          `fichas?aluno_id=in.(${ids})&ativa=eq.true&select=aluno_id,plano`
        ),
        db(
          "GET",
          `registros?aluno_id=in.(${ids})&data=eq.${data}&select=aluno_id`
        )
      ]);
      const treinou = new Set(feitos.map((r) => r.aluno_id));
      for (const l of pendentes) {
        const marcado = await db(
          "PATCH",
          `lembretes_aparelhos?endereco=eq.${encodeURIComponent(l.endereco)}&or=(ultimo_envio.is.null,ultimo_envio.lt.${data})&select=endereco`,
          { ultimo_envio: data },
          "return=representation"
        );
        if (!marcado.length) continue;
        const ativo = alunos.find((a) => a.id === l.aluno_id)?.status === "ativo";
        const plano = fichas.find((f) => f.aluno_id === l.aluno_id)?.plano;
        const msg = ativo && plano && !treinou.has(l.aluno_id) ? textoDoLembrete(plano, data) : null;
        if (msg) lembretes += await enviar("lembretes_aparelhos", [l], msg);
      }
    }
    const desde = new Date(agora().getTime() - 864e5).toISOString();
    const novos = await db(
      "PATCH",
      `alertas?tipo=eq.dor&aviso_em=is.null&resolvido_em=is.null&criado_em=gte.${encodeURIComponent(desde)}&select=instrutor_id`,
      { aviso_em: agora().toISOString() },
      "return=representation"
    );
    let dor = 0;
    for (const id of new Set(novos.map((a) => a.instrutor_id)))
      dor += await avisarInstrutor(id, MSG_DOR, true);
    return { lembretes, dor };
  }
  return async function atender(req) {
    const responder = (dados, status = 200) => new Response(JSON.stringify(dados), {
      status,
      headers: { ...CORS, "Content-Type": "application/json" }
    });
    if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
    if (req.method !== "POST") return responder({ erro: "Pedido inválido." }, 405);
    try {
      const { acao } = await req.json().catch(() => ({}));
      if (acao === "rodar") return responder(await rodar());
      const u = await buscar(`${amb.SUPABASE_URL}/auth/v1/user`, {
        headers: {
          apikey: amb.chaveSecreta,
          Authorization: req.headers.get("Authorization") ?? ""
        }
      });
      const uid = u.ok ? (await u.json())?.id : null;
      if (!uid) return responder({ erro: "Entre na sua conta." }, 401);
      if (acao === "chave") return responder({ chave: (await chave()).publica });
      const [aluno] = await db(
        "GET",
        `alunos?user_id=eq.${uid}&select=id,instrutor_id`
      );
      if (acao === "teste") {
        const msg = { titulo: "Ápice: teste", texto: "Os avisos estão ligados neste aparelho." };
        if (!aluno) return responder({ enviados: await avisarInstrutor(uid, msg) });
        const meus = await db(
          "GET",
          `lembretes_aparelhos?aluno_id=eq.${aluno.id}&select=endereco,p256dh,auth&limit=20`
        );
        return responder({ enviados: await enviar("lembretes_aparelhos", meus, msg) });
      }
      if (acao === "anamnese") {
        if (!aluno) return responder({ erro: "Aluno não encontrado." }, 404);
        const novas = await db(
          "PATCH",
          `anamneses?aluno_id=eq.${aluno.id}&preenchida_por=eq.aluno&status=eq.pendente&aviso_em=is.null&select=id`,
          { aviso_em: agora().toISOString() },
          "return=representation"
        );
        if (novas.length) await avisarInstrutor(aluno.instrutor_id, MSG_ANAMNESE);
        return responder({ ok: true });
      }
      return responder({ erro: "Pedido inválido." }, 400);
    } catch (e) {
      console.error(e);
      return responder({ erro: "Não deu para mandar o aviso. Tente de novo." }, 500);
    }
  };
}
var deno = globalThis.Deno;
if (deno) {
  const v = (nome) => deno.env.get(nome)?.trim() ?? "";
  let nova = "";
  try {
    nova = JSON.parse(v("SUPABASE_SECRET_KEYS") || "{}").default ?? "";
  } catch {
  }
  deno.serve(
    criarAtendente(
      { SUPABASE_URL: v("SUPABASE_URL"), chaveSecreta: v("SUPABASE_SERVICE_ROLE_KEY") || nova },
      fetch
    )
  );
}
export {
  MSG_ANAMNESE,
  MSG_DOR,
  agoraEmBrasilia,
  assinar,
  criarAtendente,
  enderecoPermitido,
  naHora,
  textoDoLembrete
};
