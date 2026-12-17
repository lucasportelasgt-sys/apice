# Estado do projeto Ápice

_Atualizado em 17/12/2026 (biset, técnicas de intensidade e cadência na Fase 5). Em 13/12/2026: Fase 4 (beta, segurança, termos, página de apresentação e planos) pronta; falta o Lucas ativar e chamar os alunos do beta._

## Resumo

A Fase 0 está pronta e publicada. **A Fase 1 está concluída e publicada** (18 de 18 etapas): o Ápice Instrutor faz tudo o que o app atual faz e ganhou convite do aluno, termo e anamnese pelo aluno, painel do dia, comentários, relatório mensal, perfil com logo e backup. Falta você testar no celular e fazer os itens de "Falta fazer (você)".

## Fase 2: rodada 2 (concluída)

- [x] **Evolução**: recados do professor com "Entendi" (o instrutor vê como lido; o rodapé mostra quantos há para ler), calendário do ciclo, treinos feitos com os detalhes e os comentários, e gráficos (cargas, km por semana, ritmo, esforço e peso). Lógica em `packages/core/src/evolucao.ts`.
- [x] **Timer**: o circuito ou a corrida do dia já vem montado ("Abrir no timer" na tela do treino), descanso rápido e modo livre, com som, voz e vibração; no fim, "Marcar treino como feito". A conversão fica em `packages/core/src/treino-timer.ts`: ela lê os textos da corrida feitos pelo motor; se não entender alguma parte, o timer não aparece. O teste confere o tempo com o do motor nos planos de exemplo.
- [x] **Sem internet**: o app do aluno abre com a cópia salva no celular (`apice-copia:` no localStorage, apagada ao sair).
- [x] **Anamnese ampliada**: prazo do objetivo, dias preferidos, melhor horário e há quanto tempo corre. São informação para o instrutor; o motor não usa.
- [x] **Meus dados (LGPD)**, no Perfil: baixar uma cópia e pedir a exclusão ao professor pelo WhatsApp (precisa do WhatsApp preenchido no Perfil do instrutor).

- [x] **Link público de cadastro**: no Perfil do instrutor, "Link para novos alunos" cria, copia, muda e desliga o link (`aluno/#/professor/<código>`). Quem se cadastra vira aluno "pendente", já com a anamnese pedida; na aba Hoje, "Novos alunos pelo link" tem Aceitar e Ver. Limite de 50 pendentes, contra cadastros falsos. Migração `20261211000100_link_publico.sql`, testada em `supabase/testes/link.sql`. Migração aplicada em 11/12/2026. O e-mail grátis do Supabase não serve para desconhecidos (poucos por hora e só para a equipe do projeto): por isso o Google aparece primeiro; para o cadastro por e-mail, é preciso um SMTP próprio.

- [x] **Pagamento pelo Mercado Pago (código pronto em 11/12/2026; falta o Lucas ativar, `docs/mercado-pago.md`)**: Pix do mês ou assinatura no cartão, com cancelamento pelo aluno e pelo instrutor. Decisões: o aluno novo paga só depois do aceite; atraso só avisa.
  - Edge Function `supabase/functions/mercado-pago` (um arquivo, sem dependências, para colar no painel): ações `pix`, `assinar`, `cancelar` e `conferir`. O preço vem sempre do banco e "pago" só vale quando o Mercado Pago confirma.
  - Sem webhook: a tela Hoje e a tela de pagamento perguntam ao Mercado Pago (`conferir`). A documentação deles diz que as assinaturas não usam o webhook do painel.
  - Migração `20261211000200_mercado_pago.sql` (tabelas `planos`, `assinaturas` e `cobrancas_pix`; os apps só leem as duas últimas). Testes em `supabase/testes/pagamento.sql`, `supabase/testes/mercado-pago.test.ts` e `e2e/pagamento.spec.ts`.
  - Uma conta do Mercado Pago só, por enquanto: com mais de um instrutor, a função exige `MP_INSTRUTOR_ID`. Cada um ligar a própria conta (OAuth) fica para quando houver outro instrutor.
  - **Ainda não testado com o Mercado Pago de verdade.**

- [x] **Ajustes pedidos em 11/12/2026**:
  - anamnese: os botões do fim não flutuam mais sobre as perguntas;
  - treino em andamento: botões Pausar/Continuar e Zerar no relógio (a pausa vale mesmo fechando o app);
  - motor: quando o tempo permite, 1 ou 2 exercícios a mais por treino (`packages/motor/LEIA-ME.md`); só vale para fichas novas;
  - avisos no celular do instrutor quando o aluno envia a anamnese (`docs/avisos.md`; **falta o Lucas ativar**): função `avisos`, migração `20261211000300_avisos.sql` e `apps/instrutor/public/aviso-sw.js`. Na aba Hoje, quem já enviou aparece primeiro, com "só falta aceitar".

- [x] **Senha (12/12/2026)**: "Esqueci minha senha" na tela de entrar (link por e-mail que abre "Criar nova senha"), "Alterar senha" ou "Criar senha" (quem entra pelo Google) e "Sair dos outros aparelhos" no Perfil dos dois apps (`packages/ui/src/senha.tsx`). Trocar o e-mail ficou de fora, a pedido do Lucas.

**Fase 2:** concluída.

## Fase 5: ajustes antes do beta (13/12/2026)

- [x] **Base científica no site** (`/base-cientifica/`, gerada de `docs/base-cientifica.md`), aberta pela Biblioteca e pela ficha.
  - Referências conferidas no PubMed (112 de 112, por título, autor e ano) e pelo DOI.
  - Corrigidos: o primeiro autor de uma referência (Kneffel, e não Grgic), os autores que faltavam e o link de Liu (2014).
  - Novas referências: Kassiano (2022) e Baz-Valle (2019), sobre variar os exercícios.
  - O limite de dor de 3/10 é mais cauteloso que o do estudo (5/10), de propósito, e a ficha agora diz isso.
