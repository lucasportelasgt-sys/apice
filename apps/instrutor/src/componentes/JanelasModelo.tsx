import { useState } from 'react';
import {
  aplicarModelo,
  formatarData,
  nomeSugeridoModelo,
  planoDoModelo,
  type ModeloAplicado,
} from '@apice/core';
import type { Contexto, Plano } from '@apice/motor';
import { Botao, Campo, Conteudo, Janela, mensagemDeErro, useAviso, useCarregar } from '@apice/ui';
import { listarModelos, salvarModelo, type ModeloSalvo } from '../dados';

/** Resumo de um modelo: letras dos treinos, aluno de origem e data. */
export const resumoModelo = (m: ModeloSalvo) =>
  [
    m.plano.sessoes.map((s) => s.letra).join(''),
    m.plano.origem ? 'de ' + m.plano.origem : '',
    formatarData(m.criado_em.slice(0, 10)),
  ]
    .filter(Boolean)
    .join(' · ');

export function JanelaSalvarModelo({ plano, aoFechar }: { plano: Plano; aoFechar: () => void }) {
  const avisar = useAviso();
  const [nome, setNome] = useState(() => nomeSugeridoModelo(plano));
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    setSalvando(true);
    try {
      const n = nome.trim() || 'Modelo';
      await salvarModelo(n.slice(0, 120), planoDoModelo(plano));
      avisar('Modelo salvo: ' + n, 'sucesso');
      aoFechar();
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
      setSalvando(false);
    }
  }

  return (
    <Janela
      aberta
      titulo="Salvar como modelo"
      aoFechar={aoFechar}
      rodape={
        <Botao onClick={salvar} disabled={salvando}>
          Salvar modelo
        </Botao>
      }
    >
      <p className="ap-pequeno">
        O modelo guarda os treinos ({plano.sessoes.map((s) => s.letra).join(', ')}) e a semana. Ao
        usar em outro aluno, o app confere cada exercício com a anamnese dele e troca o que não for
        seguro.
      </p>
      <Campo
        rotulo="Nome do modelo"
        maxLength={120}
        value={nome}
        onChange={(e) => setNome(e.target.value)}
      />
    </Janela>
  );
}

/** Escolhe um modelo, aplica na ficha (conferindo a segurança) e mostra as trocas feitas. */
export function JanelaUsarModelo({
  plano,
  ctx,
  aoAplicar,
  aoFechar,
}: {
  plano: Plano;
  ctx: Contexto;
  aoAplicar: (novo: Plano) => void;
  aoFechar: () => void;
}) {
  const carga = useCarregar(() => listarModelos(), []);
  const [feito, setFeito] = useState<(ModeloAplicado & { nome: string }) | null>(null);

  function usar(m: ModeloSalvo) {
    const r = aplicarModelo(plano, m, ctx);
    aoAplicar(r.plano);
    setFeito({ ...r, nome: m.nome });
  }

  return (
    <Janela
      aberta
      titulo={feito ? 'Modelo aplicado' : 'Usar modelo'}
      aoFechar={aoFechar}
      rodape={feito ? <Botao onClick={aoFechar}>Fechar</Botao> : undefined}
    >
      {feito ? (
        <>
          {feito.trocas.length ? (
            <>
              <p>
                Estes exercícios do modelo &quot;{feito.nome}&quot; não combinam com a anamnese de{' '}
                {plano.aluno} e foram trocados:
              </p>
              <ul className="ap-lista-simples" aria-label="Trocas feitas">
                {feito.trocas.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          ) : (
            <p>
              Todos os exercícios do modelo &quot;{feito.nome}&quot; são compatíveis com a anamnese
              de {plano.aluno}.
            </p>
          )}
          <p className="ap-suave ap-pequeno">
            O aquecimento, os alertas, a corrida e a progressão continuam os da ficha deste aluno. A
            ficha já foi salva.
          </p>
        </>
      ) : (
        <>
          <p className="ap-pequeno">
            Os treinos de força desta ficha serão substituídos pelos do modelo, conferidos com a
            anamnese de {plano.aluno}.
          </p>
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
                      <Botao className="ap-botao--curto" onClick={() => usar(m)}>
                        Usar
                      </Botao>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="ap-suave">
                  Nenhum modelo ainda. Abra uma ficha pronta e toque em &quot;Salvar como
                  modelo&quot;.
                </p>
              )
            }
          </Conteudo>
        </>
      )}
    </Janela>
  );
}
