/**
 * Campos do formulário da anamnese, ligados a um caminho do objeto (ex.: 'dores.joelho.int').
 * Igual às funções fText, fNum, fSelect, fSeg, fCheck, fCheckArr e fArea do app atual.
 */
import { createContext, useContext, useId, useState, type ReactNode } from 'react';
import type { FormAnamnese } from '@apice/core';

type Valor = unknown;

export function lerCaminho(o: unknown, caminho: string): Valor {
  return caminho
    .split('.')
    .reduce<unknown>((a, k) => (a == null ? undefined : (a as Record<string, unknown>)[k]), o);
}

/** Cópia do objeto com o valor trocado no caminho (sem mexer no original). */
export function gravarCaminho<T>(o: T, caminho: string, valor: Valor): T {
  const ks = caminho.split('.');
  const raiz = (Array.isArray(o) ? [...o] : { ...(o as object) }) as Record<string, unknown>;
  let a = raiz;
  ks.slice(0, -1).forEach((k, i) => {
    const atual = a[k];
    const proximoIndice = /^\d+$/.test(ks[i + 1]);
    const copia =
      atual != null && typeof atual === 'object'
        ? Array.isArray(atual)
          ? [...atual]
          : { ...atual }
        : proximoIndice
          ? []
          : {};
    a[k] = copia;
    a = copia as Record<string, unknown>;
  });
  a[ks[ks.length - 1]] = valor;
  return raiz as T;
}

interface Ctx {
  form: FormAnamnese;
  mudar: (caminho: string, valor: Valor) => void;
  /** Mostrando uma seção por vez (app do aluno): o número da seção da vez. */
  etapa?: number;
}
export const ContextoForm = createContext<Ctx | null>(null);
function useForm() {
  const c = useContext(ContextoForm);
  if (!c) throw new Error('Campo fora do formulário da anamnese.');
  return c;
}

const texto = (v: Valor) => (v == null ? '' : String(v));

function Ajuda({ children }: { children?: ReactNode }) {
  return children ? <p className="ap-campo__ajuda">{children}</p> : null;
}

export function CTexto({
  k,
  rotulo,
  tipo = 'text',
  dica,
  ajuda,
  modoTeclado,
}: {
  k: string;
  rotulo: string;
  tipo?: string;
  dica?: string;
  ajuda?: ReactNode;
  modoTeclado?: 'text' | 'tel' | 'email' | 'numeric' | 'decimal';
}) {
  const { form, mudar } = useForm();
  const id = useId();
  return (
    <div className="ap-campo">
      <label htmlFor={id}>{rotulo}</label>
      <input
        id={id}
        type={tipo}
        inputMode={modoTeclado}
        placeholder={dica}
        value={texto(lerCaminho(form, k))}
        onChange={(e) => mudar(k, e.target.value)}
      />
      <Ajuda>{ajuda}</Ajuda>
    </div>
  );
}

/**
 * Número com vírgula ou ponto. Guarda número (ou '' vazio), como o app atual guardava,
 * mas deixa a pessoa digitar "72," sem apagar a vírgula.
 */
export function CNumero({
  k,
  rotulo,
  ajuda,
  dica,
}: {
  k: string;
  rotulo: string;
  ajuda?: ReactNode;
  dica?: string;
}) {
  const { form, mudar } = useForm();
  const id = useId();
  const externo = lerCaminho(form, k);
  const [digitado, setDigitado] = useState<{ base: Valor; txt: string } | null>(null);
  // Se o valor mudou por fora (ex.: conversão de pressão), mostra o novo.
  const mostrar =
    digitado && digitado.base === externo ? digitado.txt : texto(externo).replace('.', ',');
  return (
    <div className="ap-campo">
      <label htmlFor={id}>{rotulo}</label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        placeholder={dica}
        value={mostrar}
        onChange={(e) => {
          const t = e.target.value.replace(/[^\d.,-]/g, '');
          const n = parseFloat(t.replace(',', '.'));
          const v = t === '' ? '' : Number.isFinite(n) ? n : '';
          setDigitado({ base: v, txt: t });
          mudar(k, v);
        }}
      />
      <Ajuda>{ajuda}</Ajuda>
    </div>
  );
}

export function CSelecao({
  k,
  rotulo,
  opcoes,
  ajuda,
  numero = false,
}: {
  k: string;
  rotulo: string;
  opcoes: [string | number, string][];
  ajuda?: ReactNode;
  /** Guarda como número (dias, duração, semanas), igual ao app atual depois de gerar. */
  numero?: boolean;
}) {
  const { form, mudar } = useForm();
  const id = useId();
  return (
    <div className="ap-campo">
      <label htmlFor={id}>{rotulo}</label>
      <select
        id={id}
        value={texto(lerCaminho(form, k))}
        onChange={(e) =>
          mudar(k, numero && e.target.value !== '' ? Number(e.target.value) : e.target.value)
        }
      >
        {opcoes.map(([v, l]) => (
          <option key={String(v)} value={String(v)}>
            {l}
          </option>
        ))}
      </select>
      <Ajuda>{ajuda}</Ajuda>
    </div>
  );
}

