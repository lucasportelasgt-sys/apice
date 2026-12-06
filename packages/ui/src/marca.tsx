import { useId } from 'react';
import { coresMarca } from '@apice/core';

/** Logo Ápice: o "A" sem traço em degradê sobre o grafite, com o acento amarelo. */
export function LogoApice({ tamanho = 28, rotulo }: { tamanho?: number; rotulo?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 56 56"
      role={rotulo ? 'img' : undefined}
      aria-label={rotulo}
      aria-hidden={rotulo ? undefined : true}
      className="ap-logo"
    >
      <defs>
        <linearGradient id={'g' + id} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={coresMarca.vermelho} />
          <stop offset="1" stopColor={coresMarca.laranja} />
        </linearGradient>
      </defs>
      <rect width="56" height="56" rx="14" fill={coresMarca.grafite} />
      <path
        d="M14 42 L28 20 L42 42"
        fill="none"
        stroke={`url(#g${id})`}
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M32 14 L39 9" stroke={coresMarca.amarelo} strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
