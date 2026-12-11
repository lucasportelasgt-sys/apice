import { useState } from 'react';
import {
  formatarData,
  formatarDinheiro,
  hojeISO,
  lerNumero,
  situacaoPagamento,
  type Aluno,
  type Financeiro as Fin,
  type Pagamento,
  type TipoFinanceiro,
} from '@apice/core';
import { Botao, Campo, Grade, Janela, Selecao, mensagemDeErro, useAviso } from '@apice/ui';
import { AssinaturaDoAluno } from './MercadoPago';
import { excluirPagamento, registrarPagamento, salvarFinanceiro } from '../dados';

export const TIPOS_FIN: { valor: TipoFinanceiro; rotulo: string }[] = [
  { valor: 'pagante', rotulo: 'Aluno pagante' },
  { valor: 'familia', rotulo: 'Família' },
  { valor: 'proprio', rotulo: 'Eu mesmo' },
  { valor: 'cortesia', rotulo: 'Cortesia' },
];
const PLANOS = ['Mensal', 'Trimestral', 'Semestral', 'Por aula'];
const METODOS: { valor: Pagamento['metodo']; rotulo: string }[] = [
  { valor: 'pix', rotulo: 'Pix' },
  { valor: 'dinheiro', rotulo: 'Dinheiro' },
  { valor: 'cartao', rotulo: 'Cartão' },
  { valor: 'outro', rotulo: 'Outro' },
];

const CLASSE_CHIP: Record<string, string> = {
  pago: 'ap-chip--sucesso',
  em_dia: '',
  vence_logo: 'ap-chip--aviso',
  atrasado: 'ap-chip--perigo',
};

/** Etiqueta da situação do pagamento (em dia, vence logo, atrasado, pago). */
export function EtiquetaPagamento({
  aluno,
  pagamentos,
}: {
  aluno: Aluno;
  pagamentos: Pagamento[];
}) {
  const s = situacaoPagamento(aluno.financeiro, pagamentos, hojeISO());
  if (!s) return null;
  return <span className={`ap-chip ${CLASSE_CHIP[s.classe]}`}>{s.texto}</span>;
}

const mesTexto = (ref: string) => ref.split('-').reverse().join('/');

