// Teste de ponta a ponta: monta o site com um Supabase FALSO e roda o Playwright.
// O endereço falso só serve para a tela de login aparecer; nada é enviado a lugar nenhum.
import { spawnSync } from 'node:child_process';

const env = {
  ...process.env,
  VITE_SUPABASE_URL: 'https://teste-e2e.supabase.invalid',
  VITE_SUPABASE_ANON_KEY: 'chave-falsa-de-teste',
};
const rodar = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit', env, shell: process.platform === 'win32' });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
rodar('npm', ['run', 'build']);
rodar('npx', ['playwright', 'test', ...process.argv.slice(2)]);
