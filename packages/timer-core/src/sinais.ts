/**
 * Bipes, voz, vibração e "tela sempre acesa".
 * Tradução de `apps/timer/public/js/sinais.js` e das regras de disparo de `treinar.js`.
 *
 * Os sons são gerados pelo próprio navegador (sem arquivos), então funcionam offline.
 * No iPhone, som e voz só são liberados depois de um toque: chame `destravar()` no "Iniciar".
 */
import type { Fase, TipoFase, TreinoTimer } from './modelo';
import type { EstadoCronometro } from './cronometro';

// ---------- Regras puras (testáveis) ----------

/** Frase falada quando uma fase começa. */
export function frase(f: Fase, treino: TreinoTimer): string {
  const bloco = treino.blocos[f.bloco];
  switch (f.tipo) {
    case 'preparacao':
      return 'Prepare-se. Primeiro: ' + f.proximo;
    case 'execucao': {
      let pre = '';
      if (f.exercicio === 0 && f.passagem === 1 && f.bloco > 0) pre += bloco.nome + '. ';
      if (f.exercicio === 0 && f.passagem === bloco.passagens && bloco.passagens > 1)
        pre += 'Última passagem. ';
      return pre + 'Vai!';
    }
    case 'transicao':
      return 'Transição. Próximo: ' + f.proximo;
    case 'descanso':
      return 'Descanso.' + (f.proximo ? ' Próximo: ' + f.proximo : '');
  }
}

export type Sinal =
  { tipo: 'troca'; fase: TipoFase | 'fim'; frase: string } | { tipo: 'bipe' } | null;

/** Memória entre um quadro e outro (o app chama a cada ~100 ms). */
export interface MemoriaSinais {
  ultimoIndice: number;
  ultimoSeg: number | null;
}

export function novaMemoriaSinais(): MemoriaSinais {
  return { ultimoIndice: -1, ultimoSeg: null };
}

/**
 * Decide qual sinal tocar neste quadro, igual ao Forja Timer:
 * - mudou de fase: som de troca + frase;
 * - nos 3 últimos segundos (3, 2, 1): bipe, só com a tela visível ou o cartão da tela bloqueada ativo;
 * - no fim: fanfarra + "Treino concluído".
 * Só toca com o relógio andando. Atualiza `mem`.
 */
export function sinalDoQuadro(
  e: EstadoCronometro,
  rodando: boolean,
  treino: TreinoTimer,
  mem: MemoriaSinais,
  podeBipar: boolean,
): Sinal {
  if (e.concluido) {
    const mudou = mem.ultimoIndice !== e.indice;
    mem.ultimoIndice = e.indice;
    return mudou ? { tipo: 'troca', fase: 'fim', frase: 'Treino concluído' } : null;
  }
  if (!rodando || !e.fase) return null;
  let s: Sinal = null;
  if (e.indice !== mem.ultimoIndice) {
    s = { tipo: 'troca', fase: e.fase.tipo, frase: frase(e.fase, treino) };
  } else if (
    e.segundoTela !== mem.ultimoSeg &&
    e.segundoTela >= 1 &&
    e.segundoTela <= 3 &&
    podeBipar
  ) {
    s = { tipo: 'bipe' };
  }
  mem.ultimoIndice = e.indice;
  mem.ultimoSeg = e.segundoTela;
  return s;
}

// ---------- Saída no navegador ----------

export interface OpcoesSinais {
  som: boolean;
  voz: boolean;
  vibracao: boolean;
  bloqueio: boolean;
  vozGenero: 'feminina' | 'masculina';
  vozVelocidade: 'devagar' | 'normal' | 'rapido';
}

const VELOCIDADES = { devagar: 0.85, normal: 1.05, rapido: 1.3 } as const;
const FEMININAS =
  /luciana|maria|francisca|fernanda|vit[oó]ria|raquel|thalita|leila|brenda|giovanna|let[ií]cia|manuela|yara|elza|camila|helo[ií]sa|ana\b|female|feminina|mulher/i;
const MASCULINAS =
  /felipe|daniel|ant[oô]nio|f[aá]bio|j[uú]lio|humberto|donato|nicolau|val[eé]rio|cristiano|ricardo|male\b|masculin|homem/i;

