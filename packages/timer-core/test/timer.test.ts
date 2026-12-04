// Os mesmos testes do `testes.html` do Forja Timer, agora no Vitest,
// mais uma comparação direta com o código original.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {
  Cronometro,
  deModelo,
  gerarLink,
  lerLink,
  lerTempo,
  mmss,
  montarSequencia,
  normalizar,
  novaMemoriaSinais,
  porExtenso,
  sinalDoQuadro,
  tempoTotal,
  textoWhatsApp,
  type TreinoTimer,
} from '../src';

const exemplo = {
  nome: 'Exemplo',
  iniciar: 10,
  blocos: [
    {
      nome: 'A',
      passagens: 3,
      descansoPassagens: 60,
      descansoDepois: 60,
      exercicios: [
        { nome: 'Agachamento', execucao: 40, transicao: 15 },
        { nome: 'Flexão', execucao: 40, transicao: 15 },
        { nome: 'Burpee', execucao: 40, transicao: 15 },
      ],
    },
  ],
};
const letras = (t: unknown) =>
  montarSequencia(t)
    .map((f) => f.tipo[0].toUpperCase())
    .join('');
const clonar = <T>(x: T): T => JSON.parse(JSON.stringify(x));

describe('fases e tempo total', () => {
  it('exemplo do pedido dá 9:40', () => {
    expect(mmss(tempoTotal(exemplo))).toBe('9:40');
    expect(porExtenso(tempoTotal(exemplo))).toBe('9 min 40 s');
  });
  it('ordem das fases', () => {
    expect(letras(exemplo)).toBe('P' + 'ETETED' + 'ETETED' + 'ETETE');
  });
  it('dois blocos', () => {
    const d = clonar(exemplo);
    d.blocos.push({
      nome: 'B',
      passagens: 8,
      descansoPassagens: 10,
      descansoDepois: 99,
      exercicios: [{ nome: 'Tabata', execucao: 20, transicao: 30 }],
    });
    const sb = montarSequencia(d);
    expect(tempoTotal(d)).toBe(580 + 60 + 160 + 70);
    expect(sb.filter((f) => f.subtipo === 'blocos').map((f) => f.duracao)).toEqual([60]);
    expect(sb[sb.length - 1].tipo).toBe('execucao');
    expect(sb.filter((f) => f.tipo === 'transicao' && f.bloco === 1).length).toBe(0);
  });
  it('fases de 0 s são puladas', () => {
    const s = clonar(exemplo);
    s.iniciar = 0;
    s.blocos[0].exercicios.forEach((e) => (e.transicao = 0));
    expect(letras(s)).toBe('EEEDEEEDEEE');
  });
  it('"próximo" correto', () => {
    const s = montarSequencia(exemplo);
    expect(s[5].proximo).toBe('Agachamento');
    expect(s[s.length - 1].proximo).toBe('');
  });
  it('lê tempo digitado', () => {
    expect(lerTempo('1:30')).toBe(90);
    expect(lerTempo('90')).toBe(90);
    expect(lerTempo('1.05')).toBe(65);
    expect(lerTempo('2m')).toBe(120);
    expect(lerTempo('abc')).toBe(null);
  });
  it('normalizar conserta números', () => {
    const n = normalizar({
      blocos: [{ exercicios: [{ execucao: '45', transicao: -3 }], passagens: 0 }],
    });
    const e = n.blocos[0].exercicios[0];
    expect([e.execucao, e.transicao, n.blocos[0].passagens]).toEqual([45, 0, 1]);
  });
});

describe('cronômetro (relógio de mentira)', () => {
  it('pausa, tela bloqueada, pular e voltar', () => {
    let agora = 1_000_000;
    const c = new Cronometro(montarSequencia(exemplo), () => agora);
    expect(c.total).toBe(580_000);
    c.iniciar();
    agora += 25_000;
    expect([c.estado().fase?.titulo, c.estado().segundoTela]).toEqual(['Agachamento', 25]);
    c.pausar();
    agora += 60_000;
    expect([c.estado().decorrido, c.estado().segundoTela]).toEqual([25_000, 25]);
    c.iniciar();
    agora += 5_000;
    expect(c.estado().decorrido).toBe(30_000);
    agora += 133_400;
    const e = c.estado();
    expect(e.decorrido).toBe(163_400);
    expect([e.fase?.tipo, e.segundoTela]).toEqual(['descanso', 57]);
    expect(e.restanteTotal).toBe(416_600);
    c.pular();
    expect([c.estado().fase?.titulo, c.estado().fase?.passagem, c.estado().segundoTela]).toEqual([
      'Agachamento',
      2,
      40,
    ]);
    agora += 1_000;
    c.voltar();
    expect(c.estado().fase?.tipo).toBe('descanso');
    agora += 10_000;
    c.voltar();
    expect([c.estado().fase?.tipo, c.estado().segundoTela]).toEqual(['descanso', 60]);
    agora += 10 * 60_000;
    expect([c.estado().concluido, c.estado().restanteTotal]).toEqual([true, 0]);
    expect(c.passagensConcluidas(normalizar(exemplo))).toEqual([3]);
    expect(Math.round(c.tempoTreinado())).toBe(594_400);
  });
  it('pular não conta como tempo treinado', () => {
    let agora = 0;
    const c = new Cronometro(montarSequencia(exemplo), () => agora);
    c.iniciar();
    agora += 5_000;
    c.pular();
    c.pular();
    agora += 3_000;
    c.pausar();
    agora += 50_000;
    expect(c.tempoTreinado()).toBe(8_000);
  });
});

