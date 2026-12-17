/**
 * Imagens das sessões para o WhatsApp (1080 px de largura, formato do celular), iguais às do app atual
 * (referencia/app-atual/app.js, "Imagens para WhatsApp (canvas)"). O cabeçalho usa a marca do instrutor.
 */
import { formatarData } from '@apice/core';
import type { Cardio, Plano, PlanoCorrida, Sessao } from '@apice/motor';
import {
  nomeComPar,
  textoPausaItem,
  textoSobre,
  textoTecnica,
  textoCadencia,
  totalSemana,
  totalTreino,
} from '../ficha/textos';

/** O que a imagem desenha: uma sessão de força ou uma semana de corrida no mesmo formato. */
export interface FolhaImagem {
  letra: string;
  cor: string;
  titulo: string;
  arquivo: string;
  minutos?: number;
  sub?: string;
  aquecimento?: string[];
  blocos: {
    tipo: string;
    titulo: string;
    itens: {
      nome: string;
      series?: number | string;
      reps?: string;
      presc?: string;
      esforco?: string;
      pausa?: number;
      kg?: number | null;
      cuidado?: string;
      tecnica?: unknown;
      cadencia?: unknown;
    }[];
  }[];
  cardio?: Cardio | null;
  voltaCalma?: string[];
  rodape?: string;
}

const FD = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const FB = FD;
const COR_TAG: Record<string, string> = {
  potencia: '#7A4DD8',
  core: '#14935F',
  equilibrio: '#7A4DD8',
  assoalho: '#C2477E',
  diastase: '#C2477E',
  isometria: '#1B5FD1',
};

export function folhaDaSessao(s: Sessao): FolhaImagem {
  return {
    letra: s.letra,
    cor: s.cor,
    titulo: s.titulo,
    arquivo: 'Treino_' + s.letra,
    minutos: s.minutos,
    aquecimento: s.aquecimento,
    blocos: s.blocos.map((b) => ({ tipo: b.tipo, titulo: b.titulo, itens: b.itens })),
    cardio: s.cardio,
    voltaCalma: s.voltaCalma,
  };
}

export function folhaDaCorrida(c: PlanoCorrida, wi: number): FolhaImagem {
  const w = c.semanas[wi];
  const blocos: FolhaImagem['blocos'] = [
    {
      tipo: 'corrida',
      titulo: `Semana ${w.semana} · ${w.faseNome}${totalSemana(w) ? ' · ' + totalSemana(w) : ''}`,
      itens: (w.treinos ?? []).map((t) => ({
        nome: `${t.dia} · ${t.titulo}`,
        presc: totalTreino(t) || t.titulo,
        esforco: t.partes.join(' · '),
      })),
    },
  ];
  if (c.ritmos.length)
    blocos.push({
      tipo: 'corrida',
      titulo: 'Ritmos' + (c.vdot ? ' · VDOT ' + String(c.vdot).replace('.', ',') : ''),
      itens: c.ritmos.map((r) => ({
        nome: `${r.k} · ${r.nome}`,
        presc: r.ritmo.replace(/ \(.*\)$/, ''),
        esforco: '',
      })),
    });
  return {
    letra: String(w.semana),
    arquivo: `Corrida_semana_${w.semana}`,
    cor: c.modo === 'pausado' ? '#5B6683' : '#0E9AA7',
    titulo: `${c.modo === 'pausado' ? 'Aeróbio' : 'Corrida'} · semana ${w.semana}`,
    sub: `${c.dias}× por semana`,
    blocos,
    rodape:
      c.modo === 'completo'
        ? 'E fácil · M maratona · T limiar · I intervalado · R repetição'
        : 'Ritmo fácil: dá para conversar durante a corrida',
  };
}

/** Todas as folhas da ficha: uma por sessão de força e uma por semana de corrida. */
export function folhasDaFicha(pl: Plano): FolhaImagem[] {
  return [
    ...pl.sessoes.map(folhaDaSessao),
    ...(pl.corrida ? pl.corrida.semanas.map((_, i) => folhaDaCorrida(pl.corrida!, i)) : []),
  ];
}

function quebrar(ctx: CanvasRenderingContext2D, texto: string, largura: number): string[] {
  const palavras = String(texto).split(/\s+/);
  const linhas: string[] = [];
  let atual = '';
  palavras.forEach((p) => {
    const t = atual ? atual + ' ' + p : p;
    if (ctx.measureText(t).width > largura && atual) {
      linhas.push(atual);
      atual = p;
    } else atual = t;
  });
  if (atual) linhas.push(atual);
  return linhas;
}

