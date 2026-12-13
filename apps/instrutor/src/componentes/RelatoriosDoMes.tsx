import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { nomeDoMes, type Aluno } from '@apice/core';
import { Botao, Cartao } from '@apice/ui';
import { mesSugerido } from './RelatorioDoAluno';

/** Dias do mês em que o cartão aparece na aba Hoje. */
export const DIAS_DO_AVISO = 7;

const chave = (mes: string) => 'apice-relatorios-enviados:' + mes;

function lerEnviados(mes: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(chave(mes)) ?? '[]') as string[];
  } catch {
    return [];
  }
}

/**
 * Aba Hoje, do dia 1º ao 7: "Relatórios de novembro prontos", com um atalho para o relatório de
 * cada aluno ativo com ficha. "Já enviei" fica guardado neste aparelho.
 */
export function RelatoriosDoMes({ hoje, alunos }: { hoje: string; alunos: Aluno[] }) {
  const mes = mesSugerido(hoje);
  const [enviados, setEnviados] = useState(() => lerEnviados(mes));
  if (Number(hoje.slice(8, 10)) > DIAS_DO_AVISO || !alunos.length) return null;
  const faltam = alunos.filter((a) => !enviados.includes(a.id));
  if (!faltam.length) return null;

  function marcar(id: string) {
    const novos = [...enviados, id];
    setEnviados(novos);
    try {
      localStorage.setItem(chave(mes), JSON.stringify(novos));
    } catch {
      /* navegação privada: só some da tela */
    }
  }

  const [nomeMes] = nomeDoMes(mes).split(' de ');
  return (
    <Cartao titulo={`Relatórios de ${nomeMes} prontos`}>
      <p className="ap-pequeno ap-suave">
        Mande o resumo do mês para cada aluno: abra, confira e toque em Enviar pelo WhatsApp.
      </p>
      <ul className="ap-lista-simples ap-lista-sem-marca" aria-label="Relatórios do mês">
        {faltam.map((a) => (
          <li key={a.id} className="ap-linha-botoes">
            <Link
              className="ap-botao ap-botao--secundario"
              to={`/alunos/${a.id}`}
              state={{ relatorio: mes }}
            >
              {a.nome.split(' ').slice(0, 2).join(' ')}
            </Link>
            <Botao variante="secundario" onClick={() => marcar(a.id)}>
              Já enviei
            </Botao>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}

/** Dentro do cartão do relatório: rola até ele quando o atalho da aba Hoje abriu a página. */
export function RolarSePedido() {
  const ref = useRef<HTMLSpanElement>(null);
  const local = useLocation();
  const pedido = (local.state as { relatorio?: string } | null)?.relatorio;
  useEffect(() => {
    if (pedido) ref.current?.parentElement?.scrollIntoView({ block: 'start' });
  }, [pedido]);
  return <span ref={ref} hidden />;
}
