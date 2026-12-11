import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  MODALIDADES,
  chamarPagamento,
  formatarData,
  formatarDinheiro,
  hojeISO,
  situacaoPagamento,
  type Pagamento,
} from '@apice/core';
import {
  Botao,
  Campo,
  Carregando,
  Cartao,
  Mensagem,
  Selecao,
  mensagemDeErro,
  useSessao,
} from '@apice/ui';
import { Estrutura } from './Estrutura';
import { dadosPagamento, isento, type DadosPagamento } from './pagamento';

const mesTexto = (ref: string) => ref.split('-').reverse().join('/');
const METODO: Record<Pagamento['metodo'], string> = {
  pix: 'Pix',
  dinheiro: 'dinheiro',
  cartao: 'cartão',
  outro: 'outro',
};

interface PixGerado {
  codigo: string;
  link: string | null;
  valor: number;
  referencia: string;
}

/** Pagar o professor: Pix do mês ou assinatura no cartão, e cancelar a assinatura. */
export function TelaPagamento() {
  const { sessao } = useSessao();
  const uid = sessao?.user.id;
  const [dados, setDados] = useState<DadosPagamento | null | undefined>();
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [pix, setPix] = useState<PixGerado | null>(null);

  const carregar = useCallback(async () => {
    if (!uid) return null;
    const d = await dadosPagamento(uid);
    setDados(d);
    return d;
  }, [uid]);

  /** Pergunta ao Mercado Pago se caiu algum pagamento e mostra o que mudou. */
  const conferir = useCallback(async () => {
    await chamarPagamento('conferir');
    return carregar();
  }, [carregar]);

  useEffect(() => {
    if (!uid) return;
    let vivo = true;
    dadosPagamento(uid)
      .then((d) => {
        if (!vivo) return;
        setDados(d);
        if (d && (d.assinatura || d.pixAberto))
          chamarPagamento('conferir')
            .then(() => dadosPagamento(uid))
            .then((novo) => {
              if (vivo) setDados(novo);
            })
            .catch(() => {});
      })
      .catch((e) => {
        if (vivo) setErro(mensagemDeErro(e));
      });
    return () => {
      vivo = false;
    };
  }, [uid]);

  // Voltou do app do banco: confere sozinho.
  useEffect(() => {
    if (!pix) return;
    const ver = () => {
      if (document.visibilityState === 'visible') conferir().catch(() => {});
    };
    document.addEventListener('visibilitychange', ver);
    return () => document.removeEventListener('visibilitychange', ver);
  }, [pix, conferir]);

  async function fazer(f: () => Promise<void>) {
    setOcupado(true);
    setErro(null);
    setAviso(null);
    try {
      await f();
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
    setOcupado(false);
  }

  if (dados === undefined)
    return (
      <Estrutura>
        <h1 className="ap-titulo">Pagamento</h1>
        {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : <Carregando />}
      </Estrutura>
    );

  const pixPago = !!pix && !!dados?.pagamentos.some((p) => p.referencia === pix.referencia);
  const assinado = dados?.assinatura && dados.assinatura.status !== 'pendente';

  return (
    <Estrutura>
      <h1 className="ap-titulo">Pagamento</h1>
      {erro ? <Mensagem tipo="erro">{erro}</Mensagem> : null}
      {aviso ? <Mensagem tipo="sucesso">{aviso}</Mensagem> : null}
      {!dados ? (
        <Mensagem>
          O seu professor ainda não recebe pagamentos pelo app. Combine o pagamento com ele.
        </Mensagem>
      ) : isento(dados) ? (
        <Mensagem>Você não precisa pagar por aqui.</Mensagem>
      ) : (
        <>
          <Situacao dados={dados} />
          {pix && pixPago ? (
            <Mensagem tipo="sucesso">Pix recebido. Obrigado!</Mensagem>
          ) : pix ? (
            <CartaoPix
              pix={pix}
              ocupado={ocupado}
              aoConferir={() =>
                fazer(async () => {
                  const d = await conferir();
                  if (!d?.pagamentos.some((p) => p.referencia === pix.referencia))
                    setErro('O Pix ainda não caiu. Espere um minuto e toque de novo.');
                })
              }
              aoVoltar={() => setPix(null)}
            />
          ) : assinado ? (
            <CartaoAssinatura
              dados={dados}
              ocupado={ocupado}
              aoCancelar={() =>
                fazer(async () => {
                  await chamarPagamento('cancelar');
                  await carregar();
                  setAviso('Assinatura cancelada. O seu cartão não será mais cobrado.');
                })
              }
            />
          ) : (
            <Pagar
              dados={dados}
              ocupado={ocupado}
              aoPix={(modalidade) =>
                fazer(async () => setPix(await chamarPagamento<PixGerado>('pix', { modalidade })))
              }
              aoAssinar={(modalidade, email) =>
                fazer(async () => {
                  const { link } = await chamarPagamento<{ link: string }>('assinar', {
                    modalidade,
                    email,
                  });
                  window.location.assign(link);
                })
              }
            />
          )}
          {dados.pagamentos.length ? (
            <Cartao titulo="Pagamentos feitos">
              <ul className="ap-lista" aria-label="Pagamentos feitos">
                {dados.pagamentos.slice(0, 12).map((p) => (
                  <li key={p.id}>
                    <span>
                      <b>{mesTexto(p.referencia)}</b> · {formatarDinheiro(Number(p.valor))} ·{' '}
                      {METODO[p.metodo]} em {formatarData(p.pago_em)}
                    </span>
                  </li>
                ))}
              </ul>
            </Cartao>
          ) : null}
        </>
      )}
    </Estrutura>
  );
}

const CHIP = {
  pago: 'ap-chip--sucesso',
  em_dia: '',
  vence_logo: 'ap-chip--aviso',
  atrasado: 'ap-chip--perigo',
};

function Situacao({ dados }: { dados: DadosPagamento }) {
  const s = situacaoPagamento(dados.aluno.financeiro, dados.pagamentos, hojeISO());
  return s ? (
    <p>
      <span className={`ap-chip ${CHIP[s.classe]}`}>{s.texto}</span>
    </p>
  ) : null;
}

function Pagar({
  dados,
  ocupado,
  aoPix,
  aoAssinar,
}: {
  dados: DadosPagamento;
  ocupado: boolean;
  aoPix: (modalidade: string) => void;
  aoAssinar: (modalidade: string, email: string) => void;
}) {
  const { sessao } = useSessao();
  const fin = dados.aluno.financeiro ?? {};
  const fixo = fin.tipo === 'pagante' && Number(fin.valor) >= 1 ? Number(fin.valor) : null;
  const opcoes = MODALIDADES.flatMap((m) => {
    const p = dados.precos.find((x) => x.modalidade === m.valor);
    return p
      ? [{ valor: m.valor, rotulo: `${m.rotulo}: ${formatarDinheiro(Number(p.valor))}/mês` }]
      : [];
  });
  const [modalidade, setModalidade] = useState<string>(opcoes[0]?.valor ?? '');
  const [email, setEmail] = useState(sessao?.user.email ?? '');

  if (fixo != null && fin.plano && fin.plano !== 'Mensal')
    return <Mensagem>O seu plano não é mensal. Combine o pagamento com o seu professor.</Mensagem>;
  if (fixo == null && !opcoes.length)
    return <Mensagem>O seu professor ainda não cadastrou os preços. Fale com ele.</Mensagem>;

  return (
    <>
      <Cartao titulo="Seu plano">
        {fixo != null ? (
          <p>
            <b>{formatarDinheiro(fixo)}</b> por mês
          </p>
        ) : (
          <Selecao
            rotulo="Escolha o plano"
            value={modalidade}
            opcoes={opcoes}
            onChange={(e) => setModalidade(e.target.value)}
          />
        )}
      </Cartao>
      <Cartao titulo="Pagar com Pix">
        <p className="ap-pequeno ap-suave">Paga um mês. No mês que vem, é só gerar outro.</p>
        <Botao disabled={ocupado} onClick={() => aoPix(modalidade)}>
          Gerar Pix
        </Botao>
      </Cartao>
      <Cartao titulo="Assinar no cartão">
        <p className="ap-pequeno ap-suave">
          Cobra sozinho todo mês, pelo Mercado Pago. Você cancela aqui quando quiser.
        </p>
        {dados.assinatura ? (
          <p className="ap-pequeno">
            Você começou uma assinatura e não terminou. Para tentar de novo, toque em "Assinar no
            cartão".
          </p>
        ) : null}
        <form
          className="ap-form"
          aria-label="Assinar no cartão"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            aoAssinar(modalidade, email.trim());
          }}
        >
          <Campo
            rotulo="E-mail da sua conta do Mercado Pago"
            type="email"
            required
            maxLength={200}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <p className="ap-pequeno ap-suave">
            Use o mesmo e-mail do Mercado Pago ou do Mercado Livre. Se for outro, o cartão é
            recusado.
          </p>
          <Botao type="submit" variante="secundario" disabled={ocupado}>
            Assinar no cartão
          </Botao>
        </form>
      </Cartao>
    </>
  );
}