describe('modelos e link', () => {
  const BASE = 'https://exemplo.github.io/apice/timer/';
  it('modelos prontos', () => {
    expect(mmss(tempoTotal(deModelo('tabata')))).toBe('4:00');
    expect(mmss(tempoTotal(deModelo('hiit4020')))).toBe('16:30');
    expect(mmss(tempoTotal(deModelo('circuito5')))).toBe('17:25');
    expect(deModelo('tabata')!.id).not.toBe(deModelo('tabata')!.id);
  });
  it('link: ida e volta, JSON puro, estragado e WhatsApp', () => {
    const d = clonar(exemplo);
    d.blocos.push({
      nome: 'B',
      passagens: 8,
      descansoPassagens: 10,
      descansoDepois: 99,
      exercicios: [{ nome: 'Tabata', execucao: 20, transicao: 30 }],
    });
    const t = normalizar(d);
    t.nome = 'Treino da Ana — força & cardio ção';
    const link = gerarLink(t, BASE);
    const volta = lerLink(link.slice(link.indexOf('#'))) as TreinoTimer;
    expect([volta.nome, volta.blocos, volta.iniciar]).toEqual([t.nome, t.blocos, t.iniciar]);
    expect(volta.id).not.toBe(t.id);
    const puro = lerLink(
      '#t=' +
        encodeURIComponent(
          JSON.stringify({
            nome: 'Do app',
            iniciar: 5,
            blocos: [
              {
                nome: 'A',
                passagens: 2,
                descansoPassagens: 30,
                exercicios: [{ nome: 'Remada', execucao: 30, transicao: 10 }],
              },
            ],
          }),
        ),
    ) as TreinoTimer;
    expect(puro.nome).toBe('Do app');
    expect(lerLink('#t=@@@')).toEqual({ erro: true });
    expect(lerLink('#outra-coisa')).toBe(null);
    const zap = textoWhatsApp(t, BASE, 'Ápice Timer');
    expect(zap.includes(link)).toBe(true);
    expect((lerLink(zap) as TreinoTimer).nome).toBe(t.nome);
  });
});

describe('sinais (quando tocar)', () => {
  it('troca de fase, bipes nos 3 últimos segundos e fim', () => {
    let agora = 0;
    const t = normalizar(exemplo);
    const c = new Cronometro(montarSequencia(t), () => agora);
    const mem = novaMemoriaSinais();
    const quadro = () => sinalDoQuadro(c.estado(), c.rodando(), t, mem, true);
    expect(quadro()).toBe(null); // parado não toca
    c.iniciar();
    expect(quadro()).toEqual({
      tipo: 'troca',
      fase: 'preparacao',
      frase: 'Prepare-se. Primeiro: Agachamento',
    });
    const tocados: string[] = [];
    for (let ms = 100; ms <= 10_000; ms += 100) {
      agora = ms;
      const s = quadro();
      if (s) tocados.push(s.tipo === 'bipe' ? 'bipe@' + c.estado().segundoTela : s.frase);
    }
    expect(tocados).toEqual(['bipe@3', 'bipe@2', 'bipe@1', 'Vai!']);
    agora = 10_000_000;
    expect(quadro()).toEqual({ tipo: 'troca', fase: 'fim', frase: 'Treino concluído' });
    expect(quadro()).toBe(null);
  });
  it('avisa a última passagem', () => {
    const fases = montarSequencia(exemplo);
    const t = normalizar(exemplo);
    const ultima = fases.find((f) => f.tipo === 'execucao' && f.passagem === 3)!;
    const mem = novaMemoriaSinais();
    const e = {
      indice: fases.indexOf(ultima),
      fase: ultima,
      concluido: false,
      decorrido: 0,
      restanteFase: 40_000,
      segundoTela: 40,
      restanteTotal: 0,
      progresso: 0,
    };
    expect(sinalDoQuadro(e, true, t, mem, true)).toMatchObject({
      frase: 'Última passagem. Vai!',
    });
  });
});

describe('igual ao original (apps/timer/public/js/modelo.js)', () => {
  const arquivo = path.resolve(__dirname, '../../../apps/timer/public/js/modelo.js');
  const ctx: { window: { Modelo?: Record<string, (...a: unknown[]) => unknown> } } = {
    window: {},
  };
  vm.runInNewContext(fs.readFileSync(arquivo, 'utf8'), ctx);
  const Original = ctx.window.Modelo!;

  it('2.000 treinos sorteados dão as mesmas fases e o mesmo total', () => {
    let semente = 42;
    const sorteio = (n: number) => {
      semente = (semente * 1103515245 + 12345) % 2147483648;
      return semente % n;
    };
    for (let k = 0; k < 2000; k++) {
      const treino = {
        id: 'x',
        nome: 'T' + k,
        iniciar: sorteio(3) === 0 ? 0 : sorteio(30),
        blocos: Array.from({ length: 1 + sorteio(3) }, (_, b) => ({
          nome: sorteio(4) ? 'Bloco ' + b : '',
          passagens: sorteio(5),
          descansoPassagens: sorteio(4) ? sorteio(120) : 0,
          descansoDepois: sorteio(90),
          exercicios: Array.from({ length: 1 + sorteio(5) }, (_, e) => ({
            nome: sorteio(5) ? 'Ex ' + e : '',
            execucao: sorteio(6) ? sorteio(90) : 0,
            transicao: sorteio(30),
          })),
        })),
      };
      const original = JSON.parse(JSON.stringify(Original.montarSequencia(treino)));
      expect(montarSequencia(treino)).toEqual(original);
      expect(tempoTotal(treino)).toBe(Original.tempoTotal(treino));
    }
    for (const txt of ['1:30', '90', '1.05', '2m', '2min 5s', '45s', 'abc', '', '99:59', '7,5']) {
      expect(lerTempo(txt)).toBe(Original.lerTempo(txt));
    }
  });
});
