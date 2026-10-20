# M1 — J-SAVE-LADO-DO-COMANDO: o comando diz de quem é, e a sim aceita vários humanos

**Feature de integração** (CLAUDE.md §10): toca `src/sim/` e, no fim, `src/render/`, `src/ui/` e `src/main.ts`.
Pré-requisitos: M0 fechado; a branch `codex-unidades-pintadas` já na `main` (os dois mexem no `src/main.ts`).

## Objetivo
Cada comando carrega o lado do autor; a sim só deixa um lado mexer no que é dele; "o jogador" deixa de ser uma
constante dentro das regras. O jogo solo continua idêntico.

## Contexto no código (conferido em 2026-10-18)
- 23 tipos de comando em `src/sim/commands.ts` (união `Command`, linha 12): PlaceBlueprint, PlaceRoad, PlowField,
  UnplanField, DemolishRoad, DemolishBuilding, EnqueueTraining, CancelTraining, SetBuildingPaused, SetBuildingMode,
  SetProductionQuota, AttackBuilding, SetBuildingRepair, SetStorehouseAccept, SetWareDistribution, TrainSoldier,
  MoveUnits, StormAttack, FeedUnits, AttackUnit, SetTrade, ConvertUnit, HireMercenary. Nenhum tem autor.
- Despacho: `src/sim/tick.ts:57-217`.
- `PlaceBlueprint` cria o prédio com `lado: LADO_DO_JOGADOR` (`src/sim/systems/build.ts:51`);
  `SetWareDistribution` grava no lado do jogador (`src/sim/systems/distribuicao.ts:30,33`); `MoveUnits` não confere o
  dono (quem filtra é a UI, `src/main.ts:256,287`).
- Prédio e unidade têm `lado: number` (`src/sim/state.ts:543`, `:1448`). `state.ia`, `descoberto` e a distribuição são
  `Record` com o lado como chave (`state.ts:1641,1671,1685`).
- `LADO_DO_JOGADOR` em `src/sim`: ~55 usos; os que mais usam: `nevoa.ts` (9), `selectors.ts` (8, como valor padrão em
  `:66,127`), `systems/fase.ts` (4), `state.ts` (4), `fase.ts` (4); também `partida.ts:36-43` (vitória) e
  `quartel.ts:60`. Fora da sim: `render/nevoa.ts` (6), `ui/dicas.ts` (5), `main.ts` (4).
- A IA chama os aplicadores direto, com o lado dela (`src/sim/systems/ia.ts:68,203,289`).

## Requisitos
- **R1.** `step` aceita `readonly ComandoComLado[]`, onde `type ComandoComLado = Command & { readonly lado?: number }`.
  Sem `lado`, vale `LADO_DO_JOGADOR` (todo teste e todo código solo continuam como estão).
- **R2.** Posse, por tipo de comando (o comando alheio vira `command-rejected` com `motivo: 'nao-e-seu'`, e o estado não
  muda):
  | Comandos | Regra |
  |---|---|
  | PlaceBlueprint | o prédio nasce com o `lado` do comando |
  | DemolishBuilding, EnqueueTraining, CancelTraining, SetBuildingPaused, SetBuildingMode, SetProductionQuota, SetBuildingRepair, SetStorehouseAccept, SetTrade, TrainSoldier, HireMercenary, ConvertUnit | o prédio (ou a unidade) alvo é do `lado` |
  | MoveUnits, StormAttack, FeedUnits | as unidades de outro lado saem da lista; lista vazia → recusado |
  | AttackUnit, AttackBuilding | as próprias unidades atacam; o alvo é de **outro** lado (atacar o próprio é recusado) |
  | SetWareDistribution | grava em `distribuicao[lado]` |
  | PlaceRoad, PlowField | a rua e o roçado planejados guardam o `lado` que os pediu |
  | DemolishRoad, UnplanField | só tiles cuja rua/roçado é do `lado` |
- **R3.** Rua e roçado ganham dono: se o registro atual for um conjunto de tiles, cria-se um mapa paralelo
  `donoDoTile: Record<string, number>` (chave do tile como o resto da sim usa). Rua/roçado sem dono (mapa antigo, save
  antigo) é do `LADO_DO_JOGADOR`. O save sobe de versão (`VERSAO_DO_SAVE` 5) com migração do 4.
- **R4.** **Lados humanos** no estado: `state.ladosHumanos: readonly number[]` (no solo, `[LADO_DO_JOGADOR]`). A névoa
  calcula `descoberto` e visão para **cada** lado humano (`nevoa.ts:100-174,248,263` deixam de fixar o lado).
- **R5.** **Vitória:** `partida.ts` decide por lado. Um lado cai quando a regra atual de "caiu" vale para ele; a
  partida termina quando restam lados de um só time (no M1, cada lado é seu próprio time). `resultadoDaPartida(estado,
  lado)` diz "venceu", "perdeu" ou "em curso" **para um lado**; a tela pergunta pelo lado local.
