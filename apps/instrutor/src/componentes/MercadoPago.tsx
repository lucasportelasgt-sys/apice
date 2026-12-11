import { useState, type FormEvent } from 'react';
import {
  MODALIDADES,
  formatarData,
  formatarDinheiro,
  lerNumero,
  type Instrutor,
  type Modalidade,
  type PlanoPreco,
} from '@apice/core';
import { Botao, Campo, Cartao, Conteudo, mensagemDeErro, useAviso, useCarregar } from '@apice/ui';
import { assinaturaDoAluno, cancelarAssinatura, meusPrecos, salvarPrecos } from '../dados';

/** Só sugestões: nada vale até o instrutor salvar. */
const EXEMPLO: Record<Modalidade, string> = { musculacao: '120', corrida: '100', combo: '180' };

/** Perfil: preços por modalidade e o botão que liga o pagamento pelo app. */
export function CartaoMercadoPago({
  perfil,
  aoMudar,
}: {
  perfil: Instrutor;
  aoMudar: (p: Instrutor) => void;
}) {
  const carga = useCarregar(() => meusPrecos(), []);
  return (
    <Cartao titulo="Receber pelo Mercado Pago">
      <p className="ap-pequeno">
        O aluno paga pelo app, com Pix ou assinatura no cartão. Quem tem valor próprio no Financeiro
        paga esse valor; os outros escolhem um destes planos.
      </p>
      <Conteudo carga={carga}>
        {(precos) => <FormPrecos perfil={perfil} precos={precos} aoMudar={aoMudar} />}
      </Conteudo>
    </Cartao>
  );
}

function FormPrecos({
  perfil,
  precos,
  aoMudar,
}: {
  perfil: Instrutor;
  precos: PlanoPreco[];
  aoMudar: (p: Instrutor) => void;
}) {
  const avisar = useAviso();
  const [valores, setValores] = useState<Record<Modalidade, string>>(() => {
    const v = { ...EXEMPLO };
    if (precos.length)
      for (const m of MODALIDADES) {
        const p = precos.find((x) => x.modalidade === m.valor);
        v[m.valor] = p ? String(p.valor).replace('.', ',') : '';
      }
    return v;
  });
  const [salvando, setSalvando] = useState(false);
  const ligado = !!perfil.mp_ativo;

  async function salvar(ativo: boolean) {
    const numeros = {} as Record<Modalidade, number | null>;
    for (const m of MODALIDADES) {
      const t = valores[m.valor].trim();
      const n = t ? lerNumero(t) : null;
      if (t && n == null) {
        avisar(`O preço de ${m.rotulo} não é um número.`, 'erro');
        return;
      }
      numeros[m.valor] = n;
    }
    setSalvando(true);
    try {
      aoMudar(await salvarPrecos(numeros, ativo));
      avisar(
        ativo === ligado
          ? 'Preços salvos.'
          : ativo
            ? 'Pagamento pelo app ligado.'
            : 'Pagamento pelo app desligado.',
        'sucesso',
      );
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setSalvando(false);
  }

  return (
    <form
      className="ap-form"
      aria-label="Receber pelo Mercado Pago"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        salvar(ligado);
      }}
    >
      <p>
        <span className={`ap-chip ${ligado ? 'ap-chip--sucesso' : ''}`}>
          {ligado ? 'ligado' : 'desligado'}
        </span>
      </p>
      {MODALIDADES.map((m) => (
        <Campo
          key={m.valor}
          rotulo={`${m.rotulo} (R$ por mês)`}
          inputMode="decimal"
          value={valores[m.valor]}
          onChange={(e) => setValores({ ...valores, [m.valor]: e.target.value })}
        />
      ))}
      <p className="ap-pequeno ap-suave">
        {precos.length ? '' : 'Os valores acima são exemplos: troque pelos seus. '}
        Deixe em branco o que você não vende. Quem já assinou no cartão continua pagando o preço
        antigo.
      </p>
      <div className="ap-linha-botoes">
        <Botao type="submit" disabled={salvando}>
          Salvar preços
        </Botao>
        <Botao
          type="button"
          variante="secundario"
          disabled={salvando}
          onClick={() => salvar(!ligado)}
        >
          {ligado ? 'Desligar pagamento' : 'Ligar pagamento'}
        </Botao>
      </div>
    </form>
  );
}

const STATUS = {
  pendente: 'não terminou de assinar',
  ativa: 'ativa',
  pausada: 'pausada',
  cancelada: 'cancelada',
};

/** Ficha do aluno: a assinatura no cartão, com o botão de cancelar. */
export function AssinaturaDoAluno({ alunoId }: { alunoId: string }) {
  const avisar = useAviso();
  const carga = useCarregar(async () => ({ a: await assinaturaDoAluno(alunoId) }), [alunoId]);
  const [certeza, setCerteza] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const a = carga.dados?.a;
  if (!a) return null;

  async function cancelar() {
    setSalvando(true);
    try {
      await cancelarAssinatura(alunoId);
      carga.setDados(() => ({ a: null }));
      avisar('Assinatura cancelada.', 'sucesso');
    } catch (e) {
      avisar(mensagemDeErro(e), 'erro');
    }
    setSalvando(false);
  }

  return (
    <div aria-label="Assinatura no cartão" role="group">
      <p>
        Assinatura no cartão: <b>{STATUS[a.status]}</b> · {formatarDinheiro(Number(a.valor))} por
        mês
        {a.proxima_cobranca ? ` · próxima em ${formatarData(a.proxima_cobranca)}` : ''}
      </p>
      <div className="ap-linha-botoes">
        {certeza ? (
          <>
            <Botao disabled={salvando} onClick={cancelar}>
              Sim, cancelar assinatura
            </Botao>
            <Botao variante="secundario" onClick={() => setCerteza(false)}>
              Não
            </Botao>
          </>
        ) : (
          <Botao variante="secundario" onClick={() => setCerteza(true)}>
            Cancelar assinatura
          </Botao>
        )}
      </div>
    </div>
  );
}
