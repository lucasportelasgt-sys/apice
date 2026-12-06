/**
 * Contas do painel do dia (tela Hoje do instrutor): quem treinou, quem faltou e
 * a ordem dos alertas.
 */
import type { Plano } from '@apice/motor';
import { adesao } from './acompanhamento';
import type { Alerta, Registro } from './banco';
import { somarDias } from './formato';

export interface Faltas {
  /** Treinos previstos sem registro na janela. */
  faltas: number;
  previstos: number;
  /** Data do último registro do aluno (qualquer tipo), ou null. */
  ultimo: string | null;
}

/**
 * Treinos previstos que não foram registrados nos últimos `dias` dias, até ontem
 * (hoje ainda dá tempo). Conta como no app atual: musculação e corrida; mobilidade não.
 * Devolve null quando não faltou nada.
 */
export function faltasRecentes(
  plano: Plano,
  registros: Pick<Registro, 'data' | 'tipo'>[],
  hoje: string,
  dias = 7,
): Faltas | null {
  const ontem = somarDias(hoje, -1);
  const ad = adesao(plano, registros, ontem, somarDias(hoje, -dias));
  if (!ad || ad.feitos >= ad.previstos) return null;
  const ultimo = registros.reduce<string | null>(
    (m, r) => (r.data <= hoje && (!m || r.data > m) ? r.data : m),
    null,
  );
  return { faltas: ad.previstos - ad.feitos, previstos: ad.previstos, ultimo };
}

/** Alertas abertos: dor forte primeiro, depois os mais novos. */
export function ordenarAlertas<T extends Pick<Alerta, 'destaque' | 'criado_em'>>(lista: T[]): T[] {
  return [...lista].sort(
    (a, b) => Number(b.destaque) - Number(a.destaque) || (a.criado_em < b.criado_em ? 1 : -1),
  );
}

export const NOME_ALERTA: Record<Alerta['tipo'], string> = {
  dor: 'Dor',
  pse_alto: 'Esforço alto',
  faltas: 'Faltas',
};
