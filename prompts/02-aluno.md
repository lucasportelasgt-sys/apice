# Fase 2: Ápice Aluno (nova conversa, depois da Fase 1)

Leia o `CLAUDE.md`, o `docs/ESTADO.md` e esta fase. Entre no modo de planejamento, divida em etapas com commit e espere o meu "ok".

A referência de experiência é `referencia/pagina-aluno/modelo.html`, a página do aluno que já uso hoje. Ela tem o treino do dia, a semana, a marcação por exercício, o PSE, a observação, o cartão do ciclo e o envio ao professor. No Ápice, tudo isso **sincroniza direto com o instrutor**, sem WhatsApp no meio.

## Princípios
- **O aluno só vê os próprios dados**, protegidos pelo RLS da Fase 0.
- **Funciona sem internet**: cada marcação é salva no aparelho na hora e sincroniza depois. Mostrar a situação: "salvo no celular" ou "enviado ao professor".
- Rápido de usar na academia, com uma mão: botões grandes e o mínimo de digitação.
- Instalável na tela inicial do celular, com uma tela "Como instalar" para iPhone e Android.

## Primeira entrada
1. O aluno abre o link de convite e cria a conta: e-mail e senha, ou Google.
2. **Termo de consentimento** (LGPD), com a versão registrada.
3. Se o instrutor pediu, o aluno preenche a **anamnese e o PAR-Q**:
   - em etapas, salvando o progresso;
   - ao terminar, aparece a mensagem "seu professor vai revisar".

## Abas
1. **Hoje** (abre nela)
   - Treino do dia com `treinoDoDia()`.
   - Semana do ciclo e fase.
   - Botões que levam à aba certa: musculação, corrida ou mobilidade.
   - Se for dia de descanso, mostra o próximo treino.
2. **Musculação**
   - A sessão do dia, com navegação pela semana. Cada exercício mostra:
     - prescrição da semana, com séries e voltas ajustadas à fase ou semana (como em `modelo.html`, função `ajusta`);
     - dica e link do vídeo do instrutor, ou busca no YouTube;
     - última carga e sugestão da próxima, pela função `sugestaoCarga`;
     - campos de carga (kg) e repetições por série, e RIR opcional;
     - marcação de "feito" por exercício.
   - **Aviso de dor**: botão "Senti dor" no exercício ou na sessão, com região (lista do motor), intensidade de 0 a 10 e observação.
     - Gera um alerta para o instrutor.
     - Com dor de 7 ou mais: orientar a parar o exercício e procurar o professor.
   - **No fim da sessão**: PSE de 0 a 10, observação geral e botão "Concluir treino".
   - Comentários do instrutor aparecem no treino registrado.
3. **Corrida**
   - O treino do dia: tipo, partes, ritmos do VDOT, frequência cardíaca e km previstos.
   - O aluno registra km, tempo, PSE, dor e observação.
   - Com o Strava conectado (Fase 3), o app preenche sozinho com a atividade do dia, e o aluno só confirma.
   - Tabela de ritmos e as fases do ciclo.
4. **Timer**
   - **Vem preenchido com o treino do dia** e também tem **modo livre**, igual ao `portela-timer`. Use `packages/timer-core` e o formato documentado em `docs/timer.md`.
   - Como converter a sessão do dia em etapas do timer:
     - **Circuito**: execução = `estacaoSeg` (ex.: 40 s), transição = `transSeg` (20 s), estações = itens do circuito, com o nome de cada exercício na tela, passagens = voltas ajustadas à semana, descanso entre passagens = `pausaVoltaSeg` (90 s), preparar = 10 s.
     - **Musculação tradicional**: descanso entre séries = `pausa` de cada exercício, contado ao tocar "série feita".
     - **Potência**: as séries do bloco, com a pausa dele.
     - **Corrida intervalada** (ex.: "4 × 800 m em ritmo I, com 3:30 de trote"): estime a duração de cada tiro pelo ritmo do VDOT, ou crie no motor uma saída estruturada de etapas, com teste novo. Inclua aquecimento e volta à calma.
   - Ao terminar o timer, oferecer "Marcar treino como feito".
5. **Histórico**
   - Calendário do ciclo com carimbos dos treinos feitos, como o cartão do ciclo em `modelo.html`.
   - Adesão (feitos ÷ previstos).
   - **Evolução**: gráficos de carga por exercício principal, PSE ao longo do tempo, km por semana e ritmo da corrida.
   - Lista dos registros com os comentários do instrutor.
6. **Perfil**
   - Dados básicos e instrutor.
   - Lembretes de treino: ativar e escolher o horário (Fase 3).
   - Conectar o Strava (Fase 3).
   - Exportar meus dados e pedir exclusão (LGPD).
   - Sair.

## Pronto quando
- Com um aluno de teste ligado ao instrutor:
  - ele marca um treino **sem internet**;
  - ao reconectar, o registro aparece no app do instrutor;
  - um registro com dor gera um alerta no painel do instrutor.
- O timer vem preenchido com o circuito do dia e o modo livre continua funcionando.
- O app instala na tela inicial do Android e do iPhone e abre offline.
- Testes de sincronização (Vitest) e Playwright no tamanho de celular passam.
- `docs/ESTADO.md` está atualizado.

## Ajustes pedidos pelo Lucas em 06/12/2026 (valem por cima do que está acima)

### Marca
- Logo e cores enviados: fundo grafite `#1C1C22`, degradê laranja do vermelho `#E8432E` ao laranja `#FF8A1E`, detalhe amarelo `#FFC23A`. Fonte do nome em caixa alta, pesada (estilo Montserrat). Ícones dos apps: Ápice Treino (halter), Ápice Timer (cronômetro), Ápice Run (corredor). Trocar os tokens provisórios de `packages/core/src/tema/tokens.ts` por estas cores, conferindo o contraste.