function CartaoPix({
  pix,
  ocupado,
  aoConferir,
  aoVoltar,
}: {
  pix: PixGerado;
  ocupado: boolean;
  aoConferir: () => void;
  aoVoltar: () => void;
}) {
  const [copiado, setCopiado] = useState('');
  return (
    <Cartao titulo={`Pix de ${mesTexto(pix.referencia)}: ${formatarDinheiro(pix.valor)}`}>
      <p className="ap-pequeno">
        Copie o código e cole no app do seu banco, em "Pix copia e cola". Vale por 24 horas.
      </p>
      <p className="ap-quebra ap-pequeno ap-suave" aria-label="Código do Pix">
        {pix.codigo}
      </p>
      {copiado ? <p role="status">{copiado}</p> : null}
      <div className="ap-linha-botoes">
        <Botao
          onClick={() =>
            navigator.clipboard
              ?.writeText(pix.codigo)
              .then(() => setCopiado('Código copiado.'))
              .catch(() => setCopiado('Não deu para copiar. Segure o código para copiar.'))
          }
        >
          Copiar código
        </Botao>
        {pix.link ? (
          <a
            className="ap-botao ap-botao--secundario"
            href={pix.link}
            target="_blank"
            rel="noreferrer"
          >
            Ver QR Code
          </a>
        ) : null}
        <Botao variante="secundario" disabled={ocupado} onClick={aoConferir}>
          Já paguei
        </Botao>
        <Botao variante="secundario" onClick={aoVoltar}>
          Voltar
        </Botao>
      </div>
    </Cartao>
  );
}

