import { useNavigate, useParams } from 'react-router';
import { NOMES_APPS, registroDoAluno } from '@apice/core';
import { treinoDoDia } from '@apice/motor';
import { Carregando, Mensagem, Pagina, TreinoEmAndamento } from '@apice/ui';
import { salvarTreino } from './fila';
import { useDadosAluno } from './useDadosAluno';

/** Treino em andamento (sem a barra do rodapé, para ter a tela toda). */
export function TelaTreino() {
  const { data = '', tipo: tipoUrl } = useParams();
  const tipo = tipoUrl === 'corrida' ? 'corrida' : 'forca';
  const { dados, erro, recarregar } = useDadosAluno();
  const ir = useNavigate();
  const sair = () => {
    recarregar();
    ir('/');
  };

  const ficha = dados?.ficha;
  const t = ficha ? treinoDoDia(ficha.plano, data) : null;
  const letra = tipo === 'forca' ? (t?.forca?.letra ?? null) : null;

  return (
    <Pagina titulo={NOMES_APPS.aluno}>
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      {!erro && !dados ? <Carregando /> : null}
      {dados && (!ficha || !t || (tipo === 'forca' ? !t.forca : !t.corrida)) ? (
        <Mensagem tipo="erro">Não há treino para este dia.</Mensagem>
      ) : null}
      {dados && ficha && t && (tipo === 'forca' ? t.forca : t.corrida) ? (
        <TreinoEmAndamento
          plano={ficha.plano}
          t={t}
          tipo={tipo}
          registros={dados.registros}
          videos={dados.videos}
          chave={`apice-treino:${ficha.id}:${data}:${tipo}:${letra ?? ''}`}
          aoSair={sair}
          aoSalvar={(r) => {
            // O mesmo treino do mesmo dia atualiza o registro que já existe (regra do banco).
            const existente = dados.registros.find(
              (x) =>
                x.ficha_id === ficha.id && x.data === data && x.tipo === tipo && x.letra === letra,
            );
            const id = existente?.id ?? crypto.randomUUID();
            const novo = {
              ...registroDoAluno({
                id,
                fichaId: ficha.id,
                alunoId: dados.alunoId,
                data,
                tipo,
                letra,
                ...r,
              }),
              criado_em: existente?.criado_em ?? new Date().toISOString(),
            };
            if (!existente) dados.registros.unshift({ ...novo, atualizado_em: novo.criado_em });
            return salvarTreino(novo);
          }}
        />
      ) : null}
    </Pagina>
  );
}
