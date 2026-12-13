import {
  listarFeedback,
  resolverFeedback,
  FALTA_FEEDBACK,
  formatarDataHora,
  type Feedback,
} from '@apice/core';
import {
  Botao,
  Cartao,
  Conteudo,
  Mensagem,
  mensagemDeErro,
  useAviso,
  useCarregar,
} from '@apice/ui';
import { listarAlunos } from '../dados';

/** Perfil: relatos do "Reportar problema" (dos alunos e os seus), com "Resolvido". */
export function CartaoProblemas() {
  const avisar = useAviso();
  const carga = useCarregar(async () => {
    const [lista, alunos] = await Promise.all([listarFeedback(), listarAlunos()]);
    const nomes = new Map(alunos.filter((a) => a.user_id).map((a) => [a.user_id, a.nome]));
    return { lista, nomes };
  }, []);

  async function marcar(f: Feedback, resolvido: boolean) {
    try {
      await resolverFeedback(f.id, resolvido);
      carga.setDados(
        (d) =>
          d && {
            ...d,
            lista:
              d.lista === 'falta'
                ? d.lista
                : d.lista.map((x) =>
                    x.id === f.id
                      ? { ...x, resolvido_em: resolvido ? new Date().toISOString() : null }
                      : x,
                  ),
          },
      );
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
  }

  return (
    <Cartao titulo="Problemas reportados">
      <Conteudo carga={carga}>
        {({ lista, nomes }) =>
          lista === 'falta' ? (
            <Mensagem>{FALTA_FEEDBACK}</Mensagem>
          ) : !lista.length ? (
            <p className="ap-pequeno ap-suave">Nenhum problema reportado.</p>
          ) : (
            <ul className="ap-lista-simples ap-lista-sem-marca" aria-label="Problemas reportados">
              {lista.map((f) => (
                <li key={f.id}>
                  <p className="ap-pequeno ap-suave">
                    {f.app === 'instrutor' ? 'Você' : (nomes.get(f.user_id) ?? 'Aluno')} ·{' '}
                    {formatarDataHora(f.criado_em)} · tela {f.tela ?? '?'}
                    {f.resolvido_em ? ' · resolvido' : ''}
                  </p>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{f.texto}</p>
                  <Botao variante="secundario" onClick={() => marcar(f, !f.resolvido_em)}>
                    {f.resolvido_em ? 'Reabrir' : 'Resolvido'}
                  </Botao>
                </li>
              ))}
            </ul>
          )
        }
      </Conteudo>
    </Cartao>
  );
}
