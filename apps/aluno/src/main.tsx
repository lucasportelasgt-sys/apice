import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import { configurarSupabase } from '@apice/core';
import { ProvedorSessao, aplicarTema, escutarInstalacao, manterAtualizado } from '@apice/ui';
import { registerSW } from 'virtual:pwa-register';
import '@apice/core/tema/tema.css';
import '@apice/ui/ui.css';
import { App } from './App';

configurarSupabase({
  url: import.meta.env.VITE_SUPABASE_URL,
  chave: import.meta.env.VITE_SUPABASE_ANON_KEY,
  app: 'aluno',
});

// Voltou do Mercado Pago: abre a tela de pagamento.
if (new URLSearchParams(window.location.search).has('pagamento'))
  window.history.replaceState(null, '', window.location.pathname + '#/pagamento');

aplicarTema();
escutarInstalacao();
manterAtualizado(registerSW);

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <HashRouter>
      <ProvedorSessao>
        <App />
      </ProvedorSessao>
    </HashRouter>
  </StrictMode>,
);
