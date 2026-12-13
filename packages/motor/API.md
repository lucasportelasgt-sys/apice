# Motor de prescrição: guia rápido das funções

O arquivo é `engine.js`. Ele funciona no navegador (`window.PTP`) e no Node (`module.exports`) e não depende de nenhuma biblioteca.
Os testes são `test_dores.js` (mais de 300 mil verificações), `test_corrida.js`, `test_dra.js` e `test_engine.js`. Rode com `node test_dores.js`, e assim por diante.

## Entrada: a anamnese

É um objeto com os campos do formulário do app atual (funções `s1` a `s6` em `referencia/app-atual/app.js`). Os principais:

- **Dados pessoais**: `nome`, `nascimento` (AAAA-MM-DD), `sexo` ('M' ou 'F'), `peso`, `altura`.
- **Histórico**: `experiencia` ('nunca', 'menos6', '6a24', 'mais24'), `parado`, `atividade`.
- **Objetivo**: `objetivo` ('hipertrofia', 'forca', 'emagrecimento', 'condicionamento', 'funcional', 'saude', 'autonomia').
- **Treino**: `dias`, `duracao`, `local`, `equip[]`, `metodo`, `hiit`, `semanas`, `inicio`.
- **Modalidade e estrutura**:
  - `modalidade`: 'musculacao', 'corrida' ou 'ambos';
  - `estrutura`: 'auto', 'repetir' ou 'variar';
  - `periodizacao`: 'auto', 'ondulatoria' ou 'fases';
  - `mobilidade`: true ou false.
- **Corrida**: `corridaDias`, `corridaKm`, `provaDist`, `provaTempo`, `provaAlvo`, `provaData`.
- **Saúde**: `parq[7]`, `condicoes{}`, `dores{ regiao: { sev: 1|2|3 } }`, `paS`, `paD`, `fcRep`, `betabloqueador`, `insulina`.
  - Regiões de dor: lombar, joelho, ombro, quadril, punho, tornozelo, cervical.
- **Gestação e pós-parto**: `estado` ('nenhum', 'gestante', 'posparto'), campos `gest*` e `pp*`.
- **Testes**: `testes{}` e `rm{}`.
- **Reavaliação**: `exerciciosAnteriores` (lista de ids da ficha atual do aluno). Na ficha nova, os principais (papel 'P') continuam os mesmos, para comparar a carga, e os acessórios (papel 'A') trocam por opções seguras que o aluno ainda não fez, quando existem. É só uma penalidade na pontuação (`pontuar`): a segurança continua em `permitido`. Sem a lista, a ficha sai igual à de sempre.
- **Macrociclo**: `faseInicial` ('aa', 'hip', 'fm', 'pot' ou 'man') e `macroAnterior` (ciclos já feitos). Com `faseInicial`, a periodização por fases (Bompa) começa nessa fase e segue a ordem do objetivo: força AA → Hip → FM → Pot; os outros AA → Hip → FM → Manutenção. As semanas se dividem pelas fases que faltam, e a ficha termina em deload. Continuar uma fase vale a partir de 4 semanas, com as mesmas regras de segurança (nunca para gestante, pós-parto, adolescente ou autonomia). `proximaFase(planoAnterior, anamnese)` diz onde a próxima ficha começa: depois da última fase, um novo macrociclo começa na hipertrofia, sem repetir a adaptação anatômica. O plano guarda `plano.macro` (ciclos e próxima fase), menos com `semExerciciosExtras`.

## Funções principais

