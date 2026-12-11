/**
 * O treino do dia no formato do timer: o circuito da musculação e as etapas da corrida.
 * Os textos da corrida vêm prontos do motor; aqui eles só viram segundos. Se alguma parte não
 * der para entender, não há timer (melhor do que contar o tempo errado).
 */
import type { Plano, TreinoCorrida, TreinoDoDia } from '@apice/motor';
import { normalizar, type BlocoTimer, type TreinoTimer } from '@apice/timer-core';
import { seriesDaSemana } from './treino-aluno';

export interface TimerDoDia {
  tipo: 'forca' | 'corrida';
  titulo: string;
  treino: TreinoTimer;
}

const num = (s: string) => Number(s.replace(/\.(?=\d{3})/g, '').replace(',', '.'));
const NUM = '(\\d+(?:[.,]\\d+)?)';

/** "(7:27–6:44/km)" ou "(5:20/km; …)" → segundos por km (a média da faixa). */
function ritmoDe(texto: string): number | null {
  const m = texto.match(/(\d+):(\d{2})(?:[–-](\d+):(\d{2}))?\s*\/km/);
  if (!m) return null;
  const a = Number(m[1]) * 60 + Number(m[2]);
  return m[3] ? Math.round((a + Number(m[3]) * 60 + Number(m[4])) / 2) : a;
}

/** Segundos de "15 min", "30–40 min", "90 s", "4:00", "2 km" ou "200 m" (com o ritmo). */
function segundosDaMedida(texto: string, ritmo: number | null): number | null {
  let m = texto.match(/^(\d+):(\d{2})/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  m = texto.match(new RegExp(`^${NUM}(?:(?:[–-]| a )${NUM})?\\s*(min|s|km|m)(?![a-zà-ú])`, 'i'));
  if (!m) return null;
  const v = m[2] ? (num(m[1]) + num(m[2])) / 2 : num(m[1]);
  const u = m[3].toLowerCase();
  if (u === 'min') return Math.round(v * 60);
  if (u === 's') return Math.round(v);
  if (ritmo == null) return null;
  return Math.round((u === 'km' ? v : v / 1000) * ritmo);
}

const bloco = (nome: string, execucao: number, passagens = 1, descanso = 0): BlocoTimer => ({
  nome,
  exercicios: [{ nome, execucao, transicao: 0 }],
  passagens,
  descansoPassagens: descanso,
  descansoDepois: 0,
});

/** Uma parte da corrida → um bloco do timer, ou null se não der para entender. */
function parteDaCorrida(parte: string, leve: number | null): BlocoTimer[] | null {
  const aquece = /^aquec/i.test(parte);
  const calma = /^volta [àa] calma/i.test(parte);
  const texto = parte.replace(/^(aquecimento|volta [àa] calma)\s*:\s*/i, '').replace(/^\+\s*/, '');
  const ritmo = ritmoDe(texto) ?? leve;

  // Subidas: "8 subidas de 60–90 s …, descendo em trote"
  let m = texto.match(/^(\d+) subidas de (.+)/i);
  if (m) {
    const s = segundosDaMedida(m[2], null);
    return s ? [bloco('Subida forte', s, Number(m[1]), 90)] : null;
  }
  // "6 acelerações de 20 s …, com 1 min andando entre elas"
  m = texto.match(/^(\d+) acelerações de (\d+) s.*?com (.+?) andando/i);
  if (m) {
    const d = segundosDaMedida(m[3], null);
    return d ? [bloco('Aceleração', Number(m[2]), Number(m[1]), d)] : null;
  }
  // Corrida e caminhada: "2 min correndo + 1 min andando, 8 vezes"
  m = texto.match(/^(\d+) min correndo \+ (\d+) min andando, (\d+) vezes/i);
  if (m) return [bloco('Corra leve', Number(m[1]) * 60, Number(m[3]), Number(m[2]) * 60)];
  // "5 × 800 m em ritmo I (4:40/km; cada 800 m em 3:44), com 3:44 de trote entre eles"
  m = texto.match(/^(\d+) × (.+)/);
  if (m) {
    const s = segundosDaMedida(m[2], ritmoDe(texto));
    const t = texto.match(/com ([^,;()]+?) de trote/i);
    const desc = t ? segundosDaMedida(t[1], leve) : /mesma duração/i.test(texto) ? s : null;
    return s && desc != null ? [bloco('Tiro forte', s, Number(m[1]), desc)] : null;
  }
  // Parte contínua: "5 km em ritmo E (7:27–6:44/km)", "15 min em ritmo E"
  if (/\d\s*×|\//.test(texto.replace(/\([^)]*\)/g, ''))) return null;
  const s = segundosDaMedida(texto, ritmo);
  if (!s) return null;
  return [bloco(aquece ? 'Aquecimento' : calma ? 'Volta à calma' : 'Corrida', s)];
}

/** As etapas da corrida no timer, ou null quando o treino não dá para contar no relógio. */
export function timerDaCorrida(c: TreinoCorrida): TreinoTimer | null {
  const leve = c.partes.map((p) => (/ritmo E/.test(p) ? ritmoDe(p) : null)).find((x) => x) ?? null;
  const blocos: BlocoTimer[] = [];
  for (const p of c.partes.filter(Boolean)) {
    const b = parteDaCorrida(p, leve);
    if (!b) return null;
    blocos.push(...b);
  }
  return blocos.length ? normalizar({ nome: c.titulo, iniciar: 10, blocos }) : null;
}

/** Os timers do dia: um para os circuitos da musculação e um para a corrida. */
export function timersDoDia(plano: Plano, t: TreinoDoDia | null): TimerDoDia[] {
  if (!t) return [];
  const out: TimerDoDia[] = [];
  const sessao = t.forca ? plano.sessoes?.[t.forca.sessao] : undefined;
  const circuitos = (sessao?.blocos ?? []).filter(
    (b) => b.tipo === 'circuito' && b.estacaoSeg && b.itens.length,
  );
  if (t.forca && circuitos.length) {
    const treino = normalizar({
      nome: `Treino ${t.forca.letra}`,
      iniciar: 10,
      blocos: circuitos.map((b, i) => ({
        nome: circuitos.length > 1 ? `Circuito ${i + 1}` : 'Circuito',
        exercicios: b.itens.map((it) => ({
          nome: it.nome,
          execucao: b.estacaoSeg,
          transicao: b.transSeg ?? 0,
        })),
        passagens: seriesDaSemana({ ...b.itens[0], series: b.voltas ?? 1 }, t, true),
        descansoPassagens: b.pausaVoltaSeg ?? 0,
        descansoDepois: b.pausaVoltaSeg ?? 0,
      })),
    });
    out.push({ tipo: 'forca', titulo: `Circuito do treino ${t.forca.letra}`, treino });
  }
  const corrida = t.corrida ? timerDaCorrida(t.corrida) : null;
  if (t.corrida && corrida)
    out.push({ tipo: 'corrida', titulo: `Corrida: ${t.corrida.titulo}`, treino: corrida });
  return out;
}
