/**
 * O relógio do treino. Tradução fiel de `apps/timer/public/js/relogio.js`.
 *
 * Regra de ouro: o tempo é calculado pela HORA DO CELULAR, nunca somando segundos.
 * Assim pausar não ganha nem perde nada, e a tela bloqueada não atrasa o relógio.
 * `agora` pode ser trocado nos testes por um relógio de mentira.
 */
import type { Fase, TreinoTimer } from './modelo';

export interface EstadoCronometro {
  indice: number;
  fase: Fase | null;
  concluido: boolean;
  /** ms */
  decorrido: number;
  /** ms */
  restanteFase: number;
  /** Número mostrado na tela: 3, 2, 1 (arredonda para cima). */
  segundoTela: number;
  /** ms */
  restanteTotal: number;
  /** 0 a 1 */
  progresso: number;
}

export class Cronometro {
  readonly fases: Fase[];
  readonly inicios: number[] = [];
  readonly total: number;
  private acumulado = 0;
  private marco: number | null = null;
  private treinado = 0;
  comecouEm: number | null = null;
  terminouEm: number | null = null;

  constructor(
    fases: Fase[],
    private readonly agora: () => number = () => Date.now(),
  ) {
    this.fases = fases;
    let t = 0;
    for (const f of fases) {
      this.inicios.push(t);
      t += f.duracao * 1000;
    }
    this.total = t;
  }

  rodando(): boolean {
    return this.marco !== null;
  }

  decorrido(): number {
    const d = this.acumulado + (this.marco !== null ? this.agora() - this.marco : 0);
    return Math.min(this.total, Math.max(0, d));
  }

  iniciar(): void {
    if (this.marco !== null) return;
    if (this.comecouEm === null) this.comecouEm = this.agora();
    this.marco = this.agora();
  }

  pausar(): void {
    if (this.marco === null) return;
    const d = this.decorrido();
    this.fecharTrecho();
    this.acumulado = d;
    this.marco = null;
  }

  /** Pula para um ponto exato (em ms), mantendo rodando se estava rodando. */
  irPara(ms: number): void {
    if (this.marco !== null) {
      this.fecharTrecho();
      this.marco = this.agora();
    }
    this.acumulado = Math.min(this.total, Math.max(0, ms));
  }

  private trechoAtual(): number {
    if (this.marco === null) return 0;
    const fimDoTreino = this.marco + (this.total - this.acumulado);
    return Math.max(0, Math.min(this.agora(), fimDoTreino) - this.marco);
  }

  private fecharTrecho(): void {
    this.treinado += this.trechoAtual();
  }

  /** Tempo realmente treinado (sem pausas e sem o que foi pulado), em ms. */
  tempoTreinado(): number {
    return this.treinado + this.trechoAtual();
  }

  indiceEm(ms: number): number {
    if (ms >= this.total) return this.fases.length;
    let i = 0;
    while (i + 1 < this.inicios.length && this.inicios[i + 1] <= ms) i++;
    return i;
  }

  /** Vai para o começo da próxima fase. */
  pular(): void {
    const i = this.indiceEm(this.decorrido());
    if (i >= this.fases.length) return;
    this.irPara(i + 1 < this.fases.length ? this.inicios[i + 1] : this.total);
  }

  /** Com mais de 2 s na fase, volta ao começo dela; senão, à fase anterior. */
  voltar(): void {
    const d = this.decorrido();
    let i = Math.min(this.indiceEm(d), this.fases.length - 1);
    if (d - this.inicios[i] < 2000 && i > 0) i--;
    this.irPara(this.inicios[i]);
  }

  estado(): EstadoCronometro {
    const d = this.decorrido();
    const i = this.indiceEm(d);
    const fim = i >= this.fases.length;
    if (fim && this.terminouEm === null) this.terminouEm = this.agora();
    const fase = fim ? null : this.fases[i];
    const restanteFase = fim || !fase ? 0 : this.inicios[i] + fase.duracao * 1000 - d;
    return {
      indice: i,
      fase,
      concluido: fim,
      decorrido: d,
      restanteFase,
      segundoTela: Math.ceil(restanteFase / 1000),
      restanteTotal: this.total - d,
      progresso: this.total ? d / this.total : 1,
    };
  }

  /** Quantas passagens de cada bloco foram completadas até agora. */
  passagensConcluidas(treino: TreinoTimer): number[] {
    const d = this.decorrido();
    const cont = treino.blocos.map(() => 0);
    this.fases.forEach((f, i) => {
      const ultimoEx =
        f.tipo === 'execucao' && f.exercicio === treino.blocos[f.bloco].exercicios.length - 1;
      if (ultimoEx && this.inicios[i] + f.duracao * 1000 <= d) cont[f.bloco]++;
    });
    return cont;
  }
}
