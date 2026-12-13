# E-mail próprio (pronto para quando for a hora)

_Decisão de 12/12/2026: deixar para depois. Para o beta com 3 a 5 alunos, o e-mail atual do Supabase basta._

## Por que trocar um dia

Hoje os e-mails do app saem do servidor grátis do Supabase:

- confirmar a conta;
- código para entrar;
- trocar a senha.

Esse servidor tem três limites:

- **manda poucos e-mails por hora** (uns 2 a 4). Com muitos alunos entrando no mesmo dia, alguns não recebem;
- o remetente é do Supabase, e **às vezes cai no spam**;
- o Supabase avisa que esse servidor é só para testes.

Com um e-mail próprio, sai como `nao-responda@seudominio.com.br`, sem esse limite e com menos chance de spam.

## O que precisa

1. **Domínio próprio**, por exemplo `apice.com.br`. No [Registro.br](https://registro.br), custa cerca de R$ 40 por ano. _Isso é pago: só com o seu "ok"._
2. **Resend** ([resend.com](https://resend.com)), serviço de envio de e-mail. O plano grátis manda 3.000 e-mails por mês, mais que suficiente.

O mesmo domínio também serve para a página de apresentação (`apice.com.br` em vez de `lucasportelasgt-sys.github.io/apice`) e para a Play Store (`docs/lojas.md`).

## Passo a passo (quando comprar o domínio)

1. **Registro.br:** compre o domínio. Ele fica no seu CPF.
2. **Resend:** crie a conta (com Google, por exemplo) e vá em **Domains → Add Domain**. Digite o domínio e escolha a região **São Paulo (sa-east-1)**.
3. O Resend mostra 3 ou 4 linhas de "DNS" (tipo, nome e valor). No Registro.br, abra o domínio, vá em **Editar zona** e copie cada linha igualzinho. Volte ao Resend e clique em **Verify**. Pode levar de minutos a algumas horas.
4. **Resend → API Keys → Create API Key**, só com permissão de envio. **Copie a chave e não mande para ninguém, nem aqui no chat.** Ela vai direto para o Supabase no passo seguinte.
5. **Supabase → Authentication → Emails → SMTP Settings** (pode estar em **Project Settings → Authentication**). Ligue **Enable custom SMTP** e preencha:
   - Sender email: `nao-responda@seudominio.com.br`
   - Sender name: `Ápice`
   - Host: `smtp.resend.com`, Port: `465`
   - Username: `resend`
   - Password: a chave do passo 4
6. Salve. Em **Authentication → Rate Limits**, suba "e-mails por hora" para uns 100.
7. Cole os modelos abaixo em **Authentication → Emails → Templates**.
8. Teste: crie uma conta de teste, peça um código e use o "Esqueci minha senha".

## Modelos de e-mail em português

Em cada modelo, troque o **Subject** (assunto) e o corpo (**Message body**). Os trechos entre `{{ }}` são preenchidos pelo Supabase: não mude.

### Confirm signup (confirmar conta)

Assunto: `Confirme o seu e-mail no Ápice`

```html
<h2>Bem-vindo ao Ápice!</h2>
<p>Toque no botão para confirmar o seu e-mail e começar:</p>
<p>
  <a
    href="{{ .ConfirmationURL }}"
    style="display:inline-block;padding:12px 20px;background:#C2410C;color:#ffffff;border-radius:10px;text-decoration:none;font-weight:bold"
    >Confirmar e-mail</a
  >
</p>
<p style="color:#55555E">Se você não criou uma conta no Ápice, ignore este e-mail.</p>
```

### Magic Link (código para entrar)

Assunto: `Seu código do Ápice: {{ .Token }}`

```html
<h2>Seu código para entrar no Ápice</h2>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>Digite este código no app. Ele vale por 1 hora.</p>
<p style="color:#55555E">
  Se não foi você que pediu, ignore este e-mail: ninguém entra na sua conta sem o código.
</p>
```

### Reset Password (trocar a senha)

Assunto: `Crie uma nova senha no Ápice`

```html
<h2>Nova senha</h2>
<p>
  Recebemos um pedido para trocar a senha da sua conta no Ápice. Toque no botão para criar uma nova:
</p>
<p>
  <a
    href="{{ .ConfirmationURL }}"
    style="display:inline-block;padding:12px 20px;background:#C2410C;color:#ffffff;border-radius:10px;text-decoration:none;font-weight:bold"
    >Criar nova senha</a
  >
</p>
<p style="color:#55555E">Se não foi você, ignore este e-mail: a sua senha continua a mesma.</p>
```

### Change Email Address (troca de e-mail)

O app não troca e-mail (decisão do Lucas), mas o Supabase tem o modelo. Assunto: `Confirme o novo e-mail no Ápice`

```html
<p>Toque para confirmar a troca do seu e-mail no Ápice:</p>
<p><a href="{{ .ConfirmationURL }}">Confirmar novo e-mail</a></p>
```

_Dica: se o painel do Supabase já deixar editar os modelos mesmo sem o SMTP próprio, você pode colar estes textos antes. Eles só ficam em português, e o limite por hora continua._