- [x] **Reavaliação**: a ficha nova de quem já tinha ficha mantém os exercícios principais (para comparar a carga) e troca os acessórios por opções seguras ainda não feitas. Avisa quantos acessórios trocou. Motor: `exerciciosAnteriores`.
- [x] **17 exercícios novos** (177 no total), entre eles cadeira adutora, encolhimento, rosca Scott, elevação de pernas, leg press horizontal, supino inclinado com barra, remada cavalinho e opções avançadas (pistol, terra sumô, paralelas, barra com peso). Cada um tem a carga por região de dor.
- [x] **Treino do aluno com números maiores**: carga e repetições em 28 px, descanso em 40 px, e nenhum texto menor que 12 px no app.
- [x] **Evolução do aluno**: escolhe qualquer exercício e vê o gráfico da carga, o recorde e a última vez.
- [x] **Vídeos**: `docs/videos.md` com os 30 exercícios que o motor mais usa, para gravar aos poucos.
- [x] **Macrociclo entre fichas**: na reavaliação, a ficha por fases (Bompa) continua da fase seguinte à última feita (por exemplo, hipertrofia → força máxima). O campo "Fase do macrociclo" na anamnese deixa escolher outra fase ou recomeçar. A ficha mostra os ciclos feitos e a próxima fase; o aviso ao gerar diz "Ciclo 2 do macrociclo: começa em…".
  - Para testar: numa aluna com ficha "Por fases (Bompa)", gere a ficha de novo e veja o aviso e o cartão "Fases da musculação" na aba Treinos.
- [x] **Lembrete de reavaliação**: a aba Hoje mostra "Reavaliações chegando", com os alunos cuja ficha termina nos próximos 7 dias (ou já terminou), a próxima fase do macrociclo e o atalho para a anamnese.
- [x] **Resumo da semana do aluno**: no Início, o cartão "Sua semana" mostra os treinos feitos e previstos, os quilômetros e os recordes de carga.
- [x] **Fotos de evolução**: no app do aluno (Evolução → Fotos) e na página do aluno no app do instrutor. Precisa da autorização marcada, fica numa pasta privada (só o aluno e o professor), tem comparação antes e depois e o aluno pode apagar. Migração aplicada em 14/12/2026. Falta levar o ponto 6 das notas da política de privacidade ao advogado.
- [x] **Biset / supersérie (14/12/2026)**: novo método "Biset (pares)" na anamnese. No automático, entra sozinho com treinos de 45 min ou menos e em casa (só musculação tradicional de adultos sem condição especial). Os exercícios que não competem (empurrar com puxar, superior com inferior) saem em pares A1/A2, com descanso só depois do par; os principais de força ficam fora. O tempo economizado vira mais exercício. A ficha do instrutor, o treino do aluno, o treino em andamento, o PDF, o calendário, a imagem e o texto do WhatsApp mostram A1/A2 e o descanso do par. Só as fichas novas usam o biset.
  - Para testar: gere uma ficha de 45 min (ou escolha "Biset (pares)") e veja os pares na aba Treinos e no app do aluno.
- [x] **Técnicas de intensidade (14/12/2026)**: campo "Técnicas de intensidade" na anamnese (Automático, Sim, Não). Drop-set e rest-pause só na última série de um acessório em máquina ou cabo, um por treino, alternando entre os treinos, só nas semanas de progressão e pico. No automático: hipertrofia, intermediário ou avançado. Ficam de fora iniciantes, idosos, adolescentes, gestantes, pós-parto, hipertensos, liberação pendente, Saúde, Autonomia e exercícios que carregam uma região com dor. Aparece na ficha, no treino do aluno (só nas semanas que valem), no treino em andamento, no PDF, no calendário, na imagem e no WhatsApp. Base científica com 5 referências novas, conferidas no PubMed. Só as fichas novas usam.
  - Para testar: gere uma ficha de hipertrofia para um aluno intermediário e veja "Última série: drop-set…" num exercício de máquina; no app do aluno, a técnica aparece a partir da semana 2.
- [x] **Cadência (17/12/2026)**: campo "Cadência controlada" na anamnese (Automático, Sim, Não). Mostra "Desça em 3 s" junto de séries × repetições, sem mudar o treino: iniciantes nas primeiras semanas, dor de 1 a 6 na região do exercício e adaptação anatômica. Aparece na ficha, no treino do aluno, no treino em andamento, no PDF, no calendário, na imagem e no WhatsApp. Só as fichas novas usam.
  - Para testar: gere uma ficha para um aluno iniciante e veja "Desça em 3 s" na 1ª semana.
- [x] **Correções do biset e das técnicas (17/12/2026)**:
  - ao usar um modelo de ficha, biset, drop-set e rest-pause passavam para alunos que deveriam ficar de fora (gestante, idoso, hipertenso). Agora a ficha é refeita conforme a anamnese de quem recebe. **Confira as fichas montadas com modelo entre 14 e 17/12/2026.**
  - ao trocar ou apagar um exercício do par, o que sobrava ficava com 15 s de descanso. Agora volta ao descanso normal, e a troca por um exercício do mesmo grupo mantém o par.
  - no PDF, o descanso do biset quebrava as palavras na coluna estreita; agora é curto ("vá ao A2", "2 min após o par").
- [x] **Manual do aluno revisado (17/12/2026)**: conferido com o motor; nova pergunta "O que quer dizer 'desça em 3 s'?" e duas faixas de repetições corrigidas (Emagrecimento e Condicionamento, avançado).
- Ficam para depois: conversa dentro do app e lojas de aplicativos.

## Fase 4: beta e preparo para vender (13/12/2026)

