import { defineConfig, devices } from '@playwright/test';

// Teste rápido de cada app no tamanho de celular (390×844).
// Rode com: npm run test:e2e  (monta o site e testa)
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4321',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    serviceWorkers: 'block',
  },
  projects: [
    {
      name: 'celular',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: false,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: 'node scripts/servir-site.mjs 4321',
    url: 'http://localhost:4321/',
    reuseExistingServer: !process.env.CI,
  },
});
