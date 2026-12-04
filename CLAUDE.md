# Ápice — regras do projeto (leia antes de qualquer tarefa)

## O que é
Família de apps **Ápice** para treino personalizado, de musculação e corrida:
- **Ápice Instrutor**: o personal cadastra alunos, faz a anamnese, gera e ajusta a ficha com o motor de prescrição e acompanha tudo.
- **Ápice Aluno**: o aluno vê só o próprio treino, marca o que fez, anota carga, km, esforço, dor e observações, e usa o timer.
- **Ápice Timer**: o timer que já existe (projeto `portela-timer`). Ele passa a morar também dentro deste projeto, como aba do app do aluno, e continua existindo sozinho.

Dono: **Lucas Portela**, personal e sargento do Exército, iniciante em programação e aprendendo Claude Code.
Por enquanto o único instrutor é ele, mas o produto será vendido a outros personais. **Desde o primeiro dia, tudo deve funcionar com vários instrutores, cada um com os seus alunos.**

## Como trabalhar com o Lucas
- Escreva em **português do Brasil**, em linguagem simples. Quando usar um termo técnico, explique numa frase.
- **Trabalhe por fases** (pasta `prompts/`). Antes de cada fase, use o modo de planejamento: mostre o plano, espere o "ok" e só então execute.
- **Peça confirmação** antes de qualquer coisa difícil de desfazer: apagar arquivos, mudar o banco em produção, trocar a tecnologia, ou contratar algo pago.
- Ao fim de cada etapa:
  - rode build, testes e lint;
  - faça um commit com mensagem clara em português;
  - atualize `docs/ESTADO.md` com o que está pronto, o que falta e os próximos passos;
  - diga ao Lucas, em poucas linhas, o que mudou e como testar no celular.
- Se faltar informação (cores da marca, uma chave, uma decisão), **pergunte em vez de inventar**.

## Tecnologia (não troque sem perguntar)
- **Monorepo** com npm workspaces:
  - `apps/instrutor`: Ápice Instrutor;
  - `apps/aluno`: Ápice Aluno, com a aba Timer;
  - `apps/timer`: timer avulso, cópia do `portela-timer`;
  - `packages/motor`: motor de prescrição atual, com os testes;
  - `packages/core`: tipos, cliente do Supabase, sincronização offline, datas e formatação em pt-BR, tema visual;
  - `packages/ui`: componentes visuais compartilhados;
  - `supabase/`: migrações SQL, políticas de RLS (regras de acesso por linha) e Edge Functions;
  - `scripts/`: importação do backup e utilidades;
  - `docs/`: documentação.
- **Front-end**:
  - Vite, React e TypeScript;
  - instalável no celular como PWA, com `vite-plugin-pwa`;
  - `HashRouter`, para funcionar no GitHub Pages;
  - mobile-first.
- **Back-end**:
  - Supabase, na região São Paulo (sa-east-1): banco Postgres, login (Auth), RLS, Edge Functions e cron;
  - tudo no plano gratuito, enquanto der.
- **Offline no app do aluno**: o registro de treino é salvo primeiro no aparelho, com IndexedDB via Dexie, e sincroniza quando houver internet.
- **PDF**: jsPDF e jspdf-autotable, gerados no próprio app.
- **Publicação**:
  - GitHub Pages, via GitHub Actions;
  - endereços: `/instrutor/`, `/aluno/` e `/timer/`.
- **Testes**: Vitest para a lógica e Playwright para um teste rápido de cada app no tamanho de celular (390×844).

## Motor de prescrição: o coração do produto
- `referencia/motor/engine.js` é o motor que já funciona no app atual. Ele trata:
  - anamnese, perfis especiais e dores por região e intensidade;
  - periodização ondulatória e por fases (Bompa) e AB repetido;
  - corrida por VDOT (Daniels), com as fases de Lydiard;
  - timer, feriados e sugestão de carga (dupla progressão).
- **Não reescreva a lógica do motor.** Copie para `packages/motor` e:
  - transforme em módulo ESM;
  - crie as definições de tipo (`.d.ts`) a partir de `referencia/motor/exemplo-plano.json`;
  - mantenha os testes (`test_*.js`) passando: são mais de 300 mil verificações.
- Alterações no motor:
  - só quando a fase pedir;
  - sempre com teste novo;
  - sempre rodando todos os testes antes e depois.
- Documentação: `referencia/motor/API.md` (funções) e `referencia/base-cientifica.md` (de onde vêm as regras).

## Segurança e LGPD (obrigatório)
- **RLS ativo em todas as tabelas**:
  - o instrutor só acessa os próprios alunos;
  - o aluno só acessa os próprios dados;
  - teste as políticas com usuários diferentes.
- A anamnese é **dado de saúde** e a LGPD trata dado de saúde como sensível. Por isso:
  - termo de consentimento com versão, aceito pelo aluno antes de preencher;
  - opção de exportar e de excluir os dados do aluno;
  - coletar só o necessário.
- **Nunca** coloque no repositório dados reais de alunos nem chaves secretas (service role, client secret do Strava, chaves VAPID privadas). Elas ficam em variáveis de ambiente ou nos segredos do Supabase e do GitHub.
- O repositório pode ser público, por causa do GitHub Pages gratuito. A pasta `dados/` e qualquer `.env` ficam no `.gitignore`. A chave anon do Supabase pode ir no front porque o RLS protege os dados.

## Visual da marca Ápice
- Pegue a identidade visual (cores, fontes, logo, ícones) do projeto `portela-timer`, se ele já usar a marca Ápice. Se não usar, **pergunte ao Lucas** as cores e o logo antes de aplicar.
- Centralize tudo em tokens em `packages/core/tema`: cores, fontes, espaçamentos e raios. O nome "Ápice" também fica numa constante, para trocar num lugar só.
- **Tema claro e escuro.**
- **Acessibilidade**:
  - botões com pelo menos 44 px;
  - campos de texto com 16 px;
  - bom contraste;
  - foco visível.
- **Formatos brasileiros**: datas dd/mm/aaaa, vírgula decimal, kg e km.
- Cores de referência do app atual, se forem úteis:
  - Treino A: vermelho `#D7263D`;
  - Treino B: azul `#1B5FD1`;
  - Treino C: amarelo `#E0A100`;
  - corrida: verde-água `#0E9AA7`;
  - mobilidade: cinza `#5B6683`;
  - fundo escuro: azul-noite `#121A2F`.

## Regras de produto
- **Ficha**: é a prescrição de um ciclo (início, número de semanas e plano). O aluno tem uma ficha ativa por vez; as antigas ficam no histórico.
- **Registro**: é o que o aluno fez num dia (sessão, carga, repetições, RIR, PSE, km, tempo, dor e observação). É único por ficha, data, tipo e letra.
- **Treino do dia**: sai de `treinoDoDia(plano, data)` do motor, que considera semana do ciclo, fase, AB repetido, corrida e mobilidade.
- **Dor**:
  - qualquer dor registrada gera um alerta para o instrutor;
  - dor de 7/10 ou mais aparece em destaque e sugere ao aluno parar o exercício.
- **Custos**: nenhuma integração paga sem o "ok" do Lucas.

## Não faça
- Não altere nem apague a pasta original `portela-timer`: só copie dela.
- Não suba dados de alunos nem segredos.
- Não troque a tecnologia, não reescreva o motor e não pule testes.
- Não entregue tudo de uma vez: siga a fase pedida.
