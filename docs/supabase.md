# Supabase: passo a passo (para quem nunca usou)

O Supabase é o "back-end" do Ápice: guarda os dados (banco Postgres), faz o login e aplica as regras de acesso.
Tudo aqui é no **plano gratuito**.

> Endereço usado abaixo: os apps ficam em `https://lucasportelasgt-sys.github.io/apice/`.
> Se o repositório no GitHub tiver outro nome, troque `apice` pelo nome dele.

---

## 1. Criar o projeto (região São Paulo)

1. Entre em **supabase.com** → **Start your project** → entre com o GitHub.
2. Clique em **New project**.
   - **Organization**: a sua (é criada na primeira vez).
   - **Project name**: `apice`.
   - **Database password**: clique em **Generate a password** e **guarde no seu gerenciador de senhas**. Não coloque em nenhum arquivo do projeto.
   - **Region**: **South America (São Paulo)**. É a `sa-east-1`, mais perto dos alunos.
   - **Plan**: Free.
3. Clique em **Create new project** e espere uns 2 minutos.

## 2. Aplicar as migrações (criar as tabelas e as regras)

"Migração" é um arquivo SQL que cria ou muda o banco. São 4, e a ordem importa. Abra sempre uma **New query** para cada arquivo.

1. No menu da esquerda, abra **SQL Editor** → **New query**.
2. No seu computador, abra `supabase/migrations/20261204000100_tabelas.sql`, copie tudo (Ctrl+A, Ctrl+C), cole no editor e clique em **Run**. Deve aparecer "Success. No rows returned".
3. Repita com `20261204000200_regras_de_acesso.sql`.
4. Repita com `20261204000300_gatilhos.sql`.
5. Repita com `20261204000400_permissoes_service_role.sql`.

**Conferir as regras de acesso:**

6. **New query** → cole o arquivo `supabase/testes/rls.sql` inteiro → **Run**.
7. Aparece uma tabela. A primeira linha deve dizer **"50 de 50 verificações ok"**, e a coluna `ok` deve estar toda `true`.
   O teste apaga sozinho os dados de mentira que cria.

> Se o editor parecer "preso" num usuário de teste, rode `reset role;` numa query nova.

> ⚠️ **Não** rode `supabase/testes/supabase-falso.sql` no Supabase. Ele é só para o teste no computador.

## 3. Pegar as chaves e colocar no `.env`

1. Menu da esquerda → **Project Settings** (engrenagem) → **Data API** (ou **API**).
2. Copie o **Project URL** (algo como `https://abcdefgh.supabase.co`). Use só o endereço base: **sem** `/rest/v1` e sem `/` no fim.
3. Em **API Keys**, copie a chave pública: **anon / public**, ou **publishable** (começa com `sb_publishable_`) nos projetos novos.
4. Na pasta do projeto, copie o arquivo `.env.exemplo` para `.env` e preencha:
   ```
   VITE_SUPABASE_URL=https://abcdefgh.supabase.co
   VITE_SUPABASE_ANON_KEY=a-chave-publica
   ```
   A chave pública pode ir no app: quem protege os dados são as regras de acesso (RLS).

**Só para a importação do backup** (etapa 6 da Fase 0):

5. Copie também a chave **service_role** ou **secret** (começa com `sb_secret_`) e coloque no `.env`:
   ```
   SUPABASE_SERVICE_ROLE_KEY=a-chave-secreta
   ```
   ⚠️ Essa chave **ignora todas as regras de acesso**. Ela fica **só** no `.env` do seu computador: nunca no GitHub, nunca no app, nunca no WhatsApp.
   Ela **não** pode começar com `VITE_`, porque o que começa com `VITE_` vai parar dentro do app publicado.

## 4. Login por e-mail e senha

1. Menu → **Authentication** → **Sign In / Providers**.
2. **Email** deve estar ligado (já vem assim).
3. Deixe **Confirm email** ligado: o aluno confirma o e-mail antes de entrar.

> O e-mail que o Supabase manda de graça tem limite baixo, de poucos e-mails por hora. Para o beta serve. Antes de vender, a Fase 4 configura um envio próprio (SMTP).

