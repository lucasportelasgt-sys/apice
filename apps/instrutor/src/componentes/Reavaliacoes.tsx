import { Link } from 'react-router';
import { fimDoCiclo, formatarData, somarDias, type Aluno, type Ficha } from '@apice/core';
import { proximaFase } from '@apice/motor';
import { Cartao } from '@apice/ui';

/** Quantos dias antes do fim do ciclo o aluno entra na lista. */
export const DIAS_ANTES_DA_REAVALIACAO = 7;

function quando(fim: string, hoje: string): string {
  if (fim < hoje) return `terminou em ${formatarData(fim)}`;
  if (fim === hoje) return 'termina hoje';
  const dias = Math.round((Date.parse(fim) - Date.parse(hoje)) / 86400000);
  return `termina em ${formatarData(fim)} (${dias === 1 ? 'amanhã' : `em ${dias} dias`})`;
}

/**
 * Aba Hoje: alunos ativos cuja ficha termina nos próximos 7 dias ou já terminou, com a próxima
 * fase do macrociclo (quando a ficha é por fases) e o atalho para a anamnese.
 */
export function Reavaliacoes({
  hoje,
  alunos,
  fichas,
}: {
  hoje: string;
  alunos: Aluno[];
  fichas: Ficha[];
}) {
  const limite = somarDias(hoje, DIAS_ANTES_DA_REAVALIACAO);
  const lista = alunos
    .filter((a) => a.status === 'ativo')
    .flatMap((a) => {
      const f = fichas.find((x) => x.aluno_id === a.id);
      if (!f?.plano?.inicio) return [];
      const fim = fimDoCiclo(f.plano);
      if (fim > limite) return [];
      const prox = proximaFase(f.plano, f.anamnese as { objetivo?: string } | null);
      return [{ a, fim, prox }];
    })
    .sort((x, y) => x.fim.localeCompare(y.fim));
  if (!lista.length) return null;
  return (
    <Cartao titulo="Reavaliações chegando">
      <p className="ap-pequeno ap-suave">
        Marque a reavaliação, atualize a anamnese e gere a ficha nova. Ela continua o macrociclo
        sozinha.
      </p>
      <ul className="ap-lista-simples ap-lista-sem-marca" aria-label="Reavaliações chegando">
        {lista.map(({ a, fim, prox }) => (
          <li key={a.id}>
            <b>{a.nome}</b>
            <span className="ap-pequeno ap-bloco">
              Ficha {quando(fim, hoje)}.{prox ? ` Próxima fase: ${prox.nome}.` : ''}
            </span>
            <Link className="ap-botao ap-botao--secundario" to={`/alunos/${a.id}/anamnese`}>
              Reavaliar {a.nome.split(' ')[0]}
            </Link>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}