| Função                                                       | O que faz                                                                                                                                                                                                   |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gerar(anamnese)`                                            | Devolve `{ plano, ctx }`. O `plano` é a ficha completa; veja `exemplo-plano.json`.                                                                                                                          |
| `analisar(anamnese)`                                         | Devolve o `ctx`: nível, perfis especiais, bloqueios, dores e flags.                                                                                                                                         |
| `treinoDoDia(plano, 'AAAA-MM-DD')`                           | Devolve o treino daquela data: semana, força (letra, sessão, vez na semana, dia de volume), corrida, mobilidade, fase, deload e descanso. Fora do ciclo, devolve `null`. Veja `exemplo-treino-do-dia.json`. |
| `sugestaoCarga(item, ultimoRegistro)`                        | Dupla progressão: indica se sobe, mantém ou desce a carga, com o texto para o aluno.                                                                                                                        |
| `permitido(exercicio, ctx)`                                  | Diz se o exercício é seguro para aquele aluno (dores, gestação e outras condições).                                                                                                                         |
| `substitutos(exId, ctx, limite)`                             | Lista trocas seguras para um exercício.                                                                                                                                                                     |
| `montarItem(exercicio, papel, ctx, nSessoes, zona)`          | Monta o item com séries, repetições, pausa, dica e cuidado.                                                                                                                                                 |
| `volumeSemanal(sessoes, pesos)`                              | Séries por músculo na semana.                                                                                                                                                                               |
| `planoCorrida(anamnese, ctx)` e `detalharCorrida(c, semana)` | Corrida por VDOT (Daniels), com fases de Lydiard e treinos dia a dia.                                                                                                                                       |
| `vdotDe`, `tempoPrevisto`, `lerTempo`                        | Cálculos de corrida.                                                                                                                                                                                        |
| `fasesForca`, `FASES_FORCA`, `usarFasesForca`                | Periodização por fases (Bompa).                                                                                                                                                                             |
| `estruturaRepetida`                                          | Monta o AB repetido.                                                                                                                                                                                        |
| `sessaoMobilidade`                                           | Monta o dia de mobilidade.                                                                                                                                                                                  |
| `feriados(ano)`                                              | Feriados nacionais, com Carnaval, Sexta-feira Santa e Corpus Christi.                                                                                                                                       |
| `lerResumoAluno(texto, plano)`                               | Lê o resumo que o aluno manda pelo WhatsApp. No Ápice deixa de ser necessário, mas fica como reserva.                                                                                                       |
| `calcIdade`, `rm1`                                           | Utilidades.                                                                                                                                                                                                 |

### Dados exportados

- `EX` e `EXI`: biblioteca de 177 exercícios, com id, nome, padrão, músculos, equipamento, nível e dica. Os 17 acrescentados pelo Ápice (etapa 5.3) têm `novo: true` e ficam de fora com `semExerciciosExtras: true`. Encolhimento e cadeira adutora têm padrões próprios (`trapezio` e `adutor`), que não entram nos modelos de treino: aparecem na Biblioteca e no "Trocar".
- `OBJETIVOS`, `MUSCULOS`, `PADROES`, `LOCAIS`, `DOR_REGIOES`, `PARQ`, `CARGA` e `SEV`.

## Campos do plano que os apps mais usam

- `sessoes[]`: cada uma tem `letra`, `nome`, `cor`, `minutos`, `aquecimento[]`, `voltaCalma[]`, `cardio` e `blocos[]`.
  - Um bloco tem `tipo` ('forca', 'circuito', 'potencia', 'core', 'diastase'), `titulo` e `itens[]`.
  - Num circuito, o bloco também traz `voltas`, `estacaoSeg`, `transSeg` e `pausaVoltaSeg`.
  - Um item tem `id`, `nome`, `series`, `reps`, `esforco`, `pausa` (segundos), `dica`, `papel` ('P' principal, 'A' acessório, 'C' core) e `cuidado`.
- `semana[]`: os 7 dias, com `treino` (rótulo e cor), `corrida` e `mob`.
- `progressao[]`: uma linha por semana, com fase, séries, RIR e nota.
- `fasesForca[]`: só existe na periodização por fases.
- `rotacao`: só existe no AB repetido.
- `corrida`: `ritmos[]`, `semanas[]` com `treinos[]` (dia, tipo, título, partes, km, min), `fases[]`, `limites[]` e `vdot`.
- `mobilidade`, `extras` (hábitos, alertas, reavaliação), `alertas[]`, `regras[]` (cada regra com a seção da Base Científica) e `seguranca[]`.
