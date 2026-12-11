import type { ReactNode } from 'react';
import { NOMES_APPS } from '@apice/core';
import { ICONES, Mensagem, NavInferior, Pagina, type ItemNav } from '@apice/ui';
import { useRecadosNovos } from './useDadosAluno';

const ITENS: ItemNav[] = [
  { para: '/', rotulo: 'Treino', icone: ICONES.treino },
  { para: '/timer', rotulo: 'Timer', icone: ICONES.timer },
  { para: '/evolucao', rotulo: 'Evolução', icone: ICONES.evolucao },
  { para: '/perfil', rotulo: 'Perfil', icone: ICONES.perfil },
];

/** Página do aluno com a barra de navegação no rodapé. */
export function Estrutura({ children }: { children: ReactNode }) {
  const recados = useRecadosNovos();
  const itens = ITENS.map((i) => (i.para === '/evolucao' ? { ...i, contador: recados } : i));
  return (
    <Pagina titulo={NOMES_APPS.aluno} nav={<NavInferior itens={itens} />}>
      {children}
    </Pagina>
  );
}

/** Aviso de que a tela mostra a cópia guardada no celular. */
export function AvisoSemInternet() {
  return (
    <Mensagem>
      Sem internet: mostrando o que está salvo no celular. Pode treinar normalmente; o que você
      marcar vai para o professor quando a internet voltar.
    </Mensagem>
  );
}