function CartaoAssinatura({
  dados,
  ocupado,
  aoCancelar,
}: {
  dados: DadosPagamento;
  ocupado: boolean;
  aoCancelar: () => void;
}) {
  const [certeza, setCerteza] = useState(false);
  const s = dados.assinatura!;
  return (
    <Cartao titulo="Assinatura no cartão">
      <p>
        <b>{formatarDinheiro(Number(s.valor))}</b> por mês
        {s.status === 'pausada' ? ' · pausada' : ''}
        {s.proxima_cobranca ? ` · próxima cobrança em ${formatarData(s.proxima_cobranca)}` : ''}
      </p>
      {certeza ? (
        <>
          <p>Cancelar mesmo? O cartão não será mais cobrado.</p>
          <div className="ap-linha-botoes">
            <Botao disabled={ocupado} onClick={aoCancelar}>
              Sim, cancelar
            </Botao>
            <Botao variante="secundario" onClick={() => setCerteza(false)}>
              Não
            </Botao>
          </div>
        </>
      ) : (
        <Botao variante="secundario" onClick={() => setCerteza(true)}>
          Cancelar assinatura
        </Botao>
      )}
    </Cartao>
  );
}

/** Início: lembra de pagar. Nunca trava o treino; se não der para carregar, fica calado. */
export function AvisoPagamento() {
  const { sessao } = useSessao();
  const uid = sessao?.user.id;
  const [texto, setTexto] = useState<string | null>(null);
  useEffect(() => {
    if (!uid) return;
    let vivo = true;
    dadosPagamento(uid)
      .then((d) => {
        if (!vivo || !d || isento(d) || d.assinatura?.status === 'ativa') return;
        const s = situacaoPagamento(d.aluno.financeiro, d.pagamentos, hojeISO());
        if (s?.classe === 'atrasado' || s?.classe === 'vence_logo') setTexto(s.texto + '.');
        else if (!s && !d.pagamentos.some((p) => p.referencia === hojeISO().slice(0, 7)))
          setTexto('Falta escolher o seu plano e pagar o primeiro mês.');
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [uid]);
  if (!texto) return null;
  return (
    <Cartao titulo="Pagamento">
      <p>{texto}</p>
      <Link className="ap-botao ap-botao--principal" to="/pagamento">
        Pagar
      </Link>
    </Cartao>
  );
}
