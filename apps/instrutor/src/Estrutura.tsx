import { Outlet } from 'react-router';
import { NOMES_APPS } from '@apice/core';
import { ICONES, NavInferior, Pagina } from '@apice/ui';

const ITENS = [
  { para: '/', rotulo: 'Hoje', icone: ICONES.hoje },
  { para: '/alunos', rotulo: 'Alunos', icone: ICONES.alunos },
  { para: '/biblioteca', rotulo: 'Biblioteca', icone: ICONES.biblioteca },
  { para: '/modelos', rotulo: 'Modelos', icone: ICONES.modelos },
  { para: '/perfil', rotulo: 'Perfil', icone: ICONES.perfil },
];

/** Moldura de todas as telas: topo com a marca e navegação no rodapé. */
export function Estrutura() {
  return (
    <Pagina titulo={NOMES_APPS.instrutor} nav={<NavInferior itens={ITENS} />}>
      <Outlet />
    </Pagina>
  );
}
