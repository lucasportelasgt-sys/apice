/**
 * Barra de navegação fixa no rodapé (alcance do polegar no celular).
 * Os ícones vêm do app atual (referencia/app-atual/app.js, ICON).
 */
import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

const svg = (filhos: ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {filhos}
  </svg>
);

export const ICONES = {
  hoje: svg(
    <>
      <rect x="3" y="4.5" width="18" height="16" rx="2" />
      <path d="M8 2.5v4M16 2.5v4M3 9.5h18" />
      <path d="m9 15 2 2 4-4" />
    </>,
  ),
  alunos: svg(
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" />
      <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.8c1.6.8 2.6 2.5 3 5.2" />
    </>,
  ),
  biblioteca: svg(
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
      <path d="M9 7h7M9 11h5" />
    </>,
  ),
  modelos: svg(
    <>
      <path d="M2 12h3M19 12h3M5 8v8M19 8v8M8 6v12M16 6v12M8 12h8" />
    </>,
  ),
  perfil: svg(
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
    </>,
  ),
  anamnese: svg(
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4h6v3H9zM8.5 12h7M8.5 16h5" />
    </>,
  ),
  pdf: svg(
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </>,
  ),
  zap: svg(<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" />),
  treino: svg(
    <>
      <path d="M6.5 6.5v11M17.5 6.5v11M6.5 12h11" />
      <path d="M3.5 9v6M20.5 9v6" />
    </>,
  ),
  timer: svg(
    <>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 9.5v4l2.5 2M9.5 2.5h5M19 6.5l1.5-1.5" />
    </>,
  ),
  evolucao: svg(
    <>
      <path d="M3 3v18h18" />
      <path d="m7 15 4-4 3 3 5-6" />
    </>,
  ),
};

export interface ItemNav {
  para: string;
  rotulo: string;
  icone: ReactNode;
  /** Número pequeno sobre o ícone (ex.: alertas abertos). */
  contador?: number;
}

export function NavInferior({ itens }: { itens: ItemNav[] }) {
  return (
    <nav className="ap-nav" aria-label="Navegação principal">
      {itens.map((i) => (
        <NavLink
          key={i.para}
          to={i.para}
          end={i.para === '/'}
          className={({ isActive }) => `ap-nav__item${isActive ? ' ap-nav__item--ativo' : ''}`}
        >
          <span className="ap-nav__icone">
            {i.icone}
            {i.contador ? <span className="ap-nav__contador">{i.contador}</span> : null}
          </span>
          <span>{i.rotulo}</span>
        </NavLink>
      ))}
    </nav>
  );
}

/** Botões no topo para trocar de parte da tela (abas em forma de pílula, roláveis para o lado). */
export function Abas<T extends string>({
  rotulo,
  abas,
  atual,
  aoMudar,
}: {
  rotulo: string;
  abas: [T, string][];
  atual: T;
  aoMudar: (aba: T) => void;
}) {
  return (
    <div className="ap-abas" role="tablist" aria-label={rotulo}>
      {abas.map(([v, l]) => (
        <button
          key={v}
          type="button"
          role="tab"
          aria-selected={atual === v}
          className={`ap-abas__item${atual === v ? ' ap-abas__item--ativa' : ''}`}
          onClick={() => aoMudar(v)}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