- [x] **Reportar problema** nos dois apps (Perfil). O instrutor vê e marca como resolvido em Perfil → Problemas reportados. Tabela `feedback` (migração `20261213000100_feedback.sql`), com limite de 20 relatos por dia por pessoa.
- [x] **Roteiro do beta**: `docs/beta.md` (checklist do aluno e do instrutor e mensagem pronta para o WhatsApp).
- [x] **Revisão de segurança**: `docs/seguranca.md`.
  - A varredura com dois instrutores agora cobre todas as tabelas.
  - Corrigido: a conta do aluno só se liga pelo convite (migração `20261213000200_seguranca.sql`).
- [x] **Termos de uso e Política de privacidade** (rascunhos para advogado) em `docs/legal/`, publicados em `/termos/` e `/privacidade/`, com link na tela de entrar. As notas para o advogado não vão para o site.
- [x] **Página de apresentação** na raiz do site, com fotos das telas usando dados fictícios (`FOTOS=1 npx playwright test e2e/apresentacao.spec.ts`). O contato é o e-mail apicefitnessapp@gmail.com (seção "Fale comigo" e link no rodapé), definido em `scripts/apresentacao/contato.json`.
- [x] **Planos, sem nada implementado**:
  - vários instrutores e cobrança: `docs/plano-multi-instrutor.md`;
  - lojas: `docs/lojas.md`;
  - e-mail próprio: `docs/email.md`.

## Fase 3: lembretes e avisos (12/12/2026)

- [x] **Lembrete de treino** no celular do aluno (Perfil → Lembrete de treino, com horário): só em dia com treino e se ele ainda não registrou. Texto: "Hoje é Treino A. Bora?".
- [x] **Aviso de dor** no celular do instrutor (pode desligar no Perfil). Os avisos agora levam texto, criptografado como manda o padrão da web (RFC 8291, testado com o exemplo oficial).
- [x] Função `avisos` montada a partir de `supabase/funcoes-fonte/avisos.ts` junto com o motor (`npm run funcoes -w supabase`); relógio a cada 5 minutos com pg_cron (`supabase/agendar/avisos-a-cada-5-min.sql`). Migração `20261212000100_lembretes.sql`.
- [x] **Relatórios do mês**: do dia 1º ao 7, a aba Hoje mostra os alunos para mandar o relatório do mês anterior, com "Já enviei".
- [x] **Velocidade**: telas pouco usadas carregam só quando abertas (e continuam funcionando sem internet). Arquivo principal (gzip): instrutor 273 → 248 KB, aluno 252 → 242 KB. O que sobra é quase todo o motor, o React e o Supabase, que a tela inicial precisa.
- [ ] **Strava: adiado** (decisão do Lucas). Em 2026 o Strava exige assinatura paga para criar a integração, limita a 10 atletas sem aprovação e o contrato diz que os dados de um atleta só podem ser mostrados a ele mesmo. Antes de fazer: perguntar ao Strava se o professor pode ver a corrida do aluno.

## Fase 2: rodada 1, novo layout (concluída)

Plano aprovado em 06/12/2026: as decisões do Lucas estão no fim de `prompts/02-aluno.md`. Esta rodada tem 6 etapas (L1 a L6) e não muda o banco. Pagamento (Mercado Pago), link público, anamnese ampliada, timer, Evolução e lembretes ficam para as próximas rodadas.

