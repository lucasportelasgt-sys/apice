# @apice/motor

O motor de prescrição do app atual, **sem mudança na lógica**.

- `src/engine.js`: cópia de `referencia/motor/engine.js` com só duas coisas acrescentadas:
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