/** Financeiro manual: plano, valor, vencimento, situação, registrar pagamento e histórico. */
export function Financeiro({
  aluno,
  pagamentos,
  aoMudarAluno,
  aoMudarPagamentos,
}: {
  aluno: Aluno;
  pagamentos: Pagamento[];
  aoMudarAluno: (a: Aluno) => void;
  aoMudarPagamentos: (p: Pagamento[]) => void;
}) {
  const avisar = useAviso();
  const fin = aluno.financeiro ?? {};
  const configurado = !!fin.tipo;
  const situacao = situacaoPagamento(fin, pagamentos, hojeISO());
  const [editando, setEditando] = useState(false);
  const [pagando, setPagando] = useState(false);

  return (
    <>
      {!configurado ? (
        <p className="ap-suave">Não configurado.</p>
      ) : (
        <>
          <p>
            <b>{TIPOS_FIN.find((t) => t.valor === fin.tipo)?.rotulo ?? fin.tipo}</b>
            {fin.tipo === 'pagante'
              ? ` · ${fin.plano || 'Mensal'} · ${fin.valor != null ? formatarDinheiro(fin.valor) : 'R$ –'} · vence dia ${fin.dia_vencimento || 10}`
              : null}
          </p>
          {situacao ? (
            <p>
              <EtiquetaPagamento aluno={aluno} pagamentos={pagamentos} />
            </p>
          ) : null}
        </>
      )}
      {pagamentos.length ? (
        <ul className="ap-lista" aria-label="Pagamentos">
          {pagamentos.slice(0, 12).map((p) => (
            <li key={p.id}>
              <span>
                <b>{mesTexto(p.referencia)}</b> · {formatarDinheiro(p.valor)} · pago em{' '}
                {formatarData(p.pago_em)} ({METODOS.find((m) => m.valor === p.metodo)?.rotulo})
              </span>
              {p.mp_id ? (
                <span className="ap-chip">Mercado Pago</span>
              ) : (
                <button
                  type="button"
                  className="ap-botao ap-botao--secundario ap-botao--curto"
                  aria-label={`Apagar pagamento de ${mesTexto(p.referencia)}`}
                  onClick={async () => {
                    try {
                      await excluirPagamento(p.id);
                      aoMudarPagamentos(pagamentos.filter((x) => x.id !== p.id));
                      avisar('Pagamento apagado.');
                    } catch (e) {
                      avisar(mensagemDeErro(e), 'erro');
                    }
                  }}
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      <AssinaturaDoAluno alunoId={aluno.id} />
      <div className="ap-linha-botoes">
        {fin.tipo === 'pagante' ? (
          <Botao
            variante={situacao?.classe === 'pago' ? 'secundario' : 'principal'}
            onClick={() => setPagando(true)}
          >
            Registrar pagamento
          </Botao>
        ) : null}
        <Botao variante="secundario" onClick={() => setEditando(true)}>
          {configurado ? 'Editar financeiro' : 'Configurar financeiro'}
        </Botao>
      </div>

      {editando ? (
        <EditarFinanceiro
          fin={fin}
          aoFechar={() => setEditando(false)}
          aoSalvar={async (novo) => {
            try {
              aoMudarAluno(await salvarFinanceiro(aluno.id, novo));
              avisar('Financeiro salvo.', 'sucesso');
              setEditando(false);
            } catch (e) {
              avisar(mensagemDeErro(e), 'erro');
            }
          }}
        />
      ) : null}
      {pagando ? (
        <NovoPagamento
          valorPadrao={fin.valor ?? null}
          aoFechar={() => setPagando(false)}
          aoSalvar={async (p) => {
            try {
              // Um pagamento por mês: registrar de novo o mesmo mês substitui.
              const repetidos = pagamentos.filter((x) => x.referencia === p.referencia);
              if (repetidos.some((x) => x.mp_id))
                throw new Error('Este mês já foi pago pelo Mercado Pago.');
              for (const r of repetidos) await excluirPagamento(r.id);
              const novo = await registrarPagamento({ ...p, aluno_id: aluno.id });
              aoMudarPagamentos(
                [novo, ...pagamentos.filter((x) => x.referencia !== p.referencia)].sort((a, b) =>
                  b.referencia.localeCompare(a.referencia),
                ),
              );
              avisar(`Pagamento de ${mesTexto(p.referencia)} registrado.`, 'sucesso');
              setPagando(false);
            } catch (e) {
              avisar(mensagemDeErro(e), 'erro');
            }
          }}
        />
      ) : null}
    </>
  );
}

function EditarFinanceiro({
  fin,
  aoFechar,
  aoSalvar,
}: {
  fin: Fin;
  aoFechar: () => void;
  aoSalvar: (f: Fin) => void;
}) {
  const [tipo, setTipo] = useState<TipoFinanceiro>(fin.tipo ?? 'pagante');
  const [plano, setPlano] = useState(fin.plano ?? 'Mensal');
  const [valor, setValor] = useState(fin.valor != null ? String(fin.valor).replace('.', ',') : '');
  const [venc, setVenc] = useState(String(fin.dia_vencimento ?? 10));
  return (
    <Janela aberta titulo="Financeiro" aoFechar={aoFechar}>
      <form
        className="ap-form"
        onSubmit={(e) => {
          e.preventDefault();
          aoSalvar({
            tipo,
            plano,
            valor: lerNumero(valor),
            dia_vencimento: Math.min(31, Math.max(1, Number(venc) || 10)),
          });
        }}
      >
        <Selecao
          rotulo="Tipo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoFinanceiro)}
          opcoes={TIPOS_FIN}
        />
        {tipo === 'pagante' ? (
          <>
            <Grade>
              <Selecao
                rotulo="Plano"
                value={plano}
                onChange={(e) => setPlano(e.target.value)}
                opcoes={PLANOS.map((p) => ({ valor: p, rotulo: p }))}
              />
              <Campo
                rotulo="Valor (R$)"
                inputMode="decimal"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              />
            </Grade>
            <Campo
              rotulo="Dia do vencimento"
              type="number"
              min={1}
              max={31}
              value={venc}
              onChange={(e) => setVenc(e.target.value)}
            />
          </>
        ) : null}
        <Botao type="submit">Salvar</Botao>
      </form>
    </Janela>
  );
}

function NovoPagamento({
  valorPadrao,
  aoFechar,
  aoSalvar,
}: {
  valorPadrao: number | null;
  aoFechar: () => void;
  aoSalvar: (p: Pick<Pagamento, 'referencia' | 'valor' | 'pago_em' | 'metodo'>) => void;
}) {
  const hoje = hojeISO();
  const [referencia, setReferencia] = useState(hoje.slice(0, 7));
  const [valor, setValor] = useState(
    valorPadrao != null ? String(valorPadrao).replace('.', ',') : '',
  );
  const [pagoEm, setPagoEm] = useState(hoje);
  const [metodo, setMetodo] = useState<Pagamento['metodo']>('pix');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Janela aberta titulo="Registrar pagamento" aoFechar={aoFechar}>
      <form
        className="ap-form"
        onSubmit={(e) => {
          e.preventDefault();
          const v = lerNumero(valor);
          if (v == null || v < 0) {
            setErro('Informe o valor recebido.');
            return;
          }
          if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(referencia)) {
            setErro('Escolha o mês de referência.');
            return;
          }
          aoSalvar({ referencia, valor: v, pago_em: pagoEm, metodo });
        }}
      >
        <Campo
          rotulo="Mês de referência"
          type="month"
          value={referencia}
          onChange={(e) => setReferencia(e.target.value)}
        />
        <Campo
          rotulo="Valor recebido (R$)"
          inputMode="decimal"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          erro={erro}
        />
        <Grade>
          <Campo
            rotulo="Pago em"
            type="date"
            value={pagoEm}
            onChange={(e) => setPagoEm(e.target.value)}
          />
          <Selecao
            rotulo="Forma"
            value={metodo}
            onChange={(e) => setMetodo(e.target.value as Pagamento['metodo'])}
            opcoes={METODOS}
          />
        </Grade>
        <Botao type="submit">Registrar</Botao>
      </form>
    </Janela>
  );
}
