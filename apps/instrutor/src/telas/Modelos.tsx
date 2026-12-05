import { useState } from 'react';
import {
  Botao,
  Cartao,
  Conteudo,
  JanelaConfirmar,
  mensagemDeErro,
  useAviso,
  useCarregar,
} from '@apice/ui';
import { excluirModelo, listarModelos, type ModeloSalvo } from '../dados';
import { resumoModelo } from '../componentes/JanelasModelo';

export function Modelos() {
  const avisar = useAviso();
  const carga = useCarregar(() => listarModelos(), []);
  const [excluindo, setExcluindo] = useState<ModeloSalvo | null>(null);

  async function excluir() {
    if (!excluindo) return;
    try {
      await excluirModelo(excluindo.id);
      carga.setDados((l) => (l ? l.filter((m) => m.id !== excluindo.id) : l));
      avisar('Modelo excluído.', 'sucesso');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setExcluindo(null);
  }

  return (
    <>
      <h1 className="ap-titulo">Modelos de ficha</h1>
      <Cartao>
        <p className="ap-pequeno">
          Um modelo guarda os treinos de força de uma ficha pronta. Para criar, abra a ficha e toque
          em <b>Salvar como modelo</b>. Para usar, abra a ficha de outro aluno e toque em{' '}
          <b>Usar modelo</b>: cada exercício é conferido com a anamnese dele, e o que não for seguro
          é trocado.
        </p>
      </Cartao>
      <Conteudo carga={carga}>
        {(lista) =>
          lista.length ? (
            <ul className="ap-lista" aria-label="Modelos salvos">
              {lista.map((m) => (
                <li key={m.id}>
                  <span>
                    <b>{m.nome}</b>
                    <span className="ap-pequeno ap-suave ap-bloco">{resumoModelo(m)}</span>
                  </span>
                  <Botao
                    variante="secundario"
                    className="ap-botao--curto"
                    onClick={() => setExcluindo(m)}
                  >
                    Excluir
                  </Botao>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ap-suave">Nenhum modelo ainda.</p>
          )
        }
      </Conteudo>
      <JanelaConfirmar
        aberta={!!excluindo}
        titulo="Excluir modelo?"
        textoConfirmar="Excluir"
        perigo
        aoConfirmar={excluir}
        aoFechar={() => setExcluindo(null)}
      >
        <p>
          O modelo &quot;{excluindo?.nome}&quot; será apagado. As fichas que já usaram ele não
          mudam.
        </p>
      </JanelaConfirmar>
    </>
  );
}
