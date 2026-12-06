/**
 * "Coloque o Ápice na tela inicial": passos para iPhone e Android e, quando o navegador
 * permite (Chrome no Android), o botão que instala direto. Some se o app já está instalado.
 */
import { useEffect, useState } from 'react';
import { Botao, Cartao } from '../componentes';

interface PedidoInstalacao extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let pedido: PedidoInstalacao | null = null;
const EVENTO = 'apice-instalar';

/** Chame ao abrir o app: guarda o convite de instalação do navegador para o botão usar. */
export function escutarInstalacao() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pedido = e as PedidoInstalacao;
    window.dispatchEvent(new Event(EVENTO));
  });
  window.addEventListener('appinstalled', () => {
    pedido = null;
    window.dispatchEvent(new Event(EVENTO));
  });
}

/** O app já está aberto como app instalado (tela inicial)? */
export function appInstalado(): boolean {
  if (typeof window === 'undefined') return false;
  const ios = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return (
    ios || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches)
  );
}

type Sistema = 'iphone' | 'android';

function sistemaDoAparelho(): Sistema {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  return /iPhone|iPad|iPod|Macintosh/.test(ua) && !/Android/.test(ua) ? 'iphone' : 'android';
}

const PASSOS: Record<Sistema, string[]> = {
  iphone: [
    'Abra este endereço no Safari (no iPhone, só o Safari instala).',
    'Toque no botão Compartilhar: o quadrado com uma seta para cima, embaixo da tela.',
    'Role a lista e toque em "Adicionar à Tela de Início".',
    'Toque em "Adicionar". O ícone do Ápice aparece junto dos seus apps.',
  ],
  android: [
    'Abra este endereço no Chrome.',
    'Toque nos três pontinhos (⋮), no canto de cima.',
    'Toque em "Instalar app" ou "Adicionar à tela inicial".',
    'Confirme. O ícone do Ápice aparece junto dos seus apps.',
  ],
};

export function CartaoInstalar({
  titulo = 'Coloque o Ápice na tela inicial',
}: {
  titulo?: string;
}) {
  const [instalado, setInstalado] = useState(appInstalado);
  const [, atualizar] = useState(0);
  const [sistema, setSistema] = useState<Sistema>(sistemaDoAparelho);

  useEffect(() => {
    const mudou = () => {
      setInstalado(appInstalado());
      atualizar((n) => n + 1);
    };
    window.addEventListener(EVENTO, mudou);
    return () => window.removeEventListener(EVENTO, mudou);
  }, []);

  if (instalado) return null;

  return (
    <Cartao titulo={titulo}>
      <p className="ap-pequeno">
        Assim o Ápice abre como um app: em tela cheia, mais rápido e com o ícone junto dos seus
        apps.
      </p>
      {pedido ? (
        <Botao
          onClick={async () => {
            const p = pedido;
            if (!p) return;
            await p.prompt();
            const r = await p.userChoice;
            if (r.outcome === 'accepted') {
              pedido = null;
              setInstalado(true);
            }
          }}
        >
          Instalar o app
        </Botao>
      ) : null}
      <div className="ap-seg" role="group" aria-label="Qual é o seu celular?">
        {(
          [
            ['iphone', 'iPhone'],
            ['android', 'Android'],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            className={`ap-seg__opcao${sistema === v ? ' ap-seg__opcao--marcada' : ''}`}
            aria-pressed={sistema === v}
            onClick={() => setSistema(v)}
          >
            {l}
          </button>
        ))}
      </div>
      <ol
        className="ap-al-passos"
        aria-label={`Passos no ${sistema === 'iphone' ? 'iPhone' : 'Android'}`}
      >
        {PASSOS[sistema].map((p, i) => (
          <li key={i}>
            <span>{p}</span>
          </li>
        ))}
      </ol>
    </Cartao>
  );
}
