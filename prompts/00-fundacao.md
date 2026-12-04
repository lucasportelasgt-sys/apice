# Fase 0: Fundação do Ápice (fazer primeiro, numa conversa só)

Leia o `CLAUDE.md` e a pasta `referencia/`. Entre no modo de planejamento, mostre o plano desta fase e espere o meu "ok".

## Objetivo
Montar a base comum dos três apps:
- repositório e estrutura de pastas;
- motor de prescrição empacotado e testado;
- banco no Supabase com as regras de acesso (RLS);
- login;
- tema visual;
- sincronização offline;
- importação dos dados do app atual;
- publicação automática.

Ao final, os apps do instrutor e do aluno abrem, mas com telas mínimas.

## Etapas

### 1. Repositório e monorepo
- Faça o `git init` e crie a estrutura do `CLAUDE.md` com npm workspaces, TypeScript, ESLint e Prettier.
- Configure o `.gitignore` com `dados/`, `.env*`, `node_modules` e `dist`.
- Crie `docs/ESTADO.md` e `docs/COMO-RODAR.md`.

### 2. Timer
- Ache a pasta `portela-timer`. Se não achar, pergunte o caminho.
- Copie para `apps/timer` sem alterar a original.
- Leia o código e documente em `docs/timer.md`:
  - o **formato do JSON** de treino que o timer importa;
  - as etapas: preparar, execução, transição, repetições e descanso entre passagens, além das etapas extras.
- Separe a lógica do timer (contagem, fases, sons e vibração) num módulo reutilizável, `packages/timer-core`, para a aba Timer do app do aluno usar a mesma lógica.

### 3. Motor (`packages/motor`)
- Copie `referencia/motor/engine.js` e os testes.
- Exporte como ESM sem mudar a lógica.
- Crie os tipos TypeScript do plano, da sessão, do item, da corrida e do treino do dia, a partir de `exemplo-plano.json` e `exemplo-treino-do-dia.json`.
- Coloque `npm test -w packages/motor` para rodar os quatro testes. Todos devem passar.

### 4. Supabase
- Escreva as migrações SQL em `supabase/migrations`. Tabelas sugeridas (ajuste se achar melhor, explicando o porquê):

| Tabela | Campos |
|---|---|
| `instrutores` | id = auth.users, nome, nome_marca, whatsapp, cref (opcional), criado_em |
| `alunos` | id, instrutor_id, user_id (nulo até aceitar o convite), nome, nascimento, sexo, telefone, email, status, anamnese jsonb, perfis text[], financeiro jsonb (plano, valor, dia_vencimento), criado_em |
| `convites` | token, instrutor_id, aluno_id, email, expira_em, usado_em |
| `termos` | versao, texto, publicado_em |
| `consentimentos` | aluno_id, termo_versao, aceito_em |
| `anamneses` | id, aluno_id, preenchida_por ('aluno' ou 'instrutor'), dados jsonb, parq jsonb, status ('pendente' ou 'revisada'), criada_em |
| `avaliacoes` | aluno_id, data, peso, cintura, pa_s, pa_d, fc_rep, testes jsonb, rm jsonb |
| `fichas` | id, aluno_id, instrutor_id, criada_em, inicio, semanas, ativa, anamnese jsonb (cópia), plano jsonb, extras jsonb |
| `registros` | id, ficha_id, aluno_id, data, tipo ('forca', 'corrida' ou 'mob'), letra, itens jsonb, pse, nota, km, tempo, dor jsonb, origem ('aluno', 'instrutor' ou 'strava'), criado_em, atualizado_em; único por (ficha_id, data, tipo, letra) |
| `comentarios` | id, registro_id, autor_id, texto, criado_em, lido_em |
| `alertas` | id, instrutor_id, aluno_id, tipo ('dor', 'pse_alto' ou 'faltas'), registro_id, detalhe, criado_em, resolvido_em |
| `pagamentos` | id, aluno_id, referencia ('AAAA-MM'), valor, pago_em, metodo ('pix') |
| `modelos` | id, instrutor_id, nome, plano jsonb |
| `videos_exercicios` | instrutor_id, exercicio_id, url |

- Escreva o RLS de todas as tabelas e um script de teste das políticas:
  - instrutor A não vê os alunos de B;
  - o aluno só vê o próprio.
- Crie um gatilho no banco: ao gravar um registro com dor, ou com PSE de 9 ou mais, ele gera um alerta para o instrutor.
- Me dê o passo a passo, para leigo, de:
  - criar o projeto no Supabase (região São Paulo);
  - aplicar as migrações;
  - configurar o login por e-mail e senha e por Google;
  - configurar as URLs de redirecionamento do GitHub Pages.

### 5. `packages/core`
- Cliente do Supabase, com `.env` para URL e chave anon.
- Sessão do usuário e perfil ("instrutor" ou "aluno").
- Datas e formatação em pt-BR.
- Fila offline com Dexie: grava local, envia depois, resolve conflito pelo `atualizado_em`, com teste.
- Tema da marca Ápice: tokens, claro e escuro. Veja a seção de visual do `CLAUDE.md`.

### 6. Importação do app atual
- `scripts/importar-backup.ts` lê `dados/backup-portela-AAAA-MM-DD.json`, que exportei do app atual pelo botão **Exportar backup**.
- O arquivo tem:
  - `alunos`: anamnese, avaliações, financeiro, `paginaAluno` e `ultimaFicha`;
  - `fichas`: por aluno, com `plano` e `registros`;
  - `modelos`;
  - `configuracoes.cfg_videos.map`: vídeos próprios.
- O script grava tudo para o meu usuário de instrutor. Ele roda só no meu computador, com a service role key no `.env` local, e mostra um resumo antes de gravar.

### 7. Publicação
- GitHub Actions faz o build e publica no GitHub Pages em `/instrutor/`, `/aluno/` e `/timer/`.
- Me explique como criar o repositório e ativar o Pages.

## Pronto quando
- `npm run build` e `npm test` passam, inclusive os testes do motor.
- Os testes de RLS passam.
- Consigo entrar como instrutor no app do instrutor publicado. Basta uma tela com "Olá, Lucas" e a lista dos alunos importados.
- O app do aluno abre e pede login.
- O timer avulso funciona em `/timer/` igual ao original.
- `docs/ESTADO.md` está atualizado.
