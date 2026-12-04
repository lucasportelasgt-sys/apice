# Timer: como funciona

O timer avulso (`apps/timer`) é uma cópia do **Forja Timer** (`Projetos Claude\timer-circuito`).
A lógica dele também está em TypeScript em `packages/timer-core`, que a aba Timer do app do aluno vai usar na Fase 2.
Um teste compara as duas versões com 2.000 treinos sorteados, e elas precisam dar exatamente as mesmas fases.

## O que mudou na cópia

Só uma coisa, no `apps/timer/public/sw.js`, que guarda o app para funcionar offline:

- o nome do cache passou de `forja-timer-v6` para `apice-timer-v1`;
- ao atualizar, ele apaga **só os caches que começam com `apice-timer-`**.

Por quê: todos os sites em `lucasportelasgt-sys.github.io` dividem o mesmo espaço de cache. O original apagava os caches de todos os outros apps desse endereço, e isso derrubaria o modo offline dos apps Ápice.

> ⚠️ O Forja Timer original (`/forja-timer/`) ainda faz isso. Quando ele publicar uma versão nova, pode apagar o cache offline dos apps Ápice. Eles se recuperam na próxima vez que abrirem com internet. A correção é a mesma linha do `sw.js` acima, aplicada no projeto `timer-circuito`.

As preferências (som, voz, vibração) e os "Meus treinos" ficam no celular com as mesmas chaves do original (`portela-timer:...`). Por isso, no mesmo endereço, o timer do Ápice e o Forja Timer enxergam os mesmos treinos salvos.

## Formato do JSON do treino

```json
{
  "formato": "portela-timer",
  "versao": 1,
  "nome": "HIIT Pernas",
  "iniciar": 10,
  "blocos": [
    {
      "nome": "Bloco A",
      "passagens": 3,
      "descansoPassagens": 60,
      "descansoDepois": 60,
      "exercicios": [
        { "nome": "Agachamento", "execucao": 40, "transicao": 15 },
        { "nome": "Flexão", "execucao": 40, "transicao": 15 },
        { "nome": "Burpee", "execucao": 40, "transicao": 15 }
      ]
    }
  ]
}
```

Todos os tempos estão em **segundos inteiros, de 0 a 5999** (até 99:59).

| Campo                        | O que é                                                        | Padrão                |
| ---------------------------- | -------------------------------------------------------------- | --------------------- |
| `nome`                       | Nome do treino (até 80 letras)                                 | "Meu treino"          |
| `iniciar`                    | Contagem antes do 1º exercício                                 | 10                    |
| `blocos[].nome`              | Nome do bloco (até 60 letras)                                  | "Bloco A", "Bloco B"… |
| `blocos[].passagens`         | Quantas vezes o circuito se repete (1 a 99)                    | 1                     |
| `blocos[].descansoPassagens` | Descanso depois de cada passagem, menos a última               | 0                     |
| `blocos[].descansoDepois`    | Descanso entre este bloco e o próximo (ignorado no último)     | 0                     |
| `exercicios[].nome`          | Nome que aparece na tela e é falado                            | "Exercício N"         |
| `exercicios[].execucao`      | Tempo de execução                                              | 40                    |
| `exercicios[].transicao`     | Pausa até o próximo exercício (ignorada no último da passagem) | 0                     |

A função `normalizar()` conserta qualquer JSON: completa o que falta e corrige números fora dos limites.

## As etapas (fases)

`montarSequencia(treino)` transforma o treino numa lista de fases. Cada fase tem `tipo`, `duracao` e o texto da tela.

1. **Preparar** (`preparacao`): o tempo `iniciar`, só antes do primeiro bloco. A tela mostra "Prepare-se" e o primeiro exercício.
2. **Execução** (`execucao`): o tempo de cada exercício.
3. **Transição** (`transicao`): entre exercícios da mesma passagem.
4. **Descanso entre passagens** (`descanso`, subtipo `passagens`): depois do último exercício de cada passagem, menos a última. Ele entra **no lugar** da transição do último exercício.
5. **Etapas extras**:
   - **Descanso entre blocos** (`descanso`, subtipo `blocos`): na última passagem de um bloco que não é o último, com o tempo `descansoDepois`.
   - Vários blocos em sequência, cada um com as suas passagens.
6. Fases com 0 segundo são puladas.

Exemplo: preparar 10 s, 3 exercícios de 40 s com transição de 15 s, 3 passagens e descanso de 60 s dão **9:40**:
`P · E T E T E D · E T E T E D · E T E T E`.

## Relógio

`Cronometro` calcula o tempo pela **hora do celular**, nunca somando segundos. Por isso pausar não ganha nem perde nada, e com a tela bloqueada o tempo continua certo.

- **Pular** vai para o começo da próxima fase.
- **Voltar**: com mais de 2 s na fase, volta ao começo dela; senão, vai para a fase anterior.
- **Tempo treinado** não conta pausas nem o que foi pulado.

## Sinais

`sinalDoQuadro()` decide o que tocar a cada ~100 ms:

- **Troca de fase**: som (subida aguda para "Vai!", descida grave para descanso e transição) e a frase falada:
  - preparar: "Prepare-se. Primeiro: X";
  - execução: "Vai!", com "Última passagem." antes quando for o caso e o nome do bloco ao começar um bloco novo;
  - transição: "Transição. Próximo: X";
  - descanso: "Descanso. Próximo: X".
- **Bipe** nos 3 últimos segundos (3, 2, 1), só com a tela visível ou o cartão da tela bloqueada ligado.
- **Fim**: fanfarra e "Treino concluído".
- **Vibração** (só Android): 150 ms no bipe, duas batidas no "Vai!" e uma longa no descanso.

`criarSinais()` toca tudo isso no navegador, com as mesmas regras do original: voz do Brasil feminina ou masculina, três velocidades, som gerado pelo navegador (funciona offline), destravar o som no primeiro toque (iPhone) e tela sempre acesa.

O **cartão na tela bloqueada** (`bloqueio.js`, via Media Session) não foi para o `timer-core`, porque depende da tela. Ele vai junto com a aba Timer do app do aluno, na Fase 2.

## Link de compartilhamento

`<endereço do timer>#t=<treino>`, em que `<treino>` é:

- o JSON em base64url (é o que o timer gera); ou
- o JSON puro, codificado com `encodeURIComponent` (mais fácil de gerar em outro sistema).

## Como a Fase 2 vai usar

Veja `prompts/02-aluno.md`. A sessão do dia vira um `TreinoTimer`:

- num circuito, cada estação vira um exercício, com `execucao = estacaoSeg`, `transicao = transSeg`, `passagens = voltas` e `descansoPassagens = pausaVoltaSeg`;
- `iniciar = 10`.
