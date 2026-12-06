import { useState, type FormEvent } from 'react';
import { formatarData, type Comentario } from '@apice/core';
import { AreaTexto, Botao, mensagemDeErro, useAviso } from '@apice/ui';
import { LIMITE_COMENTARIO, comentar, excluirComentario } from '../dados/painel';

/** Comentários do instrutor num treino registrado, com "lido" ou "não lido" pelo aluno. */
export function ComentariosDoRegistro({
  registroId,
  comentarios,
  aoMudar,
}: {
  registroId: string;
  comentarios: Comentario[];
  aoMudar: (lista: Comentario[]) => void;
}) {
  const avisar = useAviso();
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const naoLidos = comentarios.filter((c) => !c.lido_em).length;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    try {
      const novo = await comentar(registroId, texto);
      aoMudar([...comentarios, novo]);
      setTexto('');
      avisar('Comentário enviado.', 'sucesso');
    } catch (err) {
      avisar(mensagemDeErro(err), 'erro');
    }
    setEnviando(false);
  }

  async function apagar(id: string) {
    try {
      await excluirComentario(id);
      aoMudar(comentarios.filter((c) => c.id !== id));
    } catch (err) {
      avisar(mensagemDeErro(err), 'erro');
    }
  }

  return (
    <details className="ap-detalhes">
      <summary>
        {comentarios.length
          ? `Comentários (${comentarios.length}${naoLidos ? `, ${naoLidos} não lido${naoLidos > 1 ? 's' : ''}` : ''})`
          : 'Comentar'}
      </summary>
      {comentarios.length ? (
        <ul className="ap-lista-simples ap-pequeno" aria-label="Comentários do treino">
          {comentarios.map((c) => (
            <li key={c.id} className="ap-comentario">
              <span>
                {c.texto}{' '}
                <span className={`ap-chip${c.lido_em ? ' ap-chip--sucesso' : ''}`}>
                  {c.lido_em ? `lido em ${formatarData(c.lido_em)}` : 'não lido'}
                </span>
              </span>
              <Botao
                variante="secundario"
                className="ap-botao--curto"
                aria-label={`Apagar o comentário "${c.texto.slice(0, 30)}"`}
                onClick={() => apagar(c.id)}
              >
                Apagar
              </Botao>
            </li>
          ))}
        </ul>
      ) : null}
      <form className="ap-form" onSubmit={enviar}>
        <AreaTexto
          rotulo="Comentário para o aluno"
          value={texto}
          maxLength={LIMITE_COMENTARIO}
          placeholder="Ex.: Boa! Na próxima, suba 2 kg no agachamento."
          onChange={(e) => setTexto(e.target.value)}
        />
        <Botao type="submit" className="ap-botao--curto" disabled={enviando || !texto.trim()}>
          {enviando ? 'Enviando…' : 'Comentar'}
        </Botao>
      </form>
    </details>
  );
}
