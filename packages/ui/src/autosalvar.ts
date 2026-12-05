/**
 * Salva sozinho: espera a pessoa parar de digitar (`atraso` ms) e chama `salvar`.
 * Devolve a situação para mostrar na tela ("Salvando…", "Salvo", "Erro ao salvar").
 */
import { useEffect, useRef, useState } from 'react';
import { mensagemDeErro } from './carregar';

export type SituacaoSalvar = 'nada' | 'esperando' | 'salvando' | 'salvo' | 'erro';

export function useAutoSalvar<T>(
  valor: T,
  salvar: (v: T) => Promise<void>,
  { atraso = 1200, ligado = true }: { atraso?: number; ligado?: boolean } = {},
): { situacao: SituacaoSalvar; erro: string | null; salvarAgora: () => Promise<void> } {
  const [situacao, setSituacao] = useState<SituacaoSalvar>('nada');
  const [erro, setErro] = useState<string | null>(null);
  const primeiro = useRef(true);
  const ultimo = useRef(valor);
  const fn = useRef(salvar);
  useEffect(() => {
    fn.current = salvar;
    ultimo.current = valor;
  });

  async function executar() {
    setSituacao('salvando');
    try {
      await fn.current(ultimo.current);
      setSituacao('salvo');
      setErro(null);
    } catch (e) {
      setSituacao('erro');
      setErro(mensagemDeErro(e));
    }
  }

  useEffect(() => {
    if (primeiro.current) {
      primeiro.current = false;
      return;
    }
    if (!ligado) return;
    const t = setTimeout(executar, atraso);
    return () => clearTimeout(t);
    // executar usa refs: só o valor importa.
  }, [valor, ligado, atraso]);

  return { situacao, erro, salvarAgora: executar };
}

export const TEXTO_SITUACAO: Record<SituacaoSalvar, string> = {
  nada: '',
  esperando: 'Alterações não salvas',
  salvando: 'Salvando…',
  salvo: 'Salvo',
  erro: 'Erro ao salvar',
};
