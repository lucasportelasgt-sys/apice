/**
 * Tema claro, escuro ou "seguir o celular", guardado no aparelho.
 * O tema.css já troca as cores pelo atributo `data-tema` no <html>.
 */
import { useEffect, useId, useState } from 'react';

export type EscolhaTema = 'sistema' | 'claro' | 'escuro';

const CHAVE = 'apice-tema';
const EVENTO = 'apice-tema';
const COR_BARRA = { claro: '#F6F5F2', escuro: '#141418' } as const;

export function lerTema(): EscolhaTema {
  try {
    const v = localStorage.getItem(CHAVE);
    return v === 'claro' || v === 'escuro' ? v : 'sistema';
  } catch {
    return 'sistema';
  }
}

function celularEscuro(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

/** O tema que aparece de fato (resolve o "seguir o celular"). */
export function temaEfetivo(escolha: EscolhaTema = lerTema()): 'claro' | 'escuro' {
  if (escolha === 'sistema') return celularEscuro() ? 'escuro' : 'claro';
  return escolha;
}

/** Aplica no <html> e na cor da barra do celular. Chame ao abrir o app. */
export function aplicarTema(escolha: EscolhaTema = lerTema()) {
  const raiz = document.documentElement;
  if (escolha === 'sistema') delete raiz.dataset.tema;
  else raiz.dataset.tema = escolha;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', COR_BARRA[temaEfetivo(escolha)]);
}

export function escolherTema(escolha: EscolhaTema) {
  try {
    if (escolha === 'sistema') localStorage.removeItem(CHAVE);
    else localStorage.setItem(CHAVE, escolha);
  } catch {
    /* sem armazenamento: vale só nesta visita */
  }
  aplicarTema(escolha);
  window.dispatchEvent(new Event(EVENTO));
}

/** Acompanha a escolha (e o celular, quando é "seguir o celular"). */
export function useTema() {
  const [escolha, setEscolha] = useState(lerTema);
  const [, forcar] = useState(0);
  useEffect(() => {
    const mudou = () => setEscolha(lerTema());
    window.addEventListener(EVENTO, mudou);
    const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
    const celular = () => {
      aplicarTema();
      forcar((n) => n + 1);
    };
    mq?.addEventListener('change', celular);
    return () => {
      window.removeEventListener(EVENTO, mudou);
      mq?.removeEventListener('change', celular);
    };
  }, []);
  return { escolha, efetivo: temaEfetivo(escolha) };
}

const OPCOES: [EscolhaTema, string][] = [
  ['sistema', 'Seguir o celular'],
  ['claro', 'Claro'],
  ['escuro', 'Escuro'],
];

/** Três opções lado a lado, para o Perfil. */
export function SeletorTema() {
  const id = useId();
  const { escolha } = useTema();
  return (
    <div className="ap-campo">
      <span className="ap-rotulo" id={id}>
        Tema
      </span>
      <div className="ap-seg" role="radiogroup" aria-labelledby={id}>
        {OPCOES.map(([v, l]) => (
          <label
            key={v}
            className={`ap-seg__opcao${escolha === v ? ' ap-seg__opcao--marcada' : ''}`}
          >
            <input
              type="radio"
              name={id}
              value={v}
              checked={escolha === v}
              onChange={() => escolherTema(v)}
            />
            <span>{l}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

const SOL = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const LUA = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  </svg>
);

/** Botão de sol/lua do cabeçalho: troca entre claro e escuro. */
export function BotaoTema() {
  const { efetivo } = useTema();
  const proximo = efetivo === 'escuro' ? 'claro' : 'escuro';
  return (
    <button
      type="button"
      className="ap-botao-icone"
      aria-label={proximo === 'claro' ? 'Usar tema claro' : 'Usar tema escuro'}
      onClick={() => escolherTema(proximo)}
    >
      {efetivo === 'escuro' ? SOL : LUA}
    </button>
  );
}