### Tema claro e escuro
- Botão no Perfil do **aluno e do instrutor**: "Seguir o celular" (padrão), "Claro" ou "Escuro", guardado no aparelho. O CSS já aceita `data-tema`.

### Cadastro
- Dois caminhos: o **convite individual** (já existe) e um **link público por instrutor** (para Instagram e bio), em que qualquer pessoa cria a conta e vira aluno pendente desse instrutor.
- Criar conta: e-mail, **senha e confirmar senha** (mostrar/ocultar senha, avisar se não conferem), "Esqueci a senha" e o Google como alternativa.
- Ordem depois da conta: **termo → pagamento → anamnese → "seu professor vai montar seu treino" → como instalar o app**.

### Como instalar (enquanto não estiver nas lojas)
- Ao terminar o cadastro, tela "Coloque o Ápice na tela inicial": Android (botão "Instalar" quando o Chrome permitir, senão menu ⋮ → "Instalar app") e iPhone (Safari → Compartilhar → "Adicionar à Tela de Início"), com desenhos de cada passo. Detectar o aparelho e mostrar só o caminho dele; não mostrar se já estiver instalado. Acessível de novo pelo Perfil.

### Pagamento (Mercado Pago)
- **Assinatura mensal no cartão** (Assinaturas do Mercado Pago), que o aluno pode **cancelar a qualquer momento** pelo Perfil, e **Pix** como pagamento avulso.
- **Planos por modalidade** (só musculação, só corrida, combo), com valores cadastrados pelo instrutor no Perfil dele (começar com valores de exemplo).
- Chave secreta (Access Token) só nos segredos do Supabase; uma Edge Function cria a cobrança e outra recebe o aviso (webhook) do Mercado Pago e atualiza o financeiro (pago, atrasado, cancelado). Testar primeiro com as credenciais de teste. Cada instrutor liga a própria conta do Mercado Pago (vários instrutores).

### Anamnese pelo aluno
- Além da saúde, o aluno responde: **objetivo e prazo** (prova ou evento), **dias e horários** (quantos dias, quais, tempo por treino), **local e equipamento**, **experiência e corrida** (há quanto tempo treina, distância e tempo atuais). Ficam de fora só os testes físicos e as escolhas técnicas do instrutor.

### Tela de treino do aluno (menos poluída)
- Botões no topo: **Semana de treino**, **Corrida periodizada**, **Dados e resumo**, **Ciclo completo**.
- Logo abaixo, só os dias que têm treino (Seg, Ter, Qua...), abrindo no dia de hoje.
- Musculação: só os exercícios (séries × repetições, pausa) e a marcação de feito; detalhes ("Como fazer", vídeo, carga anterior) num toque, recolhidos.
- Corrida: tipo, ritmo e o passo a passo (aquecer, principal, desacelerar) em linguagem de leigo, com "Iniciar no timer".
- Anamnese, zonas de corrida, medidas e objetivo ficam em "Dados e resumo"; as fases e semanas em "Ciclo completo".

### Ideias tiradas do vídeo de outro app (usar adaptado, não idêntico)
O Lucas mostrou o vídeo de outro app de treino e liberou usar as ideias, desde que o Ápice não fique idêntico: manter a marca, as cores, os textos e a organização do Ápice.
- **App do aluno**:
  - Entrar com **código de 6 números no e-mail**, como alternativa à senha (a senha com "confirmar senha" continua); mais Google e, no futuro, Apple.
  - Tela de **treino em andamento**: "Começar treino" abre uma tela com relógio do treino, descanso que conta sozinho ao marcar a série e "Finalizar" no topo.
  - Em cada série, colunas de **série, última vez (ex.: 14 kg × 10), kg, repetições e feito**, com "Adicionar série".
  - **Vídeo do exercício** abrindo na própria tela, num toque.
  - Início simples: saudação e o treino do dia em destaque, sem textos longos.
- **App do instrutor**:
  - Tabela de **séries semanais por grupo muscular** perto da edição da ficha.
  - Botão **"Ver como o aluno vê"** na página do aluno.
  - Atalhos prontos de **séries × repetições e pausa** (3×10, 4×8, 4×12) ao editar um exercício.

#### Respostas do Lucas sobre as ideias do vídeo (06/12/2026)
- **Login**: o cadastro pede senha e confirmar senha; na entrada, o aluno escolhe **senha ou código no e-mail**; Google também.
- **Início**: **por dia** (dias com treino no topo, abrindo no de hoje), não lista A, B, C.
- **Treino em andamento**: em cada série, **carga, repetições e feito**, já preenchidos com a sugestão do motor, e a coluna "última vez" ao lado (sem RIR para o aluno).
- **Vídeo do exercício**: abre **dentro do app** (o vídeo da Biblioteca do instrutor ou, se não houver, um do YouTube embutido).
- **Feedback por exercício**: botão com opções prontas ("Senti dor", "Muito fácil", "Muito difícil", "Não consegui fazer") e texto livre; "Senti dor" pede região e nota de 0 a 10 e gera alerta.
- **Finalizar**: resumo (tempo total, séries feitas, recorde do dia) e **PSE de 0 a 10 com carinhas**, mais recado opcional; tudo vai ao instrutor.
- **Instrutor** (entra nesta fase, junto com o tema): séries semanais por músculo perto da edição da ficha; "Ver como o aluno vê"; atalhos de séries × repetições e pausa. **Menu lateral: não usar** (decisão do Claude, autorizada pelo Lucas): o rodapé de abas continua, por ser melhor para usar com uma mão. A ficha do instrutor ganha abas no topo (Resumo, Treinos, Corrida, Exportar) em vez de uma rolagem longa.