- [x] **L1 Marca e tema**: cores do logo nos tokens (`packages/core/src/tema/tokens.ts`; no claro o botão usa o laranja escuro `#C2410C` para o texto branco ter contraste), `coresMarca` e `--degrade-marca`. O logo em SVG (`LogoApice`, em `packages/ui/src/marca.tsx`) aparece no cabeçalho dos apps. Os ícones dos apps foram gerados a partir do logo (`node scripts/gerar-icones.mjs`, agora com o Chromium do Playwright). Tema "Seguir o celular", "Claro" ou "Escuro" (`packages/ui/src/tema.tsx`), guardado no aparelho: no Perfil do instrutor (cartão "Aparência") e no botão de sol e lua do cabeçalho dos dois apps. Teste de tela novo.
- [x] **L2 App do instrutor**: a ficha ficou em abas (`Abas`, em `packages/ui/src/navegacao.tsx`): Resumo (segurança, resumo, semana, acompanhamento, extras e regras), Treinos (séries por músculo, sessões, fases, diástase, mobilidade e progressão), Corrida (corrida, aeróbio e condicionamento) e Exportar (PDF, calendário, imagens, texto, modelos, tornar atual e excluir). "Editar treinos" abre a aba Treinos. Ao editar um exercício há atalhos 3×10, 3×12, 4×8, 4×10, 4×12 e 5×5 e pausas de 45 s, 60 s, 1 min 30 s e 2 min. O painel do dia mostra três números (treinaram, com faltas, alertas); os alertas ficam à vista e as faltas, os pagamentos atrasados e os treinos registrados abrem num toque. Cabeçalho da ficha em grafite com a faixa em degradê. O rodapé de abas continua (sem menu lateral).
- [x] **L3 Cadastro e entrada**: criar conta pede a senha duas vezes ("Confirme a senha"), com o olho para mostrar ou esconder (`CampoSenha`), o aviso "as senhas ainda não são iguais" e o bloqueio se forem diferentes. Entrar (nos dois apps e no "Já tenho conta" do convite) tem duas opções (`FormEntrar`): com senha ou com código de 6 números no e-mail (`pedirCodigoEmail` e `entrarComCodigo`, em `packages/core/src/supabase.ts`), com "Mandar outro código" e mensagens em português. A linha de etapas do cadastro (Conta, Termo, Anamnese, Instalar) aparece no convite, no termo e na anamnese. **Sua parte:** trocar o modelo de e-mail "Magic Link" no Supabase para mostrar o código (passo 4b de `docs/supabase.md`).
- [x] **L4 Tela de treino do aluno** (`packages/ui/src/aluno/TreinoAluno.tsx`, lógica em `packages/core/src/treino-aluno.ts`): abas Semana de treino, Corrida (só se o plano tem corrida), Dados e resumo e Ciclo completo. Na semana, só os dias com treino, abrindo no de hoje, com as setas para outras semanas. Cada exercício mostra só séries × repetições (já ajustadas à semana do ciclo, como o `ajusta()` do app atual, e pela metade no deload) e a pausa; ao tocar, abre a dica, o cuidado e o vídeo. A corrida aparece em Aquecer, Principal e Desacelerar. Dados e resumo: objetivo, treinos feitos (adesão), peso, ritmos ou batimentos, e a anamnese e os cuidados num toque. Rodapé do aluno: Treino, Timer e Evolução ("em breve") e Perfil (professor, tema e Sair). `repsDoItem` e `linkVideo` passaram para o core (o instrutor importa de lá).
- [x] **L5 Treino em andamento** (`packages/ui/src/aluno/TreinoEmAndamento.tsx`, lógica em `packages/core/src/treino-sessao.ts`, rota `/treino/:data/:tipo` do app do aluno): "Começar treino" (hoje ou dia atrasado) abre o relógio do treino; cada exercício tem a meta da semana, a última vez com a sugestão de carga do motor, as séries (kg já preenchido, reps e feito) e "+ Adicionar série". Marcar a série começa o descanso, que conta sozinho e vibra no fim. O vídeo do professor (YouTube) abre dentro do app. "Avisar o professor": senti dor (região e nota de 0 a 10; 7 ou mais pede para parar), muito fácil, muito difícil, não consegui fazer ou um texto; o aviso grava o registro na hora, e a dor gera o alerta pelo gatilho do banco. Finalizar mostra tempo, séries feitas e recordes de carga, o esforço (PSE) em carinhas e o recado. A corrida tem "Começar corrida" com distância e tempo no fim. Tudo passa pela fila offline (`apps/aluno/src/fila.ts`): "Salvo no celular" sem internet e enviado sozinho quando a conexão volta. O progresso fica no celular até salvar (fechar o app no meio não perde nada). Os itens ficam nos dois formatos (séries e o resumido do app atual), então o instrutor vê como já via.
- [x] **L6 Instalar e "Ver como o aluno vê"**: o cartão "Coloque o Ápice na tela inicial" (`packages/ui/src/aluno/Instalar.tsx`) tem os passos do iPhone (Safari, Compartilhar, Adicionar à Tela de Início) e do Android (Chrome, ⋮, Instalar app), e o botão "Instalar o app" quando o Chrome oferece. Aparece no fim do cadastro (depois da anamnese enviada, ou do convite aceito quando não há anamnese pedida), com a etapa 4 "Instalar" marcada, e fica no Perfil dos dois apps; some quando o app já está instalado. Na ficha do instrutor, "Ver como o aluno vê" abre a mesma tela de treino do app do aluno (com as edições de agora e sem os botões de começar).

### Como testar no celular (rodada 1)

1. **Sua parte, uma vez:** no Supabase, colar o modelo de e-mail "Magic Link" com o código (passo 4b de `docs/supabase.md`). Sem isso, o "Entrar com código no e-mail" manda um link em vez do código.
2. **Instrutor:** troque o tema pelo sol/lua e no Perfil. Abra a ficha de um aluno e veja as abas (Resumo, Treinos, Corrida, Exportar); em "Editar treinos", use os atalhos 3×10, 4×12 e as pausas. Toque em "Ver como o aluno vê".
3. **Cadastro do aluno:** gere um convite e abra no celular. Crie a conta (as duas senhas precisam ser iguais), aceite o termo, preencha a anamnese e veja no fim o cartão "Coloque o Ápice na tela inicial". Siga os passos do seu celular.
4. **Treino do aluno (precisa de ficha ativa):** confira que só aparecem os dias com treino, abrindo no de hoje; troque de semana; abra Dados e resumo e Ciclo completo.
5. **Treino em andamento:** "Começar treino", marque uma série (o descanso começa sozinho), abra um vídeo, use "Avisar o professor" com uma dor de teste e confira o alerta no Hoje do instrutor. Finalize com o esforço e o recado.
6. **Sem internet:** ponha o celular em modo avião, finalize um treino ("Salvo no celular"), volte a internet e confira que o treino aparece no instrutor.

## Fase 1: concluída

Plano aprovado em 04/12/2026 (18 etapas, uma por commit). Decisões: telas simples do aluno já nesta fase; termo provisório v0.1 escrito pelo Claude e lido por você; pressão "11/7" convertida no formulário; logo enviado para o Supabase Storage.

- [x] **1.1 Esqueleto**: navegação no rodapé (Hoje, Alunos, Biblioteca, Modelos, Perfil), camada de dados em `apps/instrutor/src/dados/`, componentes novos em `packages/ui` (seleção, marcação, texto longo, janela, avisos, carregamento) e **testes de tela logados**: o Playwright responde às chamadas do Supabase com um banco falso em memória (`e2e/supabase-falso.ts`, dados fictícios em `e2e/dados-teste.ts`).
- [x] **1.2 Anamnese compartilhada e paridade**: `packages/core/src/anamnese.ts` tem a anamnese em branco e os 5 exemplos do app atual, a conversão de pressão em cmHg (11/7 vira 110/70, com aviso) e a avaliação tirada da anamnese. O teste `packages/core/test/paridade.test.ts` tira o motor de dentro de `app-atual-publicado.html` e prova que `gerar()` e `treinoDoDia()` dão o mesmo resultado no Ápice: exemplos, uma anamnese fictícia completa e, no seu computador, as 6 anamneses e 7 fichas do backup (inclusive a do Lucas). No GitHub a parte do backup é pulada, porque `dados/` fica fora do Git.
  - Observação: as fichas **gravadas** no backup foram geradas por versões antigas do motor, então não são idênticas a uma ficha gerada hoje com a mesma anamnese. O que vale é o motor atual: igual nos dois apps.