## 4b. Entrar com código no e-mail (sem senha)

O app deixa entrar com um **código de 6 números** enviado ao e-mail, além da senha. Serve também para quem esqueceu a senha. É gratuito e já vem ligado no Supabase, mas o e-mail padrão manda um link em vez do código. Para o e-mail mostrar o código:

1. No painel do Supabase: **Authentication → Emails** (ou **Email Templates**) → modelo **Magic Link**.
2. Em **Subject** (assunto), coloque: `Seu código do Ápice: {{ .Token }}`
3. Em **Body** (texto), troque tudo por:

   ```html
   <h2>Seu código de acesso ao Ápice</h2>
   <p>Digite este código no app para entrar:</p>
   <p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
   <p>O código vale por 1 hora. Se você não pediu, ignore este e-mail.</p>
   ```

4. Toque em **Save**.

Observações:

- Só entra quem já tem conta (o app pede o código com `shouldCreateUser: false`).
- O Supabase gratuito manda poucos e-mails por hora. Se muitos alunos usarem ao mesmo tempo, aparece "muitas tentativas"; no lançamento (Fase 4) vale ligar um serviço de e-mail próprio (SMTP).

## 5. Login com Google

Você vai criar uma "credencial" no Google, que é a permissão para o Ápice usar o "Entrar com Google".

**No Google Cloud** (console.cloud.google.com), com a sua conta Google:

1. No topo, clique no seletor de projetos → **Novo projeto** → nome `Apice` → **Criar**.
2. Menu → **APIs e serviços** → **Tela de permissão OAuth** (ou **Google Auth Platform**) → **Começar**:
   - nome do app: `Ápice`;
   - e-mail de suporte: o seu;
   - público: **Externo**;
   - contato: o seu e-mail → **Criar**.
3. Menu → **Credenciais** (ou **Clientes**) → **Criar credenciais** → **ID do cliente OAuth**:
   - tipo: **Aplicativo da Web**;
   - nome: `Apice Supabase`;
   - em **URIs de redirecionamento autorizados**, adicione `https://SEU-PROJETO.supabase.co/auth/v1/callback` (troque pelo seu Project URL);
   - clique em **Criar**.
4. Copie o **ID do cliente** e a **Chave secreta do cliente**.
5. Enquanto o app estiver "Em teste", só entram os e-mails cadastrados em **Público → Usuários de teste**. Para liberar para todo mundo, clique em **Publicar app**.

**No Supabase:**

6. **Authentication** → **Sign In / Providers** → **Google** → ligue, cole o **Client ID** e o **Client Secret** → **Save**.
   A chave secreta do Google fica **só** no Supabase.

## 6. URLs de redirecionamento (GitHub Pages)

Elas dizem ao Supabase para onde ele pode mandar a pessoa depois do login.

1. **Authentication** → **URL Configuration**.
2. **Site URL**: `https://lucasportelasgt-sys.github.io/apice/aluno/`
3. **Redirect URLs** → **Add URL**, uma de cada vez:
   - `https://lucasportelasgt-sys.github.io/apice/**`
   - `http://localhost:5173/**` (app do instrutor no computador)
   - `http://localhost:5174/**` (app do aluno no computador)
4. **Save**.

## 7. Virar instrutor no Ápice

Por segurança, ninguém vira instrutor sozinho. Você entra como instrutor assim:

1. **Authentication** → **Users** → **Add user** → **Create new user**:
   - o seu e-mail;
   - uma senha forte;
   - marque **Auto Confirm User** → **Create user**.
2. **SQL Editor** → **New query** → cole o comando abaixo, **trocando o e-mail** → **Run**:
   ```sql
   insert into public.instrutores (id, nome, nome_marca)
   select id, 'Lucas Portela', 'Ápice' from auth.users where email = 'SEU-EMAIL-AQUI';
   ```
   Deve aparecer "1 row".

Pronto. Ao entrar no app do instrutor com esse e-mail, aparece "Olá, Lucas".

## Mudanças futuras no banco

Cada mudança vira um arquivo novo em `supabase/migrations/`, com data no nome. Rode só os arquivos novos, na ordem, e depois o `rls.sql` de novo.
