/**
 * Janela (modal) e avisos rápidos.
 * A janela usa o <dialog> do navegador: prende o foco dentro dela e fecha com Esc.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export function Janela({
  aberta,
  titulo,
  aoFechar,
  children,
  rodape,
}: {
  aberta: boolean;
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
  rodape?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberta && !d.open) d.showModal();
    if (!aberta && d.open) d.close();
  }, [aberta]);

  return (
    <dialog
      ref={ref}
      className="ap-janela"
      aria-label={titulo}
      onClose={aoFechar}
      onCancel={(e) => {
        e.preventDefault();
        aoFechar();
      }}
    >
      {aberta ? (
        <>
          <header className="ap-janela__topo">
            <h2>{titulo}</h2>
            <button type="button" className="ap-janela__fechar" onClick={aoFechar}>
              <span aria-hidden="true">×</span>
              <span className="ap-so-leitor">Fechar</span>
            </button>
          </header>
          <div className="ap-janela__corpo">{children}</div>
          {rodape ? <footer className="ap-janela__rodape">{rodape}</footer> : null}
        </>
      ) : null}
    </dialog>
  );
}

// ---------------- Avisos rápidos ("Salvo", "Erro ao salvar") ----------------

type TipoAviso = 'info' | 'erro' | 'sucesso';
interface Aviso {
  id: number;
  texto: string;
  tipo: TipoAviso;
}

const ContextoAvisos = createContext<((texto: string, tipo?: TipoAviso) => void) | null>(null);

export function ProvedorAvisos({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const avisar = useCallback((texto: string, tipo: TipoAviso = 'info') => {
    const id = Date.now() + Math.random();
    setAvisos((a) => [...a.slice(-2), { id, texto, tipo }]);
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), tipo === 'erro' ? 6000 : 2500);
  }, []);
  return (
    <ContextoAvisos.Provider value={avisar}>
      {children}
      <div className="ap-avisos" role="status" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} className={`ap-aviso ap-aviso--${a.tipo}`}>
            {a.texto}
          </div>
        ))}
      </div>
    </ContextoAvisos.Provider>
  );
}

/** `const avisar = useAviso(); avisar('Ficha salva', 'sucesso')` */
export function useAviso() {
  const c = useContext(ContextoAvisos);
  if (!c) throw new Error('useAviso precisa estar dentro de <ProvedorAvisos>.');
  return c;
}

/** Pergunta antes de algo difícil de desfazer (excluir, substituir). */
export function JanelaConfirmar({
  aberta,
  titulo,
  children,
  textoConfirmar,
  perigo = false,
  aoConfirmar,
  aoFechar,
}: {
  aberta: boolean;
  titulo: string;
  children: ReactNode;
  textoConfirmar: string;
  perigo?: boolean;
  aoConfirmar: () => void;
  aoFechar: () => void;
}) {
  return (
    <Janela
      aberta={aberta}
      titulo={titulo}
      aoFechar={aoFechar}
      rodape={
        <>
          <button type="button" className="ap-botao ap-botao--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button
            type="button"
            className={`ap-botao ap-botao--${perigo ? 'perigo' : 'principal'}`}
            onClick={aoConfirmar}
          >
            {textoConfirmar}
          </button>
        </>
      }
    >
      {children}
    </Janela>
  );
}
