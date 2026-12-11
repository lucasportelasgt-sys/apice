/**
 * Sessão do usuário para os apps React: quem está logado e qual o perfil (instrutor ou aluno).
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  aoMudarSessao,
  esquecerVoltaLogin,
  obterPerfil,
  obterSessao,
  supabaseConfigurado,
  type Perfil,
} from '@apice/core';

export interface EstadoSessao {
  /** false = falta o .env com os dados do Supabase */
  configurado: boolean;
  carregando: boolean;
  sessao: Session | null;
  perfil: Perfil | null;
  erro: string | null;
  recarregar: () => void;
}

const Contexto = createContext<EstadoSessao | null>(null);

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const configurado = supabaseConfigurado();
  const [carregando, setCarregando] = useState(configurado);
  const [sessao, setSessao] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  useEffect(() => {
    if (!configurado) return;
    let vivo = true;

    async function atualizar(s: Session | null) {
      if (!vivo) return;
      setSessao(s);
      if (s) esquecerVoltaLogin();
      if (!s) {
        setPerfil(null);
        setCarregando(false);
        return;
      }
      try {
        const p = await obterPerfil();
        if (vivo) {
          setPerfil(p);
          setErro(null);
        }
      } catch (e) {
        if (vivo)
          setErro(e instanceof Error ? e.message : 'Não foi possível carregar o seu perfil.');
      } finally {
        if (vivo) setCarregando(false);
      }
    }

    obterSessao()
      .then(atualizar)
      .catch(() => atualizar(null));
    // Não chamar o Supabase direto dentro do aviso de mudança (pode travar): adia um instante.
    const parar = aoMudarSessao((s) => setTimeout(() => atualizar(s), 0));
    return () => {
      vivo = false;
      parar();
    };
  }, [configurado, versao]);

  return (
    <Contexto.Provider value={{ configurado, carregando, sessao, perfil, erro, recarregar }}>
      {children}
    </Contexto.Provider>
  );
}

export function useSessao(): EstadoSessao {
  const c = useContext(Contexto);
  if (!c) throw new Error('useSessao precisa estar dentro de <ProvedorSessao>.');
  return c;
}
