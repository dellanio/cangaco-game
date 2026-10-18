# M2 — J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES: a mesma partida no Chrome, no Firefox e no Safari

Pré-requisito: M0 fechado. Pode correr em paralelo ao M1 (toca outras linhas).

## Objetivo
A mesma gravação dá os mesmos hashes no Node, no Chromium, no Firefox e no WebKit. Sem isso, duas pessoas em
navegadores diferentes jogariam partidas que se separam.

## Contexto no código (conferido em 2026-10-18)
- Matemática que o padrão do JavaScript **não** obriga a dar o mesmo bit em todo motor (só `+ - * /` e `Math.sqrt`
  são exatos pelo IEEE 754):
  - `src/sim/combate.ts:128` e `:153`: `Math.hypot` (distância e norma);
  - `src/sim/combate.ts:156`: `>= Math.cos(meio) - FOLGA_DO_ARCO`, que **decide se o tiro acerta**;
  - `src/sim/systems/marcha.ts:56`: `Math.ceil(Math.sqrt(n))` (sqrt é exato: pode ficar).
- Um `localeCompare` em `src/sim` (depende da língua do navegador). Os `.sort()` sem comparador ordenam string por
  código de unidade, igual em todo motor (`armazem.ts:37`, `systems/jobs.ts:617`, `systems/ia.ts:266`).
- Não há `Math.random` nem `Date.now` em `src/sim`.

## Requisitos
- **R1.** Nenhuma chamada a `Math.sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `sinh`, `cosh`, `tanh`, `exp`,
  `expm1`, `log`, `log1p`, `log2`, `log10`, `pow`, `cbrt`, `hypot` em `src/sim/`, nem o operador `**` com expoente não
  inteiro. Permitidas: `sqrt`, `abs`, `floor`, `ceil`, `round`, `trunc`, `sign`, `min`, `max`, `imul`, `fround`.
- **R2.** `Math.hypot(x, y)` → `Math.sqrt(x * x + y * y)`.
- **R3.** O arco do tiro: o cosseno do meio-arco sai do dado como **número literal**. Em `data/` (no arquivo onde o
  arco já está), `cosMeioArco` ao lado do ângulo; a regra do `tools/data-rules.js` confere que ele bate com
  `Math.cos(meio)` a 1e-12 (o validador pode usar `Math.cos`: ele não roda na partida). O carregamento **não** calcula
  cosseno.
- **R4.** `localeCompare` → comparação por `<` / `>` (ordem de código de unidade).
- **R5.** Guarda estrutural: `no-restricted-properties` no `eslint.config` para `src/sim/**`, proibindo cada função
  do R1 em `Math`, e `no-restricted-syntax` para `String.prototype.localeCompare` (seletor de chamada a membro
  `localeCompare`).
- **R6.** Um harness roda uma gravação nos três navegadores do Playwright e no Node e compara os checkpoints.

## Desenho do harness
- `tools/determinismo/pagina.html` + `tools/determinismo/principal.ts`: página mínima (sem Phaser) que importa
  `reproduzir` e os dados, recebe a gravação por `fetch`, roda e escreve os checkpoints em `window.__resultado`.
- `tools/determinismo.js` (`npm run determinismo -- <gravacao>`): sobe o Vite numa porta livre (como o `tools/shot.js`),
  abre a página em `chromium`, `firefox` e `webkit`, roda o `reproduzir` também no Node, compara as quatro listas e
  grava `test-output/J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES.json` (checkpoints, tempo por motor, primeiro tick
  divergente se houver). Sai 0 só se as quatro listas forem iguais.
- Os navegadores: `npx playwright install firefox webkit` uma vez **na máquina local** (na nuvem, ver CLAUDE.md §13).
- A gravação longa: `tests/fixtures/gravacao-combate-20min.json`, 12 000 ticks, escaramuça com combate (o lado do
  jogador treina arqueiros e ataca a vila da IA; a IA defende), gravada pelo M0.

## Tarefas
1. **Guarda (R5)** primeiro, com o teste que prova que ela acusa (aceite 3). O lint fica vermelho nas linhas do
   contexto: é o mapa do trabalho.
2. **R2, R3, R4.** Pronto quando: o lint fica verde e a suíte inteira passa. Os hashes da fixture do M0 **podem**
   mudar (hypot → sqrt pode mudar o último bit): regrave `gravacao-solo-referencia.hashes.json` neste commit,
   explicando no corpo do commit, e só aqui.
3. **Gravação de 20 min** e o harness. Pronto quando: aceite 2.
4. **Registro:** `npm run determinismo` entra na lista do fechamento de bloco no `CLAUDE.md` §13 (ao lado do
   `test:longo`), não no `verify:rapido` (leva minutos).

## Aceite
1. (`tests/J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES.test.ts`) a regra do arco: a tabela de casos de acerto e erro no arco
   que já existe continua verde com o cosseno do dado; a regra do dado reprova um `cosMeioArco` errado em 1e-9.
2. `npm run determinismo -- tests/fixtures/gravacao-combate-20min.json` sai 0: os checkpoints a cada 500 ticks são
   iguais no Node, no Chromium, no Firefox e no WebKit. O JSON da evidência é aberto e citado no PROGRESS.
3. A guarda acusa: arquivo temporário em `src/sim/` com `Math.cos(1)` e outro com `'a'.localeCompare('b')` reprovam
   o eslint (apagados no `finally`).
4. Prova de que o harness enxerga divergência: rodar o harness com uma gravação em que um comando foi alterado só na
   cópia do Node faz ele sair diferente de 0 e apontar o tick.

## Fora do escopo
Determinismo do render (a tela pode divergir à vontade: só a sim importa).

## Armadilhas
- `Math.fround` e aritmética de float são exatos e iguais em todo motor; o problema é só a biblioteca de funções
  transcendentais.
- Não tente "arredondar o cosseno para 6 casas" em tempo de execução: arredondar um valor que já divergiu ainda pode
  divergir na borda. O número tem de vir pronto do dado.
