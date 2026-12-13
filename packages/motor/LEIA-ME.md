# @apice/motor

O motor de prescrição do app atual, com **uma mudança**, pedida pelo Lucas em 11/12/2026: quando o tempo do aluno permite (em geral, a partir de 60 min), cada treino ganha 1 ou 2 exercícios. Ele tira séries antes de tirar exercícios e completa com o músculo menos treinado na semana, sem passar do tempo nem do volume máximo. Vale só para musculação tradicional de adultos sem condição especial (`podeMaisEx`). Com `semExerciciosExtras: true` na anamnese, o plano sai igual ao original, e os testes de igualdade usam isso.

Mudanças da Fase 5 (13/12/2026):
- **Reavaliação** (`exerciciosAnteriores`): os principais continuam e os acessórios trocam por opções seguras ainda não feitas.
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
