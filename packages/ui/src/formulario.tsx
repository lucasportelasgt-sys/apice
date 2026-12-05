/**
 * Campos de formulário além do texto simples: seleção, marcação, texto longo e número.
 * Todos com rótulo ligado ao campo (leitor de tela) e altura mínima de toque.
 */
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { useId } from 'react';

export interface Opcao {
  valor: string;
  rotulo: string;
}

export function Selecao({
  rotulo,
  opcoes,
  ajuda,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { rotulo: string; opcoes: Opcao[]; ajuda?: string }) {
  const id = useId();
  return (
    <div className="ap-campo">
      <label htmlFor={id}>{rotulo}</label>
      <select id={id} {...props}>
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
      {ajuda ? <p className="ap-campo__ajuda">{ajuda}</p> : null}
    </div>
  );
}

export function Marcacao({
  rotulo,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { rotulo: ReactNode }) {
  const id = useId();
  return (
    <div className="ap-marcacao">
      <input id={id} type="checkbox" {...props} />
      <label htmlFor={id}>{rotulo}</label>
    </div>
  );
}

export function AreaTexto({
  rotulo,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { rotulo: string }) {
  const id = useId();
  return (
    <div className="ap-campo">
      <label htmlFor={id}>{rotulo}</label>
      <textarea id={id} rows={3} {...props} />
    </div>
  );
}

/** Linha com vários campos lado a lado (quebra no celular estreito). */
export function Grade({ children }: { children: ReactNode }) {
  return <div className="ap-grade">{children}</div>;
}