/** Botões de escolha única (rádio), em faixa. */
export function COpcoes({
  k,
  rotulo,
  opcoes,
  ajuda,
}: {
  k: string;
  rotulo: string;
  opcoes: [string, string][];
  ajuda?: ReactNode;
}) {
  const { form, mudar } = useForm();
  const id = useId();
  const atual = texto(lerCaminho(form, k));
  return (
    <div className="ap-campo">
      <span className="ap-rotulo" id={id}>
        {rotulo}
      </span>
      <div className="ap-seg" role="radiogroup" aria-labelledby={id}>
        {opcoes.map(([v, l]) => (
          <label key={v} className={`ap-seg__opcao${atual === v ? ' ap-seg__opcao--marcada' : ''}`}>
            <input
              type="radio"
              name={id}
              value={v}
              checked={atual === v}
              onChange={() => mudar(k, v)}
            />
            <span>{l}</span>
          </label>
        ))}
      </div>
      <Ajuda>{ajuda}</Ajuda>
    </div>
  );
}

export function CMarcar({ k, rotulo }: { k: string; rotulo: ReactNode }) {
  const { form, mudar } = useForm();
  const id = useId();
  return (
    <div className="ap-marcacao">
      <input
        id={id}
        type="checkbox"
        checked={!!lerCaminho(form, k)}
        onChange={(e) => mudar(k, e.target.checked)}
      />
      <label htmlFor={id}>{rotulo}</label>
    </div>
  );
}

/** Uma marcação dentro de uma lista (ex.: equip, gestAbs, ppSintomas). */
export function CMarcarLista({ k, valor, rotulo }: { k: string; valor: string; rotulo: string }) {
  const { form, mudar } = useForm();
  const id = useId();
  const lista = (lerCaminho(form, k) as string[] | undefined) ?? [];
  return (
    <div className="ap-marcacao">
      <input
        id={id}
        type="checkbox"
        checked={lista.includes(valor)}
        onChange={(e) =>
          mudar(
            k,
            e.target.checked
              ? [...lista.filter((x) => x !== valor), valor]
              : lista.filter((x) => x !== valor),
          )
        }
      />
      <label htmlFor={id}>{rotulo}</label>
    </div>
  );
}

export function CArea({ k, rotulo, dica }: { k: string; rotulo: string; dica?: string }) {
  const { form, mudar } = useForm();
  const id = useId();
  return (
    <div className="ap-campo">
      <label htmlFor={id}>{rotulo}</label>
      <textarea
        id={id}
        rows={3}
        placeholder={dica}
        value={texto(lerCaminho(form, k))}
        onChange={(e) => mudar(k, e.target.value)}
      />
    </div>
  );
}

/** Pergunta Sim/Não do PAR-Q (guarda true/false na posição da lista). */
export function CSimNao({ k, pergunta, numero }: { k: string; pergunta: string; numero: number }) {
  const { form, mudar } = useForm();
  const id = useId();
  const v = lerCaminho(form, k);
  return (
    <div className="ap-parq">
      <p id={id}>
        {numero}. {pergunta}
      </p>
      <div className="ap-seg" role="radiogroup" aria-labelledby={id}>
        {[
          [true, 'Sim'],
          [false, 'Não'],
        ].map(([valor, rotulo]) => (
          <label
            key={String(rotulo)}
            className={`ap-seg__opcao${v === valor ? ' ap-seg__opcao--marcada' : ''}${valor ? ' ap-seg__opcao--sim' : ''}`}
          >
            <input type="radio" name={id} checked={v === valor} onChange={() => mudar(k, valor)} />
            <span>{rotulo as string}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

/** Seção que abre e fecha (igual a `secao()` do app atual). */
export function Secao({
  n,
  cor,
  titulo,
  sub,
  aberta = false,
  children,
}: {
  n: number;
  cor: string;
  titulo: string;
  sub: string;
  aberta?: boolean;
  children: ReactNode;
}) {
  const etapa = useContext(ContextoForm)?.etapa;
  if (etapa != null) {
    if (etapa !== n) return null;
    return (
      <section className="ap-secao ap-secao--etapa" aria-label={titulo}>
        <h2 className="ap-secao__cabeca">
          <span className="ap-secao__n" style={{ background: cor }}>
            {n}
          </span>
          <span className="ap-secao__titulo">
            {titulo}
            <small>{sub}</small>
          </span>
        </h2>
        <div className="ap-secao__corpo">{children}</div>
      </section>
    );
  }
  return (
    <details className="ap-secao" open={aberta}>
      <summary>
        <span className="ap-secao__n" style={{ background: cor }}>
          {n}
        </span>
        <span className="ap-secao__titulo">
          {titulo}
          <small>{sub}</small>
        </span>
      </summary>
      <div className="ap-secao__corpo">{children}</div>
    </details>
  );
}
