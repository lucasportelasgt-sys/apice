# @apice/motor

O motor de prescrição do app atual, com **uma mudança**, pedida pelo Lucas em 11/12/2026: quando o tempo do aluno permite (em geral, a partir de 60 min), cada treino ganha 1 ou 2 exercícios. Ele tira séries antes de tirar exercícios e completa com o músculo menos treinado na semana, sem passar do tempo nem do volume máximo. Vale só para musculação tradicional de adultos sem condição especial (`podeMaisEx`). Com `semExerciciosExtras: true` na anamnese, o plano sai igual ao original, e os testes de igualdade usam isso.

Mudanças da Fase 5 (13/12/2026):
- **Reavaliação** (`exerciciosAnteriores`): os principais continuam e os acessórios trocam por opções seguras ainda não feitas.
- **Biset / supersérie** (`metodo: 'biset'`, 14/12/2026): exercícios que não competem (empurrar com puxar, superior com inferior) saem em pares (`par: 'A1'`, `'A2'`…). No A1 a `pausa` é só a troca (15 s); no A2 é o descanso depois do par. Os principais de força ficam fora dos pares. No `metodo: 'auto'`, entra sozinho com sessões de 45 min ou menos e no local `casa`. Mesmas travas de `podeMaisEx` (nada para gestante, pós-parto, idoso, adolescente, risco de queda, liberação pendente ou pressão não controlada). O tempo economizado vira mais 1 exercício no alvo (`alvoEx`); em hipertrofia e força, o aeróbio do fim vai para os dias sem treino se for preciso. Com `semExerciciosExtras: true`, não há biset. Teste: `test/biset.test.ts`.
- **Técnicas de intensidade** (`tecnicas: 'auto' | 'sim' | 'nao'`, 14/12/2026): drop-set e rest-pause (`it.tecnica`) na última série de um acessório em máquina ou cabo, um por sessão, alternando. `plano.tecnicas.semanas` e `tecnicaNaSemana(treinoDoDia)` dizem quando vale (progressão e pico; nunca na semana 1, no deload, na AA nem na potência). Exclusões em `podeTecnicas`. Com `semExerciciosExtras: true`, não há técnicas. Teste: `test/tecnicas.test.ts`.
- **Cadência** (`cadencia: 'auto' | 'sim' | 'nao'`, 17/12/2026): só o texto `it.cadencia` ("Desça em 3 s"); `cadenciaNoDia(item, dia)` diz o que vale no dia. Teste: `test/cadencia.test.ts`.
- **Edição e modelos**: `ajustarParaAluno` recalcula técnicas e cadência e desfaz o biset de quem não pode, ao aplicar um modelo; `herdarExtras` e `soltarPares` cuidam da troca e da remoção de exercícios.
- **17 exercícios novos** (`novo: true`), como cadeira adutora, encolhimento, rosca Scott, elevação de pernas, leg press horizontal e opções avançadas, com a carga de cada região de dor. Com `semExerciciosExtras: true` eles ficam de fora.

- `src/engine.js`: cópia de `referencia/motor/engine.js` com a mudança acima e mais duas coisas acrescentadas:
  - no começo, `const module = undefined;`, para o Vitest seguir o mesmo caminho do navegador;
  - no fim, as linhas `export`, para usar como módulo ESM (`import { gerar } from '@apice/motor'`).
- `src/engine.d.ts`: os tipos (Plano, Sessao, Bloco, Item, PlanoCorrida, TreinoDoDia…).
- `API.md`: guia das funções.

## Testes

```powershell
npm test -w packages/motor
```

- Os 4 testes originais (`test/test_*.cjs`, mais de 312 mil verificações). A única mudança neles é o caminho do `require`.
- `test/motor.test.ts`: compara este motor com o original de `referencia/` (mesmo plano e mesmo treino do dia, data a data) e confere os exemplos.
- Para ver tudo o que os testes imprimem: `node packages/motor/test/rodar-testes.mjs --detalhes`.

## Regra

Só mexa no motor quando a fase pedir, sempre com teste novo, rodando todos os testes antes e depois.