- [x] **1.3 Alunos**: lista com busca (sem diferenciar acentos), idade, objetivo, data da ficha, perfis e botão "Ficha atual"; cadastrar, editar (inclui a situação ativo, pausado ou inativo) e excluir com confirmação; página do aluno com fichas (a atual marcada), tabela de evolução das últimas 4 avaliações (verde melhorou, vermelho piorou) e o link da página do aluno do app atual (`alunos.extras.pagina_aluno`), com envio pelo WhatsApp.
- [x] **1.4 Gráficos e financeiro**: gráficos de linha em SVG (peso, cintura, testes, 1RM, pressão, VDOT e cargas dos 4 exercícios mais registrados), verdes quando melhoram e vermelhos quando pioram. Financeiro manual com tipo (pagante, família, eu mesmo, cortesia), plano, valor e vencimento; situação "vence dia X", "vence logo" (3 dias), "atrasado" ou "pago"; registrar pagamento (mês, valor, data, Pix/dinheiro/cartão) e histórico, com a etiqueta também na lista de alunos. As contas ficam em `packages/core/src/acompanhamento.ts`, com testes (inclui a adesão, usada na 1.8).
- [x] **1.5 Anamnese completa**: as 7 seções do app atual com todos os campos (dados e medidas; PAR-Q, condições e remédios; gestação, pós-parto e diástase; dores por região com intensidade; histórico e rotina; objetivo e planejamento com corrida e prévia do VDOT; testes e 1RM). Salva sozinha 1,2 s depois da última mudança e leva nome, telefone, nascimento, sexo e perfis para o cadastro. PAR-Q com "sim" e sem liberação mostra o aviso de liberação médica. Pressão digitada como 12/8 mostra "entendi 120 mmHg" e é gravada em mmHg ao tocar "Salvar com avaliação", que também grava a avaliação física. O formulário fica em `packages/ui/src/anamnese/` para o app do aluno usar (o modo aluno esconde as escolhas técnicas). Teste novo prova que guardar números em vez de texto não muda a ficha.
- [x] **1.6 Gerar e ver a ficha**: botão "Gerar ficha" na anamnese, que antes grava a anamnese e a avaliação (com a pressão já em mmHg). A ficha nova vira a atual; se você gerar de novo **no mesmo dia** e a ficha de hoje ainda não tiver treinos, ela é substituída em vez de virar uma ficha a mais. A tela da ficha tem tudo do app atual: cabeçalho (objetivo, nível, dias, semanas, local, início, fim, reavaliação, IMC, perfis), alertas da triagem, cuidados por região, resumo, semana com a rotação do AB, acompanhamento (treino de hoje, adesão até ontem e últimos registros), corrida semana a semana com ritmos, fases da força, séries por músculo, diástase, sessões coloridas (aquecimento, blocos, exercícios, aeróbio no fim, volta à calma), mobilidade, condicionamento, aeróbio, progressão, extras (hábitos, sinais de alerta, reavaliação, que você liga e desliga) e regras com a Base Científica. Fichas antigas abrem pelo aluno e podem voltar a ser a atual ou ser excluídas (com confirmação).
- [x] **1.7 Editar a ficha**: em cada exercício, "Como fazer", "Vídeo" (o seu, quando houver, senão uma busca no YouTube) e "Trocar", que mostra só as opções seguras do motor (`substitutos`) e mantém as séries. Em "Editar": séries, repetições, esforço e pausa, e "Remover" (cada bloco fica com pelo menos um exercício). Tudo salva sozinho. Cada exercício mostra a carga da última vez e a sugestão para a próxima quando houver registro. O tipo de `substitutos` no `packages/motor` estava errado (dizia objetos, devolve ids); corrigido com teste novo, sem mexer na lógica.
- [x] **1.8 Tela Hoje e registro pelo instrutor**: a aba Hoje mostra cada aluno com ficha (quem treina no dia vem primeiro): semana do ciclo, fase, treino de força com os principais exercícios (e "dia de volume" no AB repetido), corrida com as partes, mobilidade, semana leve e reavaliação, adesão, situação do pagamento e o que já foi feito no dia. Setas para ver outros dias, feriado nacional, aviso de pagamento atrasado e a lista de quem está sem ficha. "Registrar treino" (na aba Hoje e na ficha) anota carga, repetições e RIR de cada exercício, ou km e tempo da corrida, mais PSE e observações; a carga já vem preenchida com a sugestão de `sugestaoCarga` a partir da última vez. Registrar o mesmo treino no mesmo dia substitui o anterior (como no app atual). Os últimos registros aparecem na janela, com excluir (pede confirmação). "Colar resumo" lê a mensagem que o aluno manda pela página dele (`lerResumoAluno` do motor) e grava cada treino como registro do aluno. As contas ficam em `packages/core/src/registro.ts`, com testes.
- [x] **1.9 PDF, WhatsApp e imagens**: na ficha, os botões "PDF A4", "Imagens" e "Texto WhatsApp", iguais aos do app atual, com a sua marca (`nome_marca` do Perfil, ou o seu nome) no lugar de "PORTELA". O PDF tem a coluna **Vídeo** com link clicável em cada exercício (o seu vídeo da Biblioteca ou uma busca no YouTube) e as dicas de execução opcionais; a biblioteca de PDF (jsPDF + jspdf-autotable) só carrega quando você toca em "Gerar PDF", para o app abrir rápido. O texto escolhe o que enviar (ficha toda, uma sessão, a corrida ou uma semana), pode ser editado, copiado ou aberto direto na conversa do aluno. As imagens (uma por treino e uma por semana de corrida) podem ser compartilhadas pelo menu do celular ou baixadas. Código em `apps/instrutor/src/exportar/`, com testes novos em `apps/instrutor/test/` (o PDF tem um link de vídeo por exercício; todos os exemplos geram PDF e texto sem erro) e um teste de tela que baixa o PDF e confere os links.
- [x] **1.10 Calendário e agenda**: botão "Calendário" na ficha, igual ao do app atual. Gera o PDF em A4 deitada, um mês por folha: cada dia traz o treino com séries × repetições já ajustadas à fase, a corrida com distância e ritmo, a cor da fase, feriados nacionais, reavaliação e prova, e um quadrado "feito" com espaço para carga e PSE; a coluna da semana mostra fase, RIR e pausa. Opcional: no final, uma folha de cada treino com colunas para anotar a carga de cada semana (com link do vídeo em cada exercício) e a folha da mobilidade. "Arquivo para o Google Agenda" baixa um CSV com um evento de dia inteiro por treino, para importar pelo Google Agenda no computador. Código em `apps/instrutor/src/exportar/agenda.ts` e `calendario.ts` (só carrega ao gerar), com testes de unidade e de tela.
- [x] **1.11 Biblioteca e modelos**: a aba Biblioteca tem o link da Base Científica, as 37 referências principais por tema (nível A, B ou C) e os 160 exercícios com filtro por local, padrão de movimento e busca pelo nome, dica de execução e o botão "Adicionar meu vídeo" (link https, salvo em `videos_exercicios`), que entra no PDF, no calendário e no texto do WhatsApp. Na ficha, "Salvar como modelo" guarda os treinos de força, a semana e a rotação; "Usar modelo" aplica um modelo na ficha de outro aluno, confere cada exercício com a anamnese dele (`permitido`) e troca o que não for seguro pelo primeiro substituto seguro (ou remove, se não houver), mostrando a lista de trocas. Aquecimento, alertas, corrida e progressão continuam os do aluno. A aba Modelos lista e exclui os modelos. A lógica fica em `packages/core/src/modelos.ts`, com testes (em todos os exemplos só ficam exercícios seguros).
- [x] **1.12 Backup**: no Perfil, "Exportar backup" baixa `backup-apice-AAAA-MM-DD.json` com **todas** as tabelas da sua conta (perfil, alunos, convites, termos aceitos, anamneses, avaliações, fichas, registros, comentários, alertas, pagamentos, modelos e vídeos), buscadas em partes de 1000 linhas para não perder nada. A tela avisa que o arquivo tem dados de saúde (LGPD). O formato é novo (`tabelas.<nome>`), diferente do backup do app atual; a importação (`npm run importar`) continua lendo o formato antigo. O Perfil também mostra a versão do app publicada. Teste de tela com 1001 registros.
- [x] **1.13 Perfil do instrutor e logo**: no Perfil, nome, marca, WhatsApp e CREF (opcional), com prévia de como sai nos PDFs; envio do logo (PNG, JPG ou WEBP, reduzido no celular para até 512 px) para o Storage, em `logos/<seu id>/logo.png`, com trocar e remover. O logo entra no cabeçalho do PDF da ficha e do calendário; a assinatura (nome, CREF e WhatsApp) entra no rodapé dos PDFs e no fim do texto do WhatsApp. Migração nova `20261205000100_logos.sql` (bucket público `logos`, até 512 KB, cada instrutor só grava, troca e apaga na própria pasta) com 13 verificações no Postgres local (`supabase/testes/storage.sql`, só local). **Só funciona no app publicado depois que você aplicar a migração.**
- [x] **1.14 Convite do aluno**: na tela do aluno, cartão "App do aluno (convite)": "Gerar convite" cria um link de 7 dias para o Ápice Aluno, com mensagem pronta para o WhatsApp (ou copiar); "Gerar novo link" encerra o anterior; mostra a situação (enviado, expirado, aceito) e "conta ligada" depois do aceite. No Ápice Aluno, `#/convite/<código>` mostra "Você recebeu um convite": criar conta (e-mail e senha, mínimo 8), "Já tenho conta" ou Google; com a sessão aberta, o app chama `aceitar_convite` sozinho. O código fica guardado no aparelho e também vai no endereço de volta (`?convite=`), então funciona mesmo quando o link de confirmação do e-mail abre em outro navegador. Sem migração nova. Testes: 14 verificações no Postgres local (`supabase/testes/convite.sql`: só o instrutor certo convida, o convite liga a conta ao aluno e ao instrutor certos, outro instrutor não vê esse aluno) e 4 testes de tela.
- [x] **1.15 Termo e anamnese pelo aluno**: termo provisório v0.1 em `docs/termo-v0.1.md` (linguagem simples: quem cuida dos dados, quais dados, para quê, quem vê, por quanto tempo, direitos da LGPD, menores de 18 anos) e o SQL que publica, `supabase/termos/publicar-termo-v0.1.sql` (um teste confere que o texto é igual). No instrutor, cartão "Anamnese pelo aluno" na tela do aluno: "Pedir anamnese ao aluno" (vai preenchida com a última anamnese ou o cadastro), "Avisar pelo WhatsApp" com o link `aluno/#/anamnese`, "Cancelar pedido", aceite do termo e "pendente de revisão" com "Revisar anamnese". Na anamnese, o instrutor não edita o rascunho do aluno; a enviada mostra "Marcar como revisada" (salvar ou gerar a ficha também revisam). No Ápice Aluno, o início mostra "Preencher anamnese"; a tela pede o aceite do termo (com o nome do professor responsável) e depois mostra a anamnese uma seção por vez (5 ou 6 etapas, sem os testes físicos e as escolhas técnicas), salva sozinha e termina em "Enviar ao professor", com aviso de liberação médica se houver "sim" no PAR-Q. Sem termo publicado, avisa e não pede dados de saúde. Sem migração nova. Testes: 16 verificações no Postgres local (`supabase/testes/termo.sql`), unidade e 3 testes de tela.
- [x] **1.16 Painel do dia e comentários**: no topo da tela Hoje, o cartão "Painel do dia" resume quem treinou hoje, quem tem faltas (treinos previstos sem registro nos últimos 7 dias, até ontem, com a data do último registro), os alertas abertos que o banco cria sozinho (dor, com "forte" a partir de 7/10, e esforço alto, PSE 9 ou mais) com o botão "Resolver", e os pagamentos atrasados. Logo abaixo, os treinos registrados de hoje e dos 2 dias anteriores, com dor e nota, e "Comentar" em cada um; os comentários mostram "não lido" ou "lido em" e podem ser apagados. Os 5 últimos registros da ficha também têm comentários. O aluno vê os comentários no app dele a partir da Fase 2 (a leitura já usa `marcar_comentario_lido`). Sem migração nova. Testes: 14 verificações no Postgres local (`supabase/testes/painel.sql`), unidade (faltas e ordem dos alertas) e 1 teste de tela.
- [x] **1.17 Relatório mensal**: na tela do aluno, cartão "Relatório mensal": escolhe o mês (sugere o anterior nos 10 primeiros dias, para o fechamento), mostra um resumo e os "Próximos passos" sugeridos, que você edita (um por linha). "Baixar PDF" gera um A4 com o mesmo visual da ficha (marca, logo e assinatura): frequência (treinos feitos de previstos, dias com treino, musculação/corrida/mobilidade), medidas e testes comparados com a avaliação anterior, cargas principais com gráfico, corrida (km, tempo e ritmo médio), esforço (PSE) médio e dores, comentários do mês e próximos passos. "Enviar pelo WhatsApp" compartilha o PDF com um texto-resumo no celular; no computador, baixa o PDF e abre a conversa do aluno com o texto (é só anexar). Cada ficha conta os treinos previstos só até a ficha seguinte começar; o mês em andamento conta até ontem. Testes: unidade (contas e PDF) e 1 teste de tela.
- [x] **1.18 Vários instrutores e fechamento**: revisão de todas as consultas dos apps. Teste novo no Postgres local (`supabase/testes/dois_instrutores.sql`, 23 verificações) monta dois instrutores completos, cada um com aluno, conta de aluno, convite, anamnese, avaliação, ficha, registro, comentário, alerta, pagamento, modelo, vídeo e logo, e prova que nenhum dos dois (nem o aluno de um deles, nem quem não entrou) vê, altera, apaga ou cria nada do outro, em todas as 14 tabelas e no Storage. Também confere que toda tabela tem RLS e regra, que quem não entrou não tem permissão em tabela nem função, e que as funções especiais têm `search_path` fixo. Outro teste (`supabase/testes/codigo.test.ts`) lê o código dos apps e garante que nenhuma chave secreta vai para o celular, que só a URL e a chave pública do Supabase são usadas e que toda tabela consultada tem RLS. Playwright completo no celular passando.
  - Não portado do app atual: o botão "Revisar com IA" (precisa de chave de IA no servidor; fica para uma fase futura, se você quiser).

