import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/** Versão mostrada no app: o commit publicado (no GitHub) ou o atual (no computador), e a data. */
function versao(): string {
  let id = process.env.GITHUB_SHA?.slice(0, 7);
  if (!id) {
    try {
      id = execSync('git rev-parse --short HEAD').toString().trim();
    } catch {
      id = 'local';
    }
  }
  const data = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  return `${id} · ${data}`;
}

// base './' + HashRouter: o app funciona em qualquer endereço (ex.: /apice/instrutor/ no GitHub Pages).
export default defineConfig({
  define: { __VERSAO_APP__: JSON.stringify(versao()) },
  base: './',
  envDir: '../..',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icones/favicon-32.png', 'icones/apple-touch-icon.png'],
      manifest: {
        name: 'Ápice Instrutor',
        short_name: 'Ápice Instrutor',
        description: 'Fichas, alunos e acompanhamento de treino.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#1C1C22',
        theme_color: '#1C1C22',
        icons: [
          { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icones/icone-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        cacheId: 'apice-instrutor',
        cleanupOutdatedCaches: true,
        // Avisos no celular (public/aviso-sw.js).
        importScripts: ['aviso-sw.js'],
        globIgnores: ['aviso-sw.js'],
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'],
      },
    }),
  ],
});
