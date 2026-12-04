import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { useId } from 'react';

type VarianteBotao = 'principal' | 'secundario' | 'perigo';

export function Botao({
  variante = 'principal',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: VarianteBotao }) {
  return (
    <button type="button" className={`ap-botao ap-botao--${variante} ${className}`} {...props} />
  );
}

export function Campo({
  rotulo,
  erro,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { rotulo: string; erro?: string | null }) {
  const id = useId();
  return (
    <div className="ap-campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} aria-invalid={!!erro} {...props} />
      {erro ? <p className="ap-campo__erro">{erro}</p> : null}
    </div>
  );
}

export function Cartao({ children, titulo }: { children: ReactNode; titulo?: string }) {
  return (
    <section className="ap-cartao">
      {titulo ? <h2 className="ap-cartao__titulo">{titulo}</h2> : null}
      {children}
    </section>
  );
}

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div className="ap-carregando" role="status" aria-live="polite">
      <span className="ap-carregando__roda" aria-hidden="true" />
      {texto}
    </div>
  );
}

export function Mensagem({
  tipo = 'info',
  children,
}: {
  tipo?: 'info' | 'erro' | 'sucesso';
  children: ReactNode;
}) {
  return (
    <div className={`ap-mensagem ap-mensagem--${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

/** Página com cabeçalho da marca e conteúdo centralizado (mobile-first). */
export function Pagina({
  titulo,
  acoes,
  children,
}: {
  titulo: string;
  acoes?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="ap-pagina">
      <header className="ap-topo">
        <span className="ap-topo__marca" aria-hidden="true">
          ▲
        </span>
        <span className="ap-topo__titulo">{titulo}</span>
        {acoes ? <div className="ap-topo__acoes">{acoes}</div> : null}
      </header>
      <main className="ap-conteudo">{children}</main>
    </div>
  );
}
