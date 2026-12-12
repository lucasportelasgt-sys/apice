/**
 * Sessão do usuário para os apps React: quem está logado e qual o perfil (instrutor ou aluno).
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  aoMudarSessao,
  esquecerVoltaLogin,
  ehErroDeRede,
  guardarCopia,
  lembrarNovaSenha,
  pedeNovaSenha,
  voltouParaNovaSenha,
  lerCopia,
  obterPerfil,
  obterSessao,
  sessaoGuardada,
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
  /** Voltou pelo link do "Esqueci minha senha": falta criar a senha nova. */
  novaSenha: boolean;
  terminarNovaSenha: () => void;
}

const Contexto = createContext<EstadoSessao | null>(null);

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const configurado = supabaseConfigurado();
  const [carregando, setCarregando] = useState(configurado);
  const [sessao, setSessao] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);
  const [novaSenha, setNovaSenha] = useState(pedeNovaSenha);
  const terminarNovaSenha = useCallback(() => {
    lembrarNovaSenha(false);
    setNovaSenha(false);
  }, []);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  useEffect(() => {
    if (!configurado) return;
    let vivo = true;

    async function atualizar(recebida: Session | null) {
      if (!vivo) return;
      // Sem internet, "sem sessão" pode ser só o acesso que não deu para renovar.
      const s = recebida ?? sessaoGuardada();
      setSessao(s);
      if (s) esquecerVoltaLogin();
      if (!s) {
        lembrarNovaSenha(false);
        setNovaSenha(false);
        setPerfil(null);
        setCarregando(false);
        return;
      }
      try {
        const p = await obterPerfil();
        guardarCopia('perfil:' + s.user.id, p);
        if (vivo) {
          setPerfil(p);
          setErro(null);
        }
      } catch (e) {
        const salvo = ehErroDeRede(e) ? lerCopia<Perfil>('perfil:' + s.user.id) : null;
        if (salvo && vivo) {
          setPerfil(salvo);
          setErro(null);
        } else if (vivo)
          setErro(e instanceof Error ? e.message : 'Não foi possível carregar o seu perfil.');
      } finally {
        if (vivo) setCarregando(false);
      }
    }

    // Já sem internet: abre na hora com o que está salvo, sem esperar as tentativas de conexão.
    const s0 = navigator.onLine ? null : sessaoGuardada();
    const p0 = s0 && lerCopia<Perfil>('perfil:' + s0.user.id);
    if (s0 && p0)
      queueMicrotask(() => {
        if (!vivo) return;
        setSessao(s0);
        setPerfil(p0);
        setCarregando(false);
      });

    obterSessao()
      .then((s) => {
        if (voltouParaNovaSenha() && s && vivo) {
          lembrarNovaSenha(true);
          setNovaSenha(true);
        }
        return atualizar(s);
      })
      .catch(() => atualizar(null));
    // Não chamar o Supabase direto dentro do aviso de mudança (pode travar): adia um instante.
    const parar = aoMudarSessao((s) => setTimeout(() => atualizar(s), 0));
    return () => {
      vivo = false;
      parar();
    };
  }, [configurado, versao]);

  return (
    <Contexto.Provider
      value={{
        configurado,
        carregando,
        sessao,
        perfil,
        erro,
        recarregar,
        novaSenha,
        terminarNovaSenha,
      }}
    >
      {children}
    </Contexto.Provider>
  );
}

export function useSessao(): EstadoSessao {
  const c = useContext(Contexto);
  if (!c) throw new Error('useSessao precisa estar dentro de <ProvedorSessao>.');
  return c;
}
