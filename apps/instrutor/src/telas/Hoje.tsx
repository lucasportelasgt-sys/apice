import { formatarDataLonga, hojeISO } from '@apice/core';
import { Cartao, Conteudo, useCarregar } from '@apice/ui';
import { meuPerfilInstrutor } from '../dados';

export function Hoje() {
  const perfil = useCarregar(() => meuPerfilInstrutor(), []);
  return (
    <Conteudo carga={perfil}>
      {(p) => (
        <>
          <h1 className="ap-titulo">Olá, {p.nome.split(' ')[0]}</h1>
          <p className="ap-suave">{formatarDataLonga(hojeISO())}</p>
          <Cartao titulo="Treinos de hoje">
            <p className="ap-suave">Em construção (etapa 1.8).</p>
          </Cartao>
        </>
      )}
    </Conteudo>
  );
}
