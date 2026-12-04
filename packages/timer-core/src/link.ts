/**
 * Link de compartilhamento e modelos prontos.
 * Tradução de `apps/timer/public/js/armazenamento.js` (sem a parte de guardar no celular,
 * que cada app faz do seu jeito).
 */
import { mmss, letra, nomeExercicio, normalizar, novoId, tempoTotal } from './modelo';
import type { ExercicioTimer, TreinoTimer } from './modelo';

function ex(nome: string, execucao: number, transicao: number): ExercicioTimer {
  return { nome, execucao, transicao };
}

export interface ModeloPronto {
  chave: string;
  descricao: string;
  treino: unknown;
}

export const MODELOS: ModeloPronto[] = [
  {
    chave: 'tabata',
    descricao: '20 s de esforço máximo, 10 s de descanso, 8 vezes',
    treino: {
      nome: 'Tabata',
      iniciar: 10,
      blocos: [
        {
          nome: 'Tabata',
          passagens: 8,
          descansoPassagens: 10,
          descansoDepois: 60,
          exercicios: [ex('Exercício', 20, 0)],
        },
      ],
    },
  },
  {
    chave: 'hiit4020',
    descricao: '8 exercícios de 40 s com 20 s de transição, 2 passagens',
    treino: {
      nome: 'HIIT 40/20',
      iniciar: 10,
      blocos: [
        {
          nome: 'HIIT 40/20',
          passagens: 2,
          descansoPassagens: 60,
          descansoDepois: 60,
          exercicios: [
            ex('Agachamento', 40, 20),
            ex('Flexão', 40, 20),
            ex('Polichinelo', 40, 20),
            ex('Afundo', 40, 20),
            ex('Prancha', 40, 20),
            ex('Burpee', 40, 20),
            ex('Abdominal', 40, 20),
            ex('Corrida parada', 40, 20),
          ],
        },
      ],
    },
  },
  {
    chave: 'circuito5',
    descricao: '5 estações de 45 s com 15 s de transição, 3 passagens',
    treino: {
      nome: 'Circuito de 5 estações',
      iniciar: 10,
      blocos: [
        {
          nome: 'Circuito',
          passagens: 3,
          descansoPassagens: 90,
          descansoDepois: 60,
          exercicios: [
            ex('Agachamento com salto', 45, 15),
            ex('Flexão', 45, 15),
            ex('Remada com elástico', 45, 15),
            ex('Afundo alternado', 45, 15),
            ex('Prancha', 45, 15),
          ],
        },
      ],
    },
  },
];

/** Cada vez que um modelo é aberto vira um treino novo (id novo). */
export function deModelo(chave: string): TreinoTimer | null {
  const m = MODELOS.find((x) => x.chave === chave);
  if (!m) return null;
  const t = normalizar(JSON.parse(JSON.stringify(m.treino)));
  t.id = novoId();
  return t;
}

function paraBase64Url(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function deBase64Url(s: string): string {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/** Gera o link `<base>#t=<treino em base64url>`. `base` é o endereço do timer. */
export function gerarLink(treino: unknown, base: string): string {
  const t = normalizar(treino);
  const leve = {
    formato: t.formato,
    versao: t.versao,
    nome: t.nome,
    iniciar: t.iniciar,
    blocos: t.blocos,
  };
  return base + '#t=' + paraBase64Url(JSON.stringify(leve));
}

/**
 * Lê o treino de um endereço (ou só do "#t=..."). Devolve null se não houver.
 * Aceita base64url ou JSON puro codificado para URL.
 */
export function lerLink(hash: unknown): TreinoTimer | { erro: true } | null {
  const m = String(hash || '').match(/[#&]t=([^&\s]+)/);
  if (!m) return null;
  const bruto = m[1];
  try {
    const decodificado = decodeURIComponent(bruto);
    const json = decodificado.trim().charAt(0) === '{' ? decodificado : deBase64Url(bruto);
    const t = normalizar(JSON.parse(json));
    t.id = novoId();
    return t;
  } catch {
    return { erro: true };
  }
}

/** Texto para WhatsApp: resumo do treino + link. */
export function textoWhatsApp(treino: unknown, base: string, assinatura: string): string {
  const t = normalizar(treino);
  const linhas = ['🏋️ *' + t.nome + '* · ' + mmss(tempoTotal(t))];
  t.blocos.forEach((b, i) => {
    linhas.push('');
    linhas.push(
      '*' +
        (t.blocos.length > 1 ? letra(i) + ' · ' : '') +
        b.nome +
        '* (' +
        b.passagens +
        (b.passagens === 1 ? ' passagem' : ' passagens') +
        ')',
    );
    b.exercicios.forEach((e, j) =>
      linhas.push('• ' + nomeExercicio(e, j) + ' ' + e.execucao + 's'),
    );
  });
  linhas.push('', '▶️ Abra no timer:', gerarLink(t, base), '', '_' + assinatura + '_');
  return linhas.join('\n');
}
