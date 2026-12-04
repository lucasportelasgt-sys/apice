# Fase 1: Ápice Instrutor (nova conversa, depois da Fase 0)

Leia o `CLAUDE.md`, o `docs/ESTADO.md` e esta fase. Entre no modo de planejamento e divida a fase em etapas pequenas, cada uma com commit. Espere o meu "ok".

O app atual está em `referencia/app-atual/` (`app.js` e `style.css`). Ele é a **referência de funcionalidade**, não de código: reconstrua em React com os componentes do projeto, usando o motor de `packages/motor`. Abra `app-atual-publicado.html` no navegador para ver como funciona hoje.

## Parte A: tudo o que o app atual já faz (paridade)

1. **Hoje (tela inicial)**
   - Treino do dia de cada aluno: semana do ciclo, fase, letra do treino (com o AB alternado), corrida e mobilidade.
   - Adesão do aluno e situação do pagamento.
   - Navegação entre dias.
2. **Alunos**
   - Lista com busca.
   - Botão "Ficha atual".
   - Janela do aluno com:
     - fichas anteriores;
     - avaliações e tabela de evolução;
     - gráficos: peso, cintura, testes, VDOT e cargas;
     - financeiro;
     - link da página do aluno.
3. **Anamnese completa**, com as mesmas seções e campos de `app.js` (funções `s1` a `s6`):
   - dados pessoais e PAR-Q;
   - condições de saúde, medicações e pressão arterial;
   - gestação e pós-parto, com o protocolo de diástase;
   - dores por região e intensidade;
   - testes e 1RM;
   - preferências;
   - treino:
     - modalidade: musculação, corrida ou as duas;
     - método e dias;
     - estrutura da semana: automática, AB repetido ou variada;
     - modelo de periodização: automático, ondulatório ou por fases (Bompa);
     - local e equipamentos, HIIT e mobilidade;
     - dados de corrida: dias, km, prova recente e prova-alvo;
     - semanas e data de início.
4. **Gerar ficha** com `gerar()` do motor:
   - salva automaticamente;
   - se gerar de novo no mesmo dia e ainda não houver registros, substitui a anterior.
5. **Ficha**
   - Cabeçalho, alertas, cuidados por região, semana de treino e rotação do AB.
   - Sessões coloridas, cada uma com aquecimento, blocos, exercícios e volta à calma.
   - Fases da musculação, corrida dia a dia (ritmo e km), progressão, volume por músculo e regras com a seção da Base Científica.
   - Hábitos, sinais de alerta e reavaliação.
6. **Editar a ficha**
   - Trocar exercício pelos substitutos seguros do motor e editar séries, repetições e pausas.
   - As edições salvam sozinhas.
7. **Exportações**
   - **PDF A4** com coluna "Vídeo" e link clicável em cada exercício.
   - **Calendário em PDF**: um mês por folha deitada, com feriados nacionais, um quadrado para marcar "feito" e espaço para carga e PSE, mais as folhas de cada treino.
   - **Agenda em CSV** para importar no Google Agenda.
   - **Imagens das sessões**.
   - **Texto para WhatsApp**.
8. **Registro de treino pelo instrutor**: carga, repetições, RIR e PSE, com sugestão da próxima carga pela função `sugestaoCarga`.
9. **Biblioteca**: exercícios do motor, com o link do vídeo próprio do instrutor em cada um. Por enquanto só links do YouTube, sem upload de vídeo.
10. **Modelos**
    - Salvar uma ficha como modelo e aplicar em outro aluno.
    - Ao aplicar, conferir a segurança com `permitido` e `substitutos` e mostrar as trocas feitas.
11. **Financeiro manual**
    - Plano, valor, dia de vencimento e situação: em dia, vence em breve ou atrasado.
    - Botão "Registrar pagamento" (Pix manual) e histórico.
12. **Exportar backup** de todos os dados do instrutor em JSON. Exigência da LGPD e segurança para o instrutor.

## Parte B: novidades

1. **Convite do aluno**
   - Gera um link de convite, com prazo de validade, já com o texto pronto para o WhatsApp.
   - O aluno cria a conta (e-mail e senha, ou Google) e fica ligado ao instrutor.
   - Mostrar a situação do convite: enviado, aceito ou expirado.
2. **Painel do dia**, no topo da tela Hoje:
   - quem treinou hoje;
   - quem faltou (treino previsto sem registro até ontem);
   - alertas de dor e de PSE alto, com o botão "Resolver";
   - pagamentos atrasados.
3. **Anamnese pelo aluno**
   - O instrutor envia o pedido, e o aluno aceita o termo e preenche a anamnese e o PAR-Q no app dele.
   - Chega para o instrutor como "pendente de revisão". Ele revisa, ajusta e gera a ficha.
   - PAR-Q com algum "sim" mostra o aviso de liberação médica, como no app atual.
4. **Comentários no treino**: em cada registro do aluno, o instrutor escreve um comentário curto, que o aluno vê no app dele. Mostrar como lido ou não lido.
5. **Relatório mensal em PDF**, por aluno:
   - frequência (feitos ÷ previstos);
   - evolução de peso, cintura e testes;
   - cargas dos exercícios principais, com gráfico;
   - quilômetros e ritmo da corrida;
   - PSE médio e dores relatadas;
   - comentários do instrutor;
   - próximos passos.

   Botão para baixar ou enviar pelo WhatsApp.
6. **Perfil do instrutor**: nome, marca, WhatsApp, CREF (opcional) e logo, usados nos PDFs e nas mensagens.
7. **Base preparada para vários instrutores**: cada instrutor só vê os seus dados. Ainda não precisa ter tela de assinatura nem cobrança da plataforma.

## Pronto quando
- Gero a ficha do Lucas importado e ela sai igual à do app atual para a mesma anamnese. Faça um teste automático comparando o motor nas duas versões.
- Os PDFs abrem com os links de vídeo clicáveis.
- O convite cria a conta do aluno e o liga ao instrutor certo.
- O painel do dia mostra alertas e faltas de um aluno de teste.
- O relatório mensal sai em PDF.
- Testes, lint e build passam, inclusive o Playwright no tamanho de celular.
- `docs/ESTADO.md` está atualizado.
