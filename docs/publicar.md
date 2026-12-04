# Publicar no GitHub Pages

Depois de configurado, é automático: cada `git push` testa tudo e publica.
Os endereços ficam assim (trocando `apice` pelo nome do repositório, se for outro):

- `https://lucasportelasgt-sys.github.io/apice/instrutor/`
- `https://lucasportelasgt-sys.github.io/apice/aluno/`
- `https://lucasportelasgt-sys.github.io/apice/timer/`

## Uma vez só

### 1. Criar o repositório

1. Em **github.com**, clique no **+** (no alto, à direita) → **New repository**.
2. **Repository name**: `apice`.
3. Deixe **Public**. O Pages grátis exige repositório público, e o `.gitignore` já impede que `dados/` e `.env` subam.
4. **Não** marque "Add a README", nem `.gitignore`, nem licença: o projeto já tem tudo.
5. Clique em **Create repository**.

### 2. Enviar o projeto

No PowerShell, na pasta do projeto:

```powershell
git remote add origin https://github.com/lucasportelasgt-sys/apice.git
```

```powershell
git push -u origin main
```

Na primeira vez, abre uma janela do navegador pedindo para você entrar no GitHub: autorize.

> Antes do primeiro envio, confira que nada sensível vai junto. Rode o comando abaixo: ele **não** pode mostrar nada de `dados/` nem `.env`.
>
> ```powershell
> git ls-files | Select-String -Pattern "dados/|\.env$"
> ```

### 3. Ligar o Pages

1. No repositório: **Settings** → **Pages** (menu da esquerda).
2. Em **Build and deployment → Source**, escolha **GitHub Actions**.

### 4. Dizer ao GitHub qual é o seu Supabase

1. **Settings** → **Secrets and variables** → **Actions** → aba **Variables** → **New repository variable**.
2. Crie duas variáveis, com os mesmos valores do seu `.env`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

São valores públicos, por isso vão em "Variables". A chave secreta (service role) **nunca** vai para o GitHub.

### 5. Publicar

1. Aba **Actions** → **Publicar** → **Run workflow** (ou faça um `git push`).
2. Em uns 3 a 5 minutos aparece o check verde ✔, e o link fica no resumo da execução.
3. No Supabase, confira as URLs de redirecionamento (`docs/supabase.md`, passo 6).

## No dia a dia

```powershell
git push
```

O GitHub testa, monta e publica. Se algum teste falhar, **nada é publicado** e o site continua na versão anterior: abra a aba **Actions** para ver o que falhou.

## Instalar no celular

- **Android (Chrome)**: abra o link → menu **⋮** → **Instalar app**.
- **iPhone (Safari)**: abra o link → **Compartilhar** → **Adicionar à Tela de Início**.
