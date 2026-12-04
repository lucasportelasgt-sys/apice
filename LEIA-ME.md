# Ápice: como usar este pacote no Claude Code

## 1. Antes de começar (uma vez só)
- **Conta no GitHub**: já existe, por causa do timer.
- **Conta no Supabase** (supabase.com): é grátis e dá para entrar com o GitHub.
- **Node.js instalado no computador**: o Code confere e ajuda se faltar.
- **Login com Google** dos alunos: o Code vai pedir para criar uma credencial no Google Cloud e explica o passo a passo.
- **Strava** (só na Fase 3): criar um app em strava.com/settings/api.

## 2. Montar a pasta do projeto
1. Descompacte este pacote **dentro da pasta nova** que você criou para o Ápice.
2. Confira se ficaram na raiz da pasta: `CLAUDE.md`, `LEIA-ME.md` e as pastas `prompts/`, `referencia/` e `dados/`.
3. No app atual (Portela Treino, no Claude), toque em **Alunos → Exportar backup** e salve o arquivo `.json` dentro de `dados/`.
4. Na Base Científica, use **Exportar → Markdown** e salve como `referencia/base-cientifica.md`.
5. Abra o Claude Code **nessa pasta**.

## 3. O que digitar no Code, fase por fase (uma conversa nova por fase)

| Fase | Digite no Code |
|---|---|
| 0, Fundação | `Leia o CLAUDE.md e execute a fase descrita em prompts/00-fundacao.md. Comece pelo plano e espere meu ok.` |
| 1, Instrutor | `Leia o CLAUDE.md e o docs/ESTADO.md e execute prompts/01-instrutor.md. Comece pelo plano.` |
| 2, Aluno | `Leia o CLAUDE.md e o docs/ESTADO.md e execute prompts/02-aluno.md. Comece pelo plano.` |
| 3, Integrações | `Leia o CLAUDE.md e o docs/ESTADO.md e execute prompts/03-integracoes.md. Comece pelo plano.` |
| 4, Lançamento | `Leia o CLAUDE.md e o docs/ESTADO.md e execute prompts/04-lancamento.md. Comece pelo plano.` |

## Dicas para o plano Pro
- **Uma fase por conversa.** Se a conversa ficar longa, peça: "atualize o docs/ESTADO.md e faça commit". Depois abra uma conversa nova e diga: "continue a fase X a partir do docs/ESTADO.md".
- **Sempre comece pelo plano** e leia antes de aprovar: é ali que você corrige o rumo barato.
- **Teste no seu celular a cada etapa.** O Code mostra o link do GitHub Pages.
- **Se o limite de uso acabar no meio**, nada se perde: o estado fica no `docs/ESTADO.md` e nos commits.
- **Nunca envie para o GitHub** a pasta `dados/` nem arquivos `.env`. O `.gitignore` já cuida disso, mas confira.
