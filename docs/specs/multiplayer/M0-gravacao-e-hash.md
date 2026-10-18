# M0 — J-SAVE-GRAVACAO-E-HASH: gravar a partida, reproduzir e conferir por hash

## Objetivo
Uma partida pode ser gravada (estado inicial + comandos por tick) e reproduzida sem tela, chegando ao mesmo estado,
conferido por um hash do estado. É a base do multiplayer (sincronia, desync, reconexão) e já serve ao jogo solo: um bug
relatado vira um arquivo que se reproduz.

## Contexto no código (conferido em 2026-10-18)
- `step(state, commands, dados)`: `src/sim/tick.ts:57`. A única porta de entrada.
- A fila de comandos e o `passo()`: `src/sessao.ts:43-60` (`criarSessao`). Todo comando da UI passa por
  `sessao.enviar` (`src/main.ts:184`).
- Save: `salvar(estado, dados): string` e `carregar(texto, dados): GameState`, `src/sim/save.ts:60,79`;
  `VERSAO_DO_SAVE = 4` (`:48`).
- Hash FNV-1a já existe para dados e mapa: `src/sim/data/hash.ts`, usado em `src/sim/data/loader.ts:67`.
- O RNG vive no estado (`GameState.rng`, `src/sim/state.ts:1527`).

## Requisitos
- **R1.** `hashDoEstado(estado)` é função pura em `src/sim/`, e o resultado não depende da ordem de inserção das chaves
  dos objetos (dois estados iguais, montados em ordens diferentes, dão o mesmo hash).
- **R2.** O hash cobre o mesmo recorte do estado que o `salvar()` grava, sem `events` (efêmeros do tick).
- **R3.** A sessão pode gravar: o save do estado inicial, o hash dos dados (`loader.ts:67`) e, para cada tick em que
  houve comando, `{ tick, comandos }`. Tick sem comando não ocupa espaço.
- **R4.** `reproduzir(gravacao, { ateTick, aCadaTicks, aoCheckpoint })` roda sem tela (Node) e chama `aoCheckpoint(tick,
  hash)` nos múltiplos de `aCadaTicks`. Recusa a gravação se o hash dos dados não bate com o dos dados carregados.
- **R5.** `npm run replay -- <arquivo> [--ate N] [--cada N]` imprime os checkpoints (`tick hash`) e sai 0.
- **R6.** No jogo, a ponte de depuração (`window.__cangaco`) ganha `gravacao()`, que devolve a gravação da partida em
  curso como texto JSON. (Botão para o jogador fica fora: ver "Fora do escopo".)
- **R7.** O intervalo de checkpoint mora em dado: `data/multiplayer.json` → `{ "hashACadaTicks": 10 }`, com regra no
  `tools/data-rules.js` (inteiro > 0) e entrada em `tools/data-schema.js`.

## Desenho
```ts
// src/sim/hash-do-estado.ts
export function serializacaoCanonica(valor: unknown): string; // JSON com chaves ordenadas, recursivo
export function hashDoEstado(estado: GameState): string;       // FNV-1a 64 bits (dois 32 com Math.imul), hex de 16

// src/gravacao.ts (fora de sim/, como a sessao.ts)
export interface Gravacao {
  readonly versao: 1;
  readonly hashDosDados: string;
  readonly inicial: string;                    // salvar(estadoInicial)
  readonly entradas: readonly { readonly tick: number; readonly comandos: readonly Command[] }[];
}
export function criarGravador(estadoInicial: GameState, dados?: GameData): {
  registrar(tick: number, comandos: readonly Command[]): void;
  gravacao(): Gravacao;
};
export function reproduzir(g: Gravacao, opcoes: {
  ateTick: number; aCadaTicks: number; aoCheckpoint(tick: number, hash: string): void;
}, dados?: GameData): GameState;
```
- **Onde gravar:** na `criarSessao` (`src/sessao.ts`), um parâmetro opcional `gravador`. O `passo()` chama
  `gravador.registrar(estado.tick + 1, comandos)` antes do `step` (o tick que os comandos vão produzir). Sem gravador,
  nada muda.
