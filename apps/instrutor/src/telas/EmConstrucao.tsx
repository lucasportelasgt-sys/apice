import { Cartao } from '@apice/ui';

/** Tela provisória enquanto a etapa não chega. */
export function EmConstrucao({ titulo, etapa }: { titulo: string; etapa: string }) {
  return (
    <>
      <h1 className="ap-titulo">{titulo}</h1>
      <Cartao>
        <p className="ap-suave">Em construção (etapa {etapa}).</p>
      </Cartao>
    </>
  );
}