function retanguloRedondo(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

type Op =
  | { t: 'txt'; txt: string; font: string; cor: string; x: number; y: number }
  | { t: 'tag'; txt: string; cor: string; y: number }
  | {
      t: 'ex';
      i: number;
      nomeL: string[];
      presc: string;
      pw: number;
      metaTxt: string;
      metaNaLinha: boolean;
      metaL: string[];
      cuidL: string[];
      y: number;
      h: number;
      cor: string;
    };

/** Desenha a folha e devolve a imagem PNG. */
export async function desenharFolha(s: FolhaImagem, pl: Plano, marca: string): Promise<Blob> {
  const W = 1080;
  const PAD = 64;
  const LW = W - PAD * 2;
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  if (!g) throw new Error('Este aparelho não conseguiu desenhar a imagem.');
  const ops: Op[] = [];
  let y = 300;
  const addTexto = (txt: string, font: string, cor: string, lh: number) => {
    g.font = font;
    quebrar(g, txt, LW).forEach((ln) => {
      ops.push({ t: 'txt', txt: ln, font, cor, x: PAD, y: y + lh * 0.78 });
      y += lh;
    });
  };
  if (s.aquecimento?.length) {
    ops.push({ t: 'tag', txt: 'AQUECIMENTO · 8 MIN', cor: '#B87F00', y });
    y += 52;
    addTexto(s.aquecimento.slice(0, 4).join(' · '), `400 30px ${FB}`, '#3A4460', 42);
    y += 20;
  }
  s.blocos.forEach((b) => {
    const cor = COR_TAG[b.tipo] || s.cor;
    ops.push({ t: 'tag', txt: b.titulo.toUpperCase().slice(0, 60), cor, y });
    y += 56;
    b.itens.forEach((it, i) => {
      g.font = `700 34px ${FB}`;
      const nomeL = quebrar(g, nomeComPar(b, i), LW - 130);
      g.font = `800 30px ${FD}`;
      const presc = it.presc || `${it.series} × ${it.reps}`;
      const pw = Math.min(LW - 130, g.measureText(presc).width + 32);
      const metaTxt = [
        it.esforco,
        textoCadencia(it),
        textoPausaItem(b, i),
        textoTecnica(it),
        it.kg ? '≈' + String(it.kg).replace('.', ',') + ' kg' : '',
      ]
        .filter(Boolean)
        .join(' · ');
      g.font = `400 26px ${FB}`;
      const metaNaLinha = g.measureText(metaTxt).width < LW - 130 - pw - 20;
      const metaL = metaNaLinha ? [] : quebrar(g, metaTxt, LW - 130);
      g.font = `700 25px ${FB}`;
      const cuidL = it.cuidado ? quebrar(g, 'Cuidado: ' + it.cuidado, LW - 130) : [];
      const h =
        40 +
        nomeL.length * 42 +
        58 +
        metaL.length * 34 +
        cuidL.length * 32 +
        (cuidL.length ? 4 : 0) +
        14;
      ops.push({
        t: 'ex',
        i: i + 1,
        nomeL,
        presc,
        pw,
        metaTxt,
        metaNaLinha,
        metaL,
        cuidL,
        y,
        h,
        cor,
      });
      y += h + 14;
    });
    y += 10;
  });
  if (s.cardio) {
    ops.push({
      t: 'tag',
      txt: (s.cardio.tipo === 'hiit' ? 'INTERVALADO' : 'AERÓBIO') + ' NO FIM',
      cor: s.cardio.tipo === 'hiit' ? '#D7263D' : '#1B5FD1',
      y,
    });
    y += 52;
    addTexto(`${s.cardio.nome} · ${s.cardio.min}`, `700 32px ${FB}`, '#121A2F', 44);
    addTexto(s.cardio.intensidade, `400 28px ${FB}`, '#3A4460', 40);
    y += 16;
  }
  if (s.voltaCalma?.length) {
    ops.push({ t: 'tag', txt: 'VOLTA À CALMA · 5 MIN', cor: '#2E3A59', y });
    y += 52;
    addTexto(s.voltaCalma.join(' · '), `400 28px ${FB}`, '#3A4460', 40);
  }
  y += 40;
  const H = Math.max(1350, y + 150);
  c.width = W;
  c.height = H;

  // Fundo e cabeçalho
  g.fillStyle = '#F3F5FA';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#121A2F';
  g.fillRect(0, 0, W, 260);
  const cores = ['#D7263D', '#1B5FD1', '#E0A100', '#14935F', '#C9CED9'];
  const pesos = [3, 2.4, 1.8, 1.2, 0.6];
  const tot = pesos.reduce((a, b) => a + b, 0);
  let x = 0;
  cores.forEach((cc, i) => {
    const w = (W * pesos[i]) / tot;
    g.fillStyle = cc;
    g.fillRect(x, 260, w + 1, 12);
    x += w;
  });
  g.fillStyle = s.cor;
  retanguloRedondo(g, PAD, 56, 130, 130, 28);
  g.fill();
  const letraLonga = String(s.letra).length > 1;
  g.fillStyle = textoSobre(s.cor);
  g.font = `800 ${letraLonga ? 70 : 92}px ${FD}`;
  g.textAlign = 'center';
  g.fillText(s.letra, PAD + 65, letraLonga ? 148 : 154);
  g.textAlign = 'left';
  g.font = `800 30px ${FD}`;
  g.fillStyle = 'rgba(255,255,255,.75)';
  g.fillText(`${marca.toUpperCase()} · TREINO PERSONALIZADO`.slice(0, 48), PAD + 160, 84);
  g.font = `800 50px ${FD}`;
  g.fillStyle = '#fff';
  const tl = quebrar(g, s.titulo.replace(/^Treino [A-Z] — /, ''), LW - 160);
  tl.slice(0, 2).forEach((ln, i) => g.fillText(ln, PAD + 160, 142 + i * 54));
  g.font = `400 28px ${FB}`;
  g.fillStyle = 'rgba(255,255,255,.85)';
  g.fillText(
    `${pl.aluno} · ${s.minutos ? '≈' + s.minutos + ' min' : s.sub || ''} · ${pl.objetivoNome}`.slice(
      0,
      70,
    ),
    PAD + 160,
    tl.length > 1 ? 246 : 196,
  );

  // Conteúdo
  ops.forEach((o) => {
    if (o.t === 'txt') {
      g.font = o.font;
      g.fillStyle = o.cor;
      g.fillText(o.txt, o.x, o.y);
    } else if (o.t === 'tag') {
      g.fillStyle = o.cor;
      retanguloRedondo(g, PAD, o.y, 14, 34, 4);
      g.fill();
      g.font = `800 28px ${FD}`;
      g.fillText(o.txt, PAD + 28, o.y + 27);
    } else {
      g.fillStyle = '#FFFFFF';
      retanguloRedondo(g, PAD, o.y, LW, o.h, 22);
      g.fill();
      g.fillStyle = o.cor;
      retanguloRedondo(g, PAD, o.y, 12, o.h, 6);
      g.fill();
      g.fillStyle = '#EEF1F8';
      retanguloRedondo(g, PAD + 32, o.y + 24, 48, 48, 12);
      g.fill();
      g.fillStyle = '#121A2F';
      g.font = `700 28px ${FB}`;
      g.textAlign = 'center';
      g.fillText(String(o.i), PAD + 56, o.y + 58);
      g.textAlign = 'left';
      g.font = `700 34px ${FB}`;
      o.nomeL.forEach((ln, k) => g.fillText(ln, PAD + 100, o.y + 58 + k * 42));
      const py = o.y + 40 + o.nomeL.length * 42 + 6;
      g.fillStyle = '#121A2F';
      retanguloRedondo(g, PAD + 100, py, o.pw, 46, 10);
      g.fill();
      g.fillStyle = '#FFFFFF';
      g.font = `800 30px ${FD}`;
      g.fillText(o.presc, PAD + 116, py + 33);
      g.font = `400 26px ${FB}`;
      g.fillStyle = '#56607C';
      if (o.metaNaLinha) g.fillText(o.metaTxt, PAD + 100 + o.pw + 18, py + 32);
      else o.metaL.forEach((ln, k) => g.fillText(ln, PAD + 100, py + 46 + 30 + k * 34));
      if (o.cuidL.length) {
        g.font = `700 25px ${FB}`;
        g.fillStyle = '#A04A00';
        o.cuidL.forEach((ln, k) =>
          g.fillText(ln, PAD + 100, py + 46 + 30 + o.metaL.length * 34 + k * 32),
        );
      }
    }
  });

  // Rodapé
  g.fillStyle = '#121A2F';
  g.fillRect(0, H - 110, W, 110);
  g.font = `700 26px ${FB}`;
  g.fillStyle = '#fff';
  g.fillText(
    s.rodape || 'RIR = repetições que ainda daria para fazer ao terminar a série',
    PAD,
    H - 62,
  );
  g.font = `400 24px ${FB}`;
  g.fillStyle = 'rgba(255,255,255,.75)';
  g.fillText(
    `Ciclo de ${pl.semanas} semanas · início ${formatarData(pl.inicio)}${pl.pendente ? ' · iniciar após liberação médica' : ''}`,
    PAD,
    H - 28,
  );
  return await new Promise<Blob>((res, rej) =>
    c.toBlob((b) => (b ? res(b) : rej(new Error('Não foi possível criar a imagem.'))), 'image/png'),
  );
}