- **R6.** Dentro de `src/sim/`, `LADO_DO_JOGADOR` só pode ser importado por: `state.ts` (definição), `selectors.ts`
  (valor padrão de parâmetro), `tick.ts` (o padrão do R1), `save.ts` (migração), `cenario.ts` e `fase.ts` (montar o
  estado solo). Guarda estrutural: regra `no-restricted-imports` com `patterns: [{ group: ['**/state'], importNames:
  ['LADO_DO_JOGADOR'] }]` (o import é relativo: `./state`, `../state`) no `eslint.config` para `src/sim/**`, com
  `ignores` para essa lista exata. (Isto é configurar a regra para o caso legítimo, não ampliar exclusão para passar:
  CLAUDE.md §10.) Confira que a versão do ESLint do projeto aceita `importNames` dentro de `patterns`; se não aceitar,
  pare e reporte.
- **R7.** Tela e UI usam o **lado local**: `src/main.ts` cria `const ladoLocal = LADO_DO_JOGADOR` (no M1 continua 0) e
  o passa a quem hoje importa a constante (`render/nevoa.ts`, `ui/dicas.ts`, seleção de tropa em `main.ts:256,287`).
  A sessão carimba `lado: ladoLocal` em todo comando que envia.

## Tarefas
1. **Tipo e padrão.** `ComandoComLado` em `commands.ts`; `step` aceita e resolve o lado; os aplicadores recebem
   `lado` (parâmetro novo, obrigatório). Pronto quando: typecheck verde e a suíte inteira verde (nada muda no solo).
2. **Posse por tipo (R2), um grupo por commit:** prédio → unidade → ataque → distribuição → rua/roçado (R3). Pronto
   quando: a tabela do aceite 1 passa para o grupo.
3. **Lados humanos e névoa (R4).** Pronto quando: aceite 3.
4. **Vitória por lado (R5).** Pronto quando: aceite 4.
5. **Guarda do import (R6)** e troca dos usos restantes por parâmetro. Pronto quando: `npm run lint` verde com a
   regra e o aceite 5.
6. **Lado local na tela e na sessão (R7).** Pronto quando: os roteiros de tela da lista do aceite 6 passam.
7. **Fechamento:** `npm run verify` completo.

## Aceite (`tests/J-SAVE-LADO-DO-COMANDO.test.ts`)
1. **Posse, por tabela:** para cada um dos 23 tipos, num estado com dois lados humanos (0 e 2) e prédios/unidades/ruas
   dos dois: o comando sobre o que é do próprio lado é aplicado; sobre o que é do outro é recusado com `'nao-e-seu'` e
   o hash do estado (M0) não muda.
2. **Dois humanos jogando:** em 2 000 ticks, o lado 0 e o lado 2, cada um por seus comandos, constroem, treinam e
   marcham; nenhum prédio ou unidade muda de lado; o lado 2 nunca controla nada do 0.
3. **Névoa por lado:** o que só o lado 2 viu está em `descoberto[2]` e não em `descoberto[0]`.
4. **Vitória por lado:** com o lado 2 caído, `resultadoDaPartida(e, 0)` é "venceu" e `(e, 2)` é "perdeu".
5. **A guarda acusa:** um arquivo temporário em `src/sim/` que importa `LADO_DO_JOGADOR` reprova o `eslint` (o teste
   roda o eslint nele e apaga o arquivo no `finally`).
6. **O solo não mudou:** `reproduzir(tests/fixtures/gravacao-solo-referencia.json)` dá os mesmos hashes do
   `.hashes.json`, **calculados sem os campos novos** do M1 (`ladosHumanos`, `donoDoTile`; a lista fica escrita no
   teste). E os roteiros de tela de seleção e ordem de tropa, névoa e vitória (`tools/shots/` sem prefixo `arquivo/`
   que cobrem esses gestos; liste-os no PROGRESS) saem 0.
7. **Save:** um save da versão 4 carrega na 5, com ruas e roçados do `LADO_DO_JOGADOR`.

## Fora do escopo
Times e aliança (M6); rede (M3/M4); a IA continua chamando os aplicadores como hoje, agora passando o lado dela.

## Armadilhas
- Não faça busca-e-troca de `LADO_DO_JOGADOR` por `lado` sem ler cada uso: alguns são "o humano" (vira o lado do
  comando), outros são "o lado local da tela" (sai da sim) e outros são "o padrão do solo" (fica).
- O hash da fixture **vai** mudar se o M1 acrescentar campo ao estado: por isso o aceite 6 exclui os campos novos por
  nome, em vez de regravar a fixture (regravar esconderia regressão).
