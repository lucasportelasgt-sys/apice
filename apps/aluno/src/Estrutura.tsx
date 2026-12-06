import type { ReactNode } from 'react';
import { NOMES_APPS } from '@apice/core';
import { ICONES, NavInferior, Pagina, type ItemNav } from '@apice/ui';

const ITENS: ItemNav[] = [
  { para: '/', rotulo: 'Treino', icone: ICONES.treino },
  { para: '/timer', rotulo: 'Timer', icone: ICONES.timer },
  { para: '/evolucao', rotulo: 'Evolução', icone: ICONES.evolucao },
  { para: '/perfil', rotulo: 'Perfil', icone: ICONES.perfil },
];

/** Página do aluno com a barra de navegação no rodapé. */
export function Estrutura({ children }: { children: ReactNode }) {
  return (
    <Pagina titulo={NOMES_APPS.aluno} nav={<NavInferior itens={ITENS} />}>
      {children}
    </Pagina>
  );
}

/** Partes que chegam nas próximas etapas da Fase 2. */
export function EmBreve({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <Estrutura>
      <h1 className="ap-titulo">{titulo}</h1>
      <p className="ap-suave">{texto}</p>
    </Estrutura>
  );
}
