import { useState } from 'react';
import type { Aluno } from '@apice/core';
import { Botao, Campo, Janela, useAviso, mensagemDeErro } from '@apice/ui';
import { atualizarAluno } from '../dados';
import { linkWhats, numeroWhats, primeiroNome } from '../util';

/**
 * Link da página do aluno feita no app atual (guardado em alunos.extras.pagina_aluno).
 * Quando o aluno tiver conta no Ápice Aluno (convite, etapa 1.14), este link deixa de ser preciso.
 */
export function PaginaDoAluno({ aluno, aoMudar }: { aluno: Aluno; aoMudar: (a: Aluno) => void }) {
  const avisar = useAviso();
  const link = (aluno.extras?.pagina_aluno as string | undefined) ?? '';
  const [editando, setEditando] = useState(false);
  const [url, setUrl] = useState(link);

  async function gravar(novo: string) {
    const extras = { ...aluno.extras };
    if (novo) extras.pagina_aluno = novo;
    else delete extras.pagina_aluno;
    try {
      aoMudar(await atualizarAluno(aluno.id, { extras }));
      avisar(novo ? 'Link salvo.' : 'Link removido.', 'sucesso');
      setEditando(false);
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
  }

  const msg = `Olá, ${primeiroNome(aluno.nome)}! Este é o seu treino: ${link}\n\nNele você vê o treino de cada dia, marca o que fez, anota carga e esforço e me manda o resumo pelo WhatsApp com um toque. Abra sempre por este link.`;

  return (
    <>
      {link ? (
        <>
          <p className="ap-quebra">
            <a href={link} target="_blank" rel="noopener noreferrer">
              {link}
            </a>
          </p>
          <div className="ap-linha-botoes">
            {numeroWhats(aluno.telefone) ? (
              <a
                className="ap-botao ap-botao--principal"
                href={linkWhats(aluno.telefone, msg)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Enviar pelo WhatsApp
              </a>
            ) : null}
            <Botao
              variante="secundario"
              onClick={() =>
                navigator.clipboard?.writeText(link).then(() => avisar('Link copiado.'))
              }
            >
              Copiar link
            </Botao>
            <Botao variante="secundario" onClick={() => setEditando(true)}>
              Trocar link
            </Botao>
          </div>
        </>
      ) : (
        <>
          <p className="ap-suave">
            Página do app atual com o treino deste aluno. Cole o link aqui, se ele já tiver uma.
          </p>
          <Botao variante="secundario" onClick={() => setEditando(true)}>
            Colar link da página
          </Botao>
        </>
      )}
      <Janela aberta={editando} titulo="Página do aluno" aoFechar={() => setEditando(false)}>
        <form
          className="ap-form"
          onSubmit={(e) => {
            e.preventDefault();
            const u = url.trim();
            if (u && !/^https:\/\/\S+$/i.test(u)) {
              avisar('Use o link completo, começando com https://', 'erro');
              return;
            }
            gravar(u);
          }}
        >
          <Campo rotulo="Link" type="url" value={url} onChange={(e) => setUrl(e.target.value)} />
          <Botao type="submit">Salvar</Botao>
          {link ? (
            <Botao variante="perigo" onClick={() => gravar('')}>
              Remover link
            </Botao>
          ) : null}
        </form>
      </Janela>
    </>
  );
}
