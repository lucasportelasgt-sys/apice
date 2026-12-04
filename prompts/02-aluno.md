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