- **`substituir()` (load):** reinicia o gravador com o estado carregado como inicial.
- O `tick` gravado é o do estado **depois** do step. `reproduzir` roda `step` até `ateTick`, entregando a cada step os
  comandos da entrada daquele tick (ou `[]`).
- Serialização canônica: ordenar chaves com `Object.keys(o).sort()` (ordem de código de unidade, igual em todo motor);
  arrays na ordem; números com `JSON.stringify` (ida e volta exata).

## Tarefas
1. **`serializacaoCanonica` e `hashDoEstado`.** Pronto quando: a tabela do aceite 1 passa.
2. **`data/multiplayer.json` com a regra e o schema.** Pronto quando: `npm run validate:data` passa e reprova
   `hashACadaTicks` 0, -1, 1.5 e ausente (caso no teste).
3. **Gravador e `reproduzir`.** Pronto quando: os aceites 2, 3 e 5 passam.
4. **Gravador na sessão + `substituir`.** Pronto quando: o aceite 4 passa e os testes da sessão que já existem
   continuam verdes.
5. **`tools/replay.js` + script `replay` no `package.json`.** Pronto quando: o aceite 6 passa.
6. **Ponte `gravacao()` em `src/main.ts`.** Pronto quando: o roteiro do aceite 7 passa.
7. **Fixture de referência.** Grave `tests/fixtures/gravacao-solo-referencia.json` (uma escaramuça de 3 000 ticks com
   comandos variados) e `tests/fixtures/gravacao-solo-referencia.hashes.json` (os checkpoints a cada 100 ticks). O M1
   e o M2 usam essa dupla como prova de não-regressão.

## Aceite (`tests/J-SAVE-GRAVACAO-E-HASH.test.ts`, salvo o 7)
1. **Hash puro, por tabela:** o mesmo estado dá o mesmo hash duas vezes; um clone com as chaves de um objeto aninhado
   reinseridas em outra ordem dá o mesmo hash; mudar um número (o `rng`, a vida de uma unidade, um item do estoque)
   muda o hash; `events` diferentes não mudam o hash.
2. **Reprodução fiel:** uma escaramuça de 3 000 ticks com comandos de roteiro em ticks variados (construir, rua,
   treinar, marchar, atacar), gravada pela sessão, reproduzida por `reproduzir`, dá o mesmo hash em **todo** checkpoint
   a cada 100 ticks que a corrida original.
3. **A guarda acusa:** trocar o `gx` de um único comando gravado no tick K faz o primeiro checkpoint divergente ser
   ≥ K e existir (o teste prova que o hash enxerga a diferença, não só que concorda).
4. **Load no meio:** jogar 1 500 ticks, salvar, carregar numa sessão nova, jogar mais 1 500 com os mesmos comandos dá o
   mesmo hash final que a corrida sem interrupção.
5. **Dados trocados:** a gravação com `hashDosDados` diferente é recusada com erro que diz isso.
6. **CLI:** `node tools/replay.js tests/fixtures/gravacao-solo-referencia.json --ate 3000 --cada 100` sai 0 e imprime
   exatamente as linhas do `.hashes.json`.
7. **No jogo** (`tools/shots/J-SAVE-GRAVACAO-E-HASH.js`): com o jogo despausado, constrói uma rua e uma planta pela UI,
   espera 50 ticks, lê `window.__cangaco.gravacao()`, reproduz no Node (o roteiro chama `reproduzir`) e confere o hash
   do tick atual contra o hash calculado na página (`window.__cangaco.hashDoEstado()`).
- **Evidência de custo** (não é asserção, CLAUDE.md §8): o tempo de `hashDoEstado` num estado de vila cheia vai para
  `test-output/J-SAVE-GRAVACAO-E-HASH.json`.

## Fora do escopo
Botão "Salvar gravação" no menu de Opções; compressão; gravação da campanha inteira entre fases.

## Armadilhas
- `JSON.stringify` de objeto **não** ordena chaves: sem a serialização canônica, o hash de um estado carregado de save
  difere do de um estado jogado, e o aceite 4 reprova.
- Se o estado tiver `Map`/`Set` ou campo `undefined`, o save já trata; use o mesmo recorte do save, não o objeto cru.
- Gravar comandos **depois** de o `step` rodar (com o tick errado) dá reprodução deslocada em 1 tick: o aceite 2 pega.
