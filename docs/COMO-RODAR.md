# Como rodar o Ápice no seu computador

## Uma vez só

1. Ter instalado o **Node.js 22 ou mais novo** e o **Git**. Confira no PowerShell:
   ```powershell
   node -v
   git --version
   ```
2. Abrir o PowerShell na pasta do projeto (`C:\Users\lucas\Projetos\apice`) e instalar as dependências:
   ```powershell
   npm install
   ```
3. Copiar `.env.exemplo` para `.env` e preencher com os dados do Supabase (veja `docs/supabase.md`).

## No dia a dia

| Quero...                         | Comando                                          |
| -------------------------------- | ------------------------------------------------ |
| Abrir o app do instrutor         | `npm run dev:instrutor`                          |
| Abrir o app do aluno             | `npm run dev:aluno`                              |
| Rodar todos os testes            | `npm test`                                       |
| Conferir o código (lint e tipos) | `npm run lint`                                   |
| Gerar a versão de publicação     | `npm run build` (o resultado vai para `site/`)   |
| Teste no tamanho de celular      | `npm run test:e2e`                               |
| Importar o backup do app atual   | `npm run importar`                               |
| Só ver o resumo da importação    | `npm run importar -- --simular`                  |
| Testar a importação sem internet | `npm run importar -- --testar-local`             |
| Ver o site montado no computador | `npm run build` e `node scripts/servir-site.mjs` |

O comando `dev` mostra um endereço (por exemplo `http://localhost:5173`). Abra no navegador.
Para ver no celular, o celular precisa estar no mesmo Wi-Fi; use o endereço "Network" que aparece.

## Pastas

- `apps/instrutor`, `apps/aluno`, `apps/timer`: os três apps.
- `packages/motor`: motor de prescrição (não mexer sem teste).
- `packages/core`: Supabase, datas, fila offline e tema.
- `packages/timer-core`: lógica do timer usada pelo app do aluno.
- `packages/ui`: componentes visuais.
- `supabase/`: banco (migrações e testes de acesso).
- `scripts/`: importação e montagem do site.
- `dados/`: **backup com dados reais. Nunca vai para o GitHub.**