### Resumo da Fase 1 (o que testar no celular)

- **Hoje**: painel do dia (treinou, faltas, alertas com "Resolver", pagamentos atrasados, treinos recentes com comentário) e o treino de cada aluno, com "Registrar treino".
- **Alunos**: cadastro, anamnese, gerar e editar ficha, PDF, imagens, texto e calendário; gráficos, financeiro, convite do aluno, pedido de anamnese e relatório mensal.
- **Biblioteca e Modelos**: seus vídeos nos exercícios; salvar e usar modelos.
- **Perfil**: marca, WhatsApp, CREF, logo e backup.
- **Ápice Aluno**: convite, criar conta, aceitar o termo e mandar a anamnese em etapas.

## Fase 0: o que está pronto

- [x] **1. Monorepo**: npm workspaces, TypeScript 6, ESLint, Prettier e Vitest. `npm run lint` confere tudo.
- [x] **2. Timer**:
  - cópia do Forja Timer em `apps/timer`, idêntica ao original exceto o nome do cache offline (veja `docs/timer.md`);
  - lógica separada em `packages/timer-core` (TypeScript), comparada com o original em 2.000 treinos sorteados;
  - documentação em `docs/timer.md`.
- [x] **3. Motor** (`packages/motor`):
  - ESM, sem mudar a lógica, com tipos `.d.ts`;
  - os 4 testes originais passam (312.470 + 299 verificações, sem falha);
  - teste novo prova que gera o mesmo plano e o mesmo treino do dia que o motor original.
