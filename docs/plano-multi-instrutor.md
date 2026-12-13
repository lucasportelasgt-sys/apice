# Plano: vários instrutores (sem cobrar ainda)

_Só o plano. Nada daqui está feito. Antes de começar: o "ok" do Lucas e a revisão dos termos pelo advogado._

## Como está hoje

- Cada instrutor é uma linha na tabela `instrutores`, criada à mão no SQL Editor (`docs/supabase.md`).
- O banco já separa tudo por instrutor: um não vê os alunos do outro, e isso é testado a cada mudança (`supabase/testes/dois_instrutores.sql`).
- Cada instrutor liga o **próprio** Mercado Pago, e o dinheiro dos alunos vai direto para a conta dele.

Ou seja: a parte difícil (separar os dados) já está pronta. Falta o cadastro, o limite e a cobrança.

## 1. Cadastro de novo instrutor por convite do Lucas

**Como fica para o Lucas:** no app do instrutor, aparece uma aba **Administração**, só para ele. Lá, ele toca em **Convidar instrutor**, digita o nome e escolhe o plano. O app gera um link para mandar no WhatsApp.

**Como fica para o novo instrutor:** ele abre o link, cria a conta (Google ou e-mail e senha), aceita os termos de uso do instrutor e cai na aba Hoje, vazia, com um passo a passo: perfil e logo, preços, primeiro aluno.

**O que muda no banco:**

- tabela `admins (user_id)`: quem pode convidar instrutores (só o Lucas);
- tabela `convites_instrutor (token, nome, plano, expira_em, usado_em, usado_por)`, igual ao convite de aluno;
- função `aceitar_convite_instrutor(token)`, que cria a linha em `instrutores` (hoje ninguém consegue criar sozinho, e continua assim);
- colunas novas em `instrutores`: `plano` (`gratis`, `basico`, `pro`), `limite_alunos` e `ativo`.

**Testes:** a varredura com dois instrutores ganha um terceiro, recém-convidado. O convite usado, expirado ou de outro tipo deve ser recusado.

## 2. Limite de alunos por plano

| Plano  | Alunos ativos | Ideia de preço (a definir) |
| ------ | ------------- | -------------------------- |
| Grátis | até 3         | R$ 0                       |
| Básico | até 20        | R$ 39 a R$ 59 por mês      |
| Pro    | até 60        | R$ 79 a R$ 119 por mês     |

- O banco confere o limite num gatilho, ao criar aluno ou ao mudar de "pausado" para "ativo". Assim nenhum app consegue passar do limite.
- Contam só os alunos **ativos**. Pausados e inativos não contam: o instrutor pode pausar um para abrir vaga.
- Na tela: "12 de 20 alunos ativos". Ao chegar no limite, aparece a mensagem com o botão de mudar de plano.
- O link público também respeita o limite. Hoje ele já tem uma trava de 50 cadastros pendentes.

## 3. Como cobrar a assinatura dos instrutores (futuro)

**Recomendação:** a **assinatura do Mercado Pago** (a mesma que os alunos já usam), na conta do Lucas.

- **Como funciona:** o instrutor assina pelo app (Perfil → Meu plano), com cartão. O Mercado Pago cobra todo mês sozinho.
- **Ligar e desligar o plano:** a função `mercado-pago` ganha a ação `assinar-instrutor`. A conferência diária, que já existe para os alunos, liga ou desliga o plano conforme o pagamento.
- **Se o pagamento falhar:**
  - 7 dias de tolerância, com aviso no app;
  - depois, o instrutor fica no plano Grátis: **nada é apagado**;
  - os alunos acima do limite ficam "só leitura" até ele pagar ou pausar alguém.
- **Teste grátis:** 30 dias de plano Básico para quem entra por convite.

**Separação dos dois dinheiros:**

| Quem paga                     | Para quem             | Como                                  |
| ----------------------------- | --------------------- | ------------------------------------- |
| Aluno → mensalidade do treino | Instrutor             | Mercado Pago do instrutor (já existe) |
| Instrutor → uso do Ápice      | Lucas (dono do Ápice) | Mercado Pago do Lucas (novo)          |

O Ápice **nunca** passa o dinheiro do aluno pela conta do Lucas. Isso evita o Lucas virar intermediador de pagamento, que tem regras e impostos próprios.

## Riscos e cuidados

- **LGPD:** com outros instrutores, o Ápice vira **operador** dos dados dos alunos deles. Antes de abrir, é preciso:
  - um contrato de operador nos termos do instrutor;
  - definir o encarregado de dados (`docs/legal/`).
- **Impostos e nota fiscal:** cobrar dos instrutores é receita do Lucas. Antes, vale conversar com um contador (MEI aceita "desenvolvimento de software"? CNAE e limite de faturamento).
- **Suporte:** com mais instrutores, o "Reportar problema" deles precisa chegar ao Lucas, e não só ficar com o próprio instrutor. Para isso, a aba Administração lista os relatos de todos.
- **Custos do Supabase:** o plano grátis aguenta algumas dezenas de instrutores. Com cerca de 500 alunos ativos ou mais, considerar o plano Pro (US$ 25 por mês), o que dá backup diário automático.
- **E-mail:** o e-mail grátis do Supabase manda poucos por hora. Antes de abrir, ligar o e-mail próprio (`docs/email.md`).

## Ordem sugerida, quando for a hora

1. E-mail próprio e termos revisados.
2. Convite de instrutor e aba Administração.
3. Limite por plano (todos começam no Grátis com limite alto).
4. Cobrança da assinatura do instrutor.
