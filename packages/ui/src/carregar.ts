/**
 * Carrega dados assíncronos numa tela, com estado de carregando e erro.
 * `const { dados, erro, recarregar } = useCarregar(() => listarAlunos(), [])`
 */
import { useCallback, useEffect, useState, type DependencyList } from 'react';

export interface Carga<T> {
  dados: T | null;
  erro: string | null;
  recarregar: () => void;
  /** Troca os dados sem ir ao banco (depois de salvar algo). */
  setDados: (fn: (atual: T | null) => T | null) => void;
}

export function mensagemDeErro(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === 'object' && 'message' in e) return String(e.message);
  return 'Algo deu errado. Confira a internet e tente de novo.';
}

export function useCarregar<T>(fn: () => Promise<T>, deps: DependencyList): Carga<T> {
  const [dados, setDadosEstado] = useState<T | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let vivo = true;
    fn()
      .then((d) => {
        if (!vivo) return;
        setDadosEstado(d);
        setErro(null);
      })
      .catch((e) => {
        if (vivo) setErro(mensagemDeErro(e));
      });
    return () => {
      vivo = false;
    };
    // As dependências vêm de quem chama.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, versao]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  const setDados = useCallback((f: (atual: T | null) => T | null) => setDadosEstado(f), []);
  return { dados, erro, recarregar, setDados };
}