- [x] **4. Banco** (`supabase/`):
  - 14 tabelas e RLS em todas;
  - gatilho que gera alerta de dor (em destaque com 7/10 ou mais) e de PSE de 9 ou mais;
  - conflito offline resolvido pelo `atualizado_em`;
  - uma ficha ativa por aluno;
  - convite de aluno;
  - **50 verificações de acesso** (`supabase/testes/rls.sql`), que rodam no `npm test` (Postgres local, PGlite) e no SQL Editor do Supabase;
  - passo a passo em `docs/supabase.md`.
- [x] **5. `packages/core`**:
  - cliente do Supabase com login por e-mail e por Google (PKCE);
  - perfil instrutor ou aluno;
  - tipos das tabelas;
  - datas e números em pt-BR;
  - fila offline com Dexie e testes de conflito;
  - tema claro e escuro com contraste testado (WCAG AA);
  - `NOME_APP` num lugar só.
- [x] **6. Importação** (`npm run importar`):
  - mostra o resumo, pede "SIM" e grava;
  - `--testar-local` já foi rodado com o seu backup real: 6 alunos, 7 fichas (5 ativas), 3 registros e 10 avaliações cabem no banco;
  - importar de novo não duplica.
- [x] **7. Apps e publicação**:
  - `apps/instrutor` mostra login e depois "Olá, {nome}" com a lista de alunos;
  - `apps/aluno` pede login;
  - os dois são PWA com HashRouter;
  - Playwright testa os 3 apps em 390×844;
  - GitHub Actions testa e publica em `/instrutor/`, `/aluno/` e `/timer/` (`docs/publicar.md`).