export function generoDaVoz(nome: string): 'feminina' | 'masculina' | null {
  if (MASCULINAS.test(nome) && !/female/i.test(nome)) return 'masculina';
  if (FEMININAS.test(nome)) return 'feminina';
  return null;
}

/** Mesma chave do Forja Timer: quem já usa o timer mantém as preferências. */
export const CHAVE_OPCOES = 'portela-timer:opcoes';

/** Cria o "tocador" de sinais. Só use no navegador. */
export function criarSinais(armazenamento: Storage | null = globalThis.localStorage ?? null) {
  const lidas = (() => {
    try {
      return JSON.parse(armazenamento?.getItem(CHAVE_OPCOES) || '{}') || {};
    } catch {
      return {};
    }
  })();
  const opcoes: OpcoesSinais = {
    som: true,
    voz: true,
    vibracao: true,
    bloqueio: false,
    ...lidas,
  };
  if (!(opcoes.vozVelocidade in VELOCIDADES)) opcoes.vozVelocidade = 'normal';
  if (opcoes.vozGenero !== 'masculina') opcoes.vozGenero = 'feminina';

  const salvar = () => {
    try {
      armazenamento?.setItem(CHAVE_OPCOES, JSON.stringify(opcoes));
    } catch {
      /* sem espaço */
    }
  };

  // ----- Som -----
  let ctx: AudioContext | null = null;
  const AC: typeof AudioContext | undefined =
    globalThis.AudioContext ??
    (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  function novoCanal(): AudioContext | null {
    if (!AC) return null;
    if (ctx) {
      try {
        void ctx.close();
      } catch {
        /* ignora */
      }
    }
    ctx = new AC();
    return ctx;
  }
  function religar() {
    if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') {
      ctx.resume().catch(() => {});
    }
  }
  function audio(): AudioContext | null {
    if (!ctx || ctx.state === 'closed') novoCanal();
    religar();
    return ctx;
  }
  function nota(
    freq: number,
    dur: number,
    atraso = 0,
    volume = 0.25,
    forma: OscillatorType = 'square',
  ) {
    try {
      const a = audio();
      if (!a) return;
      const t0 = a.currentTime + atraso;
      const osc = a.createOscillator();
      const g = a.createGain();
      osc.type = forma;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(volume, t0 + 0.01);
      g.gain.setValueAtTime(volume, Math.max(t0 + 0.01, t0 + dur - 0.03));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, 0.02));
      osc.connect(g);
      g.connect(a.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      /* o relógio nunca pode travar por causa do som */
    }
  }
  function reativarSom() {
    try {
      if (!ctx || ctx.state === 'closed') {
        novoCanal();
        return;
      }
      if (ctx.state !== 'running') {
        const velho = ctx;
        religar();
        setTimeout(() => {
          if (ctx === velho && velho.state !== 'running') {
            novoCanal();
            nota(1, 0.02, 0, 0.0001);
          }
        }, 300);
      }
    } catch {
      /* ignora */
    }
  }

  // ----- Vibração -----
  function vibrar(padrao: number | number[]) {
    if (!opcoes.vibracao || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate(padrao);
    } catch {
      /* ignora */
    }
  }

  function bipe() {
    if (opcoes.som) nota(880, 0.12, 0, 0.22);
    vibrar(150);
  }

  function trocaFase(tipo: TipoFase | 'fim') {
    if (opcoes.som) {
      if (tipo === 'execucao') {
        nota(988, 0.12, 0, 0.3);
        nota(1319, 0.35, 0.13, 0.3);
      } else if (tipo === 'fim') {
        nota(784, 0.15, 0, 0.3, 'triangle');
        nota(988, 0.15, 0.16, 0.3, 'triangle');
        nota(1319, 0.5, 0.32, 0.3, 'triangle');
      } else {
        nota(660, 0.15, 0, 0.28, 'triangle');
        nota(440, 0.35, 0.16, 0.28, 'triangle');
      }
    }
    vibrar(tipo === 'execucao' ? [250, 80, 250] : tipo === 'fim' ? [400, 100, 400, 100, 400] : 400);
  }

  // ----- Voz -----
  const temVoz = typeof speechSynthesis !== 'undefined';
  let vozPt: SpeechSynthesisVoice | null = null;
  let tomVoz = 1;
  function vozesBrasil(): SpeechSynthesisVoice[] {
    if (!temVoz) return [];
    return speechSynthesis.getVoices().filter((v) => /^pt[-_]BR/i.test(v.lang));
  }
  function vozPara(genero: 'feminina' | 'masculina') {
    const vozes = vozesBrasil();
    if (!vozes.length) return null;
    const ordenadas = vozes
      .slice()
      .sort((a, b) => (b.localService ? 1 : 0) - (a.localService ? 1 : 0));
    const certa = ordenadas.find((v) => generoDaVoz(v.name) === genero);
    if (certa) return { voz: certa, exata: true };
    const neutra = ordenadas.find((v) => generoDaVoz(v.name) === null) || ordenadas[0];
    return { voz: neutra, exata: genero === 'feminina' && generoDaVoz(neutra.name) === null };
  }
  function escolherVoz() {
    const r = vozPara(opcoes.vozGenero);
    vozPt = r ? r.voz : null;
    const generoReal = r ? generoDaVoz(r.voz.name) || 'feminina' : opcoes.vozGenero;
    tomVoz = generoReal === opcoes.vozGenero ? 1 : opcoes.vozGenero === 'masculina' ? 0.7 : 1.25;
  }
  if (temVoz) {
    escolherVoz();
    speechSynthesis.addEventListener?.('voiceschanged', escolherVoz);
  }
  function falar(texto: string) {
    if (!opcoes.voz || !texto || !temVoz) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      if (speechSynthesis.paused) speechSynthesis.resume();
      u.lang = 'pt-BR';
      if (vozPt) u.voice = vozPt;
      u.rate = VELOCIDADES[opcoes.vozVelocidade];
      u.pitch = tomVoz;
      u.volume = 1;
      u.onend = religar;
      speechSynthesis.speak(u);
    } catch {
      /* ignora */
    }
  }
  function calar() {
    if (temVoz) {
      try {
        speechSynthesis.cancel();
      } catch {
        /* ignora */
      }
    }
  }
  function destravar() {
    if (audio()) nota(1, 0.02, 0, 0.0001);
    if (temVoz && opcoes.voz) {
      try {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        speechSynthesis.speak(u);
      } catch {
        /* ignora */
      }
    }
  }

  // ----- Tela sempre acesa -----
  let trava: WakeLockSentinel | null = null;
  let querTelaAcesa = false;
  async function pedirTrava() {
    if (
      !querTelaAcesa ||
      typeof navigator === 'undefined' ||
      !('wakeLock' in navigator) ||
      document.visibilityState !== 'visible'
    )
      return;
    try {
      trava = await navigator.wakeLock.request('screen');
      trava.addEventListener('release', () => (trava = null));
    } catch {
      trava = null;
    }
  }
  function manterTelaAcesa(sim: boolean) {
    querTelaAcesa = sim;
    if (sim) void pedirTrava();
    else if (trava) {
      trava.release().catch(() => {});
      trava = null;
    }
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (querTelaAcesa && !trava) void pedirTrava();
        religar();
      }
    });
  }

  /** Toca o sinal decidido por `sinalDoQuadro`. */
  function tocar(s: Sinal) {
    if (!s) return;
    if (s.tipo === 'bipe') bipe();
    else {
      trocaFase(s.fase);
      falar(s.frase);
    }
  }

  return {
    opcoes,
    mudarOpcao<K extends keyof OpcoesSinais>(nome: K, valor: OpcoesSinais[K]) {
      opcoes[nome] = valor;
      salvar();
      if (nome === 'voz' && !valor) calar();
      if (nome === 'voz' && valor) falar('Voz ligada');
      if (nome === 'vozGenero') escolherVoz();
    },
    vozPara,
    vozAtual: () => vozPt,
    temVibracao: () => typeof navigator !== 'undefined' && !!navigator.vibrate,
    temTelaAcesa: () => typeof navigator !== 'undefined' && 'wakeLock' in navigator,
    reativarSom,
    bipe,
    trocaFase,
    falar,
    calar,
    destravar,
    manterTelaAcesa,
    tocar,
  };
}

export type Sinais = ReturnType<typeof criarSinais>;
