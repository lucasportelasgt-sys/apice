# Mercado Pago: passo a passo (para quem nunca usou)

O aluno paga você pelo app: **Pix** (um mês por vez) ou **assinatura no cartão** (cobra sozinha todo mês). O dinheiro cai direto na sua conta do Mercado Pago. Não há mensalidade; o Mercado Pago desconta uma taxa de cada pagamento recebido (confira a da sua conta no app deles).

São 5 passos, uns 20 minutos, no computador.

> **A chave secreta (Access Token)** é como a senha da sua conta. Ela vai **só** para os segredos do Supabase (passo 3). Não mande para ninguém, nem para o Claude, e não coloque em arquivo.

## 1. Criar as tabelas no Supabase

1. Abra [o arquivo da migração](https://raw.githubusercontent.com/lucasportelasgt-sys/apice/main/supabase/migrations/20261211000200_mercado_pago.sql), selecione tudo (Ctrl+A) e copie (Ctrl+C).
2. No Supabase: **SQL Editor → New query**, cole e clique em **Run**. Deve aparecer "Success".

## 2. Colocar a função de cobrança no Supabase

1. No Supabase, menu da esquerda: **Edge Functions → Deploy a new function → Via Editor**.
2. No nome da função, escreva exatamente `mercado-pago`.
3. Apague o código de exemplo. Abra [o código da função](https://raw.githubusercontent.com/lucasportelasgt-sys/apice/main/supabase/functions/mercado-pago/index.ts), copie tudo e cole no lugar.
4. Clique em **Deploy function**.
5. Nos detalhes da função, **desligue** a opção "Verify JWT" e salve. (A própria função confere quem está pedindo.)

## 3. Pegar a chave de teste e guardar no Supabase

1. Entre em [Suas integrações](https://www.mercadopago.com.br/developers/panel/app) com a sua conta do Mercado Pago e clique em **Criar aplicação**. Nome: `Apice`. Se perguntar, escolha pagamentos **online**, sem plataforma de loja, com **Checkout Transparente** (API de pagamentos).
2. Dentro da aplicação, abra **Credenciais de teste** e copie o **Access Token**.
3. No Supabase: **Edge Functions → Secrets**. Em Name, escreva `MP_ACCESS_TOKEN`; em Value, cole a chave. Salve.

## 4. Testar

1. No Ápice Instrutor, **Perfil → Receber pelo Mercado Pago**: coloque os seus preços e toque em **Ligar pagamento**. Antes, confira o Financeiro dos alunos que não pagam (Família, Cortesia): com isso preenchido, o app não cobra deles.
2. Entre no Ápice Aluno com uma conta de aluno de teste, em **Perfil → Abrir pagamento**, e toque em **Gerar Pix**. Se aparecer o código, está tudo ligado.
3. Com a chave de teste, o Pix **não** pode ser pago de verdade.
4. Toque em **Desligar pagamento** até fazer o passo 5, para nenhum aluno receber um Pix de teste.

## 5. Valer de verdade

1. Na mesma aplicação do Mercado Pago, abra **Credenciais de produção**, ative (ele pede o ramo e o site: use `https://lucasportelasgt-sys.github.io/apice/`) e copie o **Access Token**.
2. No Supabase, em **Edge Functions → Secrets**, troque o valor de `MP_ACCESS_TOKEN` por essa chave.
3. No app, ligue o pagamento. Para o primeiro teste, ponha o valor de R$ 1 no Financeiro de um aluno de teste e pague o Pix com a conta de **outra pessoa** (o Mercado Pago não deixa pagar a si mesmo). Depois teste também a assinatura no cartão e cancele.

## Como funciona no dia a dia

- Quem tem valor no **Financeiro** paga esse valor. Quem não tem escolhe um dos seus planos.
- O aluno novo do link público só paga **depois que você aceita**.
- Atraso só mostra um aviso; nada trava.
- O pagamento aparece sozinho no Financeiro quando você abre a aba **Hoje** ou o aluno abre a tela de pagamento.
- Para devolver um dinheiro, faça no app do Mercado Pago. O Ápice tira o pagamento da lista depois (até 60 dias para o Pix).
- Se mudar o preço, quem já assinou continua no antigo: cancele a assinatura e peça para assinar de novo.
- Quando houver um segundo professor no Ápice, o pagamento para até você criar o segredo `MP_INSTRUTOR_ID` (o id do professor dono da conta). É uma trava, para o dinheiro de um não cair na conta do outro.

## Se der erro

| Mensagem                                     | O que fazer                                        |
| -------------------------------------------- | -------------------------------------------------- |
| "Falta ativar esta função no Supabase"       | Passo 1.                                           |
| "O pagamento pelo app ainda não foi ativado" | Passo 2 (confira o nome `mercado-pago`).           |
| "O pagamento pelo app ainda não foi ligado"  | Passo 3 (confira o nome `MP_ACCESS_TOKEN`).        |
| "O Mercado Pago recusou a chave"             | Copie a chave de novo, inteira.                    |
| Outro erro                                   | Supabase → Edge Functions → `mercado-pago` → Logs. |