## Falta fazer (você)

1. **Supabase** (`docs/supabase.md`):
   - [x] projeto criado em São Paulo, 3 primeiras migrações aplicadas e `rls.sql` com 49 de 49 (04/12/2026);
   - [x] `.env` preenchido, com a chave pública conferida;
   - [x] migração `20261204000400_permissoes_service_role.sql` aplicada e `rls.sql` com 50 de 50; chave secreta conferida;
   - [x] login por e-mail e URLs de redirecionamento;
   - [x] login com Google (passo 5), testado em 10/12/2026;
   - [x] usuário de instrutor criado (passo 7);
   - [x] migração `20261205000100_logos.sql` (logo do instrutor, etapa 1.13) aplicada em 05/12/2026;
   - [x] termo `docs/termo-v0.1.md` lido e publicado com `supabase/termos/publicar-termo-v0.1.sql` em 06/12/2026 (etapa 1.15): o aluno já pode aceitar o termo e mandar a anamnese;
   - [x] migração `20261211000100_link_publico.sql` (link público de cadastro) aplicada em 11/12/2026;
   - [x] pagamento pelo Mercado Pago ativado com a chave de produção; Pix real de R$ 1 recebido em 12/12/2026;
   - [ ] testar a assinatura no cartão (quem paga precisa de conta no Mercado Pago com o mesmo e-mail);
   - [x] avisos e lembretes no celular ativados em 12/12/2026 (migrações, relógio e função); teste chegou no celular do instrutor e no do aluno;
   - [x] migrações da Fase 4 `20261213000100_feedback.sql` e `20261213000200_seguranca.sql` aplicadas em 13/12/2026;
   - [x] Security Advisor e Performance Advisor rodados em 13/12/2026 (resultado em `docs/seguranca.md`);
   - [x] migração `20261213000300_indices.sql` (índices pedidos pelo Performance Advisor) aplicada em 13/12/2026;
   - [x] migração `20261214000100_fotos.sql` (fotos de evolução) aplicada em 14/12/2026;
   - [ ] modelo de e-mail "Magic Link" mostrando o código de 6 números (passo 4b), para o "Entrar com código no e-mail" (Fase 2, L3).
2. **Importação**: [x] feita em 04/12/2026 (6 alunos, 7 fichas, 5 ativas, 3 registros, 10 avaliações, nenhum alerta aberto). URLs de redirecionamento e usuário de instrutor também prontos.
   - No Windows, se o PowerShell bloquear o `npm`, use `npm.cmd`.
3. **GitHub** (`docs/publicar.md`): [x] publicado em 04/12/2026 em `https://lucasportelasgt-sys.github.io/apice/` (instrutor, aluno e timer), já ligado ao Supabase e **testado no celular** ("Olá, Lucas" com os 6 alunos). Cada `git push` testa e publica de novo.
4. **Marca**: [x] logo e cores recebidos em 06/12/2026 e aplicados na Fase 2 (L1).

## Pontos de atenção

- **Forja Timer original**: o `sw.js` dele apaga os caches offline de todos os apps do mesmo endereço `github.io`, inclusive os do Ápice. Corrigir lá: veja `docs/timer.md`.
- **Pressão "11 por 7"**:
  - duas avaliações do backup estão em cmHg; a importação converte para 110/70 mmHg e avisa;
  - a **anamnese** guarda o valor como foi digitado, e o motor recebe isso como hoje;
  - revisar na Fase 1 se o motor deve converter também.
- **Termo de consentimento**: a versão 0.1 está publicada desde 06/12/2026 (sem termo publicado, o aluno não conseguiria mandar a anamnese, pela regra de LGPD no banco). O texto provisório é o v0.1 (`docs/termo-v0.1.md`); a revisão com advogado fica para a Fase 4. Depois de publicado, não mudar o texto: publicar uma versão nova (os alunos aceitam de novo antes de mandar dados de saúde).
- **`npm audit`**: 4 alertas moderados no `workbox-build`, que o gerador de PWA usa só durante o build. Não afetam o app publicado. A correção sugerida quebra o plugin, então esperar uma versão nova.
- **E-mails do Supabase grátis**: o limite por hora é baixo. Serve para o beta; o passo a passo do e-mail próprio está em `docs/email.md` (precisa de domínio, cerca de R$ 40 por ano).

## Decisões tomadas

- Projeto em `C:\Users\lucas\Projetos\apice`, fora do OneDrive. A pasta original continua intacta.
- Timer de origem: `Projetos Claude\timer-circuito` (Forja Timer).
- TypeScript 6.0, porque o 7.0 ainda não funciona com o ESLint.
- Ajustes no banco:
  - sem `alunos.anamnese` (fica só na tabela `anamneses`);
  - `anamneses.status` ganhou `rascunho`;
  - `alertas.destaque`, `instrutores.logo_url` e `alunos.extras` são novos;
  - funções do RLS no esquema `privado`;
  - instrutor novo só pelo administrador.
- Apps com `base: './'`: funcionam em qualquer endereço do GitHub Pages.
- Commits com o e-mail `lucasportelasgt-sys@users.noreply.github.com`, para o seu e-mail não ficar público.

## Próximos passos

- Terminar a lista "Falta fazer" acima (teste do cartão).
- **Beta** com 3 a 5 alunos (`docs/beta.md`), por 2 a 4 semanas, e corrigir o que aparecer.
- Levar `docs/legal/` a um advogado.
- Depois do beta: e-mail próprio, Play Store e vários instrutores, cada um com o "ok" do Lucas (têm custo).
