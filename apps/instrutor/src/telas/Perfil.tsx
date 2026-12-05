import { sair } from '@apice/core';
import { Botao, Cartao, Conteudo, useCarregar } from '@apice/ui';
import { meuPerfilInstrutor } from '../dados';

export function Perfil() {
  const perfil = useCarregar(() => meuPerfilInstrutor(), []);
  return (
    <>
      <h1 className="ap-titulo">Perfil</h1>
      <Conteudo carga={perfil}>
        {(p) => (
          <Cartao titulo={p.nome}>
            <p className="ap-suave">Os dados da marca e o logo entram na etapa 1.13.</p>
          </Cartao>
        )}
      </Conteudo>
      <Botao variante="secundario" onClick={() => sair()}>
        Sair
      </Botao>
      <p className="ap-suave ap-pequeno">Versão do app: {__VERSAO_APP__}</p>
    </>
  );
}
