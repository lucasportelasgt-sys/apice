# Publicar nas lojas (Play Store e App Store)

_Só explicação. Nada foi feito. Precisa do "ok" do Lucas, porque tem custo._

## Precisa mesmo?

Hoje o Ápice já é um **app instalável pelo navegador** (PWA): o aluno toca em "Instalar o app" e o ícone aparece na tela, abre em tela cheia, funciona sem internet e recebe avisos. Para 3 a 50 alunos, isso basta.

As lojas ajudam quando:

- as pessoas **procuram** o app na loja (marketing);
- passa uma imagem de "app de verdade" para clientes novos;
- no iPhone, os avisos ficam mais confiáveis. Hoje o aluno de iPhone precisa instalar pela tela de início e ter iOS 16.4 ou mais novo.

## Play Store (Android): mais simples

**Como:** **TWA** ("Trusted Web Activity"), com a ferramenta **Bubblewrap** do Google. Ela embrulha o site atual num app Android: o mesmo código, sem reescrever nada.

**Custos:** US$ 25, uma vez só (conta de desenvolvedor Google Play).

**Passos:**

1. Criar a conta Google Play Console (pede documento e pode levar alguns dias para aprovar).
2. Rodar o Bubblewrap apontando para `https://lucasportelasgt-sys.github.io/apice/aluno/`. Ele gera o arquivo do app (`.aab`).
3. Pôr um arquivo `assetlinks.json` no site, provando que o app e o site são do mesmo dono. Com GitHub Pages, é preciso um **domínio próprio** para isso funcionar direito (cerca de R$ 40 por ano).
4. Preencher a página da loja: fotos (já temos as de `scripts/apresentacao/`), descrição, política de privacidade (já temos) e o questionário de dados de saúde. O Google pede detalhes por ser app de saúde e condicionamento físico.
5. Desde 2023, contas pessoais novas precisam de um **teste fechado com 12 pessoas por 14 dias** antes de publicar. O beta de `docs/beta.md` ajuda, mas precisa de 12 testadores.
6. Mandar para revisão (de alguns dias a 1 semana).

**O que muda no app:** quase nada. As atualizações do site chegam sozinhas no app, sem mandar versão nova para a loja.

**Dois apps ou um?** Dá para fazer dois (Aluno e Instrutor) com a mesma conta. Sugestão: começar só com o **Ápice Aluno**.

## App Store (iPhone): mais caro e trabalhoso

**Como:** **Capacitor**, que embrulha o site num app iOS. A Apple não aceita um "site embrulhado" sem nada a mais, então é preciso usar recursos do iPhone, como as notificações nativas.

**Custos:**

- **US$ 99 por ano** (Apple Developer Program);
- **um Mac** para gerar o app (o Xcode só roda em Mac). Ou um serviço de Mac na nuvem, a partir de cerca de US$ 20 a 30 por mês, só quando for publicar.

**Passos:**

1. Conta Apple Developer (pede documento; como pessoa física, aparece o seu nome na loja).
2. Adicionar o Capacitor ao projeto e trocar os avisos do navegador pelas notificações da Apple (APNs). Isso mexe na função `avisos`.
3. Gerar o app no Xcode, testar no TestFlight com os alunos do beta.
4. Página da loja: fotos em vários tamanhos de iPhone, política de privacidade e a "etiqueta de privacidade" (quais dados o app coleta).
5. Revisão da Apple (1 a 3 dias, às vezes recusam e pedem ajustes).

**Atenção com pagamento:**

- A Apple exige que serviços **digitais** vendidos dentro do app paguem pela loja dela (15 a 30% de taxa).
- Treino com personal é serviço **prestado por uma pessoa**, e em geral pode ser cobrado por fora (Mercado Pago). Mesmo assim, a Apple às vezes questiona.
- O mais seguro no começo: no app do iPhone, mostrar o pagamento só como "combine com o seu professor" e deixar o Pix e o cartão no site.

## Resumo

|                    | Play Store                       | App Store                        |
| ------------------ | -------------------------------- | -------------------------------- |
| Custo              | US$ 25 uma vez (+ domínio)       | US$ 99 por ano + Mac             |
| Trabalho no código | Pequeno (TWA)                    | Médio (Capacitor + notificações) |
| Tempo até publicar | 3 a 4 semanas (teste de 14 dias) | 2 a 4 semanas                    |
| Pagamento pelo app | Sem mudança                      | Cuidado com a regra da Apple     |

**Sugestão:**

1. Termine o beta pelo navegador.
2. Depois, publique primeiro na **Play Store** (barato e quase sem mudar o código).
3. Deixe a App Store para quando houver vários instrutores pagando.
