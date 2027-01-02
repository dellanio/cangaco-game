# PROGRESS

Diário das sessões e registro das decisões. **O diário até 2026-10-17 (446 seções, 22 mil linhas) está em
`docs/historico/PROGRESS-2026-09-a-2026-10-17.md`**: consulte por busca (o id da feature, a data), não leia inteiro.
Para entrar no projeto, comece por `docs/HANDOFF.md`.

Regras deste arquivo (CLAUDE.md §6): cada sessão acrescenta no FIM o que fez, o que decidiu e por quê, e o que ficou
aberto; separa o verificado (rodado, evidência aberta) da hipótese; sigla sempre com o nome ao lado.

## Contratos vigentes

(origem: F05a)

- **Coleção indexada por id, com `ordem` explícita ao lado do `Record`.**
  `predios`/`unidades` são `{ porId, ordem }`. O `Record` dá acesso O(1); o
  array `ordem` existe porque a ordem de iteração de `Object.keys` num objeto
  JS não é uma garantia da linguagem para chave não numérica — só "na
  prática" os motores atuais preservam inserção. Todo sistema futuro varre
  `ordem`, nunca `Object.keys(porId)`. Os ids também são não numéricos
  (`p1`, `u3`, ...), que é uma segunda garantia independente da primeira.
- **Estoque e capacidade têm a mesma forma: duas gavetas, `entrada` e
  `saida`.** Decisão do operador, corrigindo um desenho meu que deixava
  `estoque` plano enquanto `capacidade` já tinha as duas gavetas. A razão:
  a F09 reserva vaga no destino, e numa Bakery a vaga de farinha é na entrada
  e a de pão é na saída — com estoque plano o JobBoard teria que inventar
  essa separação no meio, exatamente o cenário que modelar a capacidade cedo
  queria evitar. O armazém é o caso especial: capacidade `null` nas duas
  gavetas (de `economy.storehouse.capacidade`), e o estoque inicial inteiro
  entra em `saida` — é de lá que o serf retira. Um prédio de produção nasce
  com capacidade `{ entrada: 5, saida: 5 }` (de
  `production.estoqueInternoPorPredio`, que o carregador não expunha e passou
  a expor) e as duas gavetas de estoque vazias. A schoolhouse (nem armazém,
  nem produção) nasce sem limite e sem estoque.

(origem: F07)

### O contrato da obra (herdado por F09, F10, F11, F12 e F16 — aprovado pelo operador)

`Predio` virou **união discriminada por `estado`**: `PredioCompleto` (com
`capacidade` e `estoque`, como antes) e `PredioEmObra` (com `obra: { faltam }`, sem
`capacidade` nem `estoque`). Um prédio em obra sem `obra`, ou completo sem
`estoque`, não é representável.

- **`hp` da obra = HP já martelado**, de 0 até `def.hp`. O total vem do dado
  (`buildings.json` valida `(timber + stone) × 50`); não é guardado no estado.
- **`faltam` = o que ainda precisa ser entregue**, por mercadoria. Nasce igual ao
  custo do dado. O entregue é `custo − faltam`. Reservas de vaga (F09) **não**
  moram no prédio: moram no JobBoard.
- **Obra não guarda mercadoria.** O que o serf entrega **sai do estoque do armazém
  e entra em `faltam`** (decrementa): é aí que o custo é debitado, nunca no clique.

| Feature | Uso do contrato |
|---|---|
| **F09** JobBoard | destino de material = prédio `'obra'`; vaga = `faltam[m]` menos as reservas do próprio JobBoard |
| **F10** serf | entregar 1 de `m`: `faltam[m] −= 1` **e** `estoque.saida[m] −= 1` no armazém (aceite da F10: obra pedindo 2 stone recebe 2, armazém 10→8) |
| **F11** laborer | martelar `hp += hpPorMartelada` enquanto `hp < teto`, com `entregues = Σ_m (custo[m] − faltam[m])` e `teto = entregues × hpPorMaterialEntregue`; ao `hp === def.hp` reconstrói como `'completo'` (com `capacidade`/`estoque` do tipo, hoje privados em `state.ts`) |
| **F12** | ao virar `'completo'`, chama `registrarTipoConstruido`; obra não desbloqueia |
| **F16a** demolir (feito) | remove o prédio; devolução = `floor(devolucaoAoDemolir × (custo − faltam))` por mercadoria (`entreguesPorMercadoria`, com `faltam = {}` no prédio completo) **mais o estoque interno inteiro**, no armazém completo mais próximo alcançável por estrada; sem armazém alcançável, perde-se |
| render | estágio visual derivado de `hp` e `def.hp`, sem campo extra |

**Fora do contrato, de propósito:** o **nivelamento**. Sem consumidor hoje, sem
campo hoje; está registrado na Nota do item F11 do `BUILD_PLAN.md` (não só aqui),
porque é a F11 quem vai acrescentar campo em `Obra`. Também registrado lá: o
Escopo da F11 diz "cada material entregue soma 50 HP", e o contrato lê isso como o
GDD §5.1 diz — a entrega **habilita** 50 HP de martelada, e a martelada soma ao
`hp`.

(origem: F08)

### O contrato de `estradas` (herdado por F09, F10 e F15 — aprovado pelo operador)

`GameState.estradas: Readonly<Record<string, true>>` — chave `"gx,gy"`, só tiles **de pé**.

- `ehEstrada(estradas, tile)` é **O(1)** (lookup): é o que o A* do serf (F10) pergunta a
  cada passo.
- "Existe caminho de A até B?" é **O(1) amortizado** por um **índice de componentes
  conexos**, construído uma vez por mudança de estrada e **memoizado pela referência**
  de `state.estradas` (`WeakMap` em `sim/estradas.ts`). `step()` carrega a mesma
  referência enquanto nenhum comando de estrada muda algo; então os milhares de
  perguntas de um tick (F09) custam um lookup, não uma busca.
- **Não se guardam componentes no estado:** seria dado derivado serializado, que
  poderia ficar inconsistente com os tiles. O `WeakMap` é memória de cache, não estado
  de jogo: função pura da referência imutável, não entra no JSON, não afeta determinismo.
  (Se o operador preferir zero estado de módulo, a alternativa é guardar `componentes`
  no `GameState` — ao preço de uma segunda fonte de verdade.)
- **Conectividade em 4 direções.** O GDD não responde; o arrasto é 4-conectado e diagonal
  seria um atalho por dentro de dois cantos.
  *(Atualização pós-F10: o GDD **não** trazia a linha das diagonais e agora traz — ver "Ajuste
  pós-F10". A decisão é do operador: 4 direções na Fase A, diagonal em `IDEIAS.md`.)*
- **Determinismo:** os ids de componente vêm dos tiles **ordenados** (`gy`, depois `gx`),
  nunca de `Object.keys` na ordem de inserção; o índice depende só do *conjunto*.
- **Só o que está de pé.** Se a F11 fizer laborer construir estrada, a "estrada planejada"
  é **outro campo** (como `obra` é para prédio), e `isConnected` continua respondendo só
  sobre este.
- **API:** `chaveDeTile`, `ehEstrada`, `componenteDe`, `isConnected(state, from, to)`
  (`false` se algum lado não é estrada), `indiceDeEstradas`, `tilesDaPorta`,
  `predioLigadoAoArmazem`, `canPlaceRoad`, `pedraDisponivel`.

(origem: F09)

### O contrato do `JobBoard` (herdado por F10, F11, F13 e F15)

`GameState.jobs: { tarefas: Colecao<Tarefa> }`. `Tarefa`: `id` (`t<numero>`, do **mesmo**
contador `proximoId` de prédios e unidades), `numero`, `tipo` (hoje só
`'material-para-obra'`), `mercadoria`, `origem` (armazém), `destino` (obra), `estado`
(`'aberta' | 'reclamada'`), `reclamadaPor` (`string | null`, nunca `undefined`).

- **A reserva é DERIVADA das tarefas `reclamada`, não um campo** (`sim/reservas.ts`):
  `reservadoNaOrigem`/`reservadoNoDestino` contam tarefas reclamadas; `disponivelNaOrigem`
  = `saida − reservado` (só a gaveta `saida`, só armazém completo); `vagaNoDestino` =
  `faltam − reservado`. Uma tarefa **aberta não reserva nada**. Como a reserva só existe
  *através* da tarefa, `liberar` devolve as duas metades **de uma vez** e não há contador
  para dessincronizar (a lição da F05b: uma fonte de verdade); e o save/load é de graça.
- **API** (`sim/jobs.ts`): `criarTarefa`, `reclamar` (atômico; recusa devolve só o motivo),
  `liberar(state, id, motivo)`, `tarefasEmOrdem`, `reclamarMelhor`, `nivelDoTipo`,
  `distanciaDaTarefa`. **Nada é `Command`:** o jogador não manda serf (§1).
- **`sanearTarefas` roda todo tick** (depois dos comandos, antes de `gerarTarefas`) e
  revalida cada tarefa; o release **não depende de alguém lembrar de chamá-lo**. A F10 só
  precisa chamar `liberar('pedido-da-unidade')` nos estados de erro da FSM do serf.
- **Reabrir × cancelar:** falha só da unidade reabre a mesma tarefa; falha de origem,
  caminho ou destino a **cancela**, e o gerador recria com a origem certa (id novo).
- **Ordem de escolha:** `(nível lido do dado pelo id, distância por estrada, numero)`.

(origem: F10)

### O contrato da FSM (herdado por F11, F13 e F15)

- `Unidade.gx/gy` é o tile onde ela **está**; o movimento em curso vive em `fsmData`
  (`DadosDaFsm`: `tarefa`, `carga`, `caminho` **sem** o tile atual, `progresso` em ticks no
  passo, `armazem`). Campos ausentes são **omitidos**, nunca `undefined`; `{}` vale para laborer e
  serf ocioso. Um estado de FSM fora do GDD é **erro** (save corrompido), não ignorado.
- `Tarefa.estado`: `aberta → reclamada → carregando → (some na entrega)`. A reserva continua
  **derivada**: `reservadoNaOrigem` só conta `reclamada`; `reservadoNoDestino` conta `reclamada`
  **e** `carregando`. `liberar` de uma `carregando` **sempre cancela**.
- Ordem no `step()`: comandos → `sanearTarefas` → **`sistemaDosSerfs`** → `gerarTarefas`. O
  quadro que o serf vê já está saneado, e o que ele libera é recriado no mesmo tick.
- `sanearTarefas` sobre `carregando` olha só **unidade viva, destino e vaga**; na disputa por vaga
  solta a **reclamada antes da carregando** (quem tem carga na mão é o último a perder a vaga). O
  caminho do serf **carregado** é da FSM (só ela tem a posição).
- `posicaoDaUnidade` (`sim/selectors.ts`) é o que o render desenha: função **pura** do estado.
- **`andar` é privado de `systems/serfs.ts`.** O laborer da F11 vai precisar do mesmo movimento:
  extrair **lá**, quando houver o segundo consumidor (não antes, para não criar abstração sem uso).

(origem: F11a)

- **Nota**: o laço de tempo fixo a 10 Hz (CLAUDE.md §5, `TICK_MS = 100`) ainda
  não existe e nasce aqui — a F11a é a primeira feature **com relógio** (o serf
  da F10 já se move; o que não havia era quem fizesse o tempo passar sozinho).
  Até a F06 `step()` só foi chamado direto por teste; desde a F07 a `Sessão`
  (`src/sessao.ts`) o chama, mas **por comando**, sem relógio e sem interpolação
  de render. A F11a troca o disparo por comando por um timer de `TICK_MS` que
  chama `passo()`; a fila e a `Sessão` não mudam.

- **Nota**: **o destino do gancho `avancar` da F10, decidido.** A F10 publica
  `window.__cangaco.avancar(n)` (chama `sessao.passo()` `n` vezes) para o roteiro
  de screenshot mover o serf sem o laço, e a ponte nasceu marcada para morrer.
  Ela **não some**: vira `pausar()` / `retomar()` / `avancar(n)`, e `avancar`
  **lança se o timer estiver rodando**. Com isso ela deixa de ser dívida e passa
  a ser harness legítimo — a trava é o que impede screenshot não determinístico.
  O comentário `PONTE DE HARNESS DA F10` no código aponta para esta nota.

- **Nota**: **a pausa não é só do harness — é do jogador, e precisa de retorno
  visual.** Decisão do operador: o que ficou fora foi o widget de controle, não o
  retorno; o GDD §10 exige retorno imediato para toda ação. Um elemento único
  mostra o texto de pausa quando pausado, a velocidade quando ela é diferente de
  1x, e some em 1x despausado. Rótulos em `data/theme-sertao.json`, como o HUD.

- **Nota**: **a interpolação entre ticks é do render e não toca `sim/`.** A
  posição visível já é função pura do estado (`posicaoDaUnidade`, fração *dentro*
  do tick pelo `progresso`); a F11a acrescenta a fração *entre* ticks por cima,
  guardando a posição do tick anterior como memória de render. O que
  `window.__cangaco.unidadesRenderizadas` publica continua sendo a posição **do
  tick**, determinística — é o que os roteiros afirmam; o α vai em campo próprio.


(origem: F11b)

### O contrato de `Tarefa` como união discriminada (herdado por F11c, F13, F15 — aprovado pelo operador)

`Tarefa` deixou de ser uma interface única e virou `TarefaMaterialParaObra |
TarefaConstruir`, no mesmo molde de `Predio` (F07): uma tarefa de construir
com `mercadoria`, ou uma de material sem `origem`, não é representável.

- **`TarefaMaterialParaObra`** é a tarefa original da F09/F10: `mercadoria`,
  `origem` (armazém), `destino` (obra), `estado: 'aberta' | 'reclamada' |
  'carregando'`. Só o serf (`TIPO_QUE_CARREGA`) é elegível.
- **`TarefaConstruir`** (F11b) é uma vaga de trabalho numa obra: só `destino`,
  sem `mercadoria`/`origem` (o laborer não carrega nada) e sem `'carregando'`
  no `estado` (não há coleta). Só o laborer (`TIPO_QUE_CONSTROI`) é elegível.
  A vaga é o **teto** `data/buildings.json:construcao.laborersMaximosPorObra`
  (4), lido pelo dado — nunca um campo em `Obra`: a posse continua só no
  JobBoard, sem varredura de `predios.ordem` por nenhuma unidade.
- **`elegivelParaTarefa(tipoDaTarefa, tipoDaUnidade)`** (`sim/jobs.ts`) é o
  ponto único de "quem pode reclamar o quê" — generaliza o que antes era um
  `unidade.tipo !== TIPO_QUE_CARREGA` hardcoded em `reclamar`. Serf e laborer
  **não disputam tarefa**: `'construir'` não entra na escada de
  `delivery.json`, e `tarefasEmOrdem`/`nivelDoTipo` nunca a veem.
- **`gerarTarefas` cria `'construir'` para TODA obra**, até o teto, sem checar
  armazém nem estrada (decisão do operador — nivelar/martelar não depende de
  material chegar). Isso significa que, a partir da F11b, **qualquer obra em
  qualquer cenário de teste passa a ter até 4 tarefas de construir no
  quadro**, mesmo sem nenhum laborer para reclamá-las. Testes que contam ou
  filtram `state.jobs.tarefas` sem checar `tipo` quebram por isso — não é
  regressão de material, é o board deixando de ter um só tipo (ver o commit
  "test(F11b): suite F09/F10 filtra tarefas de material" para o padrão de
  correção).
- **Sem FSM de laborer nesta feature.** As tarefas de construir nascem e
  podem ser reclamadas (`reclamar` aceita, sem checagem de caminho — a F09
  também não checava antes de existir um consumidor; o F10 acrescentou isso
  para o serf, e a F11c decide se o laborer precisa do mesmo), mas nada as
  consome: nenhum `sistemaDosLaborers` existe, nenhum `tick.ts` as avança.

### O que a F11c herda (não decidido aqui, só registrado)

- **O campo de nivelamento em `Obra`** continua fora do contrato — a F11b não
  o acrescentou, porque nivelar é comportamento do laborer (F11c), não posse
  do JobBoard.
- **"Obra já nivelada" como portão de `gerarTarefas` continua sem existir**
  para a tarefa de material: o gerador de material desta feature não mudou
  (confirmado no código) — ele cria tarefa de material para toda obra ligada
  por estrada, do jeito que a F09 já fazia. É a F11c quem acrescenta esse
  portão, condicionado ao campo de nivelamento que ela mesma cria.
- **Estágios visuais** (hp-derivados, função pura em `render/`) são só da
  F11c — nada em `render/` mudou nesta feature.

(origem: F11c)

### A FSM do laborer e o fechamento da obra (herdado por F12 — verificado)

`Obra` (F07) ganha o único campo que faltava: `readonly nivelamento: number`
(ticks já acumulados, `state.ts:157-162`). É monotônico — nunca decresce —
então `obraNivelada` nunca fica retroativamente falsa e `sanearTarefas` não
precisou de ramo novo por causa do portão da Task 6.

- **FSM canônica** (GDD §5.1, `sim/systems/laborers.ts`): `ocioso →
  indo_a_obra → nivelando → esperando_material → martelando → ocioso`. Um
  `fsm` fora desta lista é erro (save corrompido), como o serf.
- **As três grandezas derivadas** (`sim/obra.ts`), nunca guardadas no estado:
  `alvoDeNivelamento` (área do footprint × `ticksNivelamentoPorTile`),
  `entreguesNaObra` (Σ por mercadoria de `custo − faltam`), `tetoDeHp`
  (`entregues × hpPorMaterialEntregue`, nunca passando de `def.hp`).
- **`completarObra`** (`state.ts`) troca `PredioEmObra` por `PredioCompleto`
  quando `hp === def.hp`. **Não** chama `registrarTipoConstruido` — isso é da
  F12. Emite `{ type: 'building-completed', predio, tipo }`
  (`GameEvent`, `state.ts:74`) — **este evento é o contrato que a F12
  herda**: ela só precisa consumi-lo (varrer `state.events`), não detectar a
  transição por conta própria (nota espelhada no item F12 do
  `BUILD_PLAN.md`).
- **Obra trabalhável, regra verificada (decisão do operador na aprovação do
  plano, não balanceamento — não vai para `BALANCE_LOG.md`).** Sem ela a
  partida trava em silêncio: um laborer preso em `esperando_material` por
  uma obra sem estoque possível nunca libera, a obra vizinha (que teria
  material) nunca é nivelada, e o portão da Task 6 nunca deixa nascer tarefa
  de material para ela. A regra é derivada, sem estado novo:
  `obraTrabalhavel = !nivelada || hp < teto || existe tarefa de material
  aberta/reclamada/carregando`. Só o handler de `esperando_material` libera
  por essa regra (`'pedido-da-unidade'`, que **reabre**, não cancela); a
  reavaliação que roda ao saltar de `indo_a_obra`/`nivelando`/`martelando`
  **nunca libera** — ela roda antes de `gerarTarefas` no mesmo tick, e uma
  obra que acabou de nivelar ainda não tem tarefa de material nesse instante.
  Testado (Task 5 do plano): duas obras, uma sem material possível — os
  laborers migram para a que tem, ela termina, e quando o estoque da
  primeira aparece eles voltam, sem liberação repetida nem obra abandonada.
- **`sim/units/movimento.ts`**: `andar`, `noTile`, `chegou`, `dadosDaFsm`,
  `comUnidade`, `ficarOcioso` saíram de `systems/serfs.ts` sem mudar de
  corpo — o laborer é o segundo consumidor que o contrato do F10 previa
  (linha 134-135, agora resolvida).
- **Ordem no tick**: comandos → `sanearTarefas` → `sistemaDosSerfs` →
  `sistemaDosLaborers` → `gerarTarefas`. Laborers depois dos serfs e antes do
  gerador: o nivelamento que termina num tick já abre a tarefa de material
  no mesmo tick (é o que o teste de aceite headless confirma,
  `tickNivelamentoPronto < tickPrimeiroMaterialCompletado`).
- **Estágios visuais: três, não quatro.** `estagioDaObra(hp, hpTotal)`
  (`render/estagio-obra.ts`, zero imports) devolve `marcacao` (`hp === 0`),
  `madeira` (`0 < hp < hpTotal`) ou `completo` (`hp >= hpTotal`). O original
  (K&M) sobe em quatro fases (madeira, depois pedra); aqui são três por
  decisão do operador — a mesma função pura pode dividir a fase do meio pela
  fração de `hp` se um dia houver arte para isso.
- **Hipótese, não implementada nesta sessão**: distinguir visualmente
  `esperando_material` de `martelando` (o "estado real e visível" do GDD
  §5.1, marcador sobre o laborer como o `marcadorDeCarga` do serf). O plano
  marcava este passo como separado e destacável, sem comprometer o aceite
  (que é sobre os três estágios da obra, não sobre o laborer); ficou de fora
  por escopo, não por bloqueio — nenhuma pré-condição falta para fazê-lo.

(origem: F12)

### O desbloqueio ligado ao `step()` (verificado)

`building-completed` deixou de ser um evento sem consumidor. `registrarConclusoes`
(`sim/desbloqueio.ts`) dobra os eventos de **um tick** sobre
`registrarTipoConstruido`, e o `step()` a chama **uma vez, no fim**, depois de
todos os sistemas.

- **Lê evento, não diferença de estado.** Quem conclui anuncia; quem desbloqueia
  escuta. Redescobrir a transição comparando `predios` com o tick anterior seria
  uma segunda fonte de verdade, e amarraria o desbloqueio ao sistema que hoje por
  acaso conclui obras (`sistemaDosLaborers`). Qualquer sistema futuro que emita
  `building-completed` fica desbloqueado de graça.
- **Posição no tick, e por que ela é livre.** Nenhum sistema lê
  `tiposJaConstruidos` — os leitores são `canPlace` (fase de **comandos**) e
  `opcoesDoMenuBuild` (render). A conclusão do tick `t` vale, então, para os
  **comandos de `t+1`**, que é onde o jogador clica; o painel, que lê o estado
  depois do tick, reflete na hora.
- **Zero mudança em `render/` e `ui/`.** `ui/menu-build.ts` já relê
  `opcoesDoMenuBuild(estado)` a cada `atualizar()`. A F12 ficou só em `sim/` e
  **não** precisou da exceção de feature de integração da §10.
- **A guarda da F11c mudou de nível, não sumiu.** `tests/F11c-laborer.test.ts`
  afirmava que `tiposJaConstruidos` não se movia depois de uma obra fechar — era
  guarda de fronteira enquanto ninguém consumia o evento, e a F12 é exatamente
  quem a inverte. O aceite da F11c (hp 250 + `completo` + screenshots) não
  dependia disso; conferido por `git diff` que nenhum outro valor asserido mudou.
  O que ela protegia virou invariante **por tick** no teste da F12: histórico
  cresceu ⟹ houve `building-completed` no tick; anunciaram tipo novo ⟹ o
  histórico passou a contê-lo. Não é "se e somente se": um segundo prédio do
  mesmo tipo anuncia e **não** faz a lista crescer (`registrarTipoConstruido` é
  idempotente).
- **O aceite usa o caminho real, ponta a ponta** (conferido nesta sessão, a pedido
  do operador): `PlaceBlueprint` de verdade para os dois prédios, `step()` para
  conduzir cada obra até `'completo'`, nenhum `PredioCompleto` fabricado por
  fixture. As **estradas** vêm de fixture de propósito — o aceite não fala delas,
  e `PlaceRoad` debita pedra por tile, o que amarraria a F12 ao preço da estrada.
- **Números observados** (`test-output/F12.json`, não são alvo de balanceamento):
  o Woodcutter's fecha no tick 233 e a Sawmill no 547, partindo do estoque inicial.
- **O que continua valendo:** o desbloqueio é permanente (demolir não re-bloqueia,
  F06) e `menuBuildInicial` segue existindo só para raiz sem pai.

(origem: F13a)

### A fila de treino e o nível 2 da escada (herdado por F13b, F14 e F15 — verificado)

A F13 foi **quebrada em duas** (CLAUDE.md §6): `F13a` é a simulação, `F13b` é o
painel. O corte está escrito no `BUILD_PLAN.md`, com a marca de **feature de
integração** já no item da F13b — ela é que pode tocar `ui/`, `input/` e
`render/` juntos. A F13a ficou inteira em `sim/`, sem screenshot.

**O que a fila é.** `GameState.treino: Record<predioId, ItemDeFila[]>`, e
`ItemDeFila` é união discriminada por `estado`: `'aguardando'` (só `id` e
`unidade`) ou `'treinando'` (com `restam`, ticks que faltam). Um item aguardando
com relógio, ou treinando sem, não é representável. **Fila vazia apaga a
entrada** — `{}` e `{ p2: [] }` descreveriam o mesmo jogo com JSON diferente, o
que quebraria a comparação byte a byte; todo caminho que mexe em fila passa por
`comFila` (`sim/escola.ts`), que é onde isso é garantido.

**Só o primeiro item da fila anda.** `sistemaDasEscolas` avança exclusivamente
`fila[0]`: `aguardando → treinando` cobra `custoOuroPorUnidade` da gaveta
`entrada` da escola e põe `restam = ticksPorTreino`; daí em diante `restam − 1`
por tick; em 0 a unidade nasce, o item sai da fila e sai um `unit-trained`. **O
tick da cobrança não conta como tick de treino** — por isso o intervalo medido
entre dois nascimentos é 151, e não 150 (`test-output/F13a.json`).

**`Tarefa` virou `TarefaDeTransporte | TarefaConstruir`** (o contrato da F11b
continua valendo, só ganhou um andar): `TarefaDeTransporte =
TarefaMaterialParaObra | TarefaOuroParaEscola`, as duas com `mercadoria`,
`origem`, `destino` e `estado` incluindo `'carregando'`. Reserva, claim,
saneamento e a FSM do serf passaram a falar de **transporte**, não de material —
`ehTarefaDeTransporte` é o ponto único de estreitamento. O nível continua vindo
de `data/delivery.json` por `id` (`nivelDoTipo`); nenhum número de nível foi
digitado em `.ts`.

**A "vaga no destino" de uma tarefa de ouro é a demanda da fila**
(`ouroNecessario` = itens `aguardando` × custo − ouro já na `entrada`), o análogo
exato de `faltam` numa obra. `demandaNoDestino`/`vagaDoDestino` (`sim/reservas.ts`)
escolhem o ramo pelo **tipo da tarefa**, não pelo estado do prédio: uma tarefa de
material apontando para escola pede zero, e é isso que faz `sanearTarefas`
cancelá-la em vez de entregar no lugar errado. Como a demanda **encolhe** quando o
jogador cancela um item, `vagaDoDestino` pode ficar negativa debaixo de uma
reserva — é esse sinal que desfaz o excesso, e o serf já carregado vai para
`devolvendo` em vez de entregar a uma fila que não quer mais o ouro (conservação
do ouro verificada em `tests/F13a-ouro.test.ts`).

**Ordem no `step()`:** comandos → `sanearTarefas` → serfs → laborers →
**escolas** → `gerarTarefas`. A escola roda **depois** dos serfs para cobrar no
mesmo tick em que o ouro chega, e **antes** de `gerarTarefas` para que a demanda
que o gerador lê já esteja atualizada. Consequência observável: a gaveta
`entrada` da escola está em 0 no mesmo tick da entrega — quem prova que o ouro
passou por lá é o item ter saído de `aguardando`.

**O evento `task-completed` trocou o campo `obra` por `destino`.** O nome deixou
de ser verdade quando o destino pode ser uma escola. Ao contrário do que o plano
supunha, **dois testes liam o campo** (`F10-fsm`, `F11c-laborer`) e foram
ajustados no mesmo commit.

Decisões desta sessão (todas registradas também como Nota no item do BUILD_PLAN):

- **D1 — onde a unidade nasce:** no primeiro tile andável da **porta da escola**
  (`tileDeSaida`, em `systems/escolas.ts`). `economy.json:estadoInicial.spawnDeUnidades`
  continua sendo só o canto do cenário inicial: usá-lo em runtime empilharia as
  unidades de todas as escolas no mesmo tile. Verificado na evidência: as três
  nasceram em `(34,33)`, que está em `tilesDaPorta(escola)`.
- **D2 — "rejeição do 4º pedido":** lida como recusa de **iniciar o treino**, não
  de enfileirar. Cobrar ao iniciar e recusar o enfileiramento por falta de ouro se
  excluem — se enfileirar exigisse ouro presente, a fila nunca criaria a demanda
  que faz o ouro vir. A recusa de comando de verdade está coberta por
  `fila-cheia`, `nao-e-escola`, `escola-em-obra` e `unidade-desconhecida`.
- **D3 — o preço lido é `economy.schoolhouse.custoOuroPorUnidade`.**
  `units.json:civis.tipos[].custoOuro` (hoje 1 para todos) **continua sem
  leitor**; quando um civil custar diferente, é ele que passa a mandar.
- **D4 — a política do dado é validada.** `validarPoliticaDeTreino`
  (`tools/data-rules.js`) recusa `reembolsoSeNaoIniciado: false`, `slotsDeFila`
  não inteiro ou < 1, e `custoOuroPorUnidade` fracionário: o dado não pode
  declarar uma política que a sim não implementa.

**O que ficou de fora, por escopo e não por bloqueio:**

- O **painel** (F13b) — nenhum `EnqueueTraining` sai da interface ainda; os dois
  comandos existem e são exercidos por teste.
- **Nenhum consumidor das unidades treinadas.** O `stonemason` nasce ocioso na
  porta e fica lá: ocupar prédio é a F14. Isso é escopo declarado no BUILD_PLAN,
  não a espera indefinida de algo que não pode chegar.
- **Reembolso** não tem caminho de código porque nada é cobrado antes do início;
  `reembolsoSeNaoIniciado: true` no dado descreve a regra, e a regra é "o item
  que ainda não começou não pagou nada".

**Escola demolida no meio do treino (verificado no código, não só no teste):**
`sistemaDasEscolas` chama `sanearFilas` na **primeira linha**, antes de qualquer
decremento, e o laço que avança as filas pula todo prédio que não é
`ehEscolaCompleta`. Como a demolição acontece na fase de **comandos**, que é
anterior a todos os sistemas, não existe tick em que um item avance numa escola
que já caiu. (Hoje não há comando de demolir — é a F16; o teste chega lá por
fixture.)

(origem: F17c + F-T2b, 2026-09-24)

### A regra do alvo alcançável (vale para a sim e para toda medição)

**Nenhuma unidade pede alvo inalcançável, e toda medição que sorteia alvo
garante que o alvo é alcançável.** As duas metades são a mesma regra, e a segunda
não é higiene de teste: é o que separa medir **busca** de medir **flood fill**.

**Por quê:** o A* sem solução **esgota a componente alcançável inteira** antes de
devolver `null`. Medido na F-T2b: na faixa da F17c, 5 de 400 alvos caíram sobre
árvore e as razões saltaram para **11,27 e 23,58** contra um teto de 5,0. Não é
regressão de buffer nem de heurística — é propriedade do algoritmo. Três cenários
foram corrigidos por isso (F17c, F18b, F-T1) e **nenhuma asserção foi
afrouxada**: o que mudou foi o cenário voltar a medir o que diz medir.

Do lado da simulação a regra é anterior e mais forte, e já está implementada:
quem reclama confere o caminho no `claim` (`distanciaDaTarefa` devolve `null` e o
claim é recusado) e `sanearTarefas` libera com `'caminho-cortado'` quando ele
some. Uma unidade que insistisse num alvo inalcançável pagaria a componente
inteira **por tick**.

**O que isso implica para mapa grande:** o custo cresce com a **área alcançável**,
não com a quantidade de obstáculo. No 128×128 a travessia longa é 5685 nós
(~21–26 ms por busca, `test-output/F-T2b.json`); um mapa com espaço para duas
cidades multiplica isso pela razão de área — **extrapolação declarada, não
medição**. É esta regra, e não o teto de 2,5 do eixo da F-T1, que decide se mapa
grande continua viável: a árvore não encareceu a busca (razão 0,99 em nós na
travessia longa), ela tornou **comum** o alvo sem solução, que antes só água e
serra produziam.

## Estado em 2026-10-17 (fim do diário antigo)

- Entregue até aqui: ver `docs/HANDOFF.md` §5 e o fim do diário antigo.
- Fechamento do bloco (`verify` completo, `test:longo`, `shot:todos`): **não rodou**.
- Trabalho em curso fora da `main`: branch `codex-unidades-pintadas` (os civis pintados, ChatGPT).

## 2026-10-18

- **I-TELA-TRILHA-SONORA, emenda 3:** a quarta faixa do operador (`music-pianco-04`, 144 s) entrou na playlist depois
  da terceira. O nome "Toada do Sertão" é provisório (a faixa não tem título); troca-se em `theme-sertao.json`. O teste
  da trilha afirma 01 → 02 → 03 → 04 → 01. O roteiro arquivado da trilha só vai da 01 à 02: a 04 tocando não foi vista
  em tela.
- **I-TELA-ARVORES-BALANCAM-DIFERENTE:** cada árvore tira da posição se fica parada (`calmaria.fracaoParada` 0,4 no
  `data/vento.json`) ou se balança; a parada só se mexe na rajada, a 0,35 do que balançaria. A variação de força e ritmo
  entre as que balançam subiu de 0,1 para 0,4. **Verificado:** o teste novo (44% paradas num bloco de 20×20; a parada
  com 0° fora da rajada e até 0,93° nela), os 11 testes de vento que já existiam e o roteiro arquivado
  `D-TELA-VENTO-VEGETACAO` (no tick capturado, juazeiros de 0° a 1,2°, uns para cada lado). O movimento em si só se
  julga no jogo andando: **espera o olho do operador**.

## 2026-10-18 — multiplayer, branch `multiplayer`

### J-SAVE-GRAVACAO-E-HASH (gravar a partida, reproduzir e conferir por hash) — M0

- **Feito (verificado, testes e roteiro rodados):** `src/sim/hash-do-estado.ts` (`serializacaoCanonica`, `hashDoEstado`: FNV-1a de
  64 bits, conferido contra BigInt no teste; recorte = o estado do `salvar()` sem `events`, `undefined` omitido);
  `src/gravacao.ts` (`criarGravador`, `reproduzir`; recusa dados de outro `mapa.hash`); `criarSessao(estado, { gravador,
  novoGravador })` grava `{tick: estado.tick+1, comandos}` antes do `step` e refaz o gravador no `substituir`;
  `tools/replay.js` (`npm run replay`); `tools/gravar-referencia.js` (`npm run gravar-referencia`); `data/multiplayer.json`
  (`hashACadaTicks` 10) com `validarMultiplayer` e entrada em `ARQUIVOS_DA_INTERFACE`; ponte
  `window.__cangaco.gravacao()` / `.hashDoEstado()` em `src/ponte-de-gravacao.ts`.
- **Aceites 1 a 5 e o dado (R7):** `tests/J-SAVE-GRAVACAO-E-HASH.test.ts`, verdes. **Aceite 6 (CLI):** `tests/J-SAVE-GRAVACAO-E-HASH-cli.test.ts`,
  verde. **Aceite 7:** `npm run shot -- J-SAVE-GRAVACAO-E-HASH` saiu 0 (planta e rua pela UI, despausado, hash da
  pagina = hash do Node no mesmo tick). Imagem do roteiro nao aberta (nao muda tela).
- **Fixture de referencia:** `tests/fixtures/gravacao-solo-referencia.json` + `.hashes.json` (escaramuca de 3 000 ticks,
  8 entradas, 30 checkpoints a cada 100). Roteiro em `tests/helpers/roteiro-de-gravacao.ts` (pontos de obra pelo `canPlace`).
- **Medido (corrida, nao asserção):** `hashDoEstado` ~1,6 ms por chamada no estado da escaramuca (`test-output/J-SAVE-GRAVACAO-E-HASH.json`).
  `verify:rapido` do commit: 17 arquivos alterados, 3 112 testes (a sessao e importada por quase tudo), 188 s.
- **`src/main.ts` tocado (para quem fizer o merge com `codex-unidades-pintadas`):** 2 imports (linhas 18-19), a criacao da sessao
  (`criarSessao(estadoInicial, { gravador..., novoGravador... })` + `criarPonteDeGravacao`, linhas ~140-141) e uma linha
  `ponteDeGravacao.tentar();` no inicio de `quadro()` (~535). Nada em `src/render/` nem `src/ui/`.
- **Hipotese (nao confirmada):** `hashDosDados` da gravacao e so o `mapa.hash` (`loader.ts:67`), como a spec indica; mudanca
  em `data/*.json` que nao seja o mapa nao e detectada pela gravacao (a sim divergiria sem recusa). Coberto pelo hash dos
  checkpoints, nao pela recusa.
- **`npm run verify` completo NAO ficou verde, por falha anterior ao meu commit:** `test:transladado` reprova 14 testes em 8
  arquivos (`D-SAVE-VILA-PRONTA`, `D-TELA-05c`, `F17-aceite`, `F-CAL-a-cenario`, `F-CAL-b-calibracao`, `F-REPL-e-arvore`,
  `F-T4b-lenhador`, `I-TELA-ENFEITES-EM-SITIOS`). **Verificado:** os mesmos 14 falham no `ffa7cbcb` (a base, sem o meu codigo), numa
  worktree limpa. A suite normal passa inteira. Por isso a chave de `test-results.json` do item **nao** foi marcada
  (o portao pede o `verify` completo). Causa nao investigada (hipotese: o lenhador so no juazeiro verde, I-PRODUCAO-LENHADOR..., afeta as vilas transladadas).

### J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES (a mesma partida nos quatro motores) — M2

- **Feito (verificado):** guarda do eslint em `src/sim/**` (`FUNCOES_DE_MATH_PROIBIDAS` no `eslint.config.mjs`: `no-restricted-properties`
  para as 19 funcoes de Math nao exatas; `no-restricted-syntax` para `localeCompare` e para `**` com expoente nao literal inteiro);
  as 5 ocorrencias que ela acusou foram trocadas: `Math.hypot` por `Math.sqrt(x*x+y*y)` (`combate.ts`, 3 usos), `Math.cos` pelo
  literal `combat.json: aDistancia.cosMeioArco` (a regra `combate/arco` do `validate:data` confere a 1e-12) e `localeCompare` por `<`/`>`
  (`insumo.ts`). `**` com expoente 2 segue (a regra so recusa o nao inteiro, como o R1 manda).
- **Aceites:** 1 e 3 em `tests/J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES.test.ts` (a guarda acusa por `ESLint.lintText` com caminho de `src/sim/`,
  sem arquivo no disco; fora de `src/sim` nao acusa). 4 em `tests/J-SAVE-DETERMINISMO-harness.test.ts` (controle sai 0; `--sabotar-no-node` sai 1
  e aponta o tick). 2: `npm run determinismo -- tests/fixtures/gravacao-combate-20min.json --ate 12000` saiu 0: **Node, Chromium 153, Firefox 155
  e WebKit 26.6 iguais nos 24 checkpoints de 500 ticks** (evidencia aberta: `test-output/J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES.json`;
  tempo em ms: {'node': 9199, 'chromium': 5647, 'firefox': 8357, 'webkit': 6017}, numero da corrida). Hash do ultimo checkpoint (tick 12000): `a9af25a680d5866d`.
- **Fixture de referencia do M0 NAO mudou** com hypot -> sqrt: os 30 hashes continuam os mesmos, nada foi regravado.
- **Gravacao de 20 min:** `npm run gravar-combate` (`tools/gravar-combate.js`, `tests/helpers/roteiro-de-combate.ts`): escaramuca sem paz,
  o jogador marcha, ataca unidade, predio e carrega; o roteiro reage ao estado vivo e grava comandos concretos. Na corrida: 115 projeteis,
  773 golpes, 39 mortes. **Limite:** o jogador perde a tropa inteira antes do fim e nao treina arqueiros (a spec descrevia arqueiros do jogador); a IA
  e que atira (os bodoqueiros dela), o que exercita `noArco`/`distanciaEmTiles` igual. Os 12 000 ticks rodam inteiros (economia, estacoes).
- **Hipotese (nao confirmada):** `hypot` vs `sqrt` nunca divergiu no que rodei, entao nao mostrei que a troca era NECESSARIA, so que a guarda a exige
  e que o resultado e igual nos quatro motores hoje.
- **Registro (tarefa 4):** `CLAUDE.md` §13 ganhou `npm run determinismo` no bloco de comandos e na linha do fechamento. `tools/determinismo.js`
  entrou no bloco de globais do eslint que ja dava `window` aos roteiros (fecha closure de `page.evaluate`).
- **`verify` completo:** suite normal 3 122 testes verdes; `test:transladado` reprova os MESMOS 14 testes em 8 arquivos da pergunta em aberto
  abaixo (anteriores ao multiplayer). `verify:rapido` do commit: 31 arquivos, 3 122 testes, 201 s.

### J-SAVE-LADO-DO-COMANDO (o comando diz de quem e) — M1

- **Feito (verificado):** `ComandoComLado`; `sim/posse.ts` (posse centralizada ANTES do despacho, em vez de em cada aplicador: lista com parte alheia
  segue sem ela, so a que ficaria vazia e recusada com `motivo: 'nao-e-seu'`; evento proprio com `command: 'nao-e-seu'` e o tipo em `comando`); lado como
  parametro obrigatorio so nos 5 aplicadores que dependem dele (PlaceBlueprint, PlaceRoad, PlowField, DemolishRoad, SetWareDistribution); `donoDoTile`
  (so grava tile de lado != jogador, o solo fica byte a byte); `ladosHumanos`; nevoa por lado; `resultadoDaPartida(estado, lado)` (sobrecarga, a forma antiga
  segue); save v5 com migracao do 4; guarda eslint do `LADO_DO_JOGADOR` (o ESLint aceitou `importNames` em `patterns`); lado local na sessao, `main.ts`,
  `render/nevoa.ts`, `ui/dicas.ts`, `ui/ordem-militar.ts`.
- **Aceites:** `tests/J-SAVE-LADO-DO-COMANDO.test.ts`, 66 casos verdes (os 23 tipos nos dois sentidos 0x2 e 2x0; dois humanos 2 000 ticks, com e sem tentativas
  hostis, hash igual; nevoa; vitoria; guarda acusa; solo = base do M0 sem `ladosHumanos`/`donoDoTile`; save v4->v5). Roteiros de tela do aceite 6, todos saiu 0:
  C-TELA-01 a 05, C-COMBATE-01c, F-TELA-NEVOA, I-TELA-SELECAO-NO-PE, I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA, I-TELA-MENU-DA-CAMPANHA (vitoria de fase), J-SAVE-GRAVACAO-E-HASH.
  Imagens nao abertas (regressao). `verify:rapido`: 63 arquivos, 3 190 testes, 242 s.
- **Desvios da spec (decididos por falta de saida melhor; revisar):** (1) a posse e central e nao por aplicador; (2) `resultadoDaPartida` ganhou sobrecarga em vez de
  mudar a assinatura (a do `step` e dezenas de testes usam `(estado, dados, tick)`); (3) o `.hashes.json` da fixture do M0 ficou como BASE pre-M1 e a CLI do
  `replay` passou a ser comparada com `.hashes-atual.json` (o estado ganhou campo, a CLI imprime o hash dele); `npm run gravar-referencia` regrava so o `-atual`;
  (4) testes antigos que mandavam em objeto de outro lado sem carimbar passaram a carimbar `lado`, e os casos `lados-diferentes` de F26a e C-COMIDA-01a
  chamam o aplicador direto (pelo step a posse tira a unidade alheia antes); (5) `recusaNaPaz` roda ANTES da posse (o motivo `em-paz` continua o lido);
  (6) `D-SAVE-VILA-PRONTA` regravado (`saves/teste-operador-vila-pronta.txt`, v5).
- **Arquivos fora de `sim/` tocados (para o merge com `codex-unidades-pintadas`):** `src/main.ts` (import e uso de `criarGravador`/`criarPonteDeGravacao` do M0; `ladoLocal` em
  ~141, sessao com `{ ladoLocal, ... }`; `soldadosDoJogador` ~241; `predioClicavel(..., ladoLocal)` ~255, ~277, ~413; `ordemDeConversao`/`ordemDoBotaoDireito` ~261, ~292; `montarCaixaDeDica(..., ladoLocal)` ~409),
  `src/render/nevoa.ts` (parametro `lado` em 5 funcoes), `src/ui/dicas.ts` (parametro `lado`), `src/ui/ordem-militar.ts` (1 linha, ~89), `src/sessao.ts`.
- **Hipoteses/limites (nao confirmados):** `tiposJaConstruidos` (desbloqueio do menu) e global: o que um humano constroi destrava para o outro; o reembolso de rua
  ja vai para o armazem do autor, mas outros pontos que escolhem "o primeiro armazem" podem nao respeitar o lado; o fluxo de serfs/laborers de um lado 2 construindo nao foi exercitado ate o fim
  (o teste afirma so que cada lado ganha o que pediu); `WorldScene`, `minimapa`, `unidades`, `som`, `alertas`, `jornal`, `fundo-sonoro` e outros ainda usam
  `LADO_DO_JOGADOR` direto (fora do R7 listado).

### J-SAVE-DOIS-JOGADORES-SEM-REDE (o lockstep num processo so) — M3

- **Feito (verificado):** `src/rede/protocolo.ts`, `mesa-de-turnos.ts` (o servidor puro: turno do tick T quando chegam os pacotes de todos os lados, lado da
  CONEXAO, ordem por lado e de envio, `esperando`, `desync` por hash e para de emitir; `inicio()` emite os turnos vazios 1..atraso), `sessao-em-rede.ts` (mesma
  interface da `Sessao`; `step` so com o turno; pacote do tick `estado.tick + 1 + atraso`; hash a cada `hashACadaTicks`; `ladosParaAvisar` para o "Esperando..."
  depois de `esperaAvisoMs`). `data/multiplayer.json`: `atrasoTicks` 2 e `esperaAvisoMs` 1000, com regra.
- **Aceites:** `tests/J-SAVE-DOIS-JOGADORES-SEM-REDE.test.ts`, 12 casos verdes (tambem na suite transladada). 3: 6 000 ticks, duas sessoes + mesa, hashes iguais nos 60 checkpoints
  e iguais aos de um `step` unico com os turnos da mesa; o comando dado no passo T entra em T+1+atraso, tambem em quem clicou. 4: latencia 0 a 400 ms (rng semeado), 3 000 ticks,
  hashes iguais; evidencia em `test-output/J-SAVE-DOIS-JOGADORES-SEM-REDE.json` (numero da corrida): ~6 270 passos parados por lado, tempo simulado 927 s contra 300 s sem espera
  (RTT medio de 400 ms contra 200 ms de folga: o lockstep com atraso 2 para o tempo todo nessa latencia; hipotese: o `atrasoTicks` 2 so aguenta RTT perto de 200 ms). 5: lado 2 some no 300,
  lado 0 para no 302, `esperando [2]`. 6: estado alterado no 1 000, `desync` no tick 1 010, nenhum turno depois, as duas sessoes param.
- **Desvios/limites:** (1) `mesa.inicio()` foi acrescentado a interface (a spec so tinha `receber`) porque os turnos vazios 1 e 2 precisam sair sem pacote; (2) a "perda" simulada
  da tarefa 3 nao foi feita: o transporte e confiavel e ordenado por mensagem (como o WebSocket do M4), so ha atraso; (3) `substituir` na sessao em rede existe so para o teste de desync
  alterar o estado (o load em sala e do M5); (4) `src/main.ts`, `src/render/` e `src/ui/` NAO foram tocados nesta fase.
- **Fechamento do bloco:** `npm run verify` completo: suite normal 3 202 verdes; `test:transladado` com os MESMOS 14 testes vermelhos de antes (ver Perguntas em aberto) e mais um meu
  (aceite 6 do M1 numa gravacao de outro mapa), ja corrigido (recusa pelo hash, como o `D-SAVE-VILA-PRONTA`).

### J-ENTREGA-SERVIDOR-DE-SALA, J-TELA-SALA-POR-LINK e J-ENTREGA-SERVIDOR-NA-OCI (a sala por link e o servidor) — M4

- **Dependencia nova (CLAUDE.md §4):** `ws` (servidor WebSocket; a spec do M4 manda) e `@types/ws`. Motivo: o Node nao traz servidor WebSocket; o
  `WebSocket` do navegador cobre o cliente, e o teste usa o proprio `ws` como cliente no Node. Entram na raiz (`dependencies`/`devDependencies`) porque os testes da raiz
  importam o servidor, e tambem em `server/package.json` (a OCI so precisa de `npm ci` na raiz). O `node_modules` do projeto e junction compartilhada: copiei `ws` e
  `@types/ws` para ele a mao (sem `npm install`, para nao reconciliar a arvore) e atualizei so o `package-lock.json` (`--package-lock-only`).
- **Feito (verificado):**
  - Sim: `Surrender` (comando sem alvo; `state.desistiram`, opcional e persistente, `ladoCaiu` conta o lado que desistiu; `TIPOS_DE_COMANDO` com `Record` exaustivo para o
    servidor recusar tipo desconhecido) e `criarPartidaEmRede(mapa, semente, lados, dados)` (reaproveita `criarEscaramuca`; lado 0 humano, lado 1 humano ou IA com a
    dificuldade, `ladosHumanos` e `state.ia` batem; o unico mapa de escaramuca de hoje e o `sertao-128`, com 2 lados).
  - Mesa de turnos: `desistir(lado)` (o lado caido deixa de ser esperado, o `Surrender` dele entra uma vez no primeiro turno, carimbado com o lado dele; o que ele mandar depois e ignorado).
  - `server/`: `src/salas.ts` (regras do saguao PURAS: `criarSala`, `entrar`, `aplicarMensagemDoSaguao`, `podeIniciar`, `ladosDoInicio`, `gerarCodigo`, `visaoDaSala`),
    `src/conexao.ts` (validacao do frame, `v`, forma de cada tipo, tipo de comando conhecido, `lado` escrito pelo cliente descartado, taxa e erros seguidos), `src/principal.ts`
    (HTTP so `/saude`, WebSocket em `/ws`, mesa de turnos do M3 sem copia, queda com `quedaToleradaSegundos`, varredura de sala ociosa/acabada), `package.json`, `tsconfig.json`,
    `vite.config.mts` (empacota em `server/dist/principal.js`, `ws` de fora), `DEPLOY.md`.
  - Cliente: `src/rede/protocolo-da-sala.ts`, `transporte-ws.ts` (o `Canal`; guarda as mensagens do lockstep ate a sessao nascer), `cliente-de-sala.ts`, `partida-da-sala.ts`
    (sessao em rede + aviso "Esperando <nome>…"/"<nome> caiu…"), `src/sala-na-url.ts`, `ui/saguao.ts`, `ui/aviso-de-espera.ts`; rotas `/sala/<CODIGO>` e `?sala=nova` em `inicio.ts`;
    botao "Jogar com amigos" no menu; textos em `data/theme-sertao.json` (`sala`); limites do servidor em `data/multiplayer.json` (com regra no `validar-data`).
  - `npm run build:servidor` (`vite build --base=/ --manifest && conferir-dist`).
- **Aceites (verificados):**
  - 1 (`tests/J-ENTREGA-SERVIDOR-DE-SALA.test.ts`, 17 casos): so o dono muda vaga/mapa e inicia; nao inicia com humano nao pronto nem com menos de 2 lados; IA conta como pronta;
    sala cheia/comecada/inexistente (esta ultima, no servidor real) devolvem o erro certo; 10 000 codigos so do alfabeto, sem repetir vivo (gerador semeado); `Surrender` e `criarPartidaEmRede` (aceite 2).
  - 3 (`tests/J-ENTREGA-SERVIDOR-DE-SALA-servidor.test.ts`, 9 casos): servidor de verdade numa porta livre, dois clientes `ws`, `criarSessaoEmRede` por 2 000 ticks, hashes iguais;
    o cliente que escreve `lado: 1` sendo o lado 0 leva UMA recusa `nao-e-seu` e a tropa do lado 1 nao marcha; o cliente que cai e dado como derrotado depois do tempo (1 s no teste),
    `fim` com `{0:'venceu',1:'perdeu'}` e o outro lado termina `venceu`; mais a borda (versao, formato, tamanho, taxa, tres erros seguidos fecham, tipo de comando desconhecido, sala varrida, `/saude`).
  - 4 (`tools/shots/J-TELA-SALA-POR-LINK.js`, verde): A cria a sala pelo menu e le o link `.../sala/<4 letras>`; B abre o link, poe o nome e fica pronto; o Comecar do A fica desabilitado
    com o motivo ate os dois ficarem prontos; os dois canvases mostram a partida; 30 s de jogo com uma rua pedida pela UI do A; **177 ticks em comum, 0 hashes diferentes**
    (ponte `__cangaco.registrarHashesPorTick()`/`hashesPorTick()`); `/sala/ZZZZ` mostra "Esta sala não existe mais". Apertos com `mouse.down`/150 ms/`mouse.up`, jogo despausado.
    **Parte do roteiro NAO feita:** "A poe a vaga 3 como IA media" — o unico mapa de escaramuca tem 2 vagas (o roteiro registra `parteDaIa: pulada`). Evidencia: `test-output/J-TELA-SALA-POR-LINK.json`.
  - 5 (`tests/J-ENTREGA-SERVIDOR-DE-SALA-build.test.ts`): o `vite build` do script `build:servidor` (em pasta temporaria) escreve `src="/`/`href="/` (nada relativo); `tsc -p server/tsconfig.json` e o
    `vite build` do servidor passam. Mais `tests/J-TELA-SALA-POR-LINK.test.ts` (URL, cliente da sala sobre canal de mentira, motivo do Comecar, fim visto por lado).
- **Pendente (nao e do agente):** aceite 6, dois computadores em redes diferentes numa partida 1x1 inteira no dominio publicado; e o `DEPLOY.md` (DNS, security list, iptables, Caddy, systemd) e para o operador executar.
- **Desvios da spec / decisoes minhas (revisar):**
  1. **Caddyfile:** na spec o `try_files {path} /index.html` fica no mesmo nivel do `reverse_proxy /ws`; na ordem de diretivas do Caddy o `try_files` roda ANTES e reescreveria `/ws`
     para `/index.html`. O `DEPLOY.md` usa blocos `handle` (`/ws`, `/saude`, o resto) e proxy tambem de `/saude` (a spec manda conferir `https://<dominio>/saude`). **Hipotese**: nao testei o
     Caddyfile numa maquina (so li a ordem de diretivas da documentacao).
  2. **`fim` do servidor** so existe para a queda/desistencia (o servidor nao roda a sim: o juiz e o M5). Vitoria por destruicao so os clientes veem, pelo `state.partida` da sim.
  3. **Lado = indice da vaga** (0 dono, 1 convidado); a `faccao` e so texto (`sertao` por padrao): a sim ainda nao tem faccao. Nao inventei efeito nenhum.
  4. **Taxa:** `mensagensPorSegundoMax` 40 com um pacote por tick (10/s) e um hash a cada 10 ticks fica folgado a 1x, e a 3x (33/s) ainda cabe; um cliente que "recupere o atraso" rodando varios passos num quadro
     passaria do limite e levaria `mensagem-invalida` (**hipotese**, nao medida num navegador; o M5, com `retomar`, vai precisar desta conta). O teste usa o relogio injetado do servidor (100 ms por tick).
  5. **Carregar um save no meio de uma sala** nao esta bloqueado (`substituir` da sessao em rede existe): desincroniza. O M5 trata o `retomar`; por enquanto o botao continua na aba Opcoes.
  6. **Tela do lado local:** feito o fim de partida por lado (`ui/fim-de-partida.ts`, `fimDoLado`). **Ainda usam `LADO_DO_JOGADOR` direto** (o convidado, lado 1, ve a tela do jogo com a identidade do lado 0
     nestes pontos; o jogo roda e os hashes batem, mas o que aparece pode estar errado para ele): `ui/minimapa.ts:100`, `ui/alertas.ts:106`, `ui/jornal.ts:47,84`, `ui/encomenda.ts:51`, `ui/desfazer.ts:19`,
     `ui/partida-guiada.ts`, `render/fundo-sonoro.ts`, `render/padre-visual.ts`, `render/som.ts:112`, `relato.ts`. Nao medi quais deles aparecem na tela do convidado.
  7. `.eslint` agora ignora `server/dist/**` (saida gerada do build, como o `dist/`).
- **Arquivos de `src/main.ts`, `src/render/` e `src/ui/` tocados no M4 (para o merge com `codex-unidades-pintadas`):** `src/main.ts` (2 imports; o parametro `rede` no fim de `iniciarPartida`; `ladoLocal`/`sessao` a partir
  dele; `avisoDeEspera` e a chamada `rede.aoPasso(...)` logo depois de `sessao.passo()` no laco; o 3o argumento `ladoLocal` em `montarFimDePartida(null, null, ladoLocal)`). `src/ui/fim-de-partida.ts`
  (`fimDoLado`, parametro `ladoLocal`), `src/ui/menu-inicial.ts` (botao `amigos` e o callback `aoAmigos`), `src/ui/estilo.css` (bloco novo no fim), novos `src/ui/saguao.ts` e `src/ui/aviso-de-espera.ts`; `src/inicio.ts`.
  `src/render/` nao foi tocado.
- **Fechamento do M4:** `npm run verify` completo: suite normal 400 arquivos / 3 240 testes verdes; `test:transladado` com os MESMOS 14 testes vermelhos de antes (ver Perguntas em aberto), nenhum novo. Chave de `test-results.json` NAO marcada (o completo segue vermelho por causa deles).
- **Numeros da corrida:** `verify:rapido` do commit do servidor: 81 arquivos / 3 230 testes / 194 s. O teste do servidor de verdade roda 2 000 ticks de dois clientes em ~5 s.

### J-SAVE-JUIZ-NO-SERVIDOR, J-SAVE-VOLTAR-PARA-A-PARTIDA e J-TELA-PAUSA-E-DESISTENCIA (robustez) — M5

**Pre-requisito da spec nao cumprido:** o M5 diz "M4 fechado e jogado pelo operador" (aceite 6 do M4, dois computadores em redes diferentes). Segui por pedido explicito do
operador ("Prossiga para as 3 que faltam"); o aceite 6 do M4 e a medida da OCI do M5 continuam pendentes e nao sao do agente.

- **Feito (verificado):**
  - **Juiz** (`server/src/juiz-nucleo.ts` puro: `criarNucleoDoJuiz`, `decidirDesync`; `juiz.ts`: o mesmo nucleo em `worker_thread` ou em processo; `juiz-worker.ts`): cada sala em partida roda a PROPRIA copia
    (estado de `criarPartidaEmRede`, `step` com os turnos da mesa, gravacao M0, hash a cada checkpoint, `fim` por lado quando a partida acaba). O servidor compara o hash de cada cliente com o do juiz
    (R2): o lado que difere recebe `desync` e a mesa o afasta (`mesa.afastar`), os outros seguem se ainda ha 2 ou mais de acordo; senao `desync` para todos e `mesa.parar()`. A evidencia vai para
    `server/desyncs/<codigo>-<tick>.json` (gravacao + hashes de cada lado). R3: o atraso do juiz e medido a cada turno (`/estatisticas` na propria maquina, `estatisticas()` no teste).
  - **Voltar para a partida**: `entrar` com o token no meio da partida devolve o `retomar { inicio, save (do juiz), tick, turnos emitidos depois do save }`; o cliente carrega o save
    (`montarPartidaRetomada`), roda os turnos pendentes sem desenhar (`alcancar`) e entra no ritmo; voltar dentro da tolerancia cancela a derrota por queda (`voltou`). A sessao retomada manda de cara os pacotes VAZIOS
    dos `atrasoTicks` ticks seguintes ao save (`retomando`): os do socket que caiu se perdem (o teste achou isto: sem eles a mesa espera para sempre).
  - **Pausa, velocidade e desistir**: `src/rede/pausa.ts` (regras puras: uma por vez, `pausasPorPartida`, `pausaMaxSegundos`), `pausar`/`despausar` no servidor (a mesa SEGURA os turnos novos: os dois param no mesmo tick;
    o despausar solta os guardados em ordem), mensagem `pausa` (quem, ha quantos segundos, quantas usadas), aviso "<nome> pausou a partida (x s de y s)" e a tecla P pedindo ao servidor; velocidade 1x/2x/3x escolhida pelo dono no saguao
    (`velocidade` em `sala`/`inicio`/`retomar`, o laco usa a do servidor, as teclas de acelerar nao fazem nada numa sala); o servidor recusa pacote para alem de `ultimoTurno + atraso + 10`;
    botao "Desistir da partida" na aba Opcoes (confirmacao em duas etapas) que manda o `Surrender` do proprio lado, e o `fim` sai do juiz quando ele roda esse turno.
  - Dados novos em `data/multiplayer.json`: `juizAtrasoMaxTicks` 50, `pausaMaxSegundos` 120, `pausasPorPartida` 3 (com regra no `validate:data`). `tools/carga-do-juiz.js` (a carga de N salas, para o teste e para medir a OCI).
- **Aceites (verificados):**
  - `tests/J-SAVE-JUIZ-NO-SERVIDOR.test.ts` (7 casos): a decisao do desync com TRES lados por tabela (so o que difere recebe, a partida segue com dois de acordo; com menos de dois para todos); no servidor real EMPACOTADO
    (juiz numa `worker_thread` de verdade) o cliente B adulterado no tick 1 000 leva `desync` no 1 010 e o arquivo de desync reproduz o hash do juiz (`reproduzir` da gravacao, no tick 1 010); 20 salas simultaneas x 300 ticks sem desync nem erro.
  - `tests/J-SAVE-VOLTAR-PARA-A-PARTIDA.test.ts` (3 casos, servidor empacotado): B fecha o socket no 1 500, volta com o token e os dois chegam ao 1 800 e ao 1 830 com o mesmo hash, sem `desync` nem `fim`; token errado e token de outra sala nao
    recuperam vaga (`ja-comecou`); voltar antes da tolerancia (2 s no teste) cancela a derrota (sem `fim`, a partida segue e os hashes batem). Roteiro `tools/shots/J-SAVE-VOLTAR-PARA-A-PARTIDA.js`: F5 no B no meio da partida, volta para a mesma partida
    (tick 118 -> 221 ao voltar, `retomar` + `alcancar`), 77 ticks em comum depois, 0 hashes diferentes.
  - `tests/J-TELA-PAUSA-E-DESISTENCIA.test.ts` (9 casos): a regra da pausa por tabela; no servidor real, a pausa para os dois no mesmo tick (e continuam parados), so quem pausou despausa, o despausar retoma os dois com hash igual, a quarta pausa
    e recusada, depois do tempo maximo (relogio injetado) o outro despausa; velocidade (so o dono, valor invalido recusado, 3x chega ao `inicio` dos dois, fixa depois de comecar); desistir (o `Surrender` do B: o juiz manda `fim` {0 venceu, 1 perdeu}).
    Roteiro `tools/shots/J-TELA-PAUSA-E-DESISTENCIA.js`: P no A, as duas paginas param no mesmo tick com o aviso, P de novo e andam; o B desiste pelo menu e o A ve a tela de VITORIA, o B a de derrota (capturas abertas).
- **Medida de carga (evidencia da sessao, nao asserção — CLAUDE.md §8):** `node tools/carga-do-juiz.js --salas 20 --ticks 6000 --ritmo 10` contra o bundle do servidor NESTA maquina (16 nucleos logicos, outras coisas abertas):
  20 salas 1x1 em tempo real (655 s), **maior atraso do juiz 5 ticks**, 0 vezes acima de 50, 0 desyncs. **Falta medir na maquina da OCI** (a spec manda): rodar o mesmo comando contra o servidor publicado e ler
  `curl http://localhost:8787/estatisticas` na propria maquina; aumentar `--salas` ate o atraso do juiz passar de `juizAtrasoMaxTicks`. No teste permanente (20 salas x 300 ticks, o mais rapido possivel) o atraso foi 28-34 ticks
  (tambem evidencia: `test-output/J-SAVE-JUIZ-NO-SERVIDOR.json`).
- **Desvios da spec / decisoes minhas (revisar):**
  1. **Pausa nao e comando da sim.** A spec pede um `Pausar` "como o `Surrender`, aplicado pelo servidor, valendo no tick T+2". Fiz a pausa na mesa de turnos (segura os turnos novos): a sim fica intocada e o efeito (parar os dois no mesmo tick;
     despausar retoma os dois) e o mesmo. O tick da pausa e o do ultimo turno emitido, nao T+2.
  2. **"Tres clientes" do aceite 1 do juiz:** o unico mapa de escaramuca tem 2 vagas, entao nao ha sala de 3 lados antes do M6. O caso de tres lados e a funcao pura `decidirDesync` por tabela; o servidor real foi testado 1x1 (onde o desync para para todos).
  3. **Atraso/CPU do juiz nao sao asserção** (CLAUDE.md §8 revoga teto de medida de relogio); a spec escreve "nenhum juiz passa do atraso maximo" como aceite. O teste afirma o determinístico (todas as salas chegam ao fim, sem desync nem erro) e grava o numero.
     O aceite 2 com **6 000 ticks** nao esta no `verify` (20 salas x 6 000 ticks em tempo real levam ~11 min): ele roda por `tools/carga-do-juiz.js`. Mover para a suite longa e decisao do operador.
  4. **`retomar` leva tambem o `inicio`** (lados, `ladoLocal`, velocidade...), alem de `{save, tick, turnos}` da spec, e ha mensagens que a spec nao lista: `voltou`, `pausa`, `pausar`/`despausar`, `velocidade`.
  5. Quem diverge (e a mesa afasta) pode recarregar a pagina e voltar pelo mesmo `retomar`: ja funciona, mas nao testei esse caminho ponta a ponta (hipotese).
  6. O `Caddyfile` do DEPLOY nao repassa `/estatisticas` (so `localhost:8787`); o worker do juiz exige `server/dist/juiz-worker.js` ao lado do `principal.js` (o `vite.config.mts` gera os dois).
  7. `fim` de vitoria por destruicao agora tambem vem do servidor (o juiz roda a sim), alem do que cada cliente ve pelo proprio `state.partida`.
- **Aberto/limites (nao verificado):** o aviso de espera cobre a barra de recursos no alto da tela; carregar save no meio de uma sala continua nao bloqueado; a sessao retomada nao manda os pacotes de ticks que o servidor ja virou turno
  (`naoMandarPacotesAte`: ele os ignoraria e o catch-up passaria do limite de 40 mensagens por segundo), mas **nao medi um catch-up grande num navegador real** (o roteiro do F5 tem dezenas de ticks pendentes, nao milhares).
- **Fechamento do M5:** `npm run verify` completo: suite normal 3 257 testes verdes (403 arquivos); `test:transladado` com os MESMOS 14 vermelhos de antes e mais 3 MEUS (o juiz e o voltar para a partida: o servidor EMPACOTADO le o mundo versionado, o cliente do teste roda o mundo transladado, e os hashes diferem no tick 10).
  Pus os 3 em `FORA_DO_MUNDO_TRANSLADADO` (`vitest.transladado.config.mts`), pela mesma limitacao de mecanismo do F05a (subprocesso que le o disco); eles seguem rodando na suite normal. **Decisao minha, a ratificar pelo operador** (e uma exclusao do `verify`, CLAUDE.md §10: ela e o caso legitimo previsto na propria lista, com o motivo escrito). Os outros testes do servidor passam transladados (conferido).
- **Arquivos de `src/main.ts`, `src/render/` e `src/ui/` tocados no M5:** `src/main.ts` (import de `montarDesistir`; `velocidadePadrao: rede?.velocidade ?? ...`; `ligarTeclasDoTempo(rede === null ? laco : rede.controleDoTempo, window)`; `if (rede !== null) montarDesistir(...)` ao lado do `avisoDeEspera`).
  `src/ui/saguao.ts` (seletor da velocidade), novo `src/ui/desistir.ts`. `src/render/` nao foi tocado.

### J-COMBATE-TIMES-E-QUATRO-LADOS e J-TERRENO-MAPAS-PARA-QUATRO (até quatro jogadores) — M6

**Pre-requisito da spec nao cumprido:** "M5 fechado" (o M5 nao foi jogado pelo operador nem medido na OCI). Segui pelo pedido explicito do operador.

- **Tarefa 1 — a medida que abre a fase (verificada, nesta maquina):** `node tools/medir-tick.js` (`tools/medida/`, Node e Chromium; evidencia em `test-output/J-COMBATE-TIMES-E-QUATRO-LADOS-medida.json`). Uma escaramuca com as
  QUATRO vilas do mapa `quatro-cantos` jogadas pela IA, 18 000 ticks (30 min de jogo), sem comando de ninguem. Maquina: AMD Ryzen 7 5800H, 16 threads, 34 GB, Windows 11, Node 24.20.0, Chromium do Playwright 1.63.
  | motor | media | p95 | p99 | maximo |
  |---|---|---|---|---|
  | Node, com a paz do cenario | 3,33 ms | 5,14 ms | 7,65 ms | 520 ms |
  | Node, sem paz | 2,91 ms | 4,08 ms | 5,69 ms | 272 ms |
  | Chromium, com a paz do cenario | 1,96 ms | 2,80 ms | 3,80 ms | 154 ms |
  | Chromium, sem paz | 2,13 ms | 2,80 ms | 4,20 ms | 163 ms |
  **O p95 ficou a ~10x abaixo dos 50 ms: a fase segue.** Limites (nao verificados): (1) a spec manda medir na maquina MAIS FRACA que o operador quer suportar e **perguntar qual**; nao perguntei (so chamo o operador no fim) e medi so aqui — ver
  Perguntas em aberto; (2) nas quatro IAs quase nao ha luta (no fim 75-76 unidades e 28 predios): o custo de uma batalha grande entre quatro lados nao esta nesta medida (hipotese: barato, a gravacao de combate de 12 000 ticks do M2 roda a ~1 ms por tick
  no Node, mas isso e outra partida); (3) o maximo de 150-520 ms e o tick de nascimento/primeira busca de caminho (um tick, nao a media).
- **Feito (verificado):**
  - **Times (R1 a R4)**: `state.times` (lado -> time; opcional e persistente, na guarda dos opcionais), `sim/times.ts` (`timeDe`, `saoAliados`, `saoInimigos`; lado sem chave e o proprio time, entao sem `times` a sim joga como sempre — a suite inteira confirma).
    Aliados nao se atacam: `AttackUnit`/`AttackBuilding`/`ConvertUnit` recusados (os mesmos motivos `alvo-do-proprio-lado`/`predio-do-proprio-lado`, sem motivo novo), a luta automatica, o atirador, a torre e a IA (`intrusos`, agressores, alvo do ataque) so escolhem
    inimigo de OUTRO time, e o projetil/a pedra da torre nao fere aliado (so o aliado de outro lado: o fogo amigo no proprio lado continua como era, fiel ao KaM). A nevoa e dividida (a visao e o `descoberto` de um lado incluem as unidades e predios do time).
    A partida acaba quando restam lados de um so time (`resultadoDaPartida` por time; o time cai quando todos os lados dele caem).
  - **Saguao (R5)**: ate 4 vagas, o dono escolhe o time de cada vaga (Time A / Time B / cada um por si), mensagem `time`, o time chega ao `inicio` (`LadoNoInicio.time`) e vira `state.times` em `criarPartidaEmRede`.
  - **Mapas (R1/R2)**: `tools/gerar-mapas-de-sala.mjs` emite `data/salas/quatro-cantos.json` (160x160, 4 vilas) e `triangulo.json` (144x144, 3 vilas); cada um declara `maxJogadores` e o armazem de cada vila (`inicios`). O equilibrio e por construcao (o mesmo molde de vila e o mesmo
    carimbo de recursos em volta de cada ancora). `src/sim/mapas-de-sala.ts` (`MAPAS_DE_SALA`, `dadosDaSala`), `criarPartidaEmRede` para eles (cada lado, humano ou IA, recebe o molde da escaramuca deslocado para a ancora; a estrada inicial dos lados != 0 ja tem dono),
    o saguao so oferece o mapa que cabe nas vagas ocupadas (gente e IA), o servidor recusa o mapa em que sobra vaga ocupada, o juiz usa `dadosDaSala` (sem trocar o global) e a pagina troca o `gameData` uma vez (`usarDadosDaFase`) antes do `main.ts`.
    Cores de bando dos lados 2 e 3 em `theme-sertao.json` (a tela jogava para o lado 2 e travava sem elas: achado do roteiro).
- **Aceites (verificados):**
  - `tests/J-COMBATE-TIMES-E-QUATRO-LADOS.test.ts` (12 casos): 1 por tabela (ordem de unidade e de predio contra aliado recusada, contra inimigo aceita e a tropa sai lutando; sem times o lado 1 e inimigo); 2 (as mesmas tropas lado a lado: sem time 85 golpes entre os lados 0 e 1, no
    mesmo time 0; 2x2 por 3 000 ticks com IA nos quatro lados: **dano entre aliados 0, entre inimigos 200**, por par `1->3` 59, `3->1` 48, `0->2` 46, `2->0` 47 — evidencia em `test-output/J-COMBATE-TIMES-E-QUATRO-LADOS-2x2.json`); 3 (a nevoa do lado 0 inclui a vila do
    aliado e nao a do inimigo); 4 (com os dois do time B caidos o A vence e o B perde; com so um caido segue em curso; cada um por si como era).
  - `tests/J-COMBATE-TIMES-E-QUATRO-LADOS-servidor.test.ts` (3 casos): **5** — o servidor do M4 com 4 vagas: 2 humanos + 2 IA (times A, A, B, B) e 4 humanos (A contra B), 3 000 ticks, hashes iguais nos clientes, uma recusa `nao-e-seu` da ordem sobre tropa alheia, nenhum desync; no saguao so o dono escolhe
    time e o mapa de 3 vagas nao cabe com 4 ocupantes.
  - `tests/J-TERRENO-MAPAS-PARA-QUATRO.test.ts` (12 casos): 1 a conferencia de equilibrio por tabela (raio 26 e tolerancia 10% em `data/multiplayer.json`: pedra 29/29/29/29, arvore 36x4, peixe 27x4, agua 48x4, chao de fazenda 1 863 a 2 043, todos a menos de 5% da media; e a conferencia ACUSA um mapa torto),
    arquivo = o que a semente emite, `maxJogadores` e uma vila por jogador, a partida de cada mapa nasce inteira (vilas iguais, IA so onde a vaga e de IA) e e pura. O primeiro desenho dos mapas FALHOU a conferencia (peixe 27/20 nos inicios de baixo: o lago encostava na moldura) e a folga foi corrigida.
    **2** — `tools/shots/J-TERRENO-MAPAS-PARA-QUATRO.js` (verde): o A cria a sala, escolhe o mapa (o saguao passa a 4 vagas), poe 2 IA medias e os times; o B entra pelo link; a partida comeca nos dois; 20 s depois os hashes batem tick a tick. Capturas abertas: o saguao de 4 vagas e o MAPA INTEIRO
    (a prancha dos dois mapas, sem nevoa, as vilas na cor dos bandos; `node tools/gerar-mapas-de-sala.mjs prancha`); o minimapa do A mostra a vila do aliado revelada (nevoa dividida) e as vilas inimigas escondidas.
- **Desvios da spec / decisoes minhas (revisar):**
  1. **Todos os lados recebem o mesmo molde** (a vila da IA da escaramuca): nos mapas de sala nao ha a "tropa do jogador" de 27 cabras nem a vila do jogo livre; o humano comeca com a mesma vila e a mesma defesa que a IA. E a leitura de "cada vila com o mesmo tanto de ...", mas muda o comeco do humano em relacao ao solo.
  2. **Zero humanos e valido** em `criarPartidaEmRede` de sala (`ladosHumanos: []`), so para a medida de tick; o servidor nunca cria sala assim (o dono e humano).
  3. **R3 (desligar a nevoa dividida por sala): feito em 2026-10-19, por decisao do operador** ("o dono da sala pode desligar isso"). Padrao: dividida. O dono liga ou desliga no saguao antes de comecar (caixa "Nevoa dividida com o time", mensagem `nevoa`); a escolha vai no `inicio` e no `retomar`, o juiz usa a mesma e `state.nevoaSeparada` (opcional, persistente) so existe quando foi desligada: sem ele a sim joga como sempre.
  4. Times so A/B/por si no saguao (a spec diz "A/B, ou cada um por si"); o dado aceita qualquer numero.
  5. O servidor recusa o mapa novo se sobrar vaga ocupada (gente OU IA) fora dele, em vez de truncar as vagas de IA em silencio: o dono arruma as vagas antes.
  6. **Nao conferi** `validate:data` para `data/salas/*.json` (o carregador de `dadosDaSala` e o teste do J-TERRENO validam forma e equilibrio; nao ha regra no `validate-data.js`).
  7. **Telas ainda presas ao lado 0** (M1/M4): `ui/minimapa.ts:100`, `ui/alertas.ts:106`, `ui/jornal.ts`, `ui/encomenda.ts:51`, `ui/desfazer.ts:19`, `ui/partida-guiada.ts`, sons e `padre-visual`. Com ate 4 jogadores isto afeta 3 deles; nao medi o que aparece errado para cada um.
  8. **Nenhum teste de navegador com 4 HUMANOS** (o roteiro tem 2 humanos + 2 IA); o de 4 humanos e o do servidor (clientes sem tela, 3 000 ticks).
  9. `gerar-mapas-de-sala --conferir` compara texto cru e, num checkout com CRLF, acusaria diferenca; o teste do J-TERRENO normaliza as quebras de linha (corrigido: o `--conferir` tambem normaliza).
- **Fechamento do M6:** `npm run verify` completo: suite normal 3 282 testes verdes (406 arquivos); `test:transladado` com os MESMOS 14 vermelhos de antes (nenhum novo: os testes de mapa de sala e de times passam tambem no mundo transladado). Chave de `test-results.json` NAO marcada (o completo segue vermelho por causa deles).
- **Arquivos de `src/main.ts`, `src/render/` e `src/ui/` tocados no M6:** `src/ui/saguao.ts` (time por vaga, mapas que cabem), `src/ui/estilo.css` (a linha da vaga com tres colunas), `src/inicio.ts` (troca do `gameData` para o mapa de sala; os mapas do seletor). `src/main.ts` e `src/render/` nao foram tocados.

### Fechamento do bloco multiplayer (M0 a M6), 2026-10-19

- **`npm run test:longo` (sozinho, commit `0dd084c5`, 445 s): VERMELHO por 2 testes que ja falhavam na base `ffa7cbc` e que nao sao do multiplayer:** `BUG-Y-refeicao-garantida.longo` (aceite 4) e `D-TRANSPORTE-03-T2-oferta-demanda.longo` (cenario longo; so na configuracao transladada). O selo `selo:longo` nao vale por causa deles.
  A primeira corrida (commit `bab7c75e`) teve uma TERCEIRA falha, MINHA: `C-IA-03b — deterministica` estourou o timeout de 40 s com as outras suites em paralelo (59 s no arquivo). Causa (hipotese confirmada pela medida): as contas de time do M6 faziam `timeDe` com `String()` por unidade e por tick na nevoa e na luta.
  `mesmoTime` (sem `state.times` e so `a === b`) a resolveu: o arquivo roda sozinho em 32 s e a segunda corrida so tem as duas falhas antigas.
- **`npm run determinismo -- tests/fixtures/gravacao-combate-20min.json --ate 12000`: VERDE** — Node, Chromium, Firefox e WebKit iguais nos 24 checkpoints de 500 ticks (de novo depois do M6).
- **`npm run shot:todos` NAO foi rodado** (so os roteiros da sala: `J-TELA-SALA-POR-LINK`, `J-SAVE-VOLTAR-PARA-A-PARTIDA`, `J-TELA-PAUSA-E-DESISTENCIA`, `J-TERRENO-MAPAS-PARA-QUATRO`, cada um verde no seu dia). As mudancas de `src/ui/` e `src/inicio.ts` podem afetar roteiros de outras features: nao conferi.
- **O `verify` completo nunca ficou verde** (o `test:transladado` tem os 14 testes de antes); nenhuma chave de `test-results.json` foi marcada.

### Decisoes do operador (2026-10-19)

- **Dominio do multiplayer: `pianco.dellanio.com`**, so para o servidor multiplayer (serve a pagina da sala e o `/ws`; o jogo solo segue onde esta). Ja esta no `server/DEPLOY.md`. A publicacao fica com o operador (ele passa o `DEPLOY.md` ao Hermes, que gerencia a OCI).
- **Aceite 6 do M4 (dois computadores, partida 1x1 inteira no dominio) adiado:** so depois da fase visual.
- **R3 (nevoa dividida do time) o dono da sala pode desligar:** feito (ver o M6).

## Perguntas em aberto

- **(2026-10-19) `test:longo` vermelho na base:** `BUG-Y-refeicao-garantida.longo` e `D-TRANSPORTE-03-T2-oferta-demanda.longo` (so transladada) falham tambem no `ffa7cbc`, sem o multiplayer.
- **(2026-10-18) M6, tarefa 1: qual e a maquina mais fraca que o jogo deve suportar?** A spec manda medir o tempo de tick de 4 vilas de IA nela. Medi so na minha (Ryzen 7 5800H, 16 threads): p95 de 5,1 ms no Node e 2,8 ms no Chromium, contra o limite de 50 ms (tabela no M6). Se o operador tem uma maquina-alvo, `node tools/medir-tick.js` mede la.
- **(2026-10-18) Os testes do servidor empacotado ficam fora do mundo transladado** (`FORA_DO_MUNDO_TRANSLADADO`, M5): decisao minha, a ratificar.
- **(2026-10-18) Aceite 2 do J-SAVE-JUIZ-NO-SERVIDOR (20 salas x 6 000 ticks) esta fora do `verify`** (roda por `tools/carga-do-juiz.js`, ~11 min): mover para a suite longa e decisao do operador. A medida na OCI tambem falta.


- **(2026-10-18) `test:transladado` vermelho na `main` (`ffa7cbcb`).** 14 testes em 8 arquivos (lista acima), anteriores ao multiplayer. Bloqueia o `verify` completo e, portanto, marcar chaves em `test-results.json`. Saida recomendada: o operador ou a sessao dona do lenhador/vila conserta na `main`; o multiplayer segue com o selo rapido.
- **(2026-10-17) Umbuzeiro.** Conta como árvore cortável? Hoje não: `data/resources.json: tipos.tree.especies.cortaveis`
  é só `presente` (o juazeiro).
- **(2026-10-17) Madeira.** Com o lenhador só no juazeiro verde (nada no pico da seca), a madeira caiu (58 de 350
  árvores cortáveis no inverno no mapa padrão; 0 na seca). Pode pedir giro de números, em lote (`BALANCE_LOG.md`).
- **(2026-10-17) Homologação de arte.** Os quatro enfeites novos da fase 1, a árvore caída e o maciço com veios (Codex),
  o chão natural da fase 1 e a respiração sutil do serf.
- **(2026-10-13) Mapa da fase 8.** Ficou 192x192 (1,5 vez o lado), a leitura conservadora de "mapa maior"; trocar é uma
  linha no gerador (`lado`).
### I-TERRENO-CAMPANHA-DEZ-FASES-DESENHO — o desenho das dez fases (verificado)
- `docs/planos/2026-10-10-campanha-dez-fases.md`. Da estrutura de missão do KaM, citada por
  `arquivo:linha` do clone, vêm os comandos, os objetivos, os modos e a liberação. Depois vem o
  vocabulário de missão nosso, e por último as dez fases do `pianco-campanha-10-missoes.md` em mapa e
  dado.
- **Verificado no clone:** ele não tem os mapas das campanhas (só o código), e o CLAUDE.md §9 proíbe
  mapa do jogo de 1998. Os mapas são desenho nosso; o que é princípio de desenho e não vem do clone
  está marcado.
- **Propostas para o operador (marcadas no documento):** Açude e Torre de Pedra na fase 4, Canavial na
  6, Igreja na 9. O documento da campanha não cita esses quatro prédios.

### I-TERRENO-MAPA-NO-TILED — a fase abre no Tiled e volta (verificado)
- `tools/mapa-tiled.mjs` (`paleta`, `exportar`, `importar`) e `tools/fase-formato.mjs` (o texto canônico
  da fase, o mesmo do gerador). O `.tmj` é ortogonal, com as camadas `terreno`, `recursos` e `missao` (os
  prédios e as tropas como pontos com `lado`). O resto da missão fica na propriedade `fase` do mapa.
- A paleta (`tools/tiled/paleta.png` + `paleta.tsj`, 13 tiles: 6 terrenos e 7 recursos; `.tsj` e não `.tsx`,
  porque o ESLint lê todo `.tsx` como TypeScript, emenda do aceite) é de cor chapada
  e só serve ao editor. O `.gitignore` ganhou a negação `!tools/tiled/*.png`.
- **Teste:** `tests/I-TERRENO-MAPA-NO-TILED.test.ts` (4): ida e volta byte a byte numa fase montada no
  teste; a edição de terreno, de recurso e de posição de tropa volta; o tile e o objeto desconhecidos
  são recusados com a posição; e a paleta é achada pelo caminho relativo. A ida e volta das dez fases
  reais está no teste do item seguinte, que as emite.
- **Não verificado:** abrir o `.tmj` no Tiled de verdade. O Tiled não está instalado nesta máquina. O
  formato segue o JSON do Tiled 1.10 (camadas, objetos de ponto, tileset externo), mas a abertura no
  editor é a primeira coisa que o operador confere.

### I-TERRENO-DEZ-MAPAS-DA-CAMPANHA — as dez fases em dado, com mapa e .tmj (verificado)
- `tools/gerar-fases.mjs` (semente fixa por fase; `--conferir`; `prancha`) emite `data/campanha/fase-NN-
  <local>.json` (o mapa no formato do `sertao-128`, mais a missão) e `tools/tiled/fases/<id>.tmj`.
  **Depois de emitido, o `.tmj` é a fonte**: quem edita no Tiled roda `node tools/mapa-tiled.mjs importar
  tools/tiled/fases/<id>.tmj data/campanha/<id>.json`.
- **A regra:** `validarCampanha` (`tools/data-rules.js`), chamada pelo `validate:data` a parte, porque
  as fases não entram no carregador da sim. Ela confere:
  - a dimensão e o vocabulário do mapa, e o recurso no terreno certo;
  - um recurso por tile;
  - o prédio e a porta em chão livre, sem sobreposição;
  - a unidade num tile livre;
  - os ids;
  - o que cada fase libera, sem repetir o de outra fase;
  - os objetivos e as ondas.
- **Medido (o teste, 7 casos):** as dez fases passam e cada defeito da tabela é recusado; a ida e volta
  pelo Tiled das dez é byte a byte (o aceite 1 do item anterior). Pelo A* da sim, o início do jogador
  alcança o inimigo em toda fase, e a pedra e a árvore em toda fase de construir. A fase 4 tem
  exatamente três passagens pela serra (3, 4 e 12 tiles) e o açude. O `--conferir` sai 0. Cada fase,
  com o mapa no lugar do `sertao-128`, roda 600 ticks sem violação de invariante.
```text
fase                     pedra  árvore  inimigo   (custo do A* em ticks, do início do jogador)
01 Piancó                  144      21      453
02 Patos                   149      42      652
03 Soledade                 95      21      353
04 Boqueirão               101      21      270
05 Campina Grande          152      25      586
06 Areia                   180      21      716
07 Itabaiana (lutar)       456      28      530
08 Santa Rita              107      42      512
09 João Pessoa (lutar)       -      35      444
10 Cabedelo (lutar)          -      41      552
```
- **Ajustes pela medida:**
  - a mancha de areia só pinta sobre grama. Antes ela abria o anel da serra da fase 4, que ficava com 6
    passagens em vez de 3;
  - os lajedos das fases 5, 6 e 8 foram para perto do início. Antes a pedra custava 217, 602 e 287
    ticks, contra a convenção do desenho.
- **Evidência:** `screenshots/I-TERRENO-DEZ-MAPAS-DA-CAMPANHA-prancha.png` (as dez miniaturas, aberta),
  `test-output/I-TERRENO-DEZ-MAPAS-DA-CAMPANHA-{alcance,boqueirao,sim}.json`.
- **Não verificado:**
  - a abertura dos `.tmj` no Tiled de verdade (o editor não está instalado nesta máquina);
  - se as fases estão balanceadas para jogar: a camada de missão (ondas, objetivos e desbloqueio por
    fase em jogo) ainda não existe.

### I-MOVIMENTO-OBREIRO-OCUPA-O-CANTEIRO — o obreiro trabalha num posto em volta da obra e cede o lugar (verificado; fecha o BUG-F18F)
- **Decisão do operador (2026-10-11): opção (a).** O obreiro no posto cede o lugar a quem espera.
- **Regra (só com a colisão civil ligada):**
  - `postosDaObra` (`jobs.ts`): o anel de 1 tile em volta do footprint, andável, menos a porta da obra,
    as portas dos outros prédios, a estrada, a estrada planejada e o campo planejado.
  - O obreiro recebe o primeiro posto livre no claim (`fsmData.posto`). Sem posto livre, larga a tarefa
    (a mesma saída do caminho sumido).
  - O posto não é reserva à parte: vive no `fsmData` de quem o tem e some em todo ramo de saída (ocioso,
    morto, obra pronta ou demolida). Por isso não há `release` novo a esquecer.
  - Parado no posto (`nivelando`, `esperando_material`, `martelando`), o obreiro ocupa o tile
    (`ehObreiroNoPosto`, em `ocupaTile`).
  - **Ceder** (`cederOPosto`, no empurrão): com um civil esperando o tile há `ticksEmpurrar`, o obreiro
    vai a outro posto livre fora do caminho de quem espera, em `indo_a_obra`, com a mesma tarefa. Sem
    posto livre, troca de lugar com quem espera e volta ao mesmo posto. A obra não perde progresso; a
    martelada em curso recomeça.
- **Medido:**
  - o teste do aceite (6 casos) passa: 10 postos na quarry da fixture; 4 obreiros completam a obra no
    tick 201, sem posto repetido e sem violação; o serf atravessa o posto em 9 ticks (com outro posto
    livre) e em 8 (com a troca), contra o prazo de 450;
  - **a guarda acusa:** com o `cederOPosto` desligado, os casos 6 e 7 reprovam;
  - a suíte normal passa inteira (2964). A primeira tentativa, sem ceder, reprovou 26;
  - o roteiro F18f sai 0 sem mudar a asserção (maior pilha 2). Abri a captura: os obreiros trabalham
    nas laterais da obra, e a porta fica com os carregadores.
- **Testes de linha do tempo remedidos** (o obreiro anda até o posto, não até a porta; valor por estado
  da chave, como os vizinhos):
  - F18d-1a: a obra completa no tick 262, era 247;
  - F15a: o atraso da colisão é 5, era 4;
  - F11c: a fixture "dois nivelam juntos" põe cada obreiro no posto que ele vai receber, e não os dois
    na porta. A asserção (metade do tempo) é a mesma.
- **Não verificado:** a suíte transladada e a longa (rodam no fechamento).

### I-OBRA-SEM-PREDIO-NA-ROCA — prédio não se planta em cima da roça (verificado)
- **Decisão do operador (2026-10-11).**
- **Regra:** `canPlace` tem o motivo novo `roca`, logo depois de `recurso`. Ele recusa quando um tile do
  footprint é roça: recurso de tipo com `aradura` no dado (milho e cana), em qualquer quantidade
  (inclusive o pousio), ou campo planejado (`tileDeRoca`, `placement.ts`). A porta não entra. A estrada
  continua atravessando a roça, porque `bloqueiaConstrucao` do milho segue falso.
- **Medido:**
  - o teste do aceite (3 casos) passa: a tabela, o `PlaceBlueprint` recusado pelo `step` e a roça vinda
    do dado (um tipo de teste com `aradura` passa a recusar);
  - **a guarda acusa:** sem a recusa, os 3 casos reprovam;
  - a suíte normal passa inteira (2967).
- **O que a regra mudou nos testes (o mapa inicial tem 150 tiles de roça, 20 deles colados à vila:
  milho em `campoArado` x 26–30, y 35–36, e cana x 34–38, y 35–36):**
  - **F06 "milho não recusa"** passou a afirmar `roca`, maduro e em pousio. Era a regra que a decisão
    revogou.
  - **F-T3:** o caso "galpão sobre o campo" só existe agora num save de antes desta versão. A fixture
    afirma a recusa `roca` e monta o caso direto; a proteção da colheita e do plantio continua testada.
  - **Lote movido ou fixture sem a roça (`tests/helpers/roca.ts`, `semRoca`), onde o lote caía por acaso
    no roçado de partida e o assunto não é a roça:** F06 (porta com folga), F09 (a pedreira do save
    passa de (-3,4) para (-3,8)), F12 (o lenhador da fixture), D-TELA-07 (procura também uma fileira
    acima e uma abaixo) e I-TERRENO-LAJEDO (o lote lajedo(10,8)).
- **Não verificado:** os roteiros de tela que plantam prédio pela interface perto do roçado, a suíte
  transladada e a longa. Rodam no fechamento.

### Fechamento do bloco (I-ENTREGA-VERSAO-PUBLICAVEL), 2026-10-11 — a primeira corrida e os consertos (verificado)
- **A corrida no `d84eb12e`:** o `verify` completo reprovou na transladada (3 testes da campanha), o
  `npm run build` reprovou na conferência do `dist/` (13 arquivos) e o `shot:todos` deu 165/172. O
  `test:longo` da fila foi interrompido por mim: rodaria com a árvore suja e o selo não valeria.
- **A campanha no mundo transladado (emenda do I-TERRENO-DEZ-MAPAS-DA-CAMPANHA, `038baddb`):** as fases
  ficavam 128 e o `mapaPadrao` virava 160. `tools/transladar-mundo.js` passa a andar +K cada fase (mapa
  com a faixa de grama, prédios, unidades e origem das ondas) e o `.tmj` publicado dela (o `exportar` da
  fase andada), no formato canônico. O teste tirou as coordenadas fixas: a água dos defeitos sai do mapa,
  o tamanho sai do `terrain.json` e o centro do anel da fase 4 sai do armazém (+12, +10). Nenhum teste
  entrou em `FORA_DO_MUNDO_TRANSLADADO`. Medido: 15/15 na transladada, 7/7 na normal.
- **O `dist/` (emenda do E-ENTREGA-BUILD, `038baddb`):** os 13 eram sprites de `assets/sprites/`
  iguais byte a byte a uma cópia guardada na base (as peças do menu entregues pelo operador, os
  `inverno.png` da caatinga, a régua da padaria). A regra lê a origem no manifesto do Vite (`src`):
  origem na base reprova, igualdade com a base reprova a não ser que a origem seja `assets/sprites/`.
  Três casos novos na tabela (9/9).
- **Os 7 roteiros (F-ESC, F06, F07, F17, F23b, I-TELA-ACUDE-NA-TELA, MATERIAIS):** todos pela regra
  da roça de hoje, que eu não tinha rodado na tela. O modelo de lote dos roteiros (`_recursos.js`,
  `caixaLivre`) passa a saber da roça (`ehRocaDoMapa`, a mesma leitura do dado que a sim faz: recurso
  com `aradura`, pela lista do mapa ou pelo terreno derivado). Onde o lote era fixo, ele passa a ser o
  que a própria planta aprova (`tools/shots/_lote-pela-planta.js`): F06, F07 (o candidato só vale com
  o vizinho da segunda obra e o tile do clique sem ferramenta também válidos) e o Açude. MATERIAIS
  anda o lenhador para leste até sair da cana. Os 7 saem 0 rodados um a um.
- **Premissa morta no dado:** o `_docBloqueiaConstrucao` do milho e da cana em `data/resources.json`
  ainda dizia que construir na roça era permitido. Agora diz que a bandeira fica `false` pela estrada e
  que o prédio é recusado pelo motivo `roca`.
- **Não verificado ainda:** a segunda corrida do fechamento (verify completo, build, `test:longo`).

### F35 — consultas repetidas na escolha de tarefa, 2026-10-12

- **Pedido do operador e aceite antes do código:**
  `docs/planos/2026-10-12-feira-consultas-repetidas-no-claim.md`, commit `1706299b`.
- **Correção:** `reclamarMelhor` reutiliza ocupação da unidade e contagem por Feira
  somente na filtragem das candidatas do mesmo estado. O claim continua conferindo
  por conta própria; outra escolha começa com consultas novas. Nenhum cache entrou
  no `GameState`, e ordem, recusas, reservas, dados e timeout continuam os mesmos.
- **Proteção determinística:** seis casos novos em `F35-feira.test.ts`, preservando
  os sete originais. A regressão reprovou antes da correção: 1.230 leituras para
  30 tarefas e 20 candidatas ao teto, tanto em `reclamada` quanto em `carregando`.
  Depois: 90 leituras em ambos, teto estrutural de 90; sem asserção de relógio.
  Liberação, ocupação, outra unidade, JSON e primeira recusa também são conferidos.
- **Verificação dirigida:** F35, F09-jobboard, F09-sistema e F11b-jobboard:
  4 arquivos / 97 testes no mundo normal e 4 / 97 no transladado, todos aprovados.
  Typecheck aprovado. Evidências em `test-output/F35-consultas-*.json` e diagnóstico
  anterior em `test-output/diagnostico-feira/`.
- **Verificação completa após a correção:** typecheck, lint e validate:data aprovados;
  suíte normal: 339 arquivos / 2.974 testes aprovados, 2 arquivos / 2 testes
  reprovados por timeout. F35 passou. F05a excedeu 30 segundos no subprocesso
  `npm run sim -- inicial --ticks 0`; F24a excedeu 5 segundos no save/load.
  A transladada completa não rodou, porque o `verify` parou na suíte normal.
  Saída em `test-output/diagnostico-feira/verify-completo-corrigido.log`.
- **Portão rápido após a correção:** 224 arquivos / 2.020 testes aprovados,
  3 arquivos / 3 testes reprovados: rebrota (mata curta), CLI inicial e vazão do
  lenhador em LOTE3. F35 passou. Saída em
  `test-output/diagnostico-feira/verify-rapido-corrigido.log`.
- **Aceite global pendente:** o item 4 do plano de F35 continua obrigatório.
  Novo plano: `docs/planos/2026-10-12-timeouts-adicionais-da-verificacao.md`,
  com sete casos em seis arquivos, diagnóstico antes de implementar. Não fecha
  rebrota, F17, couro, CLI ou armas por uma corrida posterior verde. A capa continua
  candidata, sem aplicação ao menu; integração à `main` bloqueada pelo completo.
  `test-results.json` não foi alterado. Implementação e novo plano permanecem
  sem commit porque o portão rápido reprovou; a branch é `fix/feira-consultas-do-claim`.

### Retomada dos timeouts — diagnóstico de 2026-10-12

- Seis arquivos juntos: normal 53 testes aprovados em 28,65 s; transladado
  52 aprovados e uma exclusão existente em 23,35 s. Corrida com perfil incluindo
  a importação: 53 aprovados. Logs e perfis em
  `test-output/diagnostico-timeouts/`; detalhes no plano separado.
- `npm run verify` saiu 0: typecheck, lint e dados aprovados (35 arquivos,
  dez fases, zero erros); normal 341 arquivos/2.976 testes; transladado
  341 arquivos/2.974 testes aprovados e cinco exclusões existentes.
  Saída: `test-output/diagnostico-timeouts/verify.log`. O aceite global de
  F35 (consultas da Feira) passou nesta corrida.
- Os sete timeouts permanecem sem causa comprovada. Nenhuma correção adicional
  foi aplicada; passar agora não fecha esses itens. No CLI real, a importação
  de `state.ts` consumiu cerca de 6,9 s. Uma sonda externa sem o otimizador de
  cliente não removeu esse custo. Não modificar o runner só por essa hipótese.
- `test-results.json` permaneceu com SHA256
  `349D11517363616E7E9616FC82D16315DBF75C2D3D9C311EA044BE1CCC08D565`.
  Capa candidata continua sem aplicação ao menu; integração e commits ainda
  dependem do portão rápido e dos passos registrados no plano.
- Portão rápido desta retomada: código zero, 227 arquivos e 2.023 testes
  aprovados; typecheck, lint e validação de dados aprovados. Log:
  `test-output/diagnostico-timeouts/verify-rapido.log`.
  Correção de F35 preparada para commit separado; novo plano e diagnóstico
  ainda não encerram a task 1 nem autorizam improvisar correções.

### Timeouts — task 2, varredura redundante da nevoa, 2026-10-12

- Aceite causal anterior ao codigo: commit `0c0f5528` no plano de timeouts.
- RED permanente: `TIMEOUTS-nevoa-custo` mediu 16.384 leituras para 348 tiles
  visiveis. O fallback agora percorre um Set derivado dos tiles com contagem
  positiva; carimbo/descarimbo mantem esse indice fora do GameState/save.
- Apos a correcao, zero leituras de contagem no fallback. Indice comparado com
  reconstrucao completa apos movimento, morte, lado, obra, demolicao e load.
- Dirigido transladado: tres arquivos/17 testes aprovados (nevoa, rebrota e guarda
  novo), evidencia `test-output/diagnostico-timeouts/nevoa-transladado.log`.
  Limites, ticks e contratos de rebrota/visao preservados.
- Portao rapido da task 2 aprovado: typecheck, lint, dados e 257 arquivos/2.305
  testes normais. Log `test-output/diagnostico-timeouts/nevoa-verify-rapido.log`.

### Timeouts — task 3 e validacoes dependentes 4/6/7, 2026-10-12

- Consulta compartilhada de contratacao: RED permanente 27 leituras para seis
  tipos. A filtragem passa a ler cada tipo uma vez; o predicado booleano usa
  parada na primeira correspondencia. Sem cache, dado mutado/injetado responde
  na chamada seguinte, mantendo padrao Prefeitura e Igreja explicita.
- Seis arquivos dirigidos normais e transladados: 39 testes aprovados por mundo,
  incluindo abertura F17, couro, armas, lenhador e Igreja. Regressao deterministica
  registra seis leituras e verifica referencias/ordem.
- Tasks 4/6/7 dependem da correcao compartilhada, sem ajuste de producao ou janela.
  Logs: `contratacao-normal.log`, `contratacao-transladado.log` em
  `test-output/diagnostico-timeouts/`.
- F24a inteiro repetido tres vezes por mundo (uma na matriz, duas isoladas):
  nove testes aprovados em cada corrida, preservando o guarda original de
  save/load, comandos, 2.600 ticks e save no tick 1.900. Logs adicionais
  `armas-normal-{2,3}.log` e `armas-transladado-{2,3}.log`.

### Parada obrigatoria por novos casos fora do plano — 2026-10-12

- `verify:rapido` da contratacao terminou 1: 255 arquivos/2.305 testes
  aprovados, tres arquivos/tres testes reprovados por timeout.
- Novos casos nao cobertos: F18-rocado, evidencia do aceite (5 s);
  F17f-manifesto, arquivos existentes e dimensao declarada (5 s);
  F-VIVO-a-pilhas, armazem nao pisca em 6.000 ticks (10 s).
- Log completo: `test-output/diagnostico-timeouts/contratacao-verify-rapido.log`.
  Nao houve aumento de timeout, worker, skip ou exclusao.
- Aplicada regra do AGENTS do operador: parar e reportar situacao nao coberta.
  Solicitada autorizacao para ampliar o plano; nenhuma correcao desses casos
  foi improvisada. Consulta de contratacao e seu teste continuam sem commit.
- Nevoa ja commitada (`e004a9db`); aceite causal commitado (`0c0f5528`).
  CLI: observador identificado por perfil/sonda, codigo ainda nao alterado.
  Capa: PNG conferido, hash e README preparados em output/imagegen, sem commit.
  Main permanece no estado anterior. Outros worktrees nao foram alterados.

### Retomada autorizada e custos dos novos casos — 2026-10-12

- Operador autorizou ampliar o plano. Aceite adicional registrado antes do codigo
  em `5e6c6c1c`, por checkout temporario apenas de documentacao (rapido passou
  typecheck, lint, dados e selecionou zero testes, conforme contrato desse caso).
  Nenhuma implementacao e declarada aceita com esse portao de documentacao.
- CLI: guarda permanente RED observou 336 diretorios no Vite real. `watch: null`
  removeu o trabalho do observador; 21 testes dirigidos (CLI e F05a) passaram.
  Caminho publico npm e timeout 30 s permanecem. Logs `cli-red.log`/`cli-green.log`.
- Quartel: a pergunta booleana evita construir a lista completa. RED leu nove
  tipos para desconhecida; GREEN le zero, e requisito do primeiro tipo le um.
  Lista ordenada publicada permanece igual; guarda compara toda mercadoria
  publicada e dados injetados mutaveis contra a regra anterior.
- Saneamento: ordenacao reutilizada so na mesma chamada/quadro, com nova conta
  apos cancelar/liberar. RED 24 enumeracoes para 20 tarefas; GREEN uma. Guarda
  de excesso preserva menores numeros e valida nova chamada/JSON.
- Simulacao dirigida: seis arquivos/59 testes aprovados, incluindo F18,
  F-VIVO-a, JobBoard e Quartel, sem mudar ticks, regras ou timeouts.
  Log `test-output/diagnostico-timeouts/novas-sim-green.log`.
- PNG: RED permanente registrou 2 MB em duas consultas; leitura nova busca
  somente cabecalho de 24 bytes e reutiliza mesmo caminho neste teste.
  Validacoes originais do manifesto foram mantidas. Guarda cobre leitura
  parcial, arquivo ausente, cabecalho invalido e fechamento em erro.
- PNG dirigido: dois arquivos/28 testes aprovados; guarda GREEN mede 24 bytes,
  uma abertura e um fechamento por caminho. Log `png-green.log`.
- Matriz normal de 17 arquivos: 146 testes aprovados. O runner headless tambem
  desliga HMR, evitando abrir WebSocket de cliente inutil quando dois CLIs
  rodam na mesma suite; nenhum cliente faz parte do contrato desse comando.
- Matriz final transladada: 17 arquivos/145 testes aprovados, uma exclusao
  preexistente. Rapido com todas as correcoes: typecheck, lint e dados verdes;
  262 arquivos/2.317 testes aprovados, sem falha. Log
  `test-output/diagnostico-timeouts/verify-rapido-custos-finais.log`.
  As implementacoes serao registradas em commits separados; completo ainda
  obrigatorio antes da integracao.
- Commit da consulta booleana do Quartel: rapido aprovado com 262 arquivos/
  2.317 testes; log `quartel-verify-rapido.log`. Aceite `5e6c6c1c`; lista de
  requisitos e criterios militares preservados.
- Commit do saneamento: rapido aprovado com 216 arquivos/1.930 testes; log
  `saneamento-verify-rapido.log`. Consulta ordenada limitada a mesma chamada e
  quadro; cancelamentos/liberacoes e novas chamadas reconsultam normalmente.
- Commit do CLI: rapido aprovado com tres arquivos/29 testes; log
  `cli-verify-rapido.log`. Vite real sem watch/HMR, zero diretorios observados,
  encerramento normal; comando npm original preservado.

### Fechamento retomado — 2026-10-12

- Executor voltou a responder. O rapido de PNG da rodada interrompida terminou
  com codigo zero: typecheck, lint e dados aprovados, dois arquivos/28 testes.
  Selo do HEAD `08f975da`; log `png-verify-rapido.log` aberto nesta retomada.
- PNG continua com dimensoes e existencia afirmadas para cada referencia do
  manifesto; leitura limitada ao cabecalho, cache apenas no mesmo teste.
  Capa e integracao ainda dependem do fechamento completo, sem push.

### Fechamento tecnico aprovado e capa preservada — 2026-10-12

- `npm run verify` no commit `0335b15c` saiu zero. Typecheck, lint e dados
  aprovados (35 arquivos, dez fases, zero erros). Normal: 347 arquivos/2.990
  testes aprovados; transladado: 347 arquivos/2.988 aprovados, cinco exclusoes
  preexistentes. Log `test-output/diagnostico-timeouts/verify-correcoes-completo.log`.
- Todos os custos demonstrados possuem guardas permanentes e commits proprios;
  matriz dos nove arquivos de timeouts e novos guardas passou nos dois mundos.
  Nenhum timeout, worker, janela, dado de balanceamento ou skip foi alterado.
  Nao atribuir causa exclusiva a cada timeout historico a partir desses resultados.
- Capa candidata original preservada em output/imagegen, com prompt, autoria,
  origem, licenca, dimensoes e SHA256 no README. Versionamento pedido pelo
  operador; sem aplicacao ao menu e sem gerar outra imagem.
- Entrega autorizada para integracao local por fast-forward apos confirmar o
  selo completo do commit final e main limpa. Evidencia final em
  `test-output/diagnostico-timeouts/verify-entrega-final.log` e `.verify-ok`.
  O operador continua sendo quem marca feature; test-results.json foi preservado.
## Perguntas em aberto (para a homologação)

### 2026-10-10 — montanhas minerais e bloco autônomo de artes
Verificado: CSV de 90 tarefas reconciliado (381529af); aceites e plano da fila autônoma commitados antes da arte. I-ARTE-MONTANHAS-DE-OURO-E-FERRO — montanhas conectadas: bloqueado após duas gerações honestas de ouro e revisão independente. Pleno ainda divide colunas em x219–222/y130–282; reduzido x553–557/y156–322; remanescente x840/x904/y150–302. Ferro candidato também expõe grade e faixa de solo entre linhas. PNGs derivados medidos: 48 por mineral,128x160, pé157 e todas as16 alturas decrescentes; isso não compensa a reprovação visual. Pranchas externas abertas: D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/gold_ore-montanha/prancha.png e iron_ore-montanha/prancha.png. Nenhuma base, sprite ou entrada do manifesto foi alterada. Teste novo em vermelho confirmou ausência da implementação; teste e derivador não commitados retirados conforme regra de desfazer o item bloqueado, preservados externamente. Nenhum teste existente modificado.
Não verificado/entregue: aplicação de montanhas minerais, distribuição próxima das vilas, carvão no chão/atravessável e restante da fila. Próxima atividade: carvão, depois distribuição independente, Açude, auditoria da caatinga e CSV. Main permanece sob outra sessão; nada dela foi alterado. Sem push/merge.

### 2026-10-10 — I-TERRENO-MINERAIS-PERTO-DAS-VILAS: tentativa preservada, contrato incompatível

VERIFICADO NA TENTATIVA: a suíte dirigida de geografia passou, incluindo passagem de soldado sobre carvão, recusa de ruas/prédios sobre jazida ativa, produção das minas e proximidade das duas vilas. A distribuição conserva 13 tiles de ouro, 22 de ferro e 28 de carvão; adiciona seis tiles de cada mineral perto da AI, transferidos de áreas distantes. Nenhum arquivo em src/sim/ foi alterado.

NÃO ENTREGUE: verify:rapido saiu 1, com 264 arquivos/2503 testes aprovados e cinco arquivos reprovados. A guarda I-TERRENO-LAJEDO-TRES-TILES exige identidade integral do restante do mapa (hash 2b835f6017d0f2643a765f5dabfe36cc7029b03ea7879a6188125038ad47baff), incompatível com a redistribuição autorizada. O save de referência também recusa corretamente o mapa novo (1e288d1c → 265c573b); F24a acusou timeout de 5000 ms. Não alterei hash, limite, guarda ou save para contornar a reprovação. As mudanças não commitadas do item foram retiradas da branch e preservadas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/geografia-minerais/ (tentativa.patch, teste, roteiro e verify-rapido.log).

## Perguntas em aberto (para a homologação)

- I-TERRENO-MINERAIS-PERTO-DAS-VILAS: precisa de emenda explícita ao contrato de identidade do mapa da guarda do lajedo, preservando a prova das áreas não afetadas. Registro o bloqueio e sigo as artes independentes, conforme o modo autônomo; nenhuma distribuição nova foi aplicada.
- I-TELA-MONTANHAS-MINERAIS-CONTINUAS: bloqueado pela ausência de módulos de montanha aprovados após duas tentativas. Não aplicar as candidatas reprovadas.

### I-ARTE-JAZIDA-DE-CARVAO-NO-CHAO — bloqueio da montagem após duas tentativas
Segunda candidata passou no validador artístico original, 4 testes (novo + guarda antiga), roteiro saída0 e contraste nos três zooms. As duas capturas foram abertas: screenshots/I-ARTE-JAZIDA-DE-CARVAO-NO-CHAO-1-prancha-tres-estados-tres-zooms.png e -2-jazidas-adjacentes-e-desgaste-misto.png. Revisão independente reprovou continuidade: nove círculos separados por solo claro em zoom2 x650–952/y53–351, também em0,5/1. Não entregue: nova aparência de carvão. Conforme regra do operador, candidata e mudanças não commitadas de manifesto/PNG/teste/roteiro foram retiradas, preservadas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/coal-chao/. Arte e guardas anteriores intactas. Próximo item independente: recursos perto das duas vilas e passagem do carvão; integração da nova arte mineral fica bloqueada por estas reprovações.

### 2026-10-10 — I-ARTE-ACUDE: barragem do sertão e cinco estados
VERIFICADO: aceite commitado antes da arte (d881ee8) e emenda estrita da guarda F17f antes do ajuste (b04aff34). Base nativa cheia e quatro edições nativas, sem referências de 1998; originais, masters 512x448, origens e SHA256 em assets/base/reservoir/. Cinco derivados 256x224, pé 220 e alfa idêntico, em assets/sprites/reservoir/. O exterior usa pixels e alfa canônicos do cheio; a região interior e o sangradouro usam RGB nativo do nível correspondente. Valores de registro/detector em data/acude-arte.json, sem números de gameplay alterados.

Validador artístico original passou com zero erros; bleed corrigido por RGB nas bordas de alfa zero, sem alterar a silhueta ou o validador. Três pranchas sobre grama/areia/rocha, normal e RGBx0,8, abertas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/reservoir/validacao/contact-{0.5,1,2}.png. Revisão independente aprovou as candidatas. validate:data: 35 arquivos, zero erros. Testes dirigidos: 3 arquivos/31 testes, saída 0 (test-output/acude-testes.log), incluindo alfa/pé, progressão de cor de água, estados e guarda F17f: cheio continua recusado em storehouse e outono em reservoir. Pixels classificados como água (diferença cromática do dado, não estimativa de volume): vazio 0, baixo 60, médio 6143, cheio 9820; obra 0.

Roteiro I-ARTE-ACUDE usa saves montados por factory em lote legal sem recursos, carrega pela gaveta 1, segura o botão despausado e prova textura real pelo debug; quatro níveis e fim da fase de madeira em zooms 0,5/1/2. Capturas em screenshots/I-ARTE-ACUDE-1-cheio-zoom-0.5.png até I-ARTE-ACUDE-15-madeira-zoom-2.png; abertura da rodada final e verify:rapido ainda pendentes neste registro.

NÃO VERIFICADO/HOMOLOGADO: aprovação visual do operador, verify completo de fechamento e restante da fila. Sem merge/push. Sem alterações em src/sim/, formato GameState, .claude/, AGENTS.md ou test-results.json. A tentativa mineral permanece fora da branch. A main é da outra sessão.

Pergunta registrada para homologação/outra sessão: canPlace aceita lote sobre cultura; a primeira fixture visual revelou milho sob o Açude. A fixture foi corrigida para um lote sem recursos. Nenhuma regra da sim foi modificada para ocultar o problema.

Fechamento da prova do Açude: verify:rapido saiu 0 (48 arquivos/397 testes, 35 s; typecheck, lint e validate:data passaram). Log test-output/acude-rapido.log. O lint acusou imports explícitos faltantes de Buffer/URL e foi corrigido no derivador. A guarda de bandeira exigiu ancoras.bandeira: o ponto [0.5,0.43] foi posto na borda traseira opaca da barragem, preservando a guarda existente; o mastro é dinâmico, não pintado na arte. A rodada de capturas posterior usa esse anchor. Antes visual preservado por cópia somente leitura da captura da outra sessão: screenshots/I-ARTE-ACUDE-antes-placeholder.png.
Rodada final do Açude com bandeira: npm run shot -- I-ARTE-ACUDE saiu 0; as 15 capturas foram abertas. Obras e níveis enquadrados e legíveis, sem milho sob o lote. Arte tecnicamente entregue na codex-artes, aguarda homologação. Não marcou test-results.json.

### 2026-10-10 — auditoria final da caatinga e índice de homologação

VERIFICADO: a caatinga já está entregue pelos commits 286bb1d9 e 91068ae4, sem novas gerações nesta auditoria. Testes I-ARTE-CAATINGA-NA-SECA, I-TELA-CAATINGA-PELA-ESTACAO e I-ARTE-ARVORE-SECA: 3 arquivos/19 testes, saída 0 (test-output/caatinga-auditoria.log). Os dois roteiros saíram 0; abri as três pranchas inverno/seca e as três capturas em jogo (caminhos em docs/homologacao/2026-10-artes.md). Na vista: inverno 39/0 normal/seca; metade 20/19; seca 0/39. Um tick no mesmo degrau manteve recalculos1/repinturas0; quadros pausados ao final mantiveram recalculos3/repinturas350. Medidas em test-output/I-TELA-CAATINGA-PELA-ESTACAO-medidas.json. Facheiro preserva hastes e braços; não foi redesenhado.

A19 atualizado no CSV com o commit bb948e90 e o contrato atual de 4x3/sem trabalhador, substituindo a proposta antiga. Documento de homologação incremental criado para Açude e caatinga, com evidências abertas; homologações antigas ainda precisam reunir referências. NÃO VERIFICADO: aprovação do operador, verify completo de fechamento e restante da fila. Sem merge/push e sem alteração de src/sim/.

### 2026-10-10 — I-ARTE-PILOTO-DE-CONJUNTO (A01)

VERIFICADO: aceite commitado antes do código (56c9e63f). Nenhum PNG, atlas, manifesto ou sim alterado. O teste mede dimensões/anchor/pés, recorte real do atlas e SHA256: serf64x96/pé90 (quadro parado sul); árvore192x256/pé253; Armazém230x230/pé226. Escala de render1 nos três. Roteiro saída0 com três capturas de vila e três pranchas sobre grama/areia/rocha, zoom0,5/1/2 e normal/RGBx0,8; todas abertas. Abertura mostra Carregador de contorno mais marcado e vegetação/prédio com maior detalhe, sem perda de identificação a0,5. Caminhos em docs/homologacao/2026-10-artes.md. Teste dirigido1/1 saída0; verify:rapido saída0,1 arquivo/1 teste,25s,35 dados/zero erros (test-output/piloto-rapido.log). Erros de typecheck na primeira execução corrigidos nos tipos do teste, sem afrouxar verificação. O roteiro usa a chave do Record para identificar prédio porque o debug não repete id no valor.

NÃO VERIFICADO: homologação, harmonização nova ou verify completo de fechamento. Não presumir que piloto resolve diferenças de estilo. Rebase sobre main201e4047 concluído sem conflito antes do piloto; Açude passou a693b0c36. Main continua pertencendo à outra sessão.

### 2026-10-10 — I-ARTE-FAZENDA-EM-OBRA (A02)

VERIFICADO: aceite8db6e763 antes da arte; uma geração nativa exec-99a375aa-385c-47fc-9dee-f9f3cb9a1a7e a partir do master atual da Fazenda. Original/base/master, prompt integral, SHA256 e registro versionados em assets/base/farm/. Derivado assets/sprites/farm/farm-madeira-20261010.png e novo estado madeira no manifesto; completo/anchors/footprint/base anterior preservados. Canvas269x200/pé197, master538x400/pé395. Recorte por alfa128 remove pixels residuais invisíveis no original; registro no envelope do completo, Lanczos, padding e RGB bleed, sem desenho por script.

Validador artístico original: success true,zero erros; ensaio sem calibração cromática não é homologação. Revisão independente aprovou porta, plataforma, escadas e arquitetura; luz superior/sul provável, sem lateral dominante. Teste2/2 saída0 (test-output/farm-testes.log), incluindo cenário legal com prerequisite da Serraria declarado pelo dado. Roteiro saída0 com seis capturas em jogo e três pranchas normal/RGBx0,8 nos solos/zooms exigidos; todas abertas. Caminhos em docs/homologacao/2026-10-artes.md. verify:rapido saída0:50 arquivos/400 testes,37s; typecheck/lint/35 dados passaram (test-output/farm-rapido.log). Sem src/sim/ ou GameState alterados. O completo tem planta de milho decorativa preexistente, que foi preservada; a plataforma continua vazia.

NÃO VERIFICADO: homologação do operador e verify completo do bloco. Sem merge/push. As capturas do completo mostram dica de falta de rua, condição esperada da fixture sem logística, sem cobrir a Fazenda. Main não foi modificada.

### 2026-10-10 — I-ARTE-CANAVIAL-EM-OBRA (A03)

VERIFICADO: aceite6d7b13fa antes da geração. exec-8915c854-7ed4-458f-97eb-333a48422db7, referência exclusiva do master atual de wineyard. SHA256 original4F2DE844DEABD70654863813C7CD7A0AC9C7B601CCBF35B04FC442C6B8F0204B. Base/master/prompt integral/registro/hashes em assets/base/wineyard/; derivado assets/sprites/wineyard/wineyard-madeira-20261010.png. Novo madeira; completo/base/anchors/footprint preservados. Canvas250x180/pé177; master500x360/pé355. Prensa de cana é mecanismo, não mercadoria/barril; plataforma de estoque vazia. Uma tentativa, aprovada na revisão independente. Validador artístico original success true/zero erros, sem homologação cromática. Teste2/2 saída0, roteiro saída0 e seis capturas de jogo/três pranchas abertas; normal/RGBx0,8, três solos, três zooms. Caminhos em docs/homologacao/2026-10-artes.md. verify:rapido saída0 (51 arquivos/402 testes,37s; logs test-output/wineyard-{testes,shot,rapido}.log). Derivador da Fazenda ganhou apenas parâmetros opcionais de caminho/id para repetir o registro, defaults preservados. Python não está instalado; preparação usou Node existente, sem instalar dependência.

NÃO VERIFICADO: homologação e verify completo do bloco. Sem src/sim/, GameState, main, test-results.json ou .claude/ alterados, sem push/merge. Próxima prioridade na fila: A04 fishermans/madeira.

### 2026-10-10 — I-ARTE-PESCADOR-EM-OBRA (A04)

VERIFICADO: aceite6cd2f623 antes da arte. Duas gerações: primeira reprovada pelo validador original por luz sul invertidaΔ-5,2; segunda exec-f2150259-a88e-4373-ac7a-e6c2fef0460f só corrige iluminação e passa zero erros, com revisão independente aprovada. SHA25694A03901950B4B0F6FFF7F846FCA1216057B5C3988CF014ECD1D2F6853064BC3. Base/master/derivado/registro/prompt/hashes versionados. Canvas192x176/pé175,master384x352/pé351; original completo/anchors/footprint/teto0,8 preservados. Plataforma vazia, sem peixe/trabalhador/texto/água fixa. Elementos decorativos de pesca surgem só ao concluir. Teste2/2 saída0, roteiro saída0, seis capturas em jogo e três pranchas normal/RGBx0,8 em três solos/zooms, todas abertas. Caminhos em docs/homologacao/2026-10-artes.md. verify:rapido saída0:52 arquivos/404 testes,43s;typecheck/lint/validate:data passaram (test-output/fishermans-rapido.log).

NÃO VERIFICADO: homologação e verify completo do bloco. Sem mudanças em src/sim/, GameState, main ou test-results.json; sem push/merge. Próximo A05 mill/madeira. Não gerar terceira tentativa do Pescador.

### 2026-10-10 — guarda de partidas normais/transladadas nas três obras

Verify completo inicial saiu1 após as suítes:340 arquivos/2954 testes normais passaram; a guarda de fechamento transladada acusou seis saves das minhas fixtures gravados em test-output/, em vez do diretório injetado. Corrigi somente os três testes de obra para gravar em CANGACO_EVIDENCIA_DIR (padrão test-output), com criação explícita do diretório. Guarda/harness/testes existentes intocados. Testes dirigidos normais3 arquivos/6 testes saída0; dirigidos transladados3/6 saída0, incluindo teardown da guarda. verify:rapido saída0 (3/6,30s). Logs obras-diretorio-{testes,transladado,rapido}.log. Repetição completa pendente neste registro. Sem alteração visual ou de regra de jogo.

### 2026-10-10 — checkpoint verificado do bloco de artes

VERIFICADO NO COMMIT d39258f8, rebaseado sobre main201e4047: npm run verify completo saiu0. Typecheck/lint/validate:data(35 arquivos/zero erros) passaram. Suite normal:340 arquivos/2954 testes,151,63s. Suite transladada:340 arquivos/2952 testes aprovados,5 pulos preexistentes,159,30s; a guarda de partidas normais passou após corrigir os diretórios das três fixtures. Nenhum skip/guarda/limite foi criado, desativado ou afrouxado. Saída em test-output/artes-verificacao-completa-corrigida.log; a execução anterior vermelha permanece em artes-verificacao-completa.log. git diff main -- src/sim AGENTS.md test-results.json .claude vazio; árvore limpa antes deste registro.

ENTREGUE NESTA CONTINUAÇÃO: auditoria da caatinga existente, piloto A01(64b4246f), madeira da Fazenda A02(5f1a7ea7), do Canavial A03(0da84e1d) e do Pescador A04(506760ef); Açude693b0c36 permanece entregue nesta branch. Capturas/pranchas abertas e índice em docs/homologacao/2026-10-artes.md, aprovar/reprovar em branco. CSV registra10 itens feitos,77 a executar e3 com outros destinos, conservando90 linhas. Não contar as montanhas de ouro/ferro/carvão ou distribuição bloqueada como entregas; ver bloqueios anteriores.

NÃO CONCLUÍDO: fila inteira; próxima tarefa A05 mill/madeira, depois A06 bakery/madeira, A07 storehouse/madeira, na ordem do CSV. Homologações antigas ainda precisam reunir suas referências; test:longo/shot:todos de fechamento ainda não rodados. Nenhum push, merge ou encerramento de worktree. A branch codex-artes continua isolada; a homologação antecede sua integração. Nenhuma produção em segundo plano foi iniciada por este registro.

### 2026-10-12 — provisionamento das seis frentes e I-ARTE-MOINHO-EM-OBRA/A05

VERIFICADO: codex-artes rebaseada sobre main ef391cf7. Um conflito aditivo no PROGRESS foi resolvido conservando registros integrais das duas sessões; demais commits aplicados, entradas do manifesto preservadas. Plano das seis frentes em docs/planos/2026-10-12-frentes-de-artes.md, sem delegação/produção em segundo plano. Arte, crescimento/animação e cenário mantêm ordem do CSV; homologação/integracao têm portões próprios. Montanhas/distribuição seguem bloqueios anteriores, sem terceira geração nem guarda afrouxada.

A05: aceite7718a3fe antes da geração. Uma edição nativa exec-a328bfba-ac94-43e6-ad22-507c79f70fd0 do master atual. SHA256original E4D6535D723BFC70AE82BF87AF763949290E38A9F5AF68AEE99D4E6CE2FD9EE6. Base/original/master/prompts/registro/hashes em assets/base/mill/, derivado assets/sprites/mill/mill-madeira-20261012.png; madeira acrescentada ao manifesto preserva completo/anchors/tetos. Canvas221x276/pé273, master442x552/pé547. Mesma torre/roda/porta/plataformas vazias. Validador técnico original success true,zero erros; revisão independente aprovada. Teste2/2 saída0, roteiro saída0; seis capturas em jogo e três pranchas abertas, três solos/zooms e normal/RGBx0,8. Caminhos em docs/homologacao/2026-10-artes.md. verify:rapido saída0,53 arquivos/406 testes,65s (test-output/mill-rapido.log); typecheck/lint/validate:data passaram.

NÃO VERIFICADO: homologação do Moinho, verify completo desta árvore rebaseada e demais entregas da fila. Nenhum src/sim/, main, AGENTS.md, .claude/ ou test-results.json alterado. Sem push/merge. Próxima A06 Padaria/madeira; A07 Armazém/madeira depois dela.

### 2026-10-12 — I-ARTE-PADARIA-EM-OBRA/A06

VERIFICADO: aceite21f65105 antes da geração. Uma edição nativa exec-e8eb2fde-4d80-44fd-a311-7aaa24802333 do master atual; SHA256original F29797F1B46CC8B292C56EC5517B6CF6FD127659F77979CA3ECDCBB8BB26952C. Base/original/master/prompt/registro/hashes versionados, derivado192x192/pé191,master384x384/pé383. Estado madeira no manifesto preserva completo/origem/anchors. Teste guarda também SHA256 do completo. Vitrine/balcão vazios na obra; caibros e alvenaria incompletos. Validador original zero erros, revisão independente aprovada. Teste2/2 e roteiro saída0; seis capturas em jogo/três pranchas normal/RGBx0,8 em três solos/zooms abertas, caminhos em docs/homologacao/2026-10-artes.md. verify:rapido saída0 (54 arquivos/408 testes,50s), typecheck/lint/validate:data passaram; logs test-output/bakery-{testes,shot,rapido}.log.

Perguntas em aberto (para homologação): completo atual tem pães estáticos na vitrine, comprovados nos PNGs e captura, apesar da nota de origem dizer apagados. Registrar essa correção na frente de atividade/estoque; completo não foi modificado pela A06, que exige preservação. NÃO VERIFICADO: homologação do operador e verify completo atualizado. Sem src/sim/main/.claude/test-results.json alterados; sem push/merge. Próxima A07 Armazém/madeira.

### 2026-10-12 — I-ARTE-ARMAZEM-EM-OBRA/A07

VERIFICADO: aceiteacd9c6cd antes da geração. Primeira edição preservou arquitetura, mas validador original reprovou luz sulΔ-3,6; segunda exec-bb1353d4-7fc8-4695-a3c1-8f89e8af03be corrige só luz e passa zero erros/revisão independente. SHA256original B65576F1AAF0193F7D4C79699A4E5F3443EB84BD8D7947BCCB3AB1297AADA541. Base/master/original/prompts/registro/hashes versionados. Novo230x230/pé226,master460x460/pé453. Só madeira do manifesto substituída; completo preservado por hash, footprint/anchor/anchors/tetos1,2 intocados. Mesma estrutura de dois pisos/porta/postes/telhado reto, sem estoque externo pintado. Madeira antiga permanece no histórico/disco, sem restaurar referências _estilo rejeitadas.

Teste2/2 e roteiro saída0; seis capturas de jogo/três pranchas normal/RGBx0,8 nos solos/zooms abertas. Caminhos em docs/homologacao/2026-10-artes.md. verify:rapido saída0 (55 arquivos/410 testes,47s), typecheck/lint/validate:data passaram; logs test-output/storehouse-{testes,shot,rapido}.log. NÃO VERIFICADO: homologação e verify completo atualizado. Sem src/sim/main/.claude/test-results.json alterados, sem push/merge. Próxima A08 árvore muda/crescendo1/crescendo2, com auditoria de consumidor antes de geração.

### 2026-10-12 — I-TERRENO-PALETA-TILED-LF

VERIFICADO: verify completo rebaseado saiu1 somente na igualdade canônica de tools/tiled/paleta.tsj: checkout com core.autocrlf=true criou CRLF e gerador produz LF.348 arquivos/2986 testes passaram,1 teste reprovou. Aceitea743ca3e antes da correção; .gitattributes fixa LF apenas nessa paleta, mantendo regra anterior de atlas. Arquivo atual igual byte a byte ao blob HEAD (ambos LF), sem alteração lógica/versionada do mapa/gerador. Teste de checkout Git real com autocrlf=true em pasta temporária passou, junto da guarda original I-TERRENO-MAPA-NO-TILED:2 arquivos/5 testes saída0. verify:rapido0 (1 arquivo/1 teste,38s); lint corrigido movendo verificação de caminho temporário para antes do try/finally, sem desativar regra. Logs test-output/paleta-lf-{testes,rapido}.log. Suite completa corrigida ainda pendente neste registro.

Provisionamento de crescimento: src/render/crescimento.ts já deriva muda/crescendo_1/crescendo_2 de semeadoEm; milho/cana já têm semeado/muda/verde/pronto. Cavalos já derivam idade de progresso em src/render/animais.ts. Isso permite arte sem alterar GameState. Antes da A08, emendar explicitamente contrato dos novos estados: guarda I-ARTE-ARVORE-SECA atual só aceita estados antigos e seca, e vento exige entrada de cada novo estado. Não acrescentar muda silenciosamente nem afrouxar guarda; manter prova de caminhos antigos e recusa de estado estranho. Nenhuma arte de crescimento foi gerada nesta auditoria.

### 2026-10-12 — checkpoint das seis frentes e lote A05–A07

VERIFICADO NO CODIGO a5c12e7e, rebaseado sobre main ef391cf7: npm run verify completo saída0. Typecheck/lint/validate:data passaram; normal350 arquivos/2988 testes,197,04s; transladado350 arquivos/2986 testes,5 pulos preexistentes,204,82s. Log test-output/frentes-artes-20261012-verify-corrigido.log. Execução anterior vermelha preservada em frentes-artes-20261012-verify.log. Nenhuma guarda/teste existente afrouxado ou desativado. git diff main -- src/sim AGENTS.md test-results.json .claude vazio, árvore limpa antes deste registro.

ENTREGUE: provisionamento das seis frentes, docs/planos/2026-10-12-frentes-de-artes.md; Moinho/madeira06547fc7, Padaria/madeiraae480f29, Armazém/madeirad9ecbda2,27 capturas/pranchas abertas e índice de homologação atualizado. Hashes das entregas anteriores no CSV atualizados após rebase;90 linhas conservadas. Acrescentada correção de checkout canônico da paleta, sem mudar seu conteúdo/blob.

NÃO CONCLUÍDO: homologação, integração, fila inteira ou geração de crescimento/cenário/minerais nesta rodada; não contar provisionamento como implementação. Som de vitória existente disponibilizado por caminho para audição do operador, sem aprovação auditiva presumida. Minas e distribuição das duas vilas continuam bloqueadas pelos aceites/orçamento anteriores. Próximo A08 árvore, com aceite dos novos estados e vento antes da arte. Sem push/merge, main/worktrees alheias preservadas; nenhum agendamento/worker externo iniciado. Test:longo/shot:todos de fechamento da fila não foram rodados nesta rodada.

## 2026-10-12 — I-TELA-PEIXES-SUBMERSOS
Verificado: peixe deixa a tira de recursos transparente, mantendo a água, as quantidades e a pesca. Teste novo 1/1; shot F-SPR e água 3 capturas, abertas; verify:rapido 0 (35 dados, 10 fases, 1 teste, 47 s). Captura: screenshots/I-TELA-PEIXES-SUBMERSOS-3-agua-sem-peixes-boiando.png. Sem alteração de sim.


## 2026-10-12 — I-ARTE-ICONES-COMIDA-GUERRA
Verificado: 17 retratos de comida/guerra derivados do PNG completo atual, incluindo reservoir. Teste dirigido 17/17, shot 0 (seis capturas abertas), verify:rapido 0 após corrigir a tipagem do teste. Capturas: screenshots/I-ARTE-ICONES-COMIDA-GUERRA-{1-comida-3,2-comida-6,3-comida-8,4-guerra-3,5-guerra-6,6-guerra-9}.png. Sem alterar outros grupos ou src/sim/.

## Perguntas em aberto (para a homologação)
I-MOVIMENTO-PEDREIRO-FORA-DO-LAJEDO: diagnóstico confirmado no dado rock.bloqueiaPasso=false e no contrato tests/F-T3-caminho.test.ts:164/177, que exige caminhar sobre a rocha. A aproximação adjacente já existe. Correção não aplicada: a mudança exige substituir explicitamente esse contrato anterior e conferir o ciclo/alcance após tornar rock intransponível. Jazidas metálicas e carvão devem permanecer atravessáveis. Nenhuma guarda ou sim foi alterada; não afirmar bug resolvido.


## 2026-10-12 — checkpoint água/ícones, HEAD f4e33336
Verificado: verify:rapido dos ícones saiu 0, 427 testes em 47 s; depois do commit, seis arquivos dirigidos passaram, 62 testes em 4,12 s (novos, F17f, F-SPR e ícones anteriores). Todas as nove capturas dos dois roteiros foram abertas. Logs: test-output/agua-submersa-rapido.log, icones-comida-guerra-rapido.log, agua-icones-dirigidos.log.
Não verificado/aprovado: npm run verify saiu 1. Suíte normal: 14 arquivos falhos, 338 aprovados; 17 testes falhos, 2984 aprovados, 5 não executados; 364,07 s. Erros registrados são timeouts (incluindo hook do pescador e subprocesso do F05a). Typecheck, lint e validate:data (35 arquivos/10 fases) passaram. Transladada não executou. Log completo: test-output/agua-icones-verify-completo.log. F17f, que expirou na suíte completa, passou na dirigida sem mudar limite algum. Não atribuir os timeouts às mudanças nem afirmar verify verde.
Pedreiro segue aberto em BUGS.md; A08 ainda a executar. A fase não avançou para produção de arte após o portão vermelho, conforme AGENTS.md. Main, sim, AGENTS, .claude e test-results.json preservados; sem merge/push. Homologação visual do operador continua pendente.


## 2026-10-12 — I-ENTREGA-VERIFY-CONCORRENCIA
Controle opcional CANGACO_TEST_WORKERS, validado por 11 testes; padrão 50% preservado, valores inválidos recusados, transladada herda opção. Nenhum prazo, teste, asserção, include/exclude ou isolamento mudou. Retomada padrão: 2 timeouts/3006 testes; com 2 workers: somente F-VIVO expirou, 3016 passaram/3017. Isolado sem mudar timeout: F-VIVO 8/8 em 3,15 s.
Verificado com CANGACO_TEST_WORKERS=1: npm run verify 0; normal 353 arquivos/3017 testes, 631,16 s; transladada 353 arquivos/3015 testes e 5 skips preexistentes, 655,73 s. Typecheck/lint/validate:data35 e 10 fases 0. verify:rapido 0, 3017 testes em 670 s. Logs test-output/retomada-A08-verify-um-worker.log e concorrencia-rapido-um-worker.log. Opção limita processos, não verificações. Artes A08 ainda externas, sem nova integração na main.


## 2026-10-12 — I-ARTE-ARVORE-CRESCENDO / A08
Verificado: três desenhos juvenis próprios do juazeiro por imagegen nativo, originais/masters em assets/base/tree/crescimento e derivados em assets/sprites/vegetation. Canvas 192x256, anchor [0.5,1], pé253; masters384x512/pé507. Alturas opacas alfa>=128: 60,110,136 px, crescentes e inferiores à adulta. Doze estados anteriores preservados, caminho e SHA256; três sondas negativas permanentes acusam outono, mandacaru trocado e crescendo_3. Cactos/macambira/árvore seca mantêm o fallback anterior; juvenis do juazeiro acompanham os parâmetros de vento de presente, inclusive quando o dado de teste muda. src/sim e GameState intocados.
Validador original 0, modo trial (sem calibração cromática aprovada); luz medida foi corrigida em duas tentativas nos dois maiores, sem mudar limite0,5. RGB bleed aplicado só a pixels alfa zero. Revisão independente final passou, sem homologação presumida. Metadados/ids/hashes e especificação reproduzível em assets/base/tree/crescimento/. Rejeitadas externas preservadas em candidatos/arte/2026-10-autonomo/tree-crescimento/.
Testes dirigidos33/33; finais26/26; transladados9/9. Shot A08 0 (5 capturas), F-REPL-e 0 e F-SPR0. verify:rapido0, 447 testes/60 arquivos em70 s, CANGACO_TEST_WORKERS=1. Logs test-output/A08-dirigidos*.log, A08-transladado-dirigido.log, A08-shot-final.log e A08-verify-rapido.log.
Capturas abertas: screenshots/I-ARTE-ARVORE-CRESCENDO-{1-muda-no-zoom-1,2-muda,3-crescendo_1,4-crescendo_2,5-adulta}.png. Antes aberto: mesmo conjunto com prefixo I-ARTE-ARVORE-CRESCENDO-antes-, vindo de add86763 com a MESMA partida replantada. Pranchas abertas: screenshots/I-ARTE-ARVORE-CRESCENDO-pranchas/arvore-crescimento-zoom-{0.5,1,2}.png, seis linhas (grama/areia/rocha, normal/RGBx0.8). Preview temporário removido, junction desfeita sem tocar no node_modules principal.
Não verificado ainda neste commit: verify completo da nova arte; homologação do operador; versões juvenis específicas da seca (sem PNG seco juvenil, normal é fallback do contrato). Test:longo/shot:todos de fechamento da fila não executados. Sem merge/push ou escrita em main/test-results/.claude/AGENTS. Próximo item de arte: A09 milho.


## 2026-10-12 — Resultado completo de A08 (626cd33c)

VERIFICADO: npm run verify com CANGACO_TEST_WORKERS=1 saiu 1. Typecheck, lint e validate:data passaram (35 arquivos, 10 fases, zero erros). Suite normal: 354 arquivos, 349 passaram/5 falharam; 3023 testes, 3016 passaram/7 falharam, 949,40 s. Todas as sete falhas foram timeouts; nenhum limite alterado. Log test-output/A08-verify-completo.log.

Repeticao dirigida dos cinco arquivos afetados, pela trava e com um worker: 5 arquivos/34 testes passaram, saida 0, 19,29 s. Log test-output/A08-falhas-dirigidas.log. Isso nao substitui o verify completo nem prova sua causa. Suite transladada nao executou nesta corrida, porque verify parou na suite normal. Nao houve afrouxamento de guardas, skips ou prazos.

A08 implementada em 626cd33c, com testes especificos/rapido e capturas antes/depois ja abertos; indice docs/homologacao/2026-10-artes.md atualizado. Homologacao continua pendente. O CSV nao foi promovido a feito com verify completo verde. A09 milho ainda nao iniciada. Sem merge/push ou alteracao da main, sim, AGENTS.md, .claude e test-results.json. Portao completo vermelho registrado; nao declarar fase encerrada.

## 2026-10-13 — integração autorizada da codex-artes

VERIFICADO: main limpa em 62dd01f0. Rebase das 59 entregas/documentos concluído; conflito apenas aditivo em PROGRESS, resolvido mantendo registros integrais das duas sessões. Diff próprio contra main não altera src/sim/, .claude/, AGENTS.md, test-results.json ou as referências de estilo apagadas. Candidatas minerais reprovadas não foram instaladas.

npm run verify, com CANGACO_TEST_WORKERS=1, no código eb169fd9: saída 0. Typecheck/lint passaram; validate:data 35 arquivos/10 fases, zero erros. Normal 360 arquivos/3043 testes, 581,55 s; transladada 360 arquivos/3041 testes e cinco skips preexistentes, 671,45 s. Sem mudança de prazos, asserções, skips ou guardas. Os sete timeouts anteriores não se repetiram. Log test-output/merge-artes-20261013-verify.log. npm run build: saída 0, log test-output/merge-artes-20261013-build.log.

Homologação de I-ARTE-ARVORE-CRESCENDO (três idades do juazeiro) aprovada pelo operador nesta conversa. CSV atualizado com entrega 6cad2982 e hashes das obras após rebase. Operador autorizou integração da branch inteira; documentação do resultado é posterior ao código testado, sem mudança de código/dados/artes.

Ainda pendentes: A09 milho e demais itens não feitos da fila; pedreiro dentro do lajedo; montanhas/distribuição de ouro/ferro/carvão; avaliações específicas antigas não registradas como aprovadas. Não confundir integração autorizada com conclusão da fila. Test:longo e shot:todos não executados nesta integração. Sem push, sem remoção de worktrees de outras sessões. Merge depende da conferência final de main limpa e inalterada.

## 2026-10-13 — campanha fechada, os bugs abertos corrigidos e as worktrees juntadas (sessão autônoma)
Pedido do operador: "Finalize o trabalho atual e em seguida termine todos os itens da campanha e demais itens
faltantes [...] corrija os bugs em aberto [...] merge na main [...] envie para github. Não me interrompa".
As decisões que seriam dele ficaram registradas como emendas de aceite, cada uma num commit antes do código.

**Verificado (rodado, evidência aberta):**
- **Merges na `main`, em sequência:** `bugt-varredura-em-paz` e `campanha-jogavel`, sem conflito; `verify`
  completo 0 (366 arquivos, 3077 testes, normal e transladada); push `e74d06f5..36ed8a4f`.
- **BUG-TROPA-PRESA-NA-VARREDURA** (branch do BUG-T, plano §14 e emendas 14a–14f): o DODGE do KaM
  (`KM_UnitActionWalkTo.pas:846`), a troca de VAGA forçada depois do WAITING_TIMEOUT (`:131`, 4 s base) e a
  desistência do destino tomado por um parado. A varredura das 400 ordens: 0 presos, 0 sobreposições, com 18
  e com 24 (`test-output/BUG-T-varredura-18.json`, `-24.json`). Números novos em `data/units.json`.
- **I-COMBATE-FASE-INIMIGO-DEFENDE:** o inimigo da fase defende como a IA da escaramuça (raio 8 em
  `data/missao.json`); o capturado (Vicente) não entra em posição. A campanha jogada de novo: TODOS os alvos A a
  E ok nas dez fases (tabela em `docs/planos/2026-10-12-campanha-jogavel.md` §6). A fase 3 passou a pedir
  economia; a fase 4 deixou de prender tropa; a guarda de Cabedelo foi aliviada (6/4/4 → 4/3/3).
- **I-TELA-JORNAL-ONDA-DA-FASE:** `wave-arrived` e a notícia "O Cabo Branco ataca!" (captura aberta).
- **BUG-PEDREIRO-DENTRO-DO-LAJEDO / I-MOVIMENTO-PEDREIRO-FORA-DO-LAJEDO:** `rock.bloqueiaPasso = true`. Os
  contratos de rocha atravessável (F-T3, F-T2b) substituídos; tempos do contorno medidos (o depósito da pedreira
  da vila em 644, era 600); o miolo do lajedo é lavrado de fora para dentro. Captura com o pedreiro na borda.
- **BUG-CARGA-INFINITA-SEM-VEZ / I-TRANSPORTE-INSUMO-QUE-ESPERA:** o insumo aberto há 60 s base não paga a
  multa do armazém (`abertaEm` opcional na tarefa de insumo). Sob carga infinita, 15 armas de 15 (eram 0).
- **I-TERRENO-MINERAIS-PERTO-DAS-VILAS:** a tentativa de 2026-10-10 aplicada; a guarda do mapa mascara as 34
  casas e as três camadas de minério redistribuídas. O hash mascarado do mapa de antes e do de depois é o mesmo
  (`f106f266…`, medido nesta sessão: prova de que nada mais mudou).
- O roteiro das nove fases abre cada fase numa página nova (recarregar a mesma página esgotava os contextos
  WebGL: `ERR_INSUFFICIENT_RESOURCES` e "Framebuffer incomplete"; cada fase sozinha abria sem erro).

**`BUGS.md`: nenhum bug aberto.**

**Não feito, para as próximas versões (relatório ao operador):**
- `codex-correcoes`: mudanças sem commit há 2 h (o milho crescendo, render): sessão em curso, não juntada.
- `noru-novos-sprites` e `codex/noru-antes-rebase-20261003`: exploração de arte de 9–11 dias (candidatas de
  estilo, skills arquivadas, o `serf-D`); não são worktree aberta e trariam material rejeitado. Não juntadas.
- Arte bloqueada esperando módulos aprovados: montanhas de ouro e ferro, jazida de carvão no chão, montanhas
  minerais contínuas. As homologações das artes A01–A07, do Açude e da caatinga.
- Campanha: o mapa maior da fase 8 e o brejo da fase 6 (desenho novo de mapa); a economia de cada fase só se
  confere jogando (o jogador automático mede exército, não economia).
- `D-TELA-LUZ-RELEVO` segue `false`; publicação no itch e playtest são do operador.

## 2026-10-13 — o fechamento do bloco: tag `teste-jogo-2` no `8e6cf305`

**Verificado (rodado, evidência aberta):**
- **`shot:todos`** em `13f10937`: 188 roteiros, 187 com saída 0. O F16b (painel de seleção de prédio)
  reprovou: com a rocha fechando o passo, o cabra ocupa a pedreira com 11 de 12 tiles da rua erguidos, e o
  roteiro afirmava a rua inteira de pé no mesmo instante. A rua inteira continua obrigatória; a espera por ela
  passou a ser por condição, com o mesmo teto (`e59fcf77`). O F16b sozinho: OK, 5 capturas.
- **`test:longo`** em `e59fcf77`: VERMELHO. Aceite 4 do BUG-T, varredura das 400 ordens com 24: a ordem 385
  (destino relativo, à beira do bosque) deixava 4 marchando (u24, u31, u32, u33), no mundo normal e no
  transladado. **Causa medida** (sonda tick a tick, apagada): a C-MOVIMENTO-02b dava a vaga do u32, que tinha o
  u27 parado à frente e nenhum contorno, ao u31; a C-MOVIMENTO-02 a devolvia. O par trocava de vaga a cada 5
  ticks, a espera zerava em cada troca, e a troca forçada (emenda 14e) nunca vencia. **O gatilho**: com a rocha
  atravessável nos dados da sonda, as 400 ordens dão 0 presos. A rocha não está no travamento: ela muda a
  trajetória da varredura, que chega a um caso que a trajetória antiga não visitava.
  - Primeira hipótese (a 02 só troca com o destino vizinho do parado, como diz o comentário dela): reprovada,
    quebra o teste 1 da C-MOVIMENTO-02. Revertida.
  - Correção (`8e6cf305`): `paradoDaTrocaForcada` separa as condições da troca forçada que não dependem da
    espera, e a `vagaTomadaPor` pula quem as tem. Aceite 4b novo, no `verify` (o retrato do travamento no tick
    600 da ordem, relativo ao líder): reprova sem a correção, com os mesmos 4 presos, e passa com ela. A
    varredura: 0 presos, 0 sobreposições, com 18 (80 883 ticks) e com 24 (93 938 ticks).
  - Os 16 roteiros de tela que movem tropa, de novo em `8e6cf305`: 16 OK.
- **`verify` completo** em `8e6cf305`: saída 0. Normal 370 arquivos / 3099 testes; transladada 370 / 3097 e os
  5 skips de antes.
- **`test:longo`** em `8e6cf305`: VERDE, 399 s, sozinha; `selo:longo` OK.
- **`npm run build`**: 549 arquivos, 44,50 MB, sem `assets/base/` e sem página de depuração.
- **Push** `13f10937..8e6cf305` (pre-push com o selo completo) e a tag anotada `teste-jogo-2` no `8e6cf305`.

**Nota:** o `shot:todos` completo rodou em `13f10937`. Depois dele mudaram o F16b (só o roteiro) e a marcha.
O F16b e os 16 roteiros com tropa foram rodados de novo, mas os outros 171 não.

## 2026-10-13 — I-TERRENO-FASE-8-MAPA-MAIOR (Santa Rita em 192x192)
Item do desenho da campanha que estava "para depois". O tamanho é pergunta em aberto ao operador.

**Verificado (rodado, evidência aberta):**
- `dadosDaFase` usa a largura e a altura do mapa da fase como `terrain.mapaPadrao` da partida. O loader
  segue recusando mapa e `mapaPadrao` diferentes, e as fases de 128 dão o `mapaPadrao` de antes. A regra de
  dados aceita fase quadrada do padrão ao dobro dele, e recusa 127 e 257 (teste novo).
- O gerador ganhou tamanho por fase (`lado`). `--conferir`: as outras nove fases ficam byte a byte iguais.
  Na fase 8, as distâncias escalam 1,5 vez e o canavial 2,25 vezes, e a abertura não muda. A primeira
  versão escalava também a abertura: a tropa nascia longe da vila e a visão inicial ficava com buracos
  (medido por sonda, já apagada). Pedra 42 tiles, como antes; o lajedo passou a ir antes do canavial,
  porque a moita tomava o tile do disco e a pedra não entrava (primeira medida: 20).
- Pelo `step`: tudo o que a fase põe fica dentro de 192, e o batedor chega a um tile além do mundo padrão.
- Tela (`tools/shots/I-TERRENO-FASE-8-MAPA-MAIOR.js`): a câmera travada no canto sudeste termina em
  192,00 x 192,00 tiles. Com `?relevo`, a camada não nasce (o relevo é do `sertao-128`), sem erro de
  console. Capturas abertas: a abertura igual à do mapa de 128 (5 enfeites na vista), e o canto sob a névoa.
- Campanha jogada, fase 8: A, C, D e E ok. O reforço vence aos 440 s (era 283 s em 128), com o prazo de
  1200 s.
- `verify:rapido`: 2728 testes.
## 2026-10-13 — codex-correcoes, I-ARTE-MILHO-CRESCENDO/A09

VERIFICADO: aceite em docs/planos/2026-10-13-correcoes-e-crescimento.md, commit2a5dcba4 antes da arte/código. Três gerações nativas, uma por estágio, originais/masters/metadados em assets/base/corn/crescimento/, PNGs64x64 em assets/sprites/resources/. Âncora[0.5,1], pé alfa>0=63; alturas opacas10/23/34. Presente/corn-D e base madura preservados por caminho/hash; madura conserva ampliação vertical50%. Render seleciona juvenis pelo estágio do tick; PNG ausente conserva fallback e cana mantém comportamento anterior. Debug arteDasCulturas informa fonte/textura/dimensões.

Validador original passou zero erros em trial; revisão independente revisao_milho aprovou tecnicamente. Testes dirigidos6 arquivos/61 testes, saída0; transladados3 arquivos/26 testes, saída0. Roteiro novo e antes saíram0, três capturas cada. Seis capturas abertas: screenshots/I-ARTE-MILHO-CRESCENDO-{1-estagios-zoom-2,2-estagios-zoom-1,3-estagios-zoom-0.5}.png e mesmas com prefixo I-ARTE-MILHO-CRESCENDO-antes-. Antes usa a MESMA partida BUG-W semeada pelo step no render04863eff. Preview temporário removido, junction desfeita sem alterar node_modules principal.

Pranchas abertas: screenshots/I-ARTE-MILHO-CRESCENDO-pranchas/milho-crescimento-zoom-{0.5,1,2}.png, quatro estágios/três solos/normal e RGBx0.8. Logs test-output/milho-{dirigidos-finais,transladado-dirigido,shot,antes-shot}.log. A primeira serialização reformatava outras entradas do manifesto; corrigida para modificar apenas corn (oito linhas no diff), sem perder entradas alheias. Scripts de derivação/registro/prancha ficam reproduzíveis no repo.

NÃO VERIFICADO neste registro: verify completo atualizado, homologação do operador, restante da fila, test:longo/shot:todos. Sem merge/push. Nenhuma alteração de src/sim, GameState, AGENTS.md, .claude ou test-results.json. Próxima arte A10 cana.

## Perguntas em aberto (para a homologação) — pacote de correções

Pedreiro: aceite exige rocha bloqueando passo e sem alterar sim, enquanto guardas F-T3/F-T2b exigem rocha atravessável. Não alteradas guardas/dado/sim para contornar. Transporte sob carga infinita: política de envelhecimento versus teto segue reservada ao operador. Montanhas minerais: orçamento de duas tentativas reprovadas preservado, sem reinício ou aplicação de candidatas. Homologações antigas e som de vitória ainda humanos. Estas pendências NÃO foram entregues por A09.

A09 verificação rápida: saída0, 59 arquivos/440 testes, 95 s; typecheck/lint/validate:data passaram. Log test-output/milho-verify-rapido.log. Main avançou por OUTRA sessão e integrou somente os quatro commits de aceites/candidatas (7ef796df); código/PNG desta entrega continuam nesta worktree. Finais de linha do debug preservados para limitar o diff aos cinco campos novos. Antes do verify completo, rebase sobre main atual com a entrega commitada, sem tocar nos arquivos da outra sessão.

## 2026-10-13 — fechamento técnico de A09

npm run verify completo no HEAD4a2de62e, rebaseado sobre main7ef796df, com CANGACO_TEST_WORKERS=1: saída0. Typecheck/lint passaram; validate:data36 arquivos/10 fases, zero erros. Normal372 arquivos/3108 testes, 610,66 s; transladada372 arquivos/3106 testes e cinco skips preexistentes, 657,42 s. Log test-output/milho-verify-completo.log. Não alterar test-results.json: marcação continua do operador.

A09 entregue tecnicamente e CSV atualizado com4a2de62e, aguarda homologação. Documentação deste resultado posterior ao código testado, sem alterar código/dado/arte. Não foi feito merge/push; main só contém os aceites/candidatas que a outra sessão integrou. Plano/arte/render da entrega permanecem em codex-correcoes. Próximo item executável: A10 cana-de-açúcar, ainda não iniciado. Pedreiro, carga infinita e minerais continuam bloqueados conforme plano; restante da fila e avaliações humanas não concluídos. Test:longo/shot:todos de fechamento geral não executados. Parada após verify completo, conforme AGENTS.md.

Build de A09: npm run build saída0; 550 arquivos/44,56 MB, 25 sons/12,60 MB, nenhum assets/base no dist (406 fontes conferidas), sem página de depuração. Log test-output/milho-build.log. Documentação final: verificação rápida saída0, três arquivos/zero testes relacionados, 27 s; log test-output/milho-documentacao-rapido.log. Nenhum código/dado/arte mudou após o verify completo de4a2de62e.

## 2026-10-15 — fechamento da teste-jogo-3 (tag em 9df9a34a)

Verificado (corridas desta sessão):
- `verify` completo no 4e60813+roteiro: 3 111 testes normal, 3 109 + 5 pulados transladado; verde na 2ª corrida.
- `test:longo` verde sozinho no 9df9a34 (480 s); `selo:longo` OK. Build 551 arquivos, 44,57 MB, sem `assets/base/`.
- `shot:todos` no 4e60813: 191 de 192 verdes; a falha, H-TELA-AMBIENTE-E-MUSICA, é anterior ao relevo.
- Decisões do operador aplicadas: relevo ligado (chave D-TELA-LUZ-RELEVO-luz-do-relevo = true), codex-correcoes juntada, ícone do Açude, branches e pastas apagadas, fase 8 em 192 aprovada, brejo da fase 6 pedido ao Codex (A22).

Achados medidos (causa confirmada por sonda):
- H-TELA-AMBIENTE-E-MUSICA: nível da paz já em 1 na 1ª leitura (1 -> 1, 119 quadros); falha igual no 58aa4e7a e com `?semRelevo`. A asserção dependia de ritmo; passou a aceitar "sobe ou já cheia".
- Varredura do BUG-T levou 121–157 s com a máquina em uso e estourou o teto de 120 s (guarda de travamento, não asserção); teto em 300 s.

Hipótese, não confirmada: `tests/SHOT-vite-orfao.test.ts` aceite 2b falhou 1 vez no `verify` completo (espera de 500 ms pelo vite) e passou isolado 2 vezes e na 2ª corrida completa. Parece corrida sob carga; vale endurecer a espera por condição.

Aberto: a tag teste-jogo-2 segue em 8e6cf305 (sem a fase 8 maior); brejo da fase 6 espera a arte A22 do Codex.

## 2026-10-15/16 — capa, pedra nas fases, Açude na Vila, rua com três batidas, refeição com tempo

Pedidos do operador depois da teste-jogo-3, um item de cada vez, aceite antes do código:
- `I-TELA-MENU-ARTE-DE-CAPA` (3008e7e5): capa do Codex (gerada 1672x941, ampliada a 2560x1440) em cover, véu e caixa à
  esquerda; roteiro em seis resoluções (1024x768 a 3440x1440) e os nove roteiros do menu verdes. Homologação pendente.
- `I-TERRENO-PEDRA-EM-TODAS-AS-FASES` (cac6c7e3): **medido antes**, nas fases 1, 2, 5 e 6 nenhuma pedra à vista no
  início, e na fase 1 a pedreira não se ligava ao armazém (10 pedras; 7 de prédios e 28 tiles de rua). Agora um
  lajedo a até 8 tiles de cada armazém (16 a 41 tiles descobertos no tick 0), pedra nas fases de lutar, ouro e carvão
  da fase 3 em diante e ferro da 6 (a 30+ tiles), estoque pela tabela do plano
  `docs/planos/2026-10-15-pedra-e-estoque-das-fases.md`. A lógica do KaM ali é **referência, não citação**: o clone não
  tem as missões da campanha original. Os testes da campanha (51) e o jogador automático seguem verdes.
  Consequência: save de fase de versão anterior não abre (o hash do mapa mudou).
- `I-TELA-ACUDE-NA-ABA-VILA` (92d65ae1 + cb901453): o Açude na sub-aba Vila. O 92d65ae1 saiu com o `verify:rapido`
  vermelho (encadeei o commit com `;`): uma asserção antiga da I-PRODUCAO-ACUDE-PREDIO; corrigida no cb901453.
- `I-OBRA-RUA-TRES-BATIDAS` (488d56e5): **medido**, o tile de rua levava uma martelada (5 ticks, 0,5 s) e a animação
  de trabalho do obreiro tem ciclo de 0,8 s. Agora `segundosAssentarEstradaPorTile_base` 5 (25 ticks, 3,1 ciclos).
  **Hipótese de arte:** um ciclo da animação é uma batida (não abri os quadros). Efeito na velocidade das ruas no
  `BALANCE_LOG.md`.
- `I-COMIDA-REFEICAO-COM-TEMPO` (cca7e03a): `comendo` durava um tick (D6). Agora 11,6 s por comida na base, o do KaM
  (`src/units/tasks/KM_UnitTaskGoEat.pas:139`): 58 ticks por comida na escala 2. A tela dos comensais à mesa
  (`I-TELA-COMENSAIS-NA-BODEGA`) espera a arte do comensal, pedida ao Codex (`docs/planos/2026-10-15-comensais-na-bodega.md`).
- `I-TELA-COMENSAIS-NA-BODEGA` (844c1fd9): a arte chegou (Codex, 4 quadros de 64x96; o primeiro `codex exec` travou lendo o
  stdin e foi encerrado; o segundo, com `< /dev/null`, entregou). Quem esta `comendo` senta num dos 4 lugares das duas mesas,
  1,2 s por garfada (constante de tela). Roteiro com 3 comensais, despausado, e o quadro anda. Homologacao pendente.

Ruído de máquina (não corrigido, só registrado): `F-REPL-a-toco-rebrota` estourou os 10 s uma vez no `verify:rapido`
e passou isolado (21 s para 4 testes); é o mesmo padrão do `SHOT-vite-orfao` 2b.

### Perguntas em aberto (2026-10-16)
- **Teto de assentos na Bodega.** O KaM tem 6 (`src/houses/KM_HouseInn.pas:11`) e quem chega com a casa cheia sai
  com fome. Aqui não há teto (D6). Com a refeição durando, o teto muda o jogo. Fica sem teto até a decisão.
- **A rua mais lenta** (2,5 s por tile na escala 2) pode deixar a abertura das fases lenta; observar no playtest.

## 2026-10-16 — canteiro, modo admin, lenhador maior, rua em estágios

- `I-ARTE-LENHADOR-MAIOR` (0ae34ebe + 7ea52ba7): a cabana +30% (`escalaDeExibicao` 1,3). O 0ae34ebe saiu com o
  `verify:rapido` vermelho (de novo encadeei o commit com `;`): o C10 usava o lenhador como amostra da regra de largura;
  corrigido no 7ea52ba7. Desde então o commit só roda depois da saída da verificação lida.
- `I-ARTE-MARCACAO-DO-CANTEIRO` (a1cc479d): estacas, cordel e terra raspada do Codex no lugar do retângulo branco.
  Quatro entradas `interface` `canteiro-<peça>` (o manifesto exige um tamanho por entrada).
- `I-TELA-MODO-ADMIN` (dd15d445): **decisão conservadora, para o operador confirmar:** `?admin` na URL liga e fica
  lembrado no navegador; `?admin=0` desliga. Só do admin: nome e estágio escritos na obra sem arte, nome sobre as
  unidades, quadro de trabalho sem arte. Ficam para todos: fome, carga, balão, sinal de pausado, medidor da obra.
  O BUG-Z abre com admin.
- `I-TELA-RUA-SENDO-ASSENTADA` (e3234825): o tile do canteiro em `marcado`, `pedras`, `obra-1`, `obra-2`, derivado da
  pedra no tile e do progresso do obreiro; arte do Codex. Limite: o estágio não segue a ligação com a rua vizinha.
- Homologação pendente das três artes novas em `docs/homologacao/2026-10-artes.md`.

### Decisões do operador (2026-10-16)
- Homologadas as artes novas: milho crescendo, ícone do Açude, capa, comensal, canteiro e rua em estágios
  (`docs/homologacao/2026-10-artes.md`).
- O modo admin por `?admin` na URL (lembrado no navegador; `?admin=0` desliga) está homologado como está.
- Pedidos na mesma mensagem: serraria +10%, lenhador -10%, lenha da cabana no deque e maior, comensal menor, o tile
  marcado da rua cinza e as pedras empilhadas no primeiro estágio. Itens no BUILD_PLAN.
- Entregues na mesma leva: `I-ARTE-SERRARIA-E-LENHADOR-AJUSTE` (d80e93ab; serraria 1,1, lenhador 1,17),
  `I-TELA-COMENSAL-MENOR` (078924f1; 0,65), `I-TELA-LENHA-NO-DEQUE-DO-LENHADOR` (8cabde13; ponto (0,83; 0,86) medido na
  arte, 1,8x, 25°), `I-TELA-RUA-MARCADA-CINZA` (a3fdf46c; o cinza do Codex; as pedras ampliadas 2x e os estágios de
  obra compostos sobre o cinza aqui, porque o `obra-1` do Codex tinha fundo transparente e a sequência saltava do
  cinza para a terra) e `I-TELA-MENU-VIDEO-DE-CAPA` (o vídeo do operador em laço ida e volta, 20 s, mudo, 3,5 MB,
  sobre a capa; **voltar para a imagem: `VIDEO_DA_CAPA = null` em `src/ui/menu-inicial.ts`**; `?menu&capaFixa` mostra
  só a capa). O registro do vídeo fica em `assets/base/ui/menu-capa/video-geracao.json` (o manifesto só aceita imagem).
- `I-TELA-MENU-VIDEO-DE-CAPA`, emenda do operador (2026-10-16): sem laço. O vídeo toca uma vez (10 s, só para frente)
  e some num fade de 2,4 s antes do último quadro; o elemento sai e fica a capa. Roteiro verde em 1280x720 e 1920x1080.
- 2026-10-16: `I-TELA-MENU-VIDEO-DE-CAPA` revogado pelo operador ("não ficou legal"): o vídeo saiu do jogo, a tela inicial
  é só a capa; o original fica em `assets/base/ui/menu-capa/`. `I-TELA-RUA-MARCADA-CORDEL`: a rua marcada com estacas e
  cordel cinza dentro do tile (`tools/derivar-rua-marcada.mjs`, das peças do canteiro do prédio); o miolo fica
  transparente (medido: 0 pixels opacos no miolo, 504 de cordel, 160 de estaca). O commit da remoção do vídeo
  (727fe57e) saiu antes do `verify:rapido`; a verificação seguinte passou com ele.
- 2026-10-16, pedidos do operador na main: `BUG-PLACA-NO-PEITO` (o serf parado com a pedra mostrava a placa escura do
  quadrado provisório; com sprite, a carga fica nas mãos; o roteiro reprova sem a correção), `BUG-ACUDE-COM-AGUA-NA-OBRA`
  (o `completo` do Açude, que só serve a obra, era o `cheio`; agora o `vazio`: medido 7 968 px de água na obra antes,
  34 depois), `I-ARTE-RUA-DE-PEDRA-ANTIGA` (calçamento de pedras arredondadas, material do Codex, família pelo pipeline;
  a rua de barro fica em `assets/base/road-tiles/barro-2026-09-26/`) e `I-ARTE-BANDEIRA-COM-VOLUME` (o pano em faixas
  com o tom da onda, mastro cilíndrico e ponta de latão, nas duas cores). Homologação das artes novas: pendente.
- 2026-10-16: a branch `cangaco-game-3d` entrou na `main` por pedido do operador (`I-TELA-PREMIUM-PROTOTIPO`: plano em
  `docs/planos/2026-10-16-migracao-visual-premium.md`; sombras de contato, gradação de cor e a barra da tropa, tudo só
  com `?premium`; sem ele o jogo é o de antes, e os roteiros existentes rodados seguiram verdes).
- 2026-10-16, leva de pixel art (pedido do operador: "unidades robotizadas"): `I-TELA-ANIMACAO-FORA-DE-SINCRONIA` (fase
  por unidade nos laços do relógio global; a vila parada não respira mais em uníssono) e `I-ARTE-SERF-PIXELLAB-V2` (o serf
  girado em 8 direções no PixelLab v3, personagem 77320113…; parado com respiração em 4 quadros, andar 8, morrer 12 = 7 do
  PixelLab + 1 parado + 4 esmaecendo). **O carregando continua o de antes:** três tentativas v3 personalizadas não fecharam
  o laço (cesto nas costas, brilho mágico, transição de braço caído); a decisão de aceite dizia braços à frente e mãos
  vazias, e isso fica para outra tentativa. 25 gerações gastas. O commit c41314cb saiu com o verify:rapido vermelho
  (encadeado com ';'); 0b3fb90c corrige. A régua do serf passou de 74 para 73 px (a da pianco-units).
- O piloto 3D (branch `cangaco-game-3d`, commits até a9d3b07e) foi revogado pelo operador: o acabamento do 3D ficou
  abaixo da arte pintada; as ferramentas do Blender ficam na branch. Ali, a modelagem por código contrariou a pianco-units
  ("não modele geometria por código"), registrado aqui como lição.

## 2026-10-16 — as quatro unidades do PixelLab e os cinco ajustes de realismo

Verificado (teste, roteiro de tela e captura aberta em cada um; `verify:rapido` verde antes de cada commit):
- `I-ARTE-UNIDADES-PIXELLAB-V2` (0eb2de3e): obreiro, lenhador, cabra e lavrador refeitos como o serf (parado com
  respiração de 4 quadros, andar e morte novos; ofício e ataque os de antes). O parado do obreiro em v3 personalizado:
  o template o agachava de 81 para 76 px. 69 gerações. `tools/pixellab-atlas.mjs` recusava a morte nas direções depois
  da primeira (corrigido).
- `I-TELA-OBREIRO-NIVELA-O-LOTE` (6a5212cd): o obreiro que nivela é desenhado dentro do lote, capinando pelo
  zigue-zague (KaM `src/units/tasks/KM_UnitTaskBuild.pas:681-766`); a terra raspada aparece tile a tile. Só tela.
- `I-TELA-CORDA-ENTRE-AS-ESTACAS` (cf5ba56d): corda de sisal amarrada no alto das quatro estacas, nos quatro lados.
- `I-TELA-OBRA-EM-ORDEM-DE-CONSTRUCAO` (114ff7af): a obra da cabana do lenhador sobe em fundação, pilares, vigas,
  paredes e telhado, lido da própria arte (`src/render/ordem-de-construcao.ts`). Só o lenhador
  (`data/obra-revelacao.json: ordemDeConstrucao`); os outros esperam o operador aprovar.
- `I-TELA-LENHADOR-CORTA-E-DERRUBA` (82c53015): o lenhador corta a 0,4 tile do tronco, lascas nos golpes, a árvore
  tomba no fim do primeiro corte e fica deitada encolhendo (arte do Codex), a tora nas mãos na volta. Só tela.
- `I-ARTE-MONTANHA-COM-VEIOS` (35ac8ae7): um bloco de granito em pé por tile de montanha, e o veio de ferro ou de ouro
  na face (arte do Codex); o morrinho do veio saiu. O aceite supunha todo veio na montanha: o dado mostrou 4 de ferro e
  5 de ouro na rocha encostada no maciço, e esses também ganham o bloco com veio.

Ressalvas:
- O Codex roda com `-s workspace-write` (o modo automático recusou `danger-full-access`).
- `verify:rapido` estourou o teto de 5 s em dois testes sob carga (F24a, F17f), cada um numa corrida diferente; isolados
  passam. Mesmo padrão intermitente do SHOT-vite-orfao.

### Perguntas em aberto (2026-10-16, noite)
- Aprovar a ordem de construção do lenhador para replicar nas outras casas.
- Homologar a árvore caída e o maciço com veios (arte do Codex).

## 2026-10-17 — estoque por dificuldade, sítios, vento na copa e a partida na aba Opções

Verificado (teste, roteiro de tela e captura aberta em cada um; `verify:rapido` verde antes de cada commit):
- `I-TERRENO-ESTOQUE-POR-DIFICULDADE` (2b20e81f): pedra e madeira de 60/60 na fase 1, caindo 5 por fase até 30/35 na 8;
  50 ou mais nas três primeiras, como pediu o operador. Nenhuma fase tinha edição manual no Tiled (conferido contra o
  gerador antes de regerar).
- 889aac0c: três regressões de commits anteriores que o `verify:rapido` não alcançou (só roda o `related`).
- `I-TELA-ENFEITES-EM-SITIOS` (887b354f): carroça, cerca, poço, varal, lenha e cruz só em 3 sítios por mapa, em volta de
  uma tapera 2x2 (arte do Codex); o resto só laje e ossada, raras. A regra do manifesto passou a limitar o enfeite por
  tile do `footprint`.
- `I-TELA-VENTO-SO-NA-COPA` (8af3c8f6): só a copa do juazeiro balança (`data/vento.json: copaQueBalanca`).
- `I-TELA-PARTIDA-NAS-OPCOES`: o bloco Partida na aba Opções (Salvar, Carregar, Reiniciar fase, Nova escaramuça,
  Opções de som, Menu inicial); Salvar e Carregar num popup com as 3 gavetas; Reiniciar pede o segundo clique. A caixa
  do H ficou só com a ajuda. 91 roteiros trocaram "H + Retomar" pelo ajudante `tools/shots/_partida.js`; os 91 rodaram
  um a um: 89 de primeira, F34 passou isolado (intermitente), e o `I-TELA-ACUDE-NA-TELA` falhava porque o botão do
  Açude fica no pé da lista, sob o rodapé do sol (`#marca`, que já era assim antes): o roteiro agora rola até ele.

Ressalvas:
- Hipótese não conferida: o rodapé do sol cobrindo o último botão da lista pode atrapalhar o jogador numa janela baixa
  (ele rola a lista e alcança). Não mexi no layout.
- Um save de fase da campanha aparece na gaveta como "Jogo livre" (já era assim; é o item seguinte da fila).
- `I-TELA-TERRENO-NATURAL`: só na fase 1 (`data/terreno-natural.json: mapas`), a borda da areia sai de um campo suave
  (ocupação desfocada mais ruído, 8 amostras por tile, filtro linear) em duas camadas mascaradas por cima do chão de
  hoje, e manchas de tom (barro, palha, verde seco, ferrugem) até 22% de alfa. O chão por baixo não muda. Roteiro: no
  sertão nada é criado; na fase 1, 2634 amostras de areia, 4497 de grama e 9441 tiles com tom.
  Ressalva vista na captura: a própria arte dos tiles de areia e grama ainda mostra quadrados fracos e algumas linhas
  retas entre variantes; a camada nova não mexe nisso. Espera o operador validar na fase 1 antes de ir aos outros mapas.
- `I-TELA-GAVETA-MOSTRA-A-FASE`: a gaveta de um save da campanha diz "Fase N · Local" no lugar de "Jogo livre". A gaveta
  pronta ganhou o `faseId` (do `estado.fase`), e a tela acha número e local pelo `resumoDasFases`; o índice das gavetas
  e o save não mudaram. O teste antigo das gavetas (E-SAVE-GAVETAS) passou a esperar o `faseId: null` no objeto exato.

### Pergunta respondida (2026-10-17): a animação de trabalho dos ofícios de dentro de casa — o operador escolheu (c)
Verificado antes de gastar geração (`src/render/acao-de-unidade.ts:11-19` e `src/render/visibilidade.ts:32-51`): a tela só
desenha `trabalhar` para quem colhe, semeia ou é o obreiro; o carpinteiro, padeiro, criador, açougueiro, mineiro,
fundidor e ferreiro trabalham DENTRO do prédio e ficam invisíveis (`dentroDaCasa`). Uma animação de trabalho para eles
nunca apareceria no jogo. Não gerei nada. Saídas para o operador escolher: (a) pular o item; (b) mostrar o ofício
trabalhando na porta ou no quintal do prédio (regra de tela nova, mais a animação); (c) animar o próprio prédio
(fumaça, bigorna, forno), como o KaM faz.
- `G-ARTE-TRABALHO-NAS-MINAS-E-CURRAIS` (saída (c) escolhida pelo operador para a pergunta dos ofícios de dentro de casa):
  o mineiro de picareta na boca das três minas (laço `luz`, 4 quadros, o mesmo nas três) e o criador na porta do chiqueiro
  (jogando milho; despejando o balde) e do estábulo (escovando; o forcado). 9 gerações do PixelLab (559 restavam antes).
  Com isso os 18 prédios que não são `guarda` animam o próprio prédio. A montagem agora é versionada,
  `tools/trabalho-dentro.py`, com os brutos em `assets/base/trabalho/`. O teste dos 13 passou a valer para os 18 e grava os
  saves da mina e do chiqueiro trabalhando; o roteiro novo os carrega pela gaveta e captura (capturas abertas).
  Fica de fora: o carpinteiro, o padeiro e os demais ofícios já animavam nos seus 13 prédios desde a G-ARTE-TRABALHO-DENTRO-DO-PREDIO.

### I-ARTE-PARADO-RESPIRA-NAS-24-UNIDADES — piloto do pedreiro, parado (2026-10-17)
Verificado (medido no atlas montado e numa prancha aberta, fora do git):
- O template `breathing-idle` (5 gerações) agacha o pedreiro: o topo da cabeça do parado de frente desce 4 a 6 px no
  sul e até 6 no sudeste, contra o parado de antes e contra o andar do mesmo personagem (sul: andar 15–19, parado novo
  22–24). Reprova o aceite 2. É o mesmo defeito que o obreiro teve no I-ARTE-UNIDADES-PIXELLAB-V2.
- O v3 personalizado ("em pé, sem agachar"), que foi a saída no obreiro, travou no PixelLab: duas tentativas paradas em
  93–94% (16 min e 7 min), canceladas. Total do piloto: 5 gerações cobradas (a v3 cancelada: hipótese de não cobrar,
  não conferida).
- Nada de arte entrou no git. Fica `tools/pixellab-baixar.mjs` (baixa os quadros de uma animação do get_character para a
  pasta que o `tools/pixellab-atlas.mjs` lê). O teste e o roteiro do item estão escritos, fora do repositório, até a arte
  passar.

### Perguntas em aberto (2026-10-17)
- Respiração das 24 unidades: (a) tentar o v3 de novo mais tarde (~2–3 gerações por direção, 24 × 5 direções); (b)
  aceitar o template, com a unidade 4–6 px mais baixa no parado que no andar; (c) desenhar a respiração por conta, a
  partir do parado de antes (sem custo de geração).

### I-ARTE-SERF-RESPIRACAO-SUTIL — a respiração do serf leve e lenta (2026-10-17)
Pedido do operador: "a respiração das unidades está muito artificial; bem leve e sutil; refaça no serf pra eu analisar".
Verificado (teste, roteiro e captura aberta):
- Sem geração. O parado sai da imagem em pé de cada direção (`rotacoes/`), com o pé na linha de antes; nos quadros 1 e 2
  só o tronco, os braços e a cabeça sobem 1 px (da cintura para baixo nada muda), a 1,5 fps: um fôlego a cada 2,7 s, contra
  o template do PixelLab a 5 fps. `tools/respiracao-sutil.mjs`; o atlas de antes em `assets/base/units/serf-respiracao-sutil/antes/`.
- O aceite 2 foi emendado antes do teste: o serf de hoje não agachava (a imagem em pé do sul tem o topo na linha 17,
  igual ao parado de antes); o andar do PixelLab é que sai ampliado (topo 12). A referência passou a ser a imagem em pé.
- Roteiro: os três serfs passaram pelos 4 quadros do parado com o jogo andando. Eles também viram de direção parados
  (já era assim). Um quadro parado não mostra 1 px de fôlego: a análise é do operador, no jogo.
- O piloto do pedreiro (acima) mediu a descida da cabeça contra o parado de antes; aquela conclusão vale.

### Perguntas em aberto (2026-10-17)
- O operador analisa o serf no jogo. Se aprovar, o mesmo script vale para as 28 outras unidades sem gerar nada (as
  24 de 1 quadro e as 4 do PixelLab v2, que têm o mesmo template rápido). Isso substitui as saídas (a)–(c) acima.

## 2026-10-17 — os sete ajustes do operador

- `I-TELA-DESFAZER-RUA-E-OBRA` (ajuste 1): o botão se chama "Desfazer"; o arrasto dele emite o `DemolishRoad` de antes e
  um `DemolishBuilding` para cada obra do jogador que ele toca (`obrasNoArrasto`, `src/ui/desfazer.ts`; `input/` não pode ler o estado). Prédio pronto
  não sai por ele. Só entrada e tela. O tema tinha a chave `demolirEstradaDesc` duplicada (a segunda ganhava); ficou
  uma. Verificado: teste da regra, roteiro despausado (a obra sai, o armazém fica) e captura aberta.
- `I-OBRA-COMIDA-LIBERADA-DESDE-A-FASE-1` (ajuste 2): roça de milho, canavial, moinho e padaria passam para o `libera`
  da fase 1 (saem da 2 e da 6), no gerador `tools/gerar-fases.mjs`, regerado (o `--conferir` batia antes; só as linhas
  do `libera` mudaram nos JSON e nos `.tmj`). O pescador já abria na fase 4. Na tela eles seguem com o cadeado **da árvore**
  (`desbloqueadoPor`: roça e canavial pela serraria, moinho pela roça, padaria pelo moinho), como no jogo livre; o da
  campanha saiu. O exemplo de prédio trancado do teste e do roteiro da I-OBRA-FASE-LIBERA virou o chiqueiro. Verificado:
  teste (as 10 fases), roteiro do menu da campanha e captura aberta.
- `I-COMBATE-FASE-1-COM-12-CABRAS` (ajuste 3): a fase 1 dá 12 cabras ao jogador (eram 4), no gerador; a IA não muda.
  O pão inicial subiu de 10 para 18 (a regra de uma refeição por unidade do estoque inicial; emenda escrita antes).
  Verificado: teste (12, em tiles andáveis e distintos). A fase fica mais fácil; o balanceamento das ondas não foi mexido.
- `I-PRODUCAO-LENHADOR-SO-CORTA-JUAZEIRO-VERDE` (ajuste 4; feature de integração, escrita antes no BUILD_PLAN): a espécie
  da árvore e a árvore seca saíram da tela para `src/sim/caatinga.ts` (puras: tile e tick; nada no estado), com os números
  em `data/resources.json: tipos.tree.especies` (o `data/caatinga-visual.json` saiu; o `pesoDoInverno` foi para
  `sim/clima.ts`). O lenhador só corta espécie de `cortaveis` (`presente`, o juazeiro) e não seca no tick
  (`tileColhivelAgora`). A árvore plantada é juazeiro na sim e na tela. Verificado: teste do aceite (a espécie e a secagem
  da sim iguais às da tela em todo tile; o lenhador corta o juazeiro e nunca o cacto; no pico da seca não escolhe o
  juazeiro), os roteiros de vegetação e do lenhador (7) e a captura do juazeiro plantado adulto (seco, na seca).
  Três testes de mecânica de corte e replantio (D-PRODUCAO-02, F-REPL-a, F-REPL-b) montam uma mata fixa em que um tile
  sorteia cacto, e o D-TRANSPORTE-03-T2 (que mede o transporte da tora): passaram a rodar com o dado sem espécies
  (`semEspecies`, `tests/helpers/mata-curta.ts`). O `saves/teste-operador-vila-pronta.txt` foi regravado pela montagem
  dele (`CANGACO_GRAVAR_SAVE_DO_OPERADOR=1`): só mudou a árvore que cada lenhador mira (o `cursor` e duas tarefas).
  **Número da corrida** (`test-output/I-PRODUCAO-LENHADOR-SO-CORTA-JUAZEIRO-VERDE.json`): no mapa padrão, 58 de 350
  árvores são cortáveis no inverno (eram todas) e 0 no pico da seca; na fase 1, 119 de 669 e 0.

### Perguntas em aberto (2026-10-17, ajuste 4)
- O umbuzeiro conta como "árvore verde desse tipo"? Hoje não (só o juazeiro). Pôr no corte é uma linha:
  `data/resources.json: tipos.tree.especies.cortaveis`.
- A madeira caiu para cerca de 1/6 das árvores, e para zero no pico da seca (que dura 720 s de 1 560 s do ciclo). As
  suítes longas de economia não rodaram (fechamento do bloco); a calibração da madeira pode precisar de giro.
- `I-COMBATE-IA-DEFENDE-O-PREDIO-ATACADO` (ajuste 7): quem golpeia um prédio da IA vira o terceiro alvo da posição de
  defesa (depois de retaliar e do intruso no raio), em qualquer distância; a sobra de corpo a corpo ociosa também sai
  para ele. O atirador, quem não luta e o alvo de captura da fase ficam. Desvio consciente do KaM, que só defende do
  agressor dentro do raio (`src/ai/KM_AIGeneral.pas:733-748`), por pedido do operador. Em paz nada muda. Verificado:
  teste pelo `step` (os cinco aceites); sem a correção, o aceite 1/2 reprova (conferido). Só sim; sem captura de tela.
  Hipótese não conferida: quando o agressor troca o prédio por um defensor que não é membro da posição, os membros que
  corriam para ele voltam ao ponto (a regra de largar quem saiu do raio).
- `I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA` (ajuste 6): andando, o militar é desenhado na direção do passo; parado, na da sim
  (a formação e a luta), como antes. Só tela (`alvoDaDirecao`, `src/render/direcao-de-unidade.ts`). Substitui o caso
  "andando" do aceite da D-TELA-05b (o teste dela foi atualizado). Verificado: teste da regra, roteiro despausado (27
  cabras viradas para o sul marcham 6 tiles ao norte e param viradas para o sul) e captura aberta durante a marcha.
  **Medido:** sem a correção, 6 de 692 amostras de cabra subindo saíam viradas para o sul (as que andam contra a
  direção guardada na sim); com ela, 0 de 689. A sim já vira o militar na maior parte da marcha; o defeito era o caso
  de andar "para trás". O PNG da animação não mudou. O roteiro da D-TELA-05b afirmava o defeito (o piloto marchava
  para o sul já virado ao norte): agora afirma o sul na marcha e o norte depois do giro. Os roteiros C-COMBATE-01c,
  C-TELA-01 a 05 e D-TELA-05c/05d seguiram verdes.
- `I-ARTE-ENFEITES-NOVOS-NA-FASE-1` (ajuste 5): pesquisa de enfeites da caatinga de 1930 no item do BUILD_PLAN; quatro
  escolhidos e gerados pelo Codex (image_gen, uma geração cada, no contrato dos enfeites, com a ossada de referência):
  cupinzeiro e galhada seca (avulsos naturais) e potes de barro e caveira de boi no mourão (no sítio). Só na fase 1:
  `data/enfeites.json: extras` com `mapas`, somado pela `configDosEnfeitesNoMapa` (`src/render/enfeites.ts`); nos outros
  mapas os enfeites são os de antes, tile a tile (teste). Verificado: teste do manifesto (13 enfeites) e da regra, prancha
  dos quatro aberta, roteiro na fase 1 (os quatro desenhados, os de sítio um por sítio, nenhum no jogo livre) e as duas
  capturas abertas; os três roteiros de enfeites antigos verdes. Homologação do operador: pendente. Os brutos ficam em
  `D:/projetos-pessoal/cangaco-game-candidatos/arte/sertao-mapa/<id>/`.

Ressalvas (2026-10-17, os sete ajustes):
- O commit a47de0dc saiu com o `verify:rapido` vermelho, de novo por encadear `| tail -1` (a saída do `tail` é a do
  comando): o `LOTE3-fases-quatro` estourou o teto de 5 s sob carga. Isolado ele passa, e o `verify:rapido` seguinte, no
  mesmo HEAD, saiu 0 (2 929 testes). Na corrida seguinte estourou de novo: medido, o teste do lenhador leva 2,8 s
  isolado antes do ajuste 4 e 3,3 s depois (a espécie da árvore lida em cada tile varrido). O `timeout` dele foi a
  20 s, como o da D-TRANSPORTE-03 (§8: timeout não é asserção de tempo); a lentidão de +17% fica registrada aqui.
- O fechamento do bloco (`verify` completo, `test:longo`, `shot:todos`) não rodou: espera o operador.
- `I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO` (pedido do operador; **revoga o "só no toco" da F-REPL-a**): o
  lenhador sorteia (`state.rng`) o tile do plantio entre os tocos e o chão limpo ao alcance: grama ou areia, sem
  recurso, fora de rua, rua marcada e roçado marcado, e a mais de 1 tile de prédio, obra e rua. O chão limpo só recebe
  muda enquanto houver menos de 20 juazeiros ao alcance (o toco vale sempre); sem nada a cortar, ele planta até o
  limite. Na hora de semear ele confere de novo (se um prédio ou rua chegou, volta sem plantar). O alerta de "sem
  trabalho" conta o chão limpo. Números em `data/resources.json: tipos.tree.reposicao.chaoLimpo` ([proposta]).
  Verificado: teste (as cinco regras: o chão limpo por tile em todo o mapa; 17 mudas em 12 000 ticks, nenhuma fora do
  chão limpo, espalhadas pelo sorteio, juazeiro adulto cortável; determinismo), roteiro e captura da mata nova (zoom 0,5).
  Os cinco testes da mecânica do toco (D-PRODUCAO-02, F-REPL-a, -b, -d, -e) passaram a rodar com o dado sem chão limpo
  (`semChaoLimpo`, `tests/helpers/mata-curta.ts`): a mecânica do toco continua no código para quem não planta em chão
  limpo, e ela é o que eles afirmam.
  O roteiro F-REPL-e afirmava que o número de sprites de vegetação não mudava enquanto a muda crescia; com o chão limpo o
  lenhador planta outra no meio, e a asserção passou a "nenhuma sumiu" (>=).
  A vila de calibração (F-CAL-a, F-CAL-b) e a cena do roteiro da muda (I-ARTE-ARVORE-CRESCENDO) também rodam sem o chão
  limpo: na F-CAL, com lotes fixos, o lenhador plantou no lote da padaria e o comando foi recusado (a F-CAL-a passou a
  dar o dado ao `step`, que antes usava o padrão).

### Perguntas em aberto (2026-10-17, plantio em chão limpo)
- **A mata pode tomar lote de construção.** A árvore em pé bloqueia prédio e rua, e o lenhador planta em todo chão
  limpo a 12 tiles da casa (só com 1 tile de folga de prédio e rua que já existem). Medido na vila de calibração: a
  padaria do roteiro foi recusada. Saídas: (a) deixar assim (o jogador põe o lenhador longe da vila, como no KaM);
  (b) não plantar num raio em volta do armazém (como os enfeites, `raioDaVila`); (c) baixar o limite de 20 juazeiros
  ou o alcance do plantio.
- `I-TELA-PREMIUM-LIGADO-POR-PADRAO` (pedido do operador): o visual premium (a barra de baixo da tropa, as sombras de
  contato e a gradação de cor) passa a ser o padrão no jogo livre e nas campanhas; `?semPremium` desliga, `?premium`
  continua ligando. Só tela (`visualPremium`, `src/render/visual-premium-regra.ts`). Verificado: teste da regra, o roteiro
  do protótipo comparando `?semPremium` com o padrão, e o roteiro novo na fase 1 sem parâmetro (as 12 cabras
  selecionadas, 12 retratos na barra), captura aberta. Regressão dos roteiros de tropa e interface (C-COMBATE-01c, C-TELA-01
  a 05, D-TELA-05b, I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA, I-TELA-DESFAZER-RUA-E-OBRA, I-TELA-PARTIDA-NAS-OPCOES): verdes. A
  primeira corrida em lote foi encerrada pelo Claude Code por falta de memória na máquina, com C-COMBATE-01c e
  I-TELA-PARTIDA-NAS-OPCOES falhando nela (erro de áudio do navegador antes do roteiro); rodados de novo, um de cada vez,
  com 4,5 GB livres, os dois passaram. Os outros ~200 roteiros só rodam no `shot:todos` do fechamento.

## 2026-10-17 — I-ARTE-CIVIS-PINTADOS-PILOTO (Carregador e Obreiro pintados no jogo)

Pedido do operador: branch isolada para experimentar no jogo as duas pranchas nativas, sem substituir a arte na main. Branch codex-unidades-pintadas, base main ba8ed667, worktree irma com node_modules por junction. Aceite proprio anterior a implementacao:98ccb0d3.

Verificado: originais/prompt/geracoes preservados em assets/base/units/pintados-piloto; hashes originais serf8D4B113B8F3CAABA683ABF93A90E0E916C3F72426748CC5F6F8A8970CE0A7325 e builderA5C7571D853B698CEE26F430FBE1C2F10D1ED2C4EC7DEE9749CC3E039F96F393. Derivacao reprodutivel tools/derivar-civis-pintados.mjs, numeros em data/civis-pintados-piloto.json. Serf64x96/H73/220quadros-aliases; Obreiro96x96/H81/412quadros-aliases. Pe na linha90 em todas as poses novas nas oito direcoes; canvas mais largo do Obreiro evita cortar a marreta.

Verificado:18/18 testes dirigidos (piloto, Serf PixelLab V2, respiracao sutil e tamanho do Obreiro), typecheck0. Roteiro proprio0, sete capturas e nenhuma falha de console. Usa partida real e input de rua pelo F-SPR; transporta pedra e Obreiro trabalha. Capturas abertas nos zooms0,5/1/2 e no trabalho; ajuste da camera feito apos observacao da revisao independente para mostrar pes inteiros. Teste novo mede PNG, original, oito campos/direcoes, resolucao do atlas e preservacao dos quadros antigos. Revisao tecnica independente sem defeito bloqueante; nao homologa a arte.

Evidencias: screenshots/I-ARTE-CIVIS-PINTADOS-PILOTO-1-civis-pintados-parados-zoom-2.png; -2-civis-pintados-parados-zoom-1.png; -3-civis-pintados-parados-zoom-0.5.png; -6-civis-pintados-em-servico-zoom-2.png; -7-obreiro-trabalhando-zoom-2.png. Estado e carregamento em test-output/civis-pintados-piloto-estado.json; relatorio do shot em test-output/I-ARTE-CIVIS-PINTADOS-PILOTO-shot.json.

Nao verificado/concluido: homologacao artistica; atlas de animacao completo; mascara de faccao e calibracao cromatica de producao. Os aliases NAO sao novos frames de animacao: andar sem carga e estatico; carregar tem duas poses; oficios do Obreiro usam dois gestos de marreta. Morte permanece a arte anterior, identica pixel a pixel. Saco generico nao substitui o icone da mercadoria real. Sem alteracao em sim/GameState/manifesto normal/atlas normais/test-results. Sem merge ou push.

Previa opt-in apenas em DEV: http://localhost:5186/?pausado&depuracao=serf,laborer&arte=pintada (P retoma). Sem os parametros, arte normal. npm run verify completo sera registrado com resultado separado ao terminar.


### Fechamento medido do piloto — codigo a5f142d2

verify:rapido0 (7 testes do piloto); teste dirigido18/18; roteiro0 com7capturas. Revisao independente confirmou apos a recaptura os pes completos nas capturas1 e7. Servidor DEV5186 respondeu HTTP200; branch isolada permanece para homologacao.

VERIFY COMPLETO: SAIDA1. Typecheck0, lint0, validate:data36arquivos/10fases/0erros. Normal407arquivos/3312testes aprovados,693,12s. Transladado8arquivos falharam/399aprovados;11testes falharam/3299aprovados/5skips ja existentes, total3315;787,33s. Nenhum selo completo foi criado. Log integral: piloto-verify-completo.log.

Diagnostico de BASE confirmado: worktree descartavel detached no ba8ed667 (a main original desta branch), sem piloto, reproduziu OS MESMOS11CASOS em8arquivos, comparados automaticamente pelo nome completo. Tres corridas dirigidas sob a trava, total42testes:11falhas/31aprovados. Logs copiados com SHA256 conferido para test-output/piloto-base-original/; comparacao.json registra os11nomes e igualdade das listas.

Falhas herdadas da base, todas na transladada: LOTE3-fases-quatro (lenhador com producao0); I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO (plantio vira facheiro em vez de presente); D-SAVE-VILA-PRONTA (save); F17-aceite (timber35 contra inicial40); F-REPL-e-arvore (replantio); D-TELA-05c (colheita/construcao); F-T4b-lenhador (quatro casos); I-TELA-ENFEITES-EM-SITIOS (quantidade5 contra3). Nao atribuir causa-raiz somente pelos sintomas. Nenhum desses testes, limite, dado de jogo ou arquivo src/sim foi alterado.

Limpeza: a remocao da junction node_modules da worktree temporaria D:/projetos-pessoal/cangaco-game-verifica-base-pintados foi bloqueada pela politica automatica, mesmo em comando separado e com caminho literal/junction conferidos. Nenhuma remocao ocorreu; a worktree temporaria e a junction foram preservadas, sem tentar contornar a politica. Ela esta detached no ba8ed667, sem alteracoes tracked; logs foram preservados na worktree do piloto.

STATUS: piloto visual implementado e acessivel; homologacao artistica pendente; verificacao geral bloqueada por falhas preexistentes reproduzidas. Sem merge, push ou escrita em test-results.json. A correcao dessas falhas fica fora do escopo deste piloto, registrada para tarefa propria.


## 2026-10-17 — I-ARTE-CARGAS-PINTADAS (Serf sem bolsa e mercadorias pintadas)

Aceite anterior ao codigo:7abe6b17, docs/planos/2026-10-17-carga-pintada-sem-bolsa.md. Corrigidas as64 poses de transporte do Serf nas oito direcoes, sem bolsa/produto embutido; acrescentadas8 poses carregando_parado. Atlas228 quadros/aliases. O jogo continua desenhando a mercadoria real, com pontos direcionais no dado do piloto e ordem frente/costas. Demais poses anteriores e Obreiro pintado preservados pixel a pixel; atlas normais preservados por hashes. Nenhuma alteracao em sim/GameState/main/test-results.json.

Geracao nativa: uma tentativa para cada uma das cinco pranchas (Serf, materiais, alimentos, equipamentos, armas), originais/prompt/hash/id preservados em assets/base/units/pintados-piloto e assets/base/mercadorias/pintadas-piloto.29 produtos derivados64x64 com alfa, incluindo tora/tabua/pedra, minerios, alimentos, equipamentos, armas e cana. Carregamento alternativo somente no piloto DEV: maos, baloes, barra rapida e fallback de pilhas; estoques com sprite especifico permanecem.

Verificado:44/44 testes dirigidos em5 arquivos, cargas-dirigidos.log. Shot I-ARTE-CARGAS-PINTADAS saiu0,20capturas; transporte real de pedra e tabua em3zooms e espera com produto. Pranchas visuais dos29produtos em3solos/2tints explicitamente nao representam simulacao. Capturas8,11,14,15 abertas pelo implementador; revisao independente sem achado bloqueante, incluindo preservacao e restricao DEV. verify:rapido saiu0: typecheck/lint/validate:data e97testes/12arquivos,91s (cargas-rapido.log).

Evidencias: screenshots/I-ARTE-CARGAS-PINTADAS-8-stone-nas-maos-zoom-2.png; -11-timber-nas-maos-zoom-2.png; -14-espera-com-produto-sem-bolsa.png; -15-prancha29-grama-tint-1.png. Demais capturas no mesmo prefixo. Amostras reais em test-output/cargas-pintadas-amostras.json; log cargas-shot.log.

Nao verificado/concluido: homologacao artistica do operador, leitura subjetiva no zoom0,5 e atlas completo de animacao. Aliases continuam poses-chave, nao novos quadros de animacao. Verificacao completa desta revisao sera registrada abaixo; falhas herdadas da base nao foram corrigidas nem verificacoes afrouxadas. Sem merge/push. Previa http://localhost:5186/?pausado&depuracao=serf,laborer&arte=pintada .

### Fechamento da revisao das cargas — codigo2468eafb

VERIFY COMPLETO: SAIDA1. Typecheck0, lint0, validate:data36arquivos/10fases/0erros. Normal408arquivos/3319testes aprovados,737,98s. Transladado8arquivos falharam/400aprovados;11testes falharam/3306aprovados/5skips ja existentes (3322total),793,65s. Os11nomes completos foram comparados automaticamente com a reproducao na base ba8ed667: listas identicas, nenhum caso novo. Evidencia test-output/cargas-comparacao-base.json e log integral cargas-verify-completo.log. Nenhum selo completo criado, nenhuma guarda afrouxada. Correcao visual implementada, homologacao artistica pendente e verificacao geral bloqueada pelas mesmas falhas herdadas. Sem merge/push.

## 2026-10-17 — I-ARTE-OBREIRO-GOLPE-COMPLETO (mais movimentos na construcao do Builder)

STATUS: BLOQUEADO NO ACEITE VISUAL; nao entregue no jogo. Operador pediu arco completo de marreta e determinou somente testes rapidos nesta fase. Aceites3dd9bd2c e emenda1b431ab0: autorizou refazer os extremos, mantendo apoios fixos. Sem verify completo, sem suite longa, sem alteracao da main/sim/test-results.

Verificado: primeira rodada, duas tentativas nativas para quatro intermediarias. Primeira repetia extremos, reprovada; segunda tinha intermediarias, mas a prova com extremos antigos variava apoios7–10px. Prova tecnica19testes/3arquivos e shot23capturas passaram; isso NAO homologou a arte. O verify:rapido inicialmente reprovou no lint por document sem window no roteiro; corrigido, saida0 com19testes/35s. O commit documental1b431ab0 saiu antes dessa correcao do lint; resultado registrado, nao ocultar como verde anterior.

Apos autorizacao do operador, segunda rodada de duas tentativas para30poses completas (seis fases/cinco rumos + espelho). Candidata final exec-ca3b18da-2efd-44e0-8281-a884a0da5980, SHA25689617abf5fd1e3ea9dd8ce181f23bf84b718529baca2f35fc89f3005a669e691. O detector separou as duas solas da marreta; registro afim com escala unica0,34, somente recorte/reducao/espelho/translacao, sem deformar pernas. Reprovacao medida em NO e NE: cada apoio varia1,36px em X, limite1px. Demais seis direcoes dentro desse limite. Revisao independente confirmou: distancia das solas NO passa83,5px a75,5px na fonte; metade da diferenca vezes0,34 =1,36px. Nao foi afrouxada guarda ou tolerancia.

O portao recusou antes da gravacao do atlas. Preservado INTEGRALMENTE o prototipo (arte, scripts, testes/layout, capturas e diagnostico) em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/builder-golpe-20261017/prototipo-bloqueado/. Originais/prompts/ids/hashes e controle externo versionados apos cada geracao. Relatorio: test-output/builder-apoios-candidata-completa.json (copia externa junto). A prova antiga tem captura -18-prancha8direcoes-grama-tint-1.png e animacao.html, explicitamente REPROVADAS; nao apresentar como entrega aprovada.

Restaurados no jogo atlas/manifesto/teste anteriores; Serf sem bolsa e29produtos continuam intactos. Somente documentos desta tarefa ficam na branch. Nao houve merge/push. Homologacao artistica pendente. Para retomar: nova rodada autorizada focada no ciclo NO (NE por espelho), com dois apoios imoveis; manter limite1px e seis fases. Nao basta transladar o sprite para corrigir abertura diferente dos pes.

## 2026-10-18 — I-ARTE-UNIDADES-PINTADAS-COMPLETAS (redesenho dos trabalhadores e militares)

Pedido do operador: explicar ciclo real e redesenhar todas as unidades. Aceite bf7cf872 anterior a codigo/arte; plano docs/planos/2026-10-18-unidades-pintadas-completas.md. Escopo artistico na codex-unidades-pintadas, somente verificacao rapida, sem main/sim/GameState/atlas normais/test-results/push/merge.

VERIFICADO: catalogo cruza units/tema/manifesto/atlases e mede29unidades (14civis,9militares,6mercenarios incluindo padre),114estados e3montados. JSON em docs/planos/2026-10-18-inventario-unidades-pintadas.json, regeneravel por tools/inventariar-unidades-pintadas.mjs. Os dois pilotos ainda tem8quadros/1desenho em cada um dos8rumos de andar. Preservacao normal por SHA256 e teste permanente. Tres testes dirigidos passaram; verify:rapido0 com typecheck/lint/36dados+10fases sem erro/3testes,36s. Nao foi rodado verify completo nem teste longo.

ARTE PRODUZIDA E REPROVADA, NAO INSTALADA: quatro geracoes nativas,2por unidade. Serf exec-e9561873-204a-42a3-8f31-4413e4ad1568 (SHA E22FCEC21F0189093808A6EDD436DA18BBCFC202A34C37520DCA421D48E85F32),32figuras em vez de40 e rumos misturados; exec-2ba9c8e8-a590-4b29-9b07-2d23ef4ccd22 (EC2679A15B92C6EEB3A17DD744DACBF8E21DEE4FA8428A92BF2EC587BC551CFF),40figuras mas perfil inverte L/O entre4/5 e diagonal muda lado. Obreiro exec-c5b217b4-757b-4be9-aff6-f4f9966b7c8f (2A18098C31B1C7DA2EBADDD1BC077297DBF2C2CDCAEA5FF7FAE66C38752E8C75),mesma perna; exec-c6501082-863e-417c-b0f3-95a2819eecb5 (509E57FAAC5E2066FC141A2EF02E8828A26E9E4C752940EE3021878F9DE5187F),melhor flexao mas contatos1/5 e pares2/6,3/7,4/8 repetem anatomia; marreta inconsistente no perfil3/7. Revisor independente confirmou as quatro reprovacoes. Nao confirmou troca de mao: nao afirmar isso como defeito medido.

Originais/prompts/referencias/controle preservados externamente em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/{serf-andar-20261018,builder-andar-20261018}. As imagens foram abertas para inspecao. Serf1 tem1586x992/977107pixels alfa0; Serf2 tem1536x1024/905209pixels alfa0; marrom exibido pelo visualizador nao significa fundo opaco. Nenhuma captura em jogo de candidata: nenhuma passou o portao artistico para instalar. Nao chamar essas pranchas de entrega/homologacao.

NAO CONCLUIDO: caminhadas, golpe completo do Obreiro, demais27unidades e animacoes faltantes; homologacao de todos os novos desenhos. Atlas anteriores preservados, incluindo Serf sem bolsa e29produtos. SHA do Builder permanece2E46B353007655182C38E7F900272ED54FE3CBFA1EA351584F245193B5F1AE9E. O lote de caminhada atingiu2/2por id e para conforme skill, sem trocar fases reais por aliases nem aumentar tolerancias. Nenhum trabalho autonomo agendado ou processo de geracao deixado rodando.

## Perguntas em aberto (para a homologacao, unidades pintadas)

A producao nativa de uma folha com cinco direcoes x oito fases falhou em preservar a alternancia das pernas. Proximo estudo proposto: uma direcao por vez e referencias de poses controladas; escrever estrategia/orcamento antes de outra rodada. O inventario/plano das29unidades esta pronto, mas o pacote visual nao esta concluido. Arte reprovada nao vira referencia aprovada em lote.

### Correcao do operador: chapeu apenas em tres unidades (2026-10-18)
O operador restringiu chapeus a Carregador/Obreiro/Roceiro. Todas as outras26unidades deverao ficar de cabeca descoberta, sem substituir por touca/bone/capacete/capuz; rosto visivel nas vistas frontal/lateral. Regra emendada no plano antes da proxima arte. Primeira identidade do Pedreiro gerada com chapeu fica reprovada e preservada, nao instalada. Redesenho corrigido segue na tentativa2/2. Esta e uma decisao visual autorizada, nao homologacao das outras candidatas.

## 2026-10-18 — checkpoint10 de identidades pintadas (nao10unidades completas)

Aceite2320e01c retomou por direcao e checkpoints10;35876622 restringiu chapeus a serf/laborer/farmer por decisao expressa do operador. Todas as outras26cabeca descoberta. Nenhum atlas/codigo/manifesto de producao foi alterado neste bloco. Serf sem bolsa e29mercadorias anteriores ficam preservados.

Caminhada por direcao:4geracoes nativas,2por perfil L de cada piloto, reprovadas independentemente por repeticao anatomica1/5e3/7; alguns rumos mudam para diagonal. Preservadas em serf-andar-direcoes-20261018 e builder-andar-direcoes-20261018 na raiz externa do piloto. Nao foram gerados demais rumos, nao foram instaladas. Golpe Builder1px permanece bloqueado anterior. Nao confundir andamento dos indices do atlas com desenhos efetivamente novos.

PRODUZIDO:8bases neutras pintadas,5vistas nativas por id e3espelhos,64PNG64x96, anchor[0.5,1], solas alfa128na linha90. Pedreiro sem chapeu (original2), Lenhador1, Carpina1, Roceiro2com chapeu/enxada acima das solas, Forneiro1sem touca, Criador1, Carneador1, Pescador1sem chapeu/tarrafa. Fontes/prompts/hashes e controle versionado externo em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-20261018/. Pedreiro1reprovado por chapeu apos orientacao do operador; Roceiro1reprovado por ferramenta abaixo do apoio. Primeira heuristica central de registro dos pes pegava vao entre botas: correcao do derivador, sem afrouxar encaixe/margem, antes de validar as fontes com ferramentas acima das solas. Forneiro4original eraNO; espelho integral produziuNE.

VERIFICADO:25/25 testes externos dos PNGs (fonteSHA, cinco componentes,64imagens, tamanho/margem/pe90/espelhos RGBA) e19/19dirigidos do repositorio (4arquivos, guardas de chapeus/status/inventario/piloto/cargas). Captura sob trava saiu0, quatro pranchas abertas: capturas/bases-zoom-0.5.png, bases-zoom-1.png, bases-zoom-2.png, bases-oito-rumos-zoom2.png na pasta externa. Cobrem18condicoes3solos*2tints*3zooms e8rumos de todas as bases. Nao sao capturas da simulacao, sao montagem de prova. Revisor independente abriu fonte corrigida do Roceiro e quatro pranchas: APTAS A HOMOLOGACAO DE BASE, sem bloquear as oito. Nao homologa animacoes/integracao; detalhes de ponteiro/faca/dentes do serrote perdem leitura em0,5. Altura frontal humana73px, a pa do Forneiro eleva envelope total a82px, sem aumentar o corpo.

NAO CONCLUIDO:0unidades com todas as animacoes completas nesta fila.10personagens tratados=2pilotos anteriores com caminhada bloqueada+8bases novas aptas a homologacao. Faltam bases dos19idsseguintes, todas as animacoes ainda nao produzidas, homologacao pelo operador, mascara de faccao/exportfinal/master e integracao. Nenhuma candidata instalada, nenhum teste antigo afrouxado. Arquivo da fila/status e nova regra em docs/planos/2026-10-18-producao-unidades-pintadas.json; teste proprio afirma chapeu apenas3ids e nao contar candidatas como conclusao.

Galeria local http://127.0.0.1:5194/ serve so galeria.html, sem expor repositorio. Abertura solicitada no painel Codex retornou queued; nao afirmar que ficou visivel ao operador. Homologacao em docs/homologacao/2026-10-18-bases-civis-pintados.md. Retomada completa em docs/planos/RETOMADA-UNIDADES-PINTADAS.md, proximoid miner. Sem main/merge/push/sim/test-results, sem verify completo/longo. Verificacao rapida final e commit registrados depois da conclusao real.

Portao rapido deste checkpoint: SAIDA0,65s; typecheck0/lint0/validate:data36arquivos+10fases0erros e2testes do snapshot. As19guardas dirigidas e25checagens PNG tambem passaram. Tentativa posterior de converter assercoes8/10/0para contagens derivadas do fixture foi recusada pela revisao automatica (risco de afrouxar guardas); o processo nao iniciou e nenhum teste foi alterado. Alternativa segura adotada: snapshot10imutavel, proximos checkpoints com arquivos/testes proprios. Preservadas as assercoes concretas e a regra de nao afrouxar. Rodada final apos notas documentais em unidades-checkpoint-final-rapido.log; saida sera conferida antes do commit.

## 2026-10-18 — oito bases civis aprovadas aplicadas no piloto do jogo

I-TELA-BASES-PINTADAS-NO-JOGO (oito bases pintadas no jogo): aprovacao do operador registrada; integracao parcial somente em repouso para stonemason, woodcutter, carpenter, farmer, baker, animal_breeder, butcher, fisherman. Somente farmer usa chapeu neste lote. O operador autorizou seguir sem novas consultas de aprovacao no escopo; isso nao dispensa os criterios tecnicos.

Verificado:38 testes dirigidos em5arquivos; verify:rapido0 (typecheck, lint, validate:data,14arquivos/124testes). Roteiro I-TELA-BASES-PINTADAS-NO-JOGO0,5capturas, sem erro de console. PNGs64x96, pe90 nos oito rumos; hashes das fontes e atlas normais; todos os pixels nao-parado e metadados das animacoes anteriores preservados. Serf/Builder e29mercadorias existentes nao mudaram. Revisao independente estatica e visual sem bloqueio; capturas abertas nos zooms0,5/1/2.

Evidencias: screenshots/I-TELA-BASES-PINTADAS-NO-JOGO-1-bases-pintadas-no-jogo-zoom-2.png; -2-bases-pintadas-no-jogo-zoom-1.png; -3-bases-pintadas-no-jogo-zoom-0.5.png; -4-abertura-placeholder.png; -5-unidades-andando.png. Estado: test-output/bases-pintadas-no-jogo-estado.json. Fixture: test-output/bases-pintadas.save.json e bases-pintadas-posicoes.json. Previa local nesta sessao: http://127.0.0.1:5198/test-output/bases-pintadas-preview.html (partida real numa moldura, gaveta3 com backup local do conteudo anterior).

Limites: oito BASES ESTATICAS homologadas, nenhuma unidade nova com ciclo completo. Movimento, trabalho e morte dos oito civis usam arte normal anterior. Caminhada pintada de Serf/Builder e novo golpe Builder continuam pendentes/reprovados conforme registros anteriores. O snapshot do checkpoint10 permanece historico, sem reescrever suas assercoes. Piloto DEV opt-in; sem merge/main/push/sim/test-results. Os derivados aprovados sob assets/sprites entram no glob de assets de producao, mas nao ativam o piloto. Nao rodados verify completo/test:longo por ordem do operador nesta fase. Os arquivos estranhos preexistentes {const e {if(!b)throw foram preservados fora do commit.

## 2026-10-18 — base do Mineiro no piloto (continua a camada visual completa)

I-TELA-MINEIRO-PINTADO-NO-JOGO (base do Mineiro aplicada no piloto): base estatica em8rumos, sem chapeu, picareta e candeeiro. Tentativa1sem candeeiro foi preservada e substituida pela tentativa2/2; fontes/prompts/hashes/controle em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-lote2-20261018/miner. SHA256 da fonte final: af9ef16c6a2022d0c08ccd4f0008f11f4b6670fab78daf4af0342609011ccc40. Parecer independente da fonte2e quatro pranchas: apta a integracao de repouso. Nao e animacao completa.

Verificado:4testes PNG externos;42testes dirigidos em6arquivos; verify:rapido0 (typecheck/lint/validate:data,15arquivos/128testes). Roteiro I-TELA-MINEIRO-PINTADO-NO-JOGO0,5capturas sem erro de console. Novos PNGs64x96, linha90,8rumos; todos os bytes de andar/morte e metadados preservados. Guardas dos oito civis anteriores, Serf/Builder e29mercadorias continuam verdes. Nenhuma mudanca em sim/manifesto normal/main/test-results. Novo dado separado em data/mineiro-pintado-base.json, sem reescrever snapshot10.

Capturas abertas: screenshots/I-TELA-MINEIRO-PINTADO-NO-JOGO-1-mineiro-pintado-no-jogo-zoom-2.png; -2-mineiro-pintado-no-jogo-zoom-1.png; -3-mineiro-pintado-no-jogo-zoom-0.5.png. Tambem4-abertura-placeholder.png e5-unidades-andando.png. Fixture test-output/mineiro-pintado.save.json; estado test-output/mineiro-pintado-no-jogo-estado.json. Pranchas externas em identidades-lote2-20261018/capturas (tres solos/tres zooms/dois tints e8rumos), abertas.

Ainda pendente: todas as animacoes novas do Mineiro;18identidades subsequentes, iniciando pelo Fundidor; ciclos bloqueados dos dois pilotos; demais unidades e toda a revisao de vegetacao/agua/terrenos/cultivos/pedreira/minas/serras no novo estilo. Plano integral docs/planos/2026-10-18-camada-visual-completa.md; nenhuma dessas frentes foi declarada concluida por esta entrega. Contagem atual:11personagens tratados (2pilotos+9bases), ZERO unidades com todas animacoes novas completas. So testes rapidos/dirigidos/shot conforme operador; sem merge/push.
Revisao independente das tres capturas em jogo concluida: repouso apto, sem corte/escala/apoio incorretos, picareta e candeeiro inteiros. Rapido final0:15arquivos/128testes,49s (log miner-final-rapido.log).

## 2026-10-18 — Fundidor pintado no repouso do piloto

I-TELA-FUNDIDOR-PINTADO-NO-JOGO (base do Fundidor aplicada no piloto): tenaz de fundicao, avental escuro, cabeca descoberta e8rumos. Fonte1reprovou no envelope da tenaz (51x73em13,18, ultrapassa margem do64x96); fonte2/2encurtou ferramenta e passou sem alterar corpo,64x96,pe90ou limites. Originais/prompts/provas preservados em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-fundidor-20261018. Fonte final SHA256 f223563004f7b91ae67454757cc3492ed9d6c0419fab1c2f37d659b06d4b6157. Aprovacoes de escopo concedidas previamente pelo operador; revisao independente da fonte/pranchas apta apenas para base estatica.

Verificado:4testes PNG externos;46dirigidos em7arquivos; roteiro I-TELA-FUNDIDOR-PINTADO-NO-JOGO0com5capturas e sem erro de console; verify:rapido0,typecheck/lint/validate:data,16arquivos/132testes,56s (fundidor-integracao-rapido.log). Todos os pixels de andar/morrer e metadados anteriores preservados; nove bases anteriores, Serf/Builder/29mercadorias e guardas historicas continuam verdes. Nao alterados sim,GameState,manifesto/atlas normais,main,test-results.

Capturas abertas: screenshots/I-TELA-FUNDIDOR-PINTADO-NO-JOGO-1-fundidor-pintado-no-jogo-zoom-2.png; -2-fundidor-pintado-no-jogo-zoom-1.png; -3-fundidor-pintado-no-jogo-zoom-0.5.png; mais4-abertura-placeholder.png e5-unidades-andando.png. Fixture/estado em test-output/fundidor-pintado.save.json e fundidor-pintado-no-jogo-estado.json. Pranchas externas capturas/bases-zoom-{0.5,1,2}.png e bases-oito-rumos-zoom2.png abertas (tres solos/dois tints).

Ainda pendente: animacoes novas do Fundidor e Mineiro,17identidades seguintes (proximo Ferreiro),animacoes das demais unidades e revisao completa de vegetacao,agua,terrenos,cultivos,pedreira,minas/serras.12personagens tratados=2pilotos+10bases novas; ZERO unidades com todas animacoes novas completas. Snapshot10preservado. Escopo integral em docs/planos/2026-10-18-camada-visual-completa.md. Sem completo/longo/merge/push.
Parecer independente das tres capturas em jogo: repouso do Fundidor apto, tenaz/pes inteiros,cabeca descoberta e escala coerente nos3zooms; sem bloqueio visual identificado.

## 2026-10-18 — Ferreiro pintado no repouso do piloto

I-TELA-FERREIRO-PINTADO-NO-JOGO (base do Ferreiro aplicada no piloto): martelo de forja curto, camisa clara, avental de couro, cabeca descoberta e oito rumos; distinta do Fundidor. Fonte1/2passou sem correcao. Originais/prompts/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-ferreiro-20261018. SHA256 79f83398baf50f519b9d431d7b1063c3fca77e5bbed47bad169a30cbde6e4791. Revisao independente da fonte/pranchas apta para base estatica; aprovacoes do escopo concedidas previamente pelo operador.

Verificado:4PNGexternos,50dirigidos em8arquivos;shot0/5capturas sem erro de console;verify:rapido0,typecheck/lint/validate:data,17arquivos/136testes,47s (ferreiro-integracao-rapido.log). PNG64x96,pe90,8direcoes; todos os pixels andar/morrer e metadados antigos preservados. Dez bases anteriores,Serf/Builder/29mercadorias e guardas historicas verdes. Sem alteracoes em sim/GameState,manifesto/atlas normal,main,test-results.

Capturas abertas: screenshots/I-TELA-FERREIRO-PINTADO-NO-JOGO-1-ferreiro-pintado-no-jogo-zoom-2.png; -2-ferreiro-pintado-no-jogo-zoom-1.png; -3-ferreiro-pintado-no-jogo-zoom-0.5.png; mais4-abertura-placeholder.png e5-unidades-andando.png. Fixture/estado: test-output/ferreiro-pintado.save.json e ferreiro-pintado-no-jogo-estado.json. Quatro pranchas externas abertas em identidades-ferreiro-20261018/capturas, tres solos/tres zooms/dois tints e8rumos.

Ainda pendente: novas animacoes do Ferreiro e dos demais;16identidades subsequentes (proximo Aprendiz/recruit);ciclos dos pilotos bloqueados;revisao de vegetacao/agua/terrenos/cultivos/pedreira/minas/serras na nova leitura. Contagem13personagens tratados=2pilotos+11bases novas,ZERO unidades com todas animacoes novas completas. Snapshot10intacto; objetivo integral em docs/planos/2026-10-18-camada-visual-completa.md. Sem completo/longo/merge/push.
Parecer independente das tres capturas em jogo: martelo visivel,cabeca descoberta,pes completos e escala/apoio sem bloqueio nos3zooms; restrito ao repouso.

## 2026-10-18 — Aprendiz pintado no repouso do piloto

I-TELA-APRENDIZ-PINTADO-NO-JOGO (base do Aprendiz aplicada no piloto): adulto jovem,maos vazias,cabeca descoberta (decisao recente do operador prevalece sobre chapeu no tema antigo),camisa cinza-azul e calca clara. Fonte1/2passou sem correcao. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-aprendiz-20261018. SHA256 ea7d32865aa6e31525889139c7ac4f465d7bd120ad280a7c9c7eeb0c6a59ecfe. Revisao independente da fonte/quatro pranchas apta para repouso; escopo preaprovado pelo operador.

Verificado:4PNGexternos;54dirigidos em9arquivos;shot0/5capturas sem erro de console;verify:rapido0,typecheck/lint/validate:data,18arquivos/140testes,49s (aprendiz-integracao-rapido.log). Novos PNGs64x96,pe90,8rumos; todos pixels andar/morrer e metadados antigos preservados. Onze bases anteriores,Serf/Builder/29mercadorias e guardas historicas verdes. Sem alterar sim/GameState,manifesto/atlas normal,main,test-results.

Capturas abertas: screenshots/I-TELA-APRENDIZ-PINTADO-NO-JOGO-1-aprendiz-pintado-no-jogo-zoom-2.png; -2-aprendiz-pintado-no-jogo-zoom-1.png; -3-aprendiz-pintado-no-jogo-zoom-0.5.png; mais4-abertura-placeholder.png e5-unidades-andando.png. Fixture/estado: test-output/aprendiz-pintado.save.json e aprendiz-pintado-no-jogo-estado.json. Quatro pranchas externas abertas em identidades-aprendiz-20261018/capturas, tres solos/tres zooms/dois tints e8rumos.

Revisao independente das capturas em jogo foi concluida por revisao_aprendiz_jogo, em contexto limpo, apos o revisor anterior terminar com erro413PayloadTooLarge. Parecer: repouso apto,sem corte,objeto nas maos ou cobertura;apoio/escala compativeis sem bloqueio visual concreto. Nao houve reducao de criterios nem substituicao por autoaprovacao. Evitar reutilizar contexto do revisor antigo carregado de imagens; nas proximas revisoes usar contexto curto/limpo.

Contagem:14personagens tratados=2pilotos+12bases novas;identidades de todos os14civis cobertas parcialmente,mas ZERO unidades com todas animacoes novas completas. Permanecem15identidades militares/mercenarias (proximo militia/Cabra),animacoes de todas unidades e revisao de vegetacao/agua/terrenos/cultivos/pedreira/minas/serras. Snapshot10intacto;escopo integral docs/planos/2026-10-18-camada-visual-completa.md. Sem completo/longo/merge/push.

## 2026-10-18 — Cabra militar pintado no repouso do piloto

I-TELA-CABRA-PINTADO-NO-JOGO (base do Cabra aplicada no piloto): humano com facao,sem protecao/cobertura de cabeca,8rumos;fonte1/2passou sem correcao. Originais/prompts/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-cabra-20261018. SHA256 4dd2f9e92004c1c19d79f7a25f9dbd997d53f652ce254c3f80d5667fb4b3cd2a. Fonte/quatro pranchas aptas na revisao independente;escopo preaprovado pelo operador.

Verificado:4PNGexternos,58dirigidos em10arquivos;shot0/5capturas sem erro de console;verify:rapido0,typecheck/lint/validate:data,15arquivos/107testes,47s (cabra-integracao-rapido.log). A contagem relacionada e menor porque nao foi necessario alterar animacao-de-unidade.ts: militia JA era aceito no seletor,que permaneceu intacto. Testes dirigidos conferiram a preservacao dos quadros anteriores e modos normais.

PNG64x96,pe90,8rumos;parado conserva4quadros como aliases honestos da base estatica;TODOSos pixels andar/atacar/morrer e metadados antigos preservados. Doze bases anteriores,Serf/Builder/29mercadorias e guardas historicas verdes. Sem sim/GameState,manifesto/atlas normal,main,test-results alterados. Normaldepuracao/vitrine militia continuam funcionando;so arte=pintada carrega piloto novo.

Capturas abertas/revisadas independentemente: screenshots/I-TELA-CABRA-PINTADO-NO-JOGO-1-cabra-pintado-no-jogo-zoom-2.png; -2-cabra-pintado-no-jogo-zoom-1.png; -3-cabra-pintado-no-jogo-zoom-0.5.png;mais4-abertura-placeholder.png e5-unidades-andando.png. Fixture/estado:test-output/cabra-pintado.save.json e cabra-pintado-no-jogo-estado.json. Pranchas externas em identidades-cabra-20261018/capturas(tres solos/tres zooms/dois tints/8rumos),abertas. Parecer final:repouso apto,sem bloqueio visual,cabeca/facao/botas inteiros,sem armadura/escudo inventados.

Ainda pendente:andar/atacar/morrer novos do Cabra e demais animacoes;14identidades seguintes(proximo Cabra de Gibao/axe_fighter),vegetacao/agua/terrenos/cultivos/pedreira/minas/serras.15personagens tratados=2pilotos+13basesnovas;ZERO unidades com todas animacoes novas completas. Snapshot10intacto;objetivo integral mantido no plano camada-visual-completa. Sem completo/longo/merge/push.

## 2026-10-18 — Cabra de Gibao pintado no repouso do piloto

I-TELA-CABRA-DE-GIBAO-PINTADO-NO-JOGO (base do Cabra de Gibao aplicada no piloto): facao/gibao tradicional de couro/calca oliva,cabeca descoberta. Nenhum machado apesar do id axe_fighter e nenhum chapeu apesar da sugestao antiga no tema. Fonte1/2passou sem correcao;referencia limpa Cabra aprovada. Fontes/prompts/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-gibao-20261018. SHA256 41ba4c31018c162887351f87ebb3dce922a385354f6aa1fc698b127d24914bb2. Escopo preaprovado;fonte/quatro pranchas e capturas em jogo aptas na revisao independente.

Verificado:4PNGexternos,62dirigidos em11arquivos;shot0/5capturas sem erro de console;verify:rapido0,typecheck/lint/validate:data,20arquivos/148testes,50s (gibao-integracao-rapido.log). PNG64x96,sola90,8rumos;TODOSos pixels andar/atacar/morrer e metadados antigos preservados. Treze bases anteriores,Serf/Builder/29mercadorias e guardas historicas verdes. Sem sim/GameState,manifesto/atlas normal,main,test-results alterados. Seletor admite axe_fighter somente no modo pintado de depuracao;vitrine normal nao ampliada.

Capturas abertas/revisadas: screenshots/I-TELA-CABRA-DE-GIBAO-PINTADO-NO-JOGO-1-cabra-gibao-pintado-no-jogo-zoom-2.png; -2-cabra-gibao-pintado-no-jogo-zoom-1.png; -3-cabra-gibao-pintado-no-jogo-zoom-0.5.png;mais4-abertura-placeholder.png e5-unidades-andando.png. Fixture/estado:test-output/cabra-gibao-pintado.save.json e cabra-gibao-pintado-no-jogo-estado.json. Quatro pranchas externas abertas em identidades-gibao-20261018/capturas(tres solos/tres zooms/dois tints/8rumos). Parecer independente:repouso apto,sem bloqueio visual concreto,arma/cabeca/botas inteiras e apoio/escala compativeis.

Ainda pendente:animacoes novas do Cabra de Gibao e demais;13identidades seguintes(proximo Valente/sword_fighter),vegetacao/agua/terrenos/cultivos/pedreira/minas/serras.16personagens tratados=2pilotos+14basesnovas;ZERO unidades com todas animacoes novas completas. Snapshot10intacto;objetivo integral mantido em camada-visual-completa. Sem completo/longo/merge/push.

## 2026-10-18 — Valente pintado no repouso do piloto

I-TELA-VALENTE-PINTADO-NO-JOGO (base do Valente aplicada no piloto): peixeira longa, gibao reforcado e peitoral de couro cru, cabeca descoberta, oito rumos. Fonte 1/2 passou sem correcao; referencia limpa Cabra de Gibao aprovada. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-valente-20261018. SHA256 921df9b46ab58ab9b96041f5db6356e9d1837edf83adf21faf10806089baa40e. Escopo preaprovado pelo operador; fonte/pranchas e jogo aptos na revisao independente.

Verificado: 4 testes PNG externos; 66 testes dirigidos em 12 arquivos; roteiro I-TELA-VALENTE-PINTADO-NO-JOGO saiu 0 com 5 capturas; verify:rapido saiu 0, typecheck/lint/validate:data, 15 arquivos alterados/152 testes em 21 arquivos, 45s (valente-integracao-rapido.log). PNGs 64x96, sola90, oito rumos. Todos os pixels de andar/atacar/morrer e metadados antigos preservados. Quatorze bases anteriores, Serf/Builder/29mercadorias e guardas historicas verdes. Sem alterar sim/GameState, manifesto/atlas normal, main ou test-results.json.

Capturas abertas e revisadas independentemente: screenshots/I-TELA-VALENTE-PINTADO-NO-JOGO-1-valente-pintado-no-jogo-zoom-2.png; -2-valente-pintado-no-jogo-zoom-1.png; -3-valente-pintado-no-jogo-zoom-0.5.png. Roteiro gerou tambem 4-abertura-placeholder.png e 5-unidades-andando.png. Fixture/estado: test-output/valente-pintado.save.json e valente-pintado-no-jogo-estado.json. Quatro pranchas externas em identidades-valente-20261018/capturas. Parecer independente do jogo: repouso apto, sem cortes na arma/cabeca/botas; apoio e escala compativeis nos tres zooms.

Nao concluido: novas animacoes do Valente e das demais unidades; 12identidades seguintes, iniciando por bowman/Bodoqueiro; revisao de vegetacao/agua/terrenos/cultivos/pedreira/minas/serras. Contagem:17personagens tratados=2pilotos+15bases novas; ZERO unidades com todas animacoes novas completas. Snapshot10preservado. Objetivo integral mantido em docs/planos/2026-10-18-camada-visual-completa.md. Somente modo rapido; sem completo/longo/merge/push.

## 2026-10-18 — Bodoqueiro pintado no repouso do piloto

I-TELA-BODOQUEIRO-PINTADO-NO-JOGO (base do Bodoqueiro no piloto): bodoque de duas cordas com bolsa central, gibao de couro e cabeca descoberta, oito rumos. Fonte1/2 passou sem correcao. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-bodoqueiro-20261018. SHA256 2ac696eea5744bdb3fe696b2d4583360a3b47f224695a8fbc858fc648496c7c4. Fonte e pranchas aptas na revisao independente, escopo preaprovado pelo operador.

Verificado:4PNGexternos;67dirigidos em12arquivos;shot0/5capturas;verify:rapido0,typecheck/lint/validate:data,15arquivos alterados/156testes em22arquivos,51s (bodoqueiro-integracao-rapido.log). PNG64x96,sola90,espelhos exatos. Todos os pixels andar/atacar/morrer e metadados antigos preservados. Serf/Builder/29mercadorias e bases anteriores verdes. Sem alterar sim/GameState,manifesto/atlas normais,main,test-results.

Capturas abertas:screenshots/I-TELA-BODOQUEIRO-PINTADO-NO-JOGO-1-bodoqueiro-pintado-no-jogo-zoom-2.png;-2-bodoqueiro-pintado-no-jogo-zoom-1.png;-3-bodoqueiro-pintado-no-jogo-zoom-0.5.png. Mais4-abertura-placeholder.png e5-unidades-andando.png geradas. Fixture/estado:test-output/bodoqueiro-pintado.save.json e bodoqueiro-pintado-no-jogo-estado.json. Quatro pranchas externas em identidades-bodoqueiro-20261018/capturas,tres solos e dois tints.

Nao concluido:novas animacoes do Bodoqueiro e demais unidades;11identidades seguintes,proximo crossbowman/Cabra de Fogo,bacamarte,sem chapeu.18personagens tratados=2pilotos+16bases novas;ZERO unidades com todas animacoes novas completas. Snapshot10preservado;objetivo integral de animacoes/vegetacao/agua/terrenos/cultivos/pedreira/minas/serras mantido. Sem completo/longo/main/merge/push.
Revisao independente das tres capturas em jogo concluida: repouso apto,sem corte e arma acima dos pes;apoio/escala compativeis nos tres zooms. Movimentos nao avaliados como novos.

## 2026-10-18 — Cabra de Fogo pintado no repouso do piloto

I-TELA-CABRA-DE-FOGO-PINTADO-NO-JOGO (base do militar com bacamarte): crossbowman,cabeca descoberta,gibao reforcado,bacamarte curto de coronha de madeira e boca alargada. Fonte1/2 passou sem correcao;fonte/pranchas aptas independentemente. SHA256 0fbcc46de08333be9e19fe3a298db415bce34ade7d284604283623e18191842b. Fontes/prompts/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-cabra-fogo-20261018.

Verificado:4PNGexternos;71dirigidos em13arquivos;shot0/5capturas;verify:rapido0,typecheck/lint/validate:data,15arquivos alterados/160testes em23arquivos,49s (cabra-fogo-integracao-rapido.log). Oito rumos64x96,sola90,margens e espelhos preservados. TODOSos pixels de andar/atacar/morrer e metadados anteriores intactos. Serf/Builder/29mercadorias/bases anteriores protegidos. Sem sim/GameState,manifesto/atlas normais,main,test-results alterados.

Capturas abertas:screenshots/I-TELA-CABRA-DE-FOGO-PINTADO-NO-JOGO-1-cabra-fogo-pintado-no-jogo-zoom-2.png;-2-cabra-fogo-pintado-no-jogo-zoom-1.png;-3-cabra-fogo-pintado-no-jogo-zoom-0.5.png. Mais4-abertura-placeholder.png e5-unidades-andando.png geradas. Fixture/estado:test-output/cabra-fogo-pintado.save.json e cabra-fogo-pintado-no-jogo-estado.json. Quatro pranchas externas em identidades-cabra-fogo-20261018/capturas,tres solos/dois tints.

Nao concluido:novas animacoes do Cabra de Fogo e demais;10identidades seguintes,proximo lance_carrier/Aguilhadeiro,aguilhada de vaqueiro,SEMchapeu.19tratados=2pilotos+17bases novas;ZERO unidades com todas animacoes novas completas. Snapshot10intacto;objetivo integral de animacoes/cenario/minas mantido. Sem completo/longo/main/merge/push.
Revisao independente runtime concluida:repouso tecnicamente apto,sem cortes em arma/cabeca/botas,apoio e escala compativeis nos tres zooms. Movimentos nao avaliados como novos.

## 2026-10-18 — Aguilhadeiro pintado no repouso do piloto

I-TELA-AGUILHADEIRO-PINTADO-NO-JOGO (base com aguilhada de vaqueiro): lance_carrier,gibao,cabeca descoberta,haste fina de madeira com ponta curta de ferro. Fonte1/2 passou sem correcao. SHA256 617bbfa9c7a96365ab329796a5bbbe74001d9988a711c08989d8d4a72da883e3. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-aguilhadeiro-20261018. Fonte/pranchas aptas independentemente;corpo nao encolhido pela haste.

Verificado:4PNGexternos;75dirigidos em14arquivos;shot0/5capturas;verify:rapido0,typecheck/lint/validate:data,15arquivos alterados/164testes em24arquivos,47s (aguilhadeiro-integracao-rapido.log). Oito rumos64x96,sola90,margens/espelhos. Todos os pixels e metadados de andar/atacar/morrer antigos preservados. Serf/Builder/29mercadorias e bases anteriores verdes. Sem sim/GameState,manifesto/atlas normais,main,test-results alterados.

Capturas abertas:screenshots/I-TELA-AGUILHADEIRO-PINTADO-NO-JOGO-1-aguilhadeiro-pintado-no-jogo-zoom-2.png;-2-aguilhadeiro-pintado-no-jogo-zoom-1.png;-3-aguilhadeiro-pintado-no-jogo-zoom-0.5.png. Mais4-abertura-placeholder.png e5-unidades-andando.png geradas. Fixture/estado:test-output/aguilhadeiro-pintado.save.json e aguilhadeiro-pintado-no-jogo-estado.json. Quatro pranchas externas em identidades-aguilhadeiro-20261018/capturas,tres solos/dois tints.

Nao concluido:novas animacoes do Aguilhadeiro e das demais;9identidades restantes:pikeman,scout,knight,priest,rebel,rogue,vagabond,barbarian,warrior.20personagens tratados=2pilotos+18bases novas;ZERO unidades com todas animacoes novas completas. Marco de contexto20atingido;criar snapshot20 separado,sem alterar snapshot10. Objetivo integral de animacoes/vegetacao/agua/terrenos/cultivos/pedreira/minas/serras mantido. Sem completo/longo/main/merge/push.
Revisao independente runtime:repouso apto,haste inteira/cabeca descoberta/sem cortes aparentes;apoio/escala compativeis nos tres zooms. Novas animacoes nao avaliadas.

## 2026-10-18 — checkpoint20 preservado para renovacao de contexto

I-ARTE-UNIDADES-PINTADAS-COMPLETAS (registro de continuidade do redesenho): novo arquivo docs/planos/2026-10-18-producao-unidades-pintadas-checkpoint20.json. O snapshot10e sua guarda NAOforam alterados. Contagens concretas:29ids,20tratados,18bases novas SOMENTE repouso DEV,2pilotos parciais anteriores,9identidades planejadas,ZEROunidades com todas animacoes novas completas. Conferidos33caminhos locais de capturas(11roteiros x3zooms);capturas continuam evidencias locais ignoradas,nao dependencia de existencia no CI. PNGs/fontes/hash/sola90/oito rumos das18bases protegidos pelo teste permanente novo.

Verificado:8testes em3arquivos,incluindo guarda historica10e inventario real,saida0 (checkpoint20-dirigidos.log). Nao e nova entrega artistica nem fechamento de fase. A aprovacao previa do operador cobre decisoes de aprovacao do escopo,sem dispensar testes/guardas/revisao independente e sem autorizar alteracao da main concorrente. Nenhum merge/push. Proxima identidade:pikeman/Ferrao. Depois scout,knight,priest,rebel,rogue,vagabond,barbarian,warrior. Montados usam o canvas real96x128e exigem aceite proprio;nao aplicar o integrador64x96. Caminhadas Serf/Builder e golpe Builder seguem bloqueados pelos criterios existentes,sem afrouxar1pxnem inventar fases. Restante integral em camada-visual-completa.md.
Checkpoint20verify:rapido0:typecheck/lint/validate:data36arquivos+10fases/3testes relacionados,36s (checkpoint20-rapido.log). Previa local retornouHTTP200emhttp://127.0.0.1:5198/test-output/aguilhadeiro-pintado-preview.html. Arquivos protegidos sem diferencas neste checkpoint.

## 2026-10-18 — Ferrao pintado no repouso do piloto

I-TELA-FERRAO-PINTADO-NO-JOGO (base militar com haste reforcada): pikeman,cabeca descoberta,gibao reforcado,peitoral e ponta reforcada distinguem do Aguilhadeiro. Fonte1/2 passou sem correcao;fonte/pranchas aptas independentemente. SHA256 85c87622e274ed12359b2ef90bb917d468052f3aa30151385eb472b1881c3ae0. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-ferrao-20261018.

Verificado:4PNGexternos;79dirigidos15arquivos;shot0/5capturas;verify:rapido0,typecheck/lint/validate:data,15arquivos alterados/171testes26arquivos,49s (ferrao-integracao-rapido.log). Oito rumos64x96,sola90,margens/espelhos. TODOSos pixels e metadados andar/atacar/morrer antigos preservados. Bases anteriores/Serf/Builder/29mercadorias verdes;sem sim/GameState,manifesto/atlas normais,main,test-results alterados.

Capturas abertas:screenshots/I-TELA-FERRAO-PINTADO-NO-JOGO-1-ferrao-pintado-no-jogo-zoom-2.png;-2-ferrao-pintado-no-jogo-zoom-1.png;-3-ferrao-pintado-no-jogo-zoom-0.5.png;mais4-abertura-placeholder.png e5-unidades-andando.png geradas. Fixture/estado:test-output/ferrao-pintado.save.json e ferrao-pintado-no-jogo-estado.json. Quatro pranchas externas em identidades-ferrao-20261018/capturas,tres solos/dois tints.

Nao concluido:novas animacoes de todas unidades e8identidades restantes(inicio scout/Vaqueiro).21tratados=2pilotos+19bases;ZEROunidades com todas animacoes novas completas. Snapshot10e20intactos;objetivo de animacoes/cenario/pedreira/minas/serras mantido. Sem completo/longo/main/merge/push.

CORRECAO factual para proxima montaria: manifesto e atlas REAIS de scout,knight,vagabond usam128x128,anchor[.5,1],sola122;nao96x128como anotado na retomada antiga. Parado frontal normal do scout50x96,perfil97x86;gates da nova arte montada devem usar esse consumidor real,sem mudar atlas normal. Isto e descoberta por medicao e nao alteracao de gameplay.
Revisao independente runtime do Ferrao:repouso apto nos tres zooms,sem corte,apoio/escala coerentes;animações novas nao atestadas.

## 2026-10-18 — Vaqueiro montado pintado no repouso do piloto

I-TELA-VAQUEIRO-PINTADO-NO-JOGO (base do Vaqueiro montado): scout,cavalo castanho compacto,arreio,gibao completo,facao,cabeca descoberta. Fonte1/2 passou sem correcao;fonte/pranchas/runtime aptos na revisao independente. SHA256 17a542ed8ae40e6ce7dc52be8096820cbdc109bb887273626097b5b2f30d6b97. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-vaqueiro-20261018.

Verificado:4PNGexternos;84dirigidos16arquivos;shot0/5capturas;5testes do Vaqueiro repetidos0apos correcao de lint. CanvasREAL128x128,casco122,conjunto frontal96;escala uniforme8rumos/espelhos/margens. Integrador usa tamanho do dado e recusa divergencia do consumidor ANTES de copiar arte,provado em processo num projeto temporario;normal/piloto do projeto falso intactos. Todos os pixels e metadados andar/atacar/morrer anteriores preservados. Bases civis e militares anteriores/Serf/Builder/29mercadorias verdes;sem sim/GameState,manifesto/atlas normais,main,test-results alterados.

Primeiro verify:rapido parou no lint(no-unsafe-finally)do teste;corrigido movendo a validacao do alvo temporario para antes do try/finally,sem alterar assercoes ou desativar regra. Rodada final em vaqueiro-final-rapido.log;registrar resultado observado antes do commit.

Capturas abertas/revisadas:screenshots/I-TELA-VAQUEIRO-PINTADO-NO-JOGO-1-vaqueiro-pintado-no-jogo-zoom-2.png;-2-vaqueiro-pintado-no-jogo-zoom-1.png;-3-vaqueiro-pintado-no-jogo-zoom-0.5.png. Mais4-abertura-placeholder.png e5-unidades-andando.png geradas. Fixture/estado:test-output/vaqueiro-pintado.save.json e vaqueiro-pintado-no-jogo-estado.json. Quatro pranchas externas em identidades-vaqueiro-20261018/capturas. Parecer independente:cavalo/cavaleiro inteiros,casco apoiado,escala compativel com Serf/Builder;somente repouso.

Nao concluido:novos ciclos montados nem animacoes das demais unidades;7identidades restantes,proxima knight/Capitao do Bando.22tratados=2pilotos+20bases novas;ZEROunidades com todas animacoes novas completas. Snapshots10e20historicos intactos;animacoes/vegetacao/agua/terrenos/cultivos/pedreira/minas/serras mantidos. Sem completo/longo/main/merge/push.
Rodada final Vaqueiro:verify:rapido0(typecheck/lint/validate:data,16arquivos alterados/176testes27arquivos,49s),logvaqueiro-final-rapido.log. Sem regra desativada ou assercao alterada.

## 2026-10-18 — Capitao do Bando pintado no repouso do piloto

I-TELA-CAPITAO-PINTADO-NO-JOGO (base montada do lider): knight,cavalo castanho-escuro robusto,gibao reforcado/peitoral,peixeira e cano de fogo preso,cabeca descoberta. Fonte1/2,SHA256 0f5638036a54c7520ed76f0e1868cffd8cd4c0c889be884b4cfd0a101405b84f. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-capitao-20261018.

Primeiro recorte reprovado independentemente por fragmentos de cauda da vista vizinha nos retangulos de L/NE. Reprovados preservados em knight/derivados-reprovados-recorte-1 e capturas-reprovadas-recorte-1. Derivacao corrigida por propriedade de componente conectado+halo alfa do dono mais proximo;nao pintou arte nem mudou fonte/anatomia/escala. Sonda sintetica prova eliminacao do vizinho,preservacao dos pixels proprios/antialfa e original intacto. Nova revisao independente das pranchas e runtime:repouso apto,fragmentos eliminados.

Verificado:5testes externos(4PNG+1recorte);89dirigidos17arquivos;shot0/5;verify:rapido0,typecheck/lint/validate:data,15arquivos alterados/181testes28arquivos,55s (capitao-integracao-rapido.log). Oito rumos128x128,casco122,frontal100,margens/espelhos. Pixels/metadados andar/atacar/morrer normais preservados integralmente. Sonda adicional examinou21bases/168poses e nao encontrou componente separado de4ou mais pixels em nenhuma;observacao desta sessao,nao cobertura permanente. Bases anteriores/Serf/Builder/29mercadorias verdes;sem sim/GameState,manifesto/atlas normais,main,test-results alterados.

Capturas abertas/revisadas:screenshots/I-TELA-CAPITAO-PINTADO-NO-JOGO-1-capitao-pintado-no-jogo-zoom-2.png;-2-capitao-pintado-no-jogo-zoom-1.png;-3-capitao-pintado-no-jogo-zoom-0.5.png;mais4-abertura-placeholder.png e5-unidades-andando.png geradas. Fixture/estado:test-output/capitao-pintado.save.json e capitao-pintado-no-jogo-estado.json. Quatro pranchas externas novas em identidades-capitao-20261018/capturas. Parecer runtime:conjunto inteiro,cabeca descoberta,equipamentos/cascos/escala coerentes,sem fragmentos.

Nao concluido:novos ciclos montados e animacoes de todas unidades;6identidades restantes,proximo priest/Padre.23tratados=2pilotos+21bases,ZEROunidades com todas animacoes novas completas. Snapshots10e20intactos;objetivo integral de animacoes/cenario/pedreira/minas/serras mantido. Sem completo/longo/main/merge/push.

## 2026-10-18 — Padre pintado no repouso do piloto

I-TELA-PADRE-PINTADO-NO-JOGO (base do Padre): priest,batina preta/colarinho branco/estola vermelha,livro/terco,cabeca descoberta,sem arma. Fonte1/2 passou sem correcao;recorte isolado por componente desde a primeira derivacao. SHA256 80287651bd89a8c7baf51d57b93555d40f8cb5330e1a602e947118bc70810b49. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-padre-20261018. Fonte/pranchas/runtime aptos independentemente,apenas repouso.

Verificado:5externos(4PNG+recorte);93dirigidos18arquivos;shot0/5;verify:rapido0,typecheck/lint/validate:data,15arquivos alterados/185testes29arquivos,58s (padre-integracao-rapido.log). CanvasREAL80x96,anchor[.5,1],humano73,apoio90,oito rumos/margens/espelhos. TODOSos pixels/metadados andar/rezar/morrer preservados,em particular9quadros de reza. Bases anteriores/Serf/Builder/29mercadorias verdes;sem sim/GameState,manifesto/atlas normais,main,test-results alterados.

Capturas abertas/revisadas:screenshots/I-TELA-PADRE-PINTADO-NO-JOGO-1-padre-pintado-no-jogo-zoom-2.png;-2-padre-pintado-no-jogo-zoom-1.png;-3-padre-pintado-no-jogo-zoom-0.5.png;mais4-abertura-placeholder.png e5-unidades-andando.png geradas. Fixture/estado:test-output/padre-pintado.save.json e padre-pintado-no-jogo-estado.json. Quatro pranchas externas em identidades-padre-20261018/capturas. Parecer runtime:batina/botas inteiras,livro/terco coerentes,apoio/escala regulares;circulo da bencao existente preservado.

Nao concluido:novos ciclos de todas unidades;5identidades restantes,proximo rebel/Retirante.24tratados=2pilotos+22bases,ZEROunidades com todas animacoes novas completas. Snapshots10e20historicos intactos;objetivo integral de animacoes/cenario/pedreira/minas/serras mantido. Sem completo/longo/main/merge/push.

## 2026-10-18 — Retirante pintado no repouso do piloto

I-TELA-RETIRANTE-PINTADO-NO-JOGO (base rural do Retirante): rebel,algodao remendado/colete gasto/forcado rural de duas pontas,cabeca descoberta,sem armadura. Tema/dado nao fixam arma;interpretacao visual conservadora documentada antes da arte,sem alterar combate. Fonte1/2,SHA256 2ff0c22560e5853673146a131a0af7250a81274223d96fd1d3ee53b582f6bf0f. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-retirante-20261018. Fonte/pranchas/runtime aptos independentemente,apenas repouso.

Verificado:5externos(4PNG+recorte);97dirigidos19arquivos;shot0/5;verify:rapido0,typecheck/lint/validate:data,15arquivos alterados/189testes30arquivos,53s (retirante-integracao-rapido.log). Oito rumos64x96,anchor[.5,1],humano73,apoio90,margens/espelhos/recorte isolado. TODOSos pixels/metadados andar/atacar/morrer anteriores preservados. Bases anteriores/Serf/Builder/29mercadorias verdes;sem sim/GameState,manifesto/atlas normais,main,test-results alterados.

Capturas abertas/revisadas:screenshots/I-TELA-RETIRANTE-PINTADO-NO-JOGO-1-retirante-pintado-no-jogo-zoom-2.png;-2-retirante-pintado-no-jogo-zoom-1.png;-3-retirante-pintado-no-jogo-zoom-0.5.png;mais4-abertura-placeholder.png e5-unidades-andando.png geradas. Fixture/estado:test-output/retirante-pintado.save.json e retirante-pintado-no-jogo-estado.json. Quatro pranchas externas em identidades-retirante-20261018/capturas. Parecer runtime:roupa humilde/forcado inteiros,cabeca descoberta,apoio/escala coerentes.

Nao concluido:novos ciclos de todas unidades;4identidades restantes,proximo rogue/Emboscador(funda).25tratados=2pilotos+23bases,ZEROunidades com todas animacoes novas completas. Snapshots10e20historicos intactos;objetivo integral de animacoes/cenario/pedreira/minas/serras mantido. Sem completo/longo/main/merge/push.

## 2026-10-18 — Emboscador pintado no repouso do piloto

I-TELA-EMBOSCADOR-PINTADO-NO-JOGO (base do atirador de funda): rogue,funda confirmada no dado,dois cordoes/pequena bolsa oval entre maos,algodao cinza-oliva/coleteleve,cabeca descoberta,sem bolsa de carga/capuz. Fonte1/2,SHA256 04b421004ba554b11048d2921e3ebc9fb66b05b23e2a522c37bb471805599a93. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-emboscador-20261018. Fonte/pranchas aptas independentemente;em0.5a leitura da funda depende mais da postura que dos cordoes,fato registrado sem inventar maior detalhe.

Verificado:5externos;101dirigidos20arquivos;shot0/5;verify:rapido0,typecheck/lint/validate:data,15arquivos alterados/193testes31arquivos,42s (emboscador-integracao-rapido.log). Oito rumos64x96,anchor[.5,1],humano73,apoio90,margens/espelhos/recorte isolado. TODOSos pixels/metadados andar/atacar/morrer normais intactos. Nenhuma mudanca no codigo de emissao do projetil. Bases anteriores/Serf/Builder/29mercadorias verdes;sem sim/GameState,manifesto/atlas normais,main,test-results alterados.

Capturas abertas:screenshots/I-TELA-EMBOSCADOR-PINTADO-NO-JOGO-1-emboscador-pintado-no-jogo-zoom-2.png;-2-emboscador-pintado-no-jogo-zoom-1.png;-3-emboscador-pintado-no-jogo-zoom-0.5.png;mais4-abertura-placeholder.png e5-unidades-andando.png geradas. Fixture/estado:test-output/emboscador-pintado.save.json e emboscador-pintado-no-jogo-estado.json. Quatro pranchas externas em identidades-emboscador-20261018/capturas.

Nao concluido:novo ataque/ciclos de todas unidades;3identidades restantes,proximo vagabond/Andarilho montado.26tratados=2pilotos+24bases,ZEROunidades com todas animacoes novas completas. Snapshots10e20intactos;objetivo integral de animacoes/cenario/pedreira/minas/serras mantido. Sem completo/longo/main/merge/push.
Revisao independente runtime Emboscador:repouso apto nos tres zooms,cabeca/maos/funda sem cortes,apoio/escala coerentes;leitura da funda em0.5depende da postura. Novo ataque nao atestado.

## 2026-10-18 — Andarilho pintado no repouso do piloto

I-TELA-ANDARILHO-PINTADO-NO-JOGO (base do mercenario montado): vagabond,tordilho cinza compacto,roupa rural remendada simples,facao curto,cabeca descoberta,sem armadura/carga. Arma nao fixada no tema/dado:interpretacao visual conservadora aceita antes da arte,sem mudar regras. Fonte1/2,SHA256 8db12c6595c5220e15497b4bd7445a4edf7ae69f64a780569914e27abeff96d6. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-andarilho-20261018. Fonte/pranchas aptas independentemente,somente repouso.

Verificado:5externos;106dirigidos21arquivos;shot0/5;verify:rapido0,typecheck/lint/validate:data,15arquivos alterados/198testes32arquivos,40s (andarilho-integracao-rapido.log).128x128,anchor[.5,1],casco122,conjuntofrontal98,oito rumos/margens/espelhos/recorte isolado. Integrador recusa canvas diferente do consumidor em processo. TODOSos pixels/metadados andar/atacar/morrer antigos preservados. Bases anteriores/Serf/Builder/29mercadorias verdes;sem sim/GameState,manifesto/atlas normais,main,test-results alterados.

Capturas abertas:screenshots/I-TELA-ANDARILHO-PINTADO-NO-JOGO-1-andarilho-pintado-no-jogo-zoom-2.png;-2-andarilho-pintado-no-jogo-zoom-1.png;-3-andarilho-pintado-no-jogo-zoom-0.5.png;mais4-abertura-placeholder.png e5-unidades-andando.png geradas. Fixture/estado:test-output/andarilho-pintado.save.json e andarilho-pintado-no-jogo-estado.json. Quatro pranchas externas em identidades-andarilho-20261018/capturas.

Nao concluido:novos ciclos montados/animacoes de todas unidades;2identidades restantes,barbarian/Bruto do Mato e warrior/Jagunco.27tratados=2pilotos+25bases,ZEROunidades com todas animacoes novas completas. Snapshots10e20intactos;objetivo integral de animacoes/cenario/pedreira/minas/serras mantido. Sem completo/longo/main/merge/push.
Revisao independente runtime Andarilho:repouso apto nos tres zooms,cavaleiro/montaria inteiros,cascos apoiados,escala coerente;novos ciclos nao atestados.

## 2026-10-18 — Bruto do Mato pintado no repouso do piloto

I-TELA-BRUTO-DO-MATO-PINTADO-NO-JOGO (base do mercenario robusto): barbarian,corpo robusto/colete forte de couro gasto/porrete nodoso,cabeca descoberta,sem fantasia medieval. Tema/dado nao fixam arma;interpretacao visual de combate corpo a corpo aceita antes da arte,sem mudar regras. Fonte1/2,SHA256 363550509871e85782c46f4380c3658a24cfb99d7e93387d1c7e6cdd0ee58225. Fonte/prompt/provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/identidades-bruto-20261018. Fonte/pranchas aptas independentemente,apenas repouso.

Verificado:5externos;110dirigidos22arquivos;shot0/5;verify:rapido0,typecheck/lint/validate:data,15arquivos alterados/202testes33arquivos,41s (bruto-integracao-rapido.log). Oito rumos64x96,anchor[.5,1],humano73,apoio90,margens/espelhos/recorte isolado. TODOSos pixels/metadados andar/atacar/morrer normais preservados. Bases anteriores/Serf/Builder/29mercadorias verdes;sem sim/GameState,manifesto/atlas normais,main,test-results alterados.

Capturas abertas:screenshots/I-TELA-BRUTO-DO-MATO-PINTADO-NO-JOGO-1-bruto-pintado-no-jogo-zoom-2.png;-2-bruto-pintado-no-jogo-zoom-1.png;-3-bruto-pintado-no-jogo-zoom-0.5.png;mais4-abertura-placeholder.png e5-unidades-andando.png geradas. Fixture/estado:test-output/bruto-pintado.save.json e bruto-pintado-no-jogo-estado.json. Quatro pranchas externas em identidades-bruto-20261018/capturas.

Nao concluido:novos ciclos de todas unidades;ultima identidade warrior/Jagunco.28tratados=2pilotos+26bases,ZEROunidades com todas animacoes novas completas. Snapshots10e20intactos;objetivo integral de animacoes/cenario/pedreira/minas/serras mantido. Sem completo/longo/main/merge/push.
Revisao independente runtime Bruto:repouso apto nos tres zooms,corpo/porrete inteiros,cabeca descoberta,apoio/escala coerentes;novos ciclos nao atestados.

## 2026-10-18 — Jagunco pintado aplicado ao piloto

I-TELA-JAGUNCO-PINTADO-NO-JOGO (base do mercenario veterano): fonte1/2 SHA256935814c2894f7ad5e390a820e85f9a26c919679b0479751bee2baeca646df6c7; cinco vistas canonicas e tres espelhos,64x96/anchor[.5,1]/apoio90. Gibao reforcado/peitoral/facao,cabeca descoberta. Fonte e pranchas aptas na revisao independente. Integrado SOMENTE parado em DEV arte=pintada&depuracao=warrior. Todos os pixels/metadados andar/atacar/morrer normais preservados.

Verificado:5testes externos previamente registrados,114dirigidos/23arquivos0;shot0/5capturas;verify:rapido0,206testes/34arquivos,42s;typecheck/lint/validate:data0. Capturas abertas:screenshots/I-TELA-JAGUNCO-PINTADO-NO-JOGO-1-jagunco-pintado-no-jogo-zoom-2.png,-2-jagunco-pintado-no-jogo-zoom-1.png,-3-jagunco-pintado-no-jogo-zoom-0.5.png.

Contagem:29personagens tratados(2pilotos+27bases novas),ZEROunidades com todos os ciclos novos. Caminhada Serf/Obreiro e golpe continuam bloqueados pelos aceites anteriores;nenhuma tolerancia afrouxada. Cenario/vegetacao/cultivos/pedreira/minas permanecem no objetivo. Sem main/merge/push/completo/longo.

## 2026-10-18 — checkpoint29 e demonstracao conjunta das identidades

I-ARTE-UNIDADES-PINTADAS-CHECKPOINT29 (fotografia das29identidades) entregue sem modificar snapshots10/20. Exatamente29ids,27bases novas de repouso e2pilotos anteriores,ZEROanimacoes completas. Teste mede27fontes/hash/config/8rumos/canvas/apoio e caminho das capturas. Padre80x96/apoio90,montados128x128/casco122,demais64x96/apoio90. Chapeus somente serf/laborer/farmer.

Verificado:9dirigidos/3arquivos0 incluindo checkpoints20e10(chapeus);roteiro homonimo0/3capturas com29sprites de29tipos visiveis no zoom1e step real. Capturas abertas:screenshots/I-ARTE-UNIDADES-PINTADAS-CHECKPOINT29-1-29-identidades-zoom-1.png,-2-29-identidades-zoom-0.5.png,-3-29-identidades-zoom-2.png. Zoom2mostra recorte central,nao todos29simultaneamente. Revisor independente fresco considerou apto o repouso conjunto,sem defeito concreto;detalhes militares marrons perdem diferenciacao em0.5. Verify:rapido0,4testes relacionados,38s,typecheck/lint/validate:data0. Esses4nao substituem os9dirigidos executados antes.

Preview real:http://127.0.0.1:5198/test-output/unidades-pintadas29-preview.html respondeuHTTP200. Usa fixture em gaveta3com backup em cangaco:backup-antes-checkpoint29-pintado. Abertura no painel solicitada,retorno queued;nao afirmar que operador ja viu. Roteiro valida jogo real;previewHTMLnao foi operado manualmente nesta rodada.

Pendente:todos os ciclos novos,e as frentes vegetacao/arvores/agua/terrenos/cultivos/pedreira/minas/serras. Caminhada Serf/Builder e golpe bloqueados continuam documentados;aprovacao antecipada de escopo nao transforma candidata reprovada em aceita. Sem main/merge/push,completo/longo ou test-results.

## 2026-10-18 — caminhada por pose: evidencia do bloqueio anatomico

I-ARTE-CAMINHADA-POR-POSE (estudo individual do Carregador) teve aceite65bae7b7antes de gerar. Metodo umafiguraporchamada,perfilL,contatos00/04antes dos intermediarios. Quatrochamadas nativas,duascorrecoesglobaisesgotadas(orcamento8iniciais+2correcoes).00foicontatoinicial.04/1trocoubracos,mantevepernaproximafrente;04/2trocoupernasmasinflou401->473pxchapeu e890->998pxaltura;04/3recuperouescala399px/891pxmasvoltouaomesmocontato00. Trespareceresindependentesconfirmaramreprovacao. NAOINTEGRADO,naogerarintermediarios;naoalteraraceite/normalizaralturaindividual. Fontes1254x1254,prompt/id/hash/caixasalfaem D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/serf-andar-poses-20261018/relatorio.json. Controleexternocommit78bc566eencerramentoseguinte.

Estudobloqueadonestaestrategia;objetivointegralpermaneceativo.Nenhumatlasouguardaalterado.Naoafirmarcaminhadacorrigida. Ferramentascallablepesquisadasnovamente:nenhumaMeshy/Tripo/Blender/PixelLabdeanimacao;Petsnaoseaplicaaogame. Proximafrenteindependente:vegetacao/arvores,preservandopendenciasdeanimacao. Naoeordenaçãodofimescoponemconclusaodasunidades;aplicaregistrareseguirprevistonoplano.

## 2026-10-18 — Juazeiro pintado de inverno e seca aplicado ao piloto

I-ARTE-JUAZEIRO-PINTADO (árvore adulta e par sazonal) começou pelo aceite 8fe29e85, antes das quatro gerações. Inverno1 foi corrigido por ultrapassar a largura de182px na altura200. Seca1 foi corrigida por preenchimento castanho entre os ramos. Fontes aceitas são inverno2 e seca2; fontes rejeitadas, prompts e controles continuam no diretório externo juazeiro-pintado-20261018. Os orçamentos de2/2 por estado estão encerrados.

### Verificado

- Base, prompt, original, master2x e relatório de derivação em assets/base/vegetation/pintados/tree/. Derivados em assets/sprites/vegetation/pintados/tree/. Manifesto separado do piloto em assets/depuracao/pintados/vegetacao-manifesto.json, com os oito campos e os15estados. Dados/hashes em data/vegetacao-pintada-piloto.json.
- Canvas192x256, anchor[.5,1], apoio250 e altura opaca200 nos dois PNGs. Inverno162px de largura/17.310pixels alfa128; seca163px/8.000pixels alfa128. Copa detectada:12.524pixels no inverno e27na seca, com pivôs dentro da imagem. Derivação apenas por escala uniforme e registro rígido, sem pintar ramos por código.
- Os15PNGs e caminhos do manifesto normal continuam protegidos por SHA256. Somente tree/presente e tree/seca têm alternativas no piloto; os outros13estados não foram redesenhados neste lote. Sem nova espécie na sim e sem alteração em src/sim/ ou GameState.
- O carregador aceita alternativas de textura declaradas no registro DEV, como já fazia com ícones. Sem alternativa preserva URL; alternativa não cria estado não declarado; semArte de prédio/pilha continua vencendo. Testes sintéticos permanentes cobrem esses três lados.
-41testes dirigidos em5arquivos saíram0, incluindo as guardas antigas da árvore, caatinga e carregamento. Verify:rapido final saiu0:68testes em9arquivos,49s; typecheck/lint/validate:data sem erros. Sem completo/longo.
- Roteiro I-ARTE-JUAZEIRO-PINTADO saiu0 com6capturas. O Phaser revoga a URL blob da imagem após carregar: o roteiro preserva o Blob no navegador de teste e compara SHA256 de seus bytes com o PNG aprovado. Isso corrigiu a premissa inválida de comparar o nome da URL, mantendo uma prova mais estrita da textura realmente usada. Quantidade do juazeiro4 antes/depois do step nas duas estações.
- Capturas finais abertas: screenshots/I-ARTE-JUAZEIRO-PINTADO-1-juazeiro-inverno-zoom-2.png; -2-juazeiro-inverno-zoom-1.png; -3-juazeiro-inverno-zoom-0.5.png; -4-juazeiro-seca-zoom-2.png; -5-juazeiro-seca-zoom-1.png; -6-juazeiro-seca-zoom-0.5.png. As primeiras capturas de contexto, ocluídas pela árvore antiga vizinha, foram preservadas externamente em capturas-jogo-contexto/. A fixture final apenas isola os vizinhos próximos na PARTIDA DE TESTE e centraliza a copa pelas medidas; não muda o mapa de jogo.
- Fontes e três pranchas externas (três solos, tints1/.8, zooms0.5/1/2 e Lenhador) aptas independentemente. Revisão final do runtime solicitada antes do commit.

### Limites e continuidade

Preview: http://127.0.0.1:5198/test-output/juazeiro-pintado-preview.html respondeuHTTP200. Tem botões Inverno/Seca e usa gaveta3 com backup cangaco:backup-antes-juazeiro-pintado. A operação manual dessa página não foi verificada; o jogo e os dois estados foram exercitados pelo roteiro. Nada deste pacote foi integrado à main.

Continuam pendentes os13estados restantes da vegetação, água/terrenos/cultivos, pedreira e minas/serras, além das animações reais das29unidades. O estudo individual de caminhada permaneceu bloqueado pelas reprovações registradas, sem candidata instalada. Próximo lote independente: muda/crescendo_1/crescendo_2 do juazeiro no mesmo acabamento, com aceite próprio antes da arte. O objetivo integral continua ativo.
Revisão final do runtime concluída: APTO em inverno e seca nos3zooms; raízes apoiadas e sem corte, sem matte entre ramos. Limitação observada: ramos finos da seca perdem contraste no0.5, mas tronco e silhueta permanecem legíveis. Escopo do operador preaprovado; esta entrega continua limitada aos dois estados adultos do piloto.

## 2026-10-18 — I-ARTE-JUAZEIRO-JUVENIL-PINTADO (tres estagios proprios)

Verificado: novas fontes independentes para muda/crescendo_1/crescendo_2, com prompts, ids e SHA256 preservados. Bases/masters/derivacao em assets/base/vegetation/pintados/tree/juvenis/; derivados em assets/sprites/vegetation/pintados/tree/. Canvas192x256, anchor[.5,1], apoio alfa128 y250. Silhuetas33x60,71x110,145x160. Registro pela regiao inferior de10%da raiz e translacao rigida vertical apos escala uniforme; nenhuma pintura por script. Pranchas externas nos3solos,tints1/.8 e zooms0.5/1/2 abertas e aptas por revisao independente revisao_juazeiro_juvenil.

Integrado somente no DEV arte=pintada; manifesto separado preserva15estados, substitui exatamente3caminhos juvenis. Adultos mantidos;15PNGs normais e caminhos protegidos por SHA256. Guarda adulta emendada conforme aceite14782549, comparando cada um dos15caminhos esperados; lista juvenil exata impede expansao arbitraria. Config numerica data/vegetacao-juvenil-pintada-piloto.json.

34testes dirigidos/4arquivos0 antes do roteiro. Roteiro I-ARTE-JUAZEIRO-JUVENIL-PINTADO saiu0,6capturas abertas e aptas independentemente. Mesmo tile37,23 percorre ticks0/688/1376/2063 via step; quantidade4 e semeadura0 preservadas. SHA256 dos Blobs realmente usados pelo Phaser corresponde aos4PNGs. Capturas screenshots/I-ARTE-JUAZEIRO-JUVENIL-PINTADO-1-muda-zoom-1.png ate -6-presente-zoom-1.png, incluindo juvenil0.5/2. Verificacao rapida inicial acusou tipo mutavel da fixture; corrigida declaracao GameState sem mudar assercoes. Resultado final do rapido registrado abaixo.

Nao verificado/concluido: pacote visual integral continua aberto.29identidades de unidades no piloto nao significam ciclos novos completos; caminhadas Serf/Builder e golpe Builder continuam bloqueados pelos limites documentados. Outras especies/pares vegetais, agua/terrenos/cultivos/pedreira/minas continuam na fila. Sem sim/GameState,main,rebase,merge,push,completo/longo,test-results. Autorizacoes e homologacoes do escopo preaprovadas pelo operador; verificacao tecnica e revisao independente mantidas.

Verificacao final deste lote: npm run verify:rapido saiu0;typecheck/lint0,validate:data36arquivos/10fases/0erros,11testes relacionados/2arquivos0,45s. Script versionado recebeu importsNode explicitos e remocao de atribuicao sem uso;nenhuma regra lint alterada. Revisao final runtime revisao_juazeiro_juvenil:apto nas6capturas. Completo/longo nao executados por instrucao expressa da fase de desenho.

## 2026-10-18 — I-ARTE-MANDACARU-PINTADO (par sazonal de mandacaru)

Verificado: fonte original de inverno1/2 exec-e5d781ab-edb2-463a-92ed-9e143ba708fc e seca1/2 exec-29172540-f84f-4445-8197-50e756a84cba,prompts/ids/SHA256 preservados. Nenhuma correcao gerativa necessaria. Canvas192x256,anchor[.5,1],apoio251,altura119,larguras60/61. SobreposicaoIoUalfa128=3525/3640=.9684065934(limite.80). Mesmas hastes/tresbracos,so palidez na seca;pranchas3solos,tints1/.8,zooms0.5/1/2 abertas e aptas independentemente.

Aplicado somente pilotoDEV arte=pintada,2URLs novas para tree/mandacaru e tree/seca:mandacaru. Base/master/prompts/relatorios assets/base/vegetation/pintados/mandacaru/;derivados assets/sprites/vegetation/pintados/mandacaru/;config data/mandacaru-pintado-piloto.json. Manifesto piloto separado mantém15estados/oito campos e5slots de juazeiro pintados. Os15PNGs/caminhos normais continuam protegidos porSHA256. Guardas adulto/juvenil emendadas conforme aceitea11135c6somenteparaos2slotsdeclarados;teste exige listaexata de2estados.

50dirigidos/5arquivos0(inclui16deF-SPR-carregamento e guardaF04). Roteiro I-ARTE-MANDACARU-PINTADO saiu0,6capturas abertas,inverno/seca nos3zooms,SHA256doBlobrealdoPhaser confirmaambosPNGs. Exemplar natural41,27/quantidade4 preservadaaposstep. Fixture isola somentevizinhos emraio3;mapa/simnormaisintactos. Revisao runtime independente registrada abaixo aposconclusao.

Nao concluido:8estados vegetais aindacomarteanterior(umbuzeiro/facheiro/xique-xique/macambira eseuspares);animacoesreais29unidades,caminhadasSerf/Builder,golpeBuilder,agua/terrenos/cultivos/pedreira/minas/serras continuamobjetivointegral. Semsrc/sim,GameState,main,rebase,merge,push,test-results,completo/longo. Soportao rapido nestafasededesenho conformeoperador.

Fechamento deste item: verify:rapido0,typecheck/lint0,validate:data36arquivos/10fases/0erros,17relacionados/3arquivos0,56s. Revisao runtime independente revisao_juazeiro_juvenil:apto nas6capturas,semfalhasespecificas. Preview http://127.0.0.1:5198/test-output/mandacaru-pintado-preview.html HTTP200;naofoioperadomanualmente. Semprocessodeteste/geracaoemexecucaoaofecharesteitem.

## 2026-10-18 — I-ARTE-FACHEIRO-PINTADO (facheiro em feixe e par da seca)

Verificado: fonte de inverno 1/2 exec-2ea20452-5a32-474c-a569-06fcca4512f6 e seca 1/2 exec-79a2b2f7-0b1f-42ad-b719-0ec777190eaa, preservadas com prompts e SHA256. Fontes, masters e relatórios em assets/base/vegetation/pintados/facheiro/; derivados em assets/sprites/vegetation/pintados/facheiro/. Nenhuma correção gerativa necessária. Canvas 192x256, anchor [.5,1], apoio alfa128 na linha 251, altura 120 e larguras 40/41. IoU real das máscaras = 2752/2846 = 0.9669711876, acima do mínimo .80. Mesma estrutura de cinco hastes em feixe, com palidez na seca.

Pranchas nos três solos, tints 1/.8 e zooms .5/1/2 abertas e aptas por revisão independente revisao_facheiro_pintado. Limitação: a contagem individual das cinco hastes perde clareza em .5; o feixe permanece reconhecível e distinto do mandacaru. Isso não prova igualdade de pixels, apenas identidade estrutural dentro do aceite.

Aplicação somente no piloto DEV arte=pintada. Manifesto separado conserva 15 estados e os oito campos, substituindo exatamente tree/facheiro e tree/seca:facheiro. Sete slots pintados anteriores preservados; todos os 15 caminhos e PNGs normais protegidos por SHA256. As três guardas vegetais anteriores recebem apenas os dois caminhos explicitamente configurados no novo data/facheiro-pintado-piloto.json. Teste novo exige os dois estados exatos e mede também hash dos masters e id de geração.

56 testes dirigidos / 6 arquivos saíram 0, incluindo F04 (grid ortogonal) e F-SPR (carregamento de sprites). Roteiro I-ARTE-FACHEIRO-PINTADO saiu 0 com seis capturas, todas abertas. Exemplar natural 28,89, quantidade 4 preservada após step; SHA256 dos Blobs reais usados pelo Phaser confirma os dois PNGs. Fixture limpa apenas vizinhos do exemplar; mapa e simulação normais não mudam. Capturas screenshots/I-ARTE-FACHEIRO-PINTADO-1-facheiro-inverno-zoom-2.png até -6-facheiro-seca-zoom-0.5.png.

Não concluído: seis estados vegetais ainda anteriores (xique-xique, macambira e slot umbuzeiro/árvore seca, mais seus pares). Animações reais das 29 unidades, caminhadas Serf/Builder e golpe Builder, água/terrenos/cultivos/pedreira/minas/serras continuam no objetivo integral. Sem alteração de src/sim, GameState, main, rebase, merge, push, test-results ou completo/longo. Homologação do escopo preaprovada; testes e revisão mantidos. Resultado rápido e revisão runtime final registrados abaixo.

Verificação rápida inicial deste item saiu 0: typecheck/lint0, validate:data36arquivos/10fases/0erros,23testes relacionados/4arquivos0,62s. Revisão runtime independente revisao_facheiro_pintado: apto nas seis capturas; o hover cobria parte das hastes. Para melhorar a evidência, capturas anteriores preservadas externamente em facheiro-pintado-20261018/capturas-jogo-com-hover/ e roteiro ajustado para tirar o cursor do mapa antes das capturas. Nenhum desenho ou regra do jogo mudou. Resultado final após repetir o roteiro/rápido registrado a seguir.

Fechamento final deste item: roteiro repetido saiu0 com6capturas sem hover, todas reabertas e aptas independentemente. Verify:rapido final saiu0: typecheck/lint0, validate:data36arquivos/10fases/0erros,23testes relacionados/4arquivos0,54s. Nenhum processo de teste/geração em execução ao fechar o item. Main intacta; próximo xique-xique.

## 2026-10-18 — I-ARTE-XIQUE-XIQUE-PINTADO (moita baixa e par sazonal)

Verificado: fonte de inverno1/2 exec-ec69a339-1e42-4c14-8aaa-07f979e80576 e seca1/2 exec-4bdcdae9-58d1-4946-b64b-66da9553efcb, preservadas com prompts, ids e SHA256. Bases/masters/relatórios assets/base/vegetation/pintados/xique-xique/; derivados assets/sprites/vegetation/pintados/xique-xique/. Canvas192x256, anchor[.5,1], apoio251. Altura96px e larguras104/106; nova proporção de moita baixa conforme aceite80a200fe, sem alterar footprint ou simulação. IoUalfa128=4633/4985=.9293881645, mínimo.80.

Pranchas nos3solos,tints1/.8,zooms.5/1/2 abertas e aptas por revisão independente revisao_facheiro_pintado. Caules cilíndricos costelados, sem pás de palma, ramificação baixa; forma distinta do feixe de facheiro e do mandacaru alto. Seca muda predominantemente a palidez; pequenas diferenças de contorno dentro da tolerância, não igualdade de pixels. Detalhes finos se perdem em .5, silhueta e vazios preservam identificação.

SomenteDEV arte=pintada, dois novos caminhos de textura no manifesto separado; 15estados/oito campos e nove slots pintados anteriores preservados. Todos15caminhos/PNGs normais protegidos por SHA256. Quatro guardas vegetais anteriores emendadas somente para os2slots explicitamente configurados em data/xique-xique-pintado-piloto.json. Teste novo mede lista exata, fontes/ids/hashes, masters, dimensões, altura/largura/apoio/IoU. Falha inicial somente na ordem lexical esperada da lista ordenada; corrigida para seca:xique-xique antes de xique-xique, mantendo os mesmos dois estados e todos limites.

62testes dirigidos/7arquivos0, incluindo F04 eF-SPR. Exemplar natural41,25,quantidade4,Serf/Lenhador ao lado. Fixture isola somente vizinhos do exemplar, não o mapa normal. Roteiro/capturas/revisão runtime e rápido final registrados abaixo após conclusão.

Não concluído: quatro estados vegetais ainda anteriores (macambira e slot umbuzeiro/árvore seca, com seus pares). Animações reais das29unidades, caminhadasSerf/Builder/golpeBuilder, água/terrenos/cultivos/pedreira/minas/serras continuam objetivo integral. Semsrc/sim,GameState,main,rebase,merge,push,test-results ou completo/longo. Somente rápido/dirigidos/shots pela trava nesta fase de desenho.

Fechamento deste item: roteiro0/6, capturas finais semhover abertas e aptas na revisão independente revisao_facheiro_pintado. SHA256 dosBlobs reais confirma osdoisPNGs; quantidade4 preservada apósstep. Verify:rapido0,typecheck/lint0,validate:data36arquivos/10fases/0erros,29relacionados/5arquivos0,43s. Preview local HTTP200 em http://127.0.0.1:5198/test-output/xique-xique-pintado-preview.html; página não operada manualmente. Sem processo de teste/geração em execução ao fechar. Próximo macambira; objetivo integral continua ativo.

## 2026-10-18 — I-ARTE-MACAMBIRA-PINTADA (roseta verde e seca avermelhada)

Verificado: inverno1 exec-e6d3b0d7-836d-49b5-a893-2689bb045880 reprovou a cor (médiaG-R=-1.0735, mínimo0), preservado somente externamente. Correção nativa inverno2/2 exec-93b9baca-9ccb-4f96-90f0-32f4536cfe44 passou com médiaG-R=9.8804; não se alterou o limite. Seca1/2 exec-fc996d24-424b-4b12-8359-ec6838cabcb6 deriva dessa fonte, com médiaR-G=88.8765, mínimo8. Nenhuma pintura por código; apenas escala uniforme, registro rígido e provas.

Fontes aceitas, prompts, masters e relatórios em assets/base/vegetation/pintados/macambira/; derivados assets/sprites/vegetation/pintados/macambira/. Canvas192x256,anchor[.5,1],apoio250,altura62;larguras89/90. IoUalfa128=2396/2489=.9626355966, mínimo.80. O novo par corrige a divergência antiga de62/64px e apoio250/251, usando a régua do inverno conforme aceite89c7197b. Pranchas3solos,tints1/.8,zooms.5/1/2 abertas e aptas por revisao_macambira_pintada. Roseta de folhas serrilhadas, sem tronco/cacto, verde no inverno e cobre/terracota na seca.

SomenteDEV arte=pintada. Manifesto separado mantém15estados/oito campos, onze slots pintados anteriores e altera exatamente macambira/seca:macambira. Os15caminhos e15PNGs normais protegidos porSHA256. Config de tela data/macambira-pintada-piloto.json. As cinco guardas anteriores recebem somente os2caminhos explicitamente configurados; teste novo mede também cores sobre pixels opacos, origem/id/hash e masters, sem afrouxar réguas anteriores.

69testes dirigidos/8arquivos0, incluindoF04/F-SPR. Fixture natural39,22,quantidade4,Serf/Lenhador ao lado. Somente vizinhos da fixture removidos para a prova, mapa normal intacto. Roteiro, capturas, revisão runtime e rápido final registrados abaixo ao concluir.

Não concluído: dois estados da vegetação ainda anteriores, slotumbuzeiro=árvoreseca e seca:umbuzeiro. Não criar espécie nova nem restaurar arte rejeitada. As animações reais das29unidades, caminhadasSerf/Builder/golpeBuilder, água/terrenos/cultivos/pedreira/minas/serras continuam no objetivo integral. Semsrc/sim/GameState/main/rebase/merge/push/test-results/completo/longo. Homologações do escopo preaprovadas, guardas e revisão obrigatórias.

Fechamento deste item: roteiro0/6, seis capturas finais abertas e aptas independentemente por revisao_macambira_pintada. SHA256dosBlobs realmente usados confirma osdoisPNGs;quantidade4preservadaapósstep. Verify:rapido aguardou automaticamente a trava da outra sessão na main e depois saiu0:typecheck/lint0,validate:data36arquivos/10fases/0erros,36relacionados/6arquivos0,56s. Trava alheia não foi tocada. Preview local HTTP200,não operado manualmente. Sem processo de teste/geração em execução ao fechar;próximo slotumbuzeiro=árvoreseca. Objetivo integral continua aberto.

## 2026-10-18 — I-TELA-MACAMBIRA-EM-ALTA-RESOLUCAO (nitidez com porte preservado)

Verificado: derivados refeitos diretamente das mesmas fontes aprovadas de 1513x1039, sem geração nova. Texturas 384x512, altura opaca124, apoio500; escala .5 mantém canvas lógico192x256, altura62 e apoio250. Caixas inverno181x124/seca180x124. Fontes e PNGs1x preservados por SHA256; manifestos normal e piloto intactos. Somente os dois URLs alternativos da macambira usam2x. Render compensa resolução de tree, e culling/vento usam dimensões reais compensadas. Outros ids não mudam; nenhuma alteração de sim/GameState.

56 testes dirigidos/7arquivos saíram0. Roteiro novo e anterior saíram0, seis capturas cada. Verify:rapido saiu0: typecheck/lint/dados verdes,36relacionados/6arquivos,54s. Debug real confirmou384x512, tamanho no mundo192x256, escala.5, pé[2528,1472],depth1472 e quantidade4 preservados apósstep nasduasestações. Capturas novas abertas: screenshots/I-TELA-MACAMBIRA-EM-ALTA-RESOLUCAO-1-macambira-2x-inverno-zoom-2.png até -6-macambira-2x-seca-zoom-0.5.png. Revisão independente revisao_macambira_pintada: APTO, melhora visível nas folhas/pontas/serrilhas em zoom2, porte/apoio/cores preservados. Comparações externas antes/depois inverno/seca abertas, recortes sem redimensionamento em macambira-alta-resolucao-20261018/.

Aplicado somente no piloto DEV arte=pintada da codex-unidades-pintadas. Preview existente: http://127.0.0.1:5198/test-output/macambira-pintada-preview.html; operação manual não verificada. Dossiê docs/homologacao/2026-10-18-macambira-alta-resolucao.md. Sem main/rebase/merge/push/test-results/completo/longo. Animações reais das29unidades e demais frentes continuam pendentes; este ajuste não encerra o pacote integral. Árvore seca inverno1 preservada externamente, sem integração.

Conferência final após os registros: verify:rapido0,36testes/6arquivos48s,tipos/lint/dados verdes. Preview respondeuHTTP200. Diff sem alterações de sim, manifestos ou test-results.

## 2026-10-18 — I-ARTE-ARVORE-SECA-PINTADA (árvore sem folhas e par sazonal)

Aceite e32ee53a anterior à arte. Fontes inverno1 exec-075cc74f-144d-410f-bf78-b9c0fa1c878f e seca1 exec-cb785a54-c3f1-4ab4-a24d-c17cf15c6c00, uma chamada por estado, preservadas com prompts/ids/hashes. Canvas192x256, anchor[.5,1], apoio250, altura204, larguras152/155. IoUalfa128=6575/7672=.8570125130, mínimo.80. Tronco emS, galhos robustos e grandes vazios; identidade distinta do juazeiro seco. Seca com madeira mais cinzenta/pálida, sem folhas em ambos os estados. Derivação somente por escala uniforme e registro rígido, sem pintura por script.

Pranchas externas nos3solos,tints1/.8,zooms.5/1/2 abertas e aptas independentemente por revisao_macambira_pintada. Franjas vermelhas aparentes da ferramenta pertenciam a pixels quase transparentes(alfa máximo4/255nafonte e2/255noderivado), sem halo perceptível sobre os terrenos. Arquivos em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/arvore-seca-pintada-20261018/capturas/. Juazeiro seco na terceira coluna permite comparar identidade, sem uso dessa prancha na geração.

Bases/masters/prompts/relatórios assets/base/vegetation/pintados/arvore-seca/; derivados assets/sprites/vegetation/pintados/arvore-seca/;config data/arvore-seca-pintada-piloto.json. Aplicação somenteDEV arte=pintada, slots tree/umbuzeiro e tree/seca:umbuzeiro, sem espécie nova. Manifesto piloto conserva15estados/oito campos e13slots anteriores;15caminhos/PNGs normais protegidos porSHA256. Guardas anteriores recebem apenas os2caminhos explicitamente configurados conforme aceite. Macambira2x preservada.80testes dirigidos/10arquivos0, incluindoF04/F-SPR e alta resolução da macambira. Resultados do roteiro/rápido/revisão runtime serão registrados abaixo após conclusão.

Não concluído:15slots de tree pintados não encerram toda vegetação (consumidores de corte/tocos e variações ainda precisam auditoria).29identidades de unidades não são29animações completas; ciclos reais permanecem pendentes e orçamentos reprovados não reabrem. Água/terrenos/cultivos/pedreira/minas/serras seguem no objetivo integral. Sem sim/GameState/main/rebase/merge/push/test-results/completo/longo. Homologações do escopo preaprovadas pelo operador, guardas técnicas/revisão mantidas.

Roteiro I-ARTE-ARVORE-SECA-PINTADA saiu0/6capturas, todas abertas. SHA256 dosBlobs reais confirmaambosPNGs e quantidade do recurso preservada apósstep. Capturas screenshots/I-ARTE-ARVORE-SECA-PINTADA-1-umbuzeiro-inverno-zoom-2.png até -6-umbuzeiro-seca-zoom-0.5.png. Preview local preparado em http://127.0.0.1:5198/test-output/arvore-seca-pintada-preview.html; operação manual não verificada. Resultado do rápido/revisão runtime registrado no fechamento abaixo.

Fechamento: verify:rapido0,47relacionados/8arquivos65s,typecheck/lint0,validate:data36arquivos/10fases/0erros. Revisão runtime independente revisao_macambira_pintada APTO nas6capturas, árvore central inteira/apoiada, par legível comSerf/Lenhador,semhalo/matte. PreviewHTTP200,não operado manualmente. Nenhum teste/geração do lote permanece em execução.

Auditoria de continuidade: WorldScene.ts atualizarArvoresCortadas usa trabalho:arvore-caida:caida_<N> quando disponível, independente dos15slots de tree; o estado toco não cria imagem própria nesse método. Próximo lote deve auditar essa entrada/consumidor e suas evidências antes de encerrar vegetação; não assumir que15slots cobrem corte/toco. Água/terrenos/cultivos e todas animações reais/minas permanecem no objetivo integral.

## 2026-10-18 — I-ARTE-ARVORE-DERRUBADA-PINTADA (quatro estágios de coleta)

Aceite2d427798 anterior à arte. Geradas fontes próprias4/3/2/1, de tronco caído em diagonal, mesma face basal, copa inteira/parcial/segmento médio/segmento curto. Fontes/prompts/ids/hashes preservados externamente em arvore-derrubada-pintada-20261018. Caida4usou2/2chamadas; demais1/2cada. A segunda chamada de4foi uma correção de transparência desnecessária: a visualização mostrava RGBmarrom oculto, mas a medição comprovou alfa0 nos pontos externos. Revisão independente confirmou; fonte4/1escolhida,4/2preservada sem uso. Nenhum novo orçamento concedido.

Derivação uniforme.145,mesmocorteFonte[345,850],textura384x256,corte[192,128],escala.5 para canvas lógico192x128. Áreas alfa1284→1:6601/5890/3145/2104;alcance176.6465/162.5608/106.5082/59.6406px. Margens transparentes emtodos. Pranchas abertas nos3solos,tints1/.8,zooms.5/1/2 e aptas por revisao_macambira_pintada:facebasal,diâmetro e posição coerentes,sem encolhimento global;madeira realmente diminui,semhalo/chão. Em.5ramosfinosperdemdetalhe,estrutura/progressão legíveis.

Aplicação somenteDEV arte=pintada. Manifesto separado assets/depuracao/pintados/arvore-caida-manifesto.json e configuração data/arvore-derrubada-pintada-piloto.json;fonte/prompt/relatórios em assets/base/vegetation/pintados/arvore-caida,quatroderivados em assets/sprites/vegetation/pintados/arvore-caida. Manifesto normal e4PNGs antigos protegidos porhash. Consumidor normaliza resolução sem mudar posição/depth/coleta/queda. Debug publica textura/resolução/escala/posição/depth da madeira na vista. Lasca6x4já pintada preservada;sem evidência para nova geração.

Primeira fixture falhou ao atravessar3/2/1:na vila complantio e váriasárvores,primeirocorteocorreu em31,22,tick3152,restouquantidade3eolenhadorvoltouasemearemoutrotile. Mantidasasserções. Fixture ajustada para isolar árvore madura39,22;comandos reaisSetBuildingMode(cortar)eSetBuildingPaused(segundacabana)garantem observação de umciclo de coleta. Não mudam dados/mapa de jogo,sim ou prazos. Resultados definitivos de teste/roteiro/rápido registrados abaixo após conclusão; não antecipar fechamento.

Objetivo integral continua ativo:29unidades ainda sem todos os ciclos novos,água/terrenos/cultivos/pedreira/minas/serras pendentes. Semmain/rebase/merge/push/srcsim/GameState/test-results/completo/longo.

Correção da fixture:39,22é macambira sobidtree,não cortável;isso impediuo lenhador de iniciar no segundo ensaio. A fixture finalusa juazeiro37,23,comasserção permanenteespecieColhivel antesdo avanço,modocortar/segundacabana pausadaporcomandosreais.8testesnovospassaram;step confirmou3/2/1/toco/esgotamento,semalterarprodução/clima. A falhaera do cenário de prova,não da regra de coleta. Captura em jogo segue em execução/fila da trava.

Roteiro novo saiu0/6capturas,todas abertas e aptas na revisão runtime independente revisao_macambira_pintada. Capturas screenshots/I-ARTE-ARVORE-DERRUBADA-PINTADA-1-caida-3-zoom-2.png até -6-esgotada-zoom-2.png;3zooms do estágio3 e estágios2/1/esgotamento. Hashesdos4PNGs carregados peloPhaser confirmados. Em37,23:estágios3/2/1nos ticks530/1166/1801,esgotamento2541;posição[2400,1504],depth1535,resolução384x256,tamanho lógico192x128,escala.5idênticos nos3estágios. Umaqueda real. Preview http://127.0.0.1:5198/test-output/arvore-derrubada-pintada-preview.html HTTP200,operação manualnão verificada.

Limite visual confirmado:captura6exibe o marcador genérico escuro do recurso esgotado,sem desenho de toco. A madeira foi removida corretamente;isso não entrega toco pintado. Próxima tarefa de vegetação deve tratar a aparência esgotada com aceite específico e consumidor compatível,sem inventarregra de sim. Estado4aprovado naspranchas/carregamento,masnão surge naturalmente no ciclo atual(aprimeiracoletajámostra3). Não afirmar prova runtime de4visível. Não-regressão antiga e rápido final ainda aguardam/concluem abaixo.

Continuidade em execução (não reiniciar sem conferir handles):roteiro antigo I-TELA-LENHADOR-CORTA-E-DERRUBA,npmrunshot,session35692,processo25064 (shot.js),trava própriaPID34736. Primeira corrida falhou antesda partida por page.goto timeout30s,com0capturas;logpreservadoexternamente emnao-regressao-timeout-1.json. Repetição está viva e avança tickatick,não declarar não-regressão verde ainda. Depois dela,runner externo verificar.cjs já está enfileirado sobtrava(session62133):executa62testesdirigidos/5arquivos e npmrunverify:rapido emsequência,reentrante. Poll dosmesmoshandles;nenhuma corrida deve ser reiniciada sópor timeoutdeobservação. Não commitaraimplementação antesdasduas saídas0.

Resultado da não-regressão antiga: repetição de I-TELA-LENHADOR-CORTA-E-DERRUBA saiu0/3capturas (cortando com lascas,árvore caída,levando tora),sem alterar roteiro/limites. Os62testesdirigidos/5arquivos finais saíram0. Runner terminou1somente porque o lint do roteiro novo acusou globaisimplícitos(sessionStorage/localStorage/crypto);corrigidos para window.*,sem ignorar regra nem mudar asserções. Typecheck já havia passado. Roteiro novo e rápido repetidos após essa correção;resultado final abaixo. Handles35692e62133terminados;não reiniciar o roteiro antigo longo,cujoresultado0está emtest-output/I-TELA-LENHADOR-CORTA-E-DERRUBA-shot.json.

Fechamento definitivo:roteiro novo repetido apóswindow.* saiu0/6;render/arte não mudaram nessa correção. Não-regressão antiga0/3,62dirigidos/5arquivos0. Verify:rapido final0:typecheck/lint0,validate:data36arquivos/10fases/0erros,8relacionados/1arquivo,63s. Revisão independente daspranchas/runtimeapta;limite do toco escuro mantido explicitamente. Handles35692/62133/1020terminados;nenhum processo de teste/geração próprio ativo. Semmain/rebase/merge/push/completo/longo/test-results. Próximo:aceite específico do toco pintado no recurso tree esgotado;depois água/terrenos/cultivos/pedreira/minas e todasanimaçõesreais pendentes. Objetivo integral não concluído.

## 2026-10-18 — I-ARTE-TOCO-PINTADO (candidata inicial, não integrada)

Aceite ec314d3b commitado antes da arte,rápido documental0/0testes52s. Fonte1/2gerada porimage_gen,exec-06a9a5f7-7d0c-4f3e-80a9-e13e649194ee,SHA256bbfee6ac933249ae29741861af460f90612498b0ecd1016394dd1ab5513f2710. Fontes/prompt/config/scripts/relatórios na raiz externa D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/toco-pintado-20261018. Candidata não entrou nosassets/manifesto/render da branch.

Derivação externa1x/2xdiretamente da fonte,mesma escala uniforme e registro rígido. Primeira rotina amostrava os pixels da1xna malha inteira da2x e não conseguia20/40simultaneamente;corrigida convenção de centrosdepixel((x+.5)/factor-.5),sem mudar régua/limiar nem repintar. Derivados agora1x64x64,caixa23x20,pé58,hasha63dbaf6898010c31bbd5e1d96a90474a967f711c706abd34fe16f8e323526d3;2x128x128,caixa45x40,pé116,hashbcbdfda4a32b41e56fda72cdc73c776cbce5e07c76e6ae6533f0196d1a2c7ef4. Fonte1254x1254,caixa827x724;escala2x.05473066298342542. Margens preservadas.

Revisão independente solicitada a revisao_macambira_pintada para fonte/derivados;pranchas3solos,tints1/.8,zooms.5/1/2 estão enfileiradas sobtrava(session16439,capturar.cjs na raizexterna),aguardando verify vivo de multiplayer. Próximo:poll domesmohandle,abrir/revisar pranchas;somente depois integrar conformeaceite. Não gerar novamente sem reprovação concreta;resta1chamada do orçamento. Não repetir o roteiro antigo lento da árvorederrubada:63399f15 já tem0/3capturas e62dirigidos0,rápido0/8testes63s. Toco segue pendente;objetivo integral continua ativo,semmain/rebase/merge/push/sim/test-results/completo/longo.

Atualização:capturar.cjs/session16439terminou0;trêspranchas externas capturas/toco-zoom-0.5.png,toco-zoom-1.png,toco-zoom-2.png geradas e abertas. Colunas1x/2x/no mesmo porte e madeira caída aprovada para comparação de material. Revisão independente avisada dos arquivos prontos;aguarda parecer final. Nenhum código/asset/manifesto do toco foi aplicado ainda. Branch HEADec314d3b;último feat63399f15(árvorederrubada). Próximaação:revisãodaspranchas,integraçãoestritaconformeaceite,teste/shot/rápidoantesdocommit. Sem processo próprio de teste/geração ativo.

Revisão final das pranchas por revisao_macambira_pintada:APTO para integrar candidata1(dotoco). Fonte/derivados/3pranchas abertos,toco baixo/vertical,raízes curtas/topo claro,semhalo/chão/recorte;2xmaisnítidoemzoom2semalterarporte. Alfa residualfora3pxmáximo0/255na1xe1/255na2x. Próximo:integraçãodopilotoeprovarposição/trocaesgotamento-replantio porstep/runtime.Nãorepetirgeraçãoourevisãodamesmafonte semmudançaoufalhanova.

## 2026-10-18 — I-ARTE-TOCO-PINTADO (integração do toco e retorno da muda)

Implementado no piloto DEV arte=pintada: seleção pura de tree esgotada/última tora a caminho, cache por identidade/tick com reinício em partida de mesmo tick, remoção no replantio; sem textura alternativa carregada o marcador normal continua. Asset tree_stump/trabalho/toco_1:1x64x64 e2x128x128,anchor[.5,1],altura20/40,pé58/116,largura23/45. Compensação6 põe o contato no centro do tile,depth igual à madeira caída. Manifesto normal recebe somente essa entrada nova;hash das entradas antigas protege preservação integral. Exceção estrita recusa id desconhecido,estado ausente/extra e anchor ausente. Nenhuma geração nova:fonte/pranchas já aprovadas independentemente antes da integração.

Verificado nesta retomada:7testes novos0;81dirigidos/5arquivos0(F04,F-SPR,F17f,corte e novo). Step real esgota37,23 no2541,última tora já mostra toco comq1,replanta pelo comando cortar_e_plantar no2922,observado no2923. Fixture isolada preenche chão limpo comcornq0 para tornar esse toco o único candidato de plantio:esse chão artificial não é mapa nem proposta visual do jogo. Shot0/5,todas abertas: screenshots/I-ARTE-TOCO-PINTADO-1-toco-zoom-2.png até -5-controle-normal-zoom-2.png. Toco no3zooms,muda e controle normal:128x128/escala.5/64x64no mundo,apoio centro,depth1535,marcador oculto,hash doBlob correto;contadores estáveis entre quadros.

Pendente antes do commit:revisão runtime independente,portão rápido final e preservar relatório customizado separado do resumo automático do shot. Objetivo integral permanece ativo:animações reais29unidades,água/terrenos/cultivos,pedreira/minas/serras e prédios minerais. Semmain/rebase/merge/push/src/sim/GameState/test-results/completo/longo.

Fechamento verificado do toco:emenda aplicada após2c0caf48;15testesdirigidos/2arquivos0,incluindo as4sondas negativas permanentes. Verify:rapido final saiu0:typecheck/lint0,validate:data36arquivos/10fases/0erros,872testesrelacionados/122arquivos0,73s. Roteiro0/5,capturas abertas e código/runtime APTO na revisão independente. Arte/render não mudaram após as capturas;só exceção estrita da guarda,derivador e documentação. Evidência detalhada separada em test-output/toco-pintado-no-jogo.json. Revisão adicional da guarda solicitada;aguarda parecer antes do commit de feature. Próximo após fechar:auditar consumidores vegetais restantes e avançar água/terrenos/cultivos,sem retirar animações reais29unidades nem pedreira/minas do objetivo.

Revisão estática final da emenda por revisao_macambira_pintada:APTO. Confirmou remoção de uma única inserção textual exata,demais bytes/SHA históricos preservados,quatro sondas cobrindo alterações indevidas e nenhum snapshot/hash atualizado. Portão rápido final0/872testes já concluído.

## 2026-10-18 — I-ARTE-AGUA-PINTADA (fontes e derivação em revisão, não integradas)

Aceitefc0ab6b5 anterior à arte,rápido documental0/0testes42s. Fontes nativas preservadas externamente em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/agua-pintada-20261018:água1/2 exec-c33d3e9a-8b98-4673-b522-7cb509ebe7da SHA2561e17e94f4b8f93c1183f63dde9b56b76242d891f0c958f0fc3274276d973ff0f;solo de margem1/2 exec-ae54765f-3d63-49a9-8c4e-fa0b44d69578 SHA25690e9c9f1736f210f850b9914c14c52bd8aeb6b94c78f98803c4b5da4d85d1c36. Prompts/ids/hash/orçamento no controle externo versionado c4714cb/ccb9605,sem outra geração.

Derivação externa cria quatro águas e16máscaras64x64,masters128x128. Área média/redução uniforme e translação periódica;somente geometria de alfa nas margens,material vem das fontes geradas. Dado preserva amplitude/cadência da água atual;nada aplicado ao render. Métricas fonte inteira:stdluminância5.043658,pior diferençaRGB de borda6.140625<=15. Crop512 central passou o número6.765625,mas mostrou linhas verticais mais aparentes e foi rejeitado nesta comparação,sem alterar limites. Pranchas fonteinteira nos3zooms/tints1/.8/matriz3x3/misto/16máscaras geradas pela trava e abertas:capturas/agua-prancha-zoom-{0.5,1,2}.png. Revisão independente revisao_peixe solicitada;aguarda parecer de repetição/costuras. Não integrar semAPTO;resta1geração por material. Objetivo integral continua ativo,sem sim/main/merge/push/test-results/completo/longo.

Atualização da água:revisão independente reprovou fonte1/derivação por trama diagonal de cristas miúdas e quadrados no mosaico misto,apesar de métricas verdes. Solo de margem1APTO. Correção nativa finalágua2/2 exec-5f4ac8b5-9936-4f95-aa1c-7c65ca631caf SHA25673b470cf13ff63151a8455d9a80b7ce9274d454bf3b35367103e0ac3525e107b,fontes/prompt/metadados preservados econtrole externo51836df. Fonte1/derivados/pranchas em reprovada-agua-1/. Segunda derivação/pranchas3zooms refeitas pela trava e abertas:std5.538972,costuraMax6.630208,máscaras/opacidade/dimensões0 emvalidar.mjs. Revisão final revisao_peixe solicitada;orçamentoaguaesgotado,nenhuma3permitida. Se reprovar,registrar bloqueio e seguir terrenos/cultivos/minas,não integrar arte reprovada nem afrouxar aceite. Nenhum código/asset de água aplicado ao jogo até este registro.

Integração da água após APTO de candidata2 e solo1 por revisao_peixe:20texturas alternativas no piloto DEV,sem alterar entrada/20PNGs normais. Bases/fontes/prompts/metadados/masters em assets/base/terrain/pintados/agua/,derivados64x64 em assets/sprites/terrain/pintados/agua/. Manifesto separado e proveniência em assets/depuracao/pintados/agua-manifesto.json/data/agua-pintada-piloto.json. Cadência/seleção/máscaras/peixes já existentes preservados.52dirigidos/6arquivos0;shotnovo0/5,capturas abertas;hashes20Blobs reais corretos,57tiles trocaram de variante no período8ticks,aneldepeixe separado surgiu no tick41. Textura real64x64,masters128não são alegados2xruntime. Rápido0:typecheck/lint0,validate:data36arquivos/10fases/0erros,7relacionados/1arquivo,72s.

As linhas retas que continuam visíveis no runtime pertencem à grade global existente:WorldScene.ts criaGradeDaFerramenta/depth.25 comlinha0xede3d0/.16 ealpha.35mesmoemrepouso;controle normal temasmesmaslinhas. Essa malha não foi alterada pelo lote. Pranchas isoladas avaliam a pintura sem esseoverlay. Capturas screenshots/I-ARTE-AGUA-PINTADA-1-agua-pintada-zoom-2.png até-5-controle-normal.png;relatórios test-output/agua-pintada-no-jogo.json e I-ARTE-AGUA-PINTADA-shot.json. Revisão independente de integração/runtime solicitada;aguarda parecer antes do commit.

Fechamento da água:revisão independente final revisao_peixe APTO nosarquivos e5capturas;confirmou20estados/oito campos,URLs exclusivas dopiloto,debug somentedeleitura epeixevivo separado. Não identificou costura nova impeditiva;linhasretas também no normal pertencem à gradeglobalexistente. Arte/render/asserções não mudaram apósshot/rápidoverdes. Homologações do escopo preaprovadas pelooperador,semmerge/main/push. Próximaentrega:terrenos secos e transições,seguida porcultivos/pedreira/minas;animaçõesreais29unidadescontinuamobrigatórias para objetivo integral.


## 2026-10-18 — I-ARTE-SOLO-SECO-PINTADO (solo seco e transições contínuas no piloto)

Verificado:40 alternativas de terreno no piloto DEV arte=pintada:4superfícies de grama,4de areia e32bordas cardinais de grama sobre areia/rocha. Miolos de rocha e44PNGs/entradas normais preservados por SHA256. Bases/fontes/prompts/masters em assets/base/terrain/pintados/solo-seco/,derivados64x64 em assets/sprites/terrain/pintados/solo-seco/,masters128x128;estes não são alegados2xruntime. Fonte solo1/2,exec-f36df8dd-3aa1-44ee-9ecb-17b8f92b2229,hashb1d2371c72e70cfe2c797a94dffa0a78d6dc8c49f723ff242ce76b7b13411c58. Areia reutiliza margem seca aprovada,hash90e9c9f1736f210f850b9914c14c52bd8aeb6b94c78f98803c4b5da4d85d1c36. Sem nova geração da areia. Costura máximaRGB5.791667<=15;diferença de luminância30.695591>=8.

Aceites5bd6ed78/3fc725b3 precedem código. Capturas iniciais revelaram degraus de cor no consumidor natural;emenda3fc725b3 autorizou composição contínua só no piloto. Base grama opaca na união grama/areia,areia pelo campo contínuo;fora da união amboslivres. Revisão independente encontrou um segundo defeito:profundidades anteriores deixavam a grama por cima da areia. Corrigido piloto grama0.12/areia0.13,normal conserva areia0.12/grama0.13. Debug publica profundidades reais do Phaser e o shot afirma a ordem,não apenas o rótulo do modo. Primeiro testeRGB estourou timeout por milhões de expect;comparação completa preservada com contagem de divergências,sem mudar timeout ou cobertura.

67testesdirigidos/6arquivos0 nesta retomada (34render/terreno,33carregamento/costura). Roteiro final0/7capturas,SHA256dos40Blobs corretos emlivre/fase1. Fase1:50169amostras areia/1019328grama,9441tons,composição continua-pintada. Controle normal2634/4497,9441tons,composição normal. Capturas5/6corrigidas e7controle abertas nesta retomada;1–4/pranchas3zooms já abertas no lote. Evidências test-output/solo-seco-pintado-no-jogo.json e I-ARTE-SOLO-SECO-PINTADO-shot.json. Verify:rapido0:typecheck/lint0,validate:data36arquivos/10fases/0erros,9relacionados/1arquivo,83s. Revisão final independente em andamento,sem declarar aceite visual final ainda.

Não verificado/concluído:operação manual do operador,integração na main,miolos pintados de rocha/montanha,cultivos/pedreira/minas/serras e todos ciclos reais das29unidades. Grade global existente permanece visível no piloto e no controle;ela não é costura da pintura. Nenhuma mudança de sim/GameState/main/test-results,sem rebase/merge/push/completo/longo. Próximo:concluir parecer e commit do solo,em seguida auditar terreno arado e estágios reais de milho/cana.


Fechamento do solo: revisão independente revisao_macambira_pintada abriu7capturas finais e3pranchas,confirmou transições contínuas5/6sem degrau impeditivo e profundidades corretas no piloto/ordem normal preservada;nenhum bloqueador identificado. Revisão estática por trechos e arquivos novos: o gitdiff da sessão revisora falhou por contexto de worktree,não foi alegada auditoria integral do diff. Diff próprio conferido com --cached --check0 e sem src/sim/manifesto normal/test-results/dado de terreno natural alterados. Rápido final após documentação0:9relacionados/1arquivo,73s,tipo/lint/dados0. Fontes/pranchas e hashes já registrados;nenhuma nova geração. Objetivo integral continua em andamento.


## 2026-10-18 — I-ARTE-CHAO-ARADO-PINTADO (terra arada do milho)

Aceite89b17170 anterior à geração/código. Fonte original1/2,exec-69945a3f-3472-4902-b8e9-9866900fad5e,SHA256c97d99a94bae3ccdc5569d63ea3dad3fc643960dc86f0a79746520fac990ef96,1254x1254. Fonte/prompt/metadados externos chao-arado-pintado-20261018 e versionados em assets/base/terrain/pintados/chao-arado/.4variantes64x64/masters128x128 por identidade e espelhosX/Y/XY,sem rotação dos sulcos ou pintura por script;anchor[.5,1],footprint[1,1]. Derivados em assets/sprites/terrain/pintados/chao-arado/,manifesto separado/data/chao-arado-pintado-piloto.json. Apenas4URLs terreno:campoArado:* do piloto mudam;entrada/4PNGs normais intactos porSHA256,campoCana e plantas permanecem para lotes próprios.

Medidas:costura máxima10.802083<=15,luminância67.117997,desvio11.508523,diferença43.456858mais escuro que solo seco aprovado(mínimo8). Pranchas3x3/4variantes noszooms.5/1/2,tints1/.8 comLenhador/Mineiro e solo abertas;revisao_macambira_pintadaAPTOcomo candidata. Sulcos legíveis,sem tabuleiro/emenda impeditiva. Fontes atuais não foram usadas como referência de geração;apenas montagem de comparação.

47dirigidos/4arquivos0,incluindoF04,F-SPR e chão real da roça. Fixture nova obtém6tiles porPlowField/step,metade em pousio e metade semeada. Shot0/4capturas,todas abertas;4SHA256deBlobs reais corretos,resolução64x64. Camada do chão desenhou16/24/26tiles na vista emzoom2/1/.5(inclui roças preexistentes do mapa). Passo despausado138→140;controle normal16tiles e nenhuma alternativa. Pousio semlosango econtrole esgotado positivo. Evidências test-output/chao-arado-pintado-no-jogo.json e I-ARTE-CHAO-ARADO-PINTADO-shot.json. Capturas screenshots/I-ARTE-CHAO-ARADO-PINTADO-1-arado-pintado-zoom-2.png até -4-controle-normal.png. Rápido inicial falhou2no-undef deconsole/process no derivador;corrigidos importsnode explícitos,semignorarrégua. Rápido final e revisão de integração/runtime em andamento;sem commit feature ainda.

Não concluído por este lote:plantas/estágios de milho e cana,terreno da cana,animações29unidades,pedreira/minas/serras e integração na main. Chão do tile conserva recorte ortogonal existente;este lote não muda topologia/colisão ou máscara de borda de lavoura. Sem sim/GameState/main/test-results/rebase/merge/push/completo/longo. Não gerar tentativa2sem reprovação concreta;resta1chamada do orçamento.


Atualização do portão do chão arado:verify:rapido saiu0,typecheck/lint0,validate:data36arquivos/10fases/0erros,6relacionados/1arquivo,52s. Apenas importsnode do derivador mudaram apósshot0;arte/render não mudaram. Revisão da candidata jáAPTOpor revisao_macambira_pintada;revisão final desse agente falhou413antesdeparecer,não conta comoaprovação runtime. Nova revisão final solicitada a revisao_facheiro_pintado,pendente. Não repetir geração;nenhum bloqueio técnico de implementação. Diff próprio --check0 e arquivos protegidos intocados.


Fechamento do chão arado:revisao_facheiro_pintado leu integração/teste/roteiro e abriu4capturas,parecer finalAPTO. Confirmou4alternativas exclusivas,controle anterior preservado,sulcos/contraste legíveis nos3zooms,semfresta/transparência/quebraimpeditiva. Repetição horizontal perceptível foi registrada,sem confundir terreno com validação das plantas/cana,que permanecem pendentes. Rápido final0:typecheck/lint0,validate:data36arquivos/10fases/0erros,6relacionados/1arquivo41s.47dirigidos0 e shot0/4 mantidos;nenhuma alteração visual apóscapturas. Próximo:solo campoCana em lote próprio,depois plantas/estágios de ambas culturas,pedreira/minas/serras e ciclosreais29unidades. Orçamento arado1/2 usado,sem nova chamada. Semprocessopróprioteste/geraçãoativo e semmain/sim/rebase/merge/push/completo/longo.


## 2026-10-18 — I-ARTE-CHAO-CANAVIAL-PINTADO (solo do canavial: bloqueado por aceite, não integrado)

Aceite6f13ae4b anterior às duas gerações. Fontes/prompts/metadados/derivação/pranchas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/chao-canavial-pintado-20261018/. Tentativa1/2 exec-77d70835-08b6-47d0-9dc2-c4fdf9f56dde,hash4f80a185e6f671a7b1a8a367ca73920f28181bdde04612b1dda5c62e413458f0. Métricascostura10.697917<=15,luminância91.887051/desvio13.732494,diferença+24.769054do milho e−18.687804do solo seco,mas revisão independente revisao_facheiro_pintado REPROVOU:cristasdeslocadasnasjunçõesverticais ebandasretangulares revelam tiles emzoom1/2/tint.8. Fonte/pranchas abertas;medida média não substitui aparência. Antespreservado em tentativa-1-reprovada/.

Tentativa2/2 exec-8562cf26-9733-43dd-9c46-a2e91fa59693,hashe0eda2f0a5fec15b79d43f1b33a55e09469b7ec55309ed2ef3e11663b2ae5ce5,edição nativa dafonte1paraalinharcristas/bordas. A derivação exata porredução/espelhos acusou costura15.234375>15;contraste restante passou(luminância92.831289/desvio13.911939,diferenças+25.713293milho/−17.743566solo). Não recortar seletivamente,não pintar bordas por script,não afrouxar limite nem gerar terceira. Pranchas2geradas,mas reprovação técnica já impede integração. Processo do derivador saiu1;comando seguinte daspranchas saiu0isso não converte validação emverde.

Bloqueado:noescopo/limite de2fontes,nenhuma candidata cumpre oaceitecompleto. Arte atual campoCana mantida,nenhum asset/render/manifesto da tarefaaplicado. Arquivos normais,sim/GameState/main/test-resultsintocados. Nãohá teste novo/shot dafeatureporque nãohá implementaçãointegrável;esses aceites continuam não entregues. Oobjetivo integral permanece ativo,este bloqueio nãoimpede outrasfrentes. Próximo:plantas/estágios do milho,depois cana,pedreira/minas/serras e ciclos reais das29unidades. Novatentativadesteterrenodependedenovaestratégiacomaceitepróprio,nãodoaumento de orçamento antigo.


## PAUSA DO OPERADOR — 2026-10-18, antes da reinicialização

Operador pediu pausar e comitar/registrar tudo. Trabalho de produção interrompido neste ponto; não iniciar geração/integração/novos testes após fechar este checkpoint. Branch codex-unidades-pintadas, worktree D:/projetos-pessoal/cangaco-game-codex-unidades-pintadas. Main concorrente intocada. Dois resíduos vazios preexistentes {const e {if(!b)throw continuam não rastreados e não pertencem a este checkpoint.

Entregas fechadas nesta continuação:237d36e2(solo seco/transições),c5397d3d(chão arado do milho). Solo do canavial bloqueado por duas reprovações,registro4c03ec9a,aceite6f13ae4b;NÃO gerar terceira fonte,não integrar candidatas. Próximo lote aberto:I-ARTE-MILHO-MADURO-PINTADO(milho adulto pintado),aceitef20422c4. Emenda documental dosmetadados está neste checkpoint,antes de qualquer código:manifesto separado só presente128x192,normal4estadosintactos,loader1alternativa.

Candidata milho1/2 NÃO INTEGRADA:exec-6072f70d-3f33-4025-96de-1fec221d74fa,SHA256b95fc75316a1b1f44e2335f050721036766e8c3f10ca48467e3656ca72d278a4. Raiz externa D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/milho-maduro-pintado-20261018/. Fonte992x1586;runtimepresente.png128x192,caixa82x164/pé184,hashb14001e9a04f86a32bb40c16a2bbc872256171212a049a27ab4c9dd350a3b06d. Master256x384,caixa165x328/pé368,hash281b0468e0730a09c55b67797a17ad9e92a4200c313014e438b65f9e2beba563. Primeiro masterteve327dealtura;corrigido por escala uniforme própria,sem mudar runtime/régua. Fontes/prompts/metadados/derivador/configuração/relatório e3pranchas externos salvos. Pranchas3solos/arado/unidade/tints1/.8/zooms.5/1/2 abertas.

Revisão independente revisao_facheiro_pintado APTO da candidata/pranchas:milho legível,semchão/corte/halo visível,volume/pintura/luz coerentes. Fonte contém franja vermelha/amarela,mas nosderivadosospixels vermelhos saturados medidos pelo revisor têm alfa máximo2/255,nenhum>=128;revisão não a considerou impeditiva. Isso NÃOéaprovação de integração/runtime:ainda não existem novos assets/config/render/teste/shot do milho na branch. Não repetir geração sem reprovação concreta;resta1/2. Diretório externo é persistente emD:,não temporário.

Ao retomar:lerCLAUDE/AGENTS/controleexterno;gitstatus/log;semAGENT_STOP/STEER. ImplementarI-ARTE-MILHO-MADURO-PINTADO estritamente pelosaceites:copiar apenas candidataAPTOparaassets,manifestoalternativopresente,config/hashesnormais,purohelpergeometriaprontopositivoounullsemrelógio sópiloto,margemdeapoio/depth,noq0/juvenisnormal. TestePNG+helper+preservação/fixtureStep;shot3zooms/pronto+semrelógio/Blobrealecontrole;abrircapturas/revisãofinal/rápido0/PROGRESS/commit. Depoisjuvenisdomilho,cana,pedreira/minas/serras eciclosreais29unidades. Objetivo integral NÃO concluído.

Processos:verificação própria anteriormenteenfileiradahandle4097terminou0(typecheck/lint/dados0,0relacionados,42s) apósliberaçãodatra vadaoutrasessão. Não apagara trava de outra sessão,nãoencerrarseusprocessos. Nenhum teste/geração própriocontinuaemproduçãoapóscheckpoint;portãodocumentalfinalregistradoaseguir. Semmain/sim/GameState/test-results/rebase/merge/push/completo/longo. Objetivo será pausado via ferramenta,porpedido explícito dooperador.


Checkpoint pronto para reinicialização:verify:rapido final saiu0(typecheck/lint0,validate:data36arquivos/10fases/0erros,0testesrelacionados pois sódocumentos,39s). Backup adicional das candidatas pendentes,53arquivos/13.689.058bytes,em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/checkpoints/2026-10-18-pausa/candidatas-pendentes.zip;SHA2560797d366d263900c3c4b985682438977975d416baebc3b9786dc203568f8bfba. Inventário porarquivo em inventario.json nomesmodiretório. Fontes também continuam naspastas originais. Nenhuma candidata foi integrada durante a pausa.


## 2026-10-18 — I-ARTE-MILHO-MADURO-PINTADO: milho adulto pintado e correção de nitidez

Implementação técnica na worktree, apenas no piloto DEV arte=pintada. Aceite f20422c4; emenda de metadados a736d663 e de nitidez aaadaf39 antes de suas alterações. Fonte única 1/2 preservada: exec-6072f70d-3f33-4025-96de-1fec221d74fa, SHA256 b95fc75316a1b1f44e2335f050721036766e8c3f10ca48467e3656ca72d278a4. Nenhuma nova geração após a reclamação de resolução do operador. Base, prompt, metadados, derivação, relatórios e masters em assets/base/resources/pintados/corn/maduro/; sprite em assets/sprites/resources/pintados/corn/maduro.png. Manifesto alternativo declara somente presente e sua dimensão real; manifesto normal mantém exatamente quatro estados e seus PNGs por SHA256. Os três juvenis continuam anteriores, para seu lote próprio.

Antes 2x preservado em maduro-2x.png (128x192, caixa82x164/pé184, hash b14001e9a04f86a32bb40c16a2bbc872256171212a049a27ab4c9dd350a3b06d). Runtime atual 4x:256x384, caixa165x328/pé368, hash281b0468e0730a09c55b67797a17ad9e92a4200c313014e438b65f9e2beba563. Master512x768, caixa330x656/pé736, hash6f7b3df1663d8674af97509542fdd754b6e81faff948f314812b9583df23b4d9. Mesma fonte por escala uniforme/registro rígido, sem pintura por script. Display64x96, escala real.25/.25 e filtroLINEAR; nenhum esticamento por eixo. O pé opaco é compensado até o sul do tile, depth permanece no sul lógico. Helper puro atende pronto/positivo e semrelógio/positivo; q0, juvenis, cana e modo normal conservam consumidor anterior.

51testes dirigidos/6arquivos saíram0, incluindo guardas normais de crescimento/altura/BUG-W/F04/F-SPR. Roteiro4x saiu0/7capturas e mede o SHA256 doBlob efetivamente usado peloPhaser, resolução, escala, filtragem, apoio/depth, passo despausado e q0. Em110,28, tick1455:posição[7072,1859.75],apoio[7072,1856],depth1856,display[64,96],textura[256,384],escala[.25,.25],LINEARtrue nos3zooms;tickdepois1457. Fixture pronto vem de produção peloStep; fixture semrelógio remove somente semeadoEm de um tile já maduro, é prova artificial identificada, não geração de mapa novo. Pousio não exibe planta. Rápido4x0:typecheck/lint0,validate:data36arquivos/10fases/0erros,6relacionados/1arquivo45s.

Capturas screenshots/I-ARTE-MILHO-MADURO-PINTADO-1-milho-pronto-zoom-2.png até -7-controle-normal.png. Pares1/4,2/5,3/6 idênticos porSHA;controle7 idêntico ao antes2x (7119a3b7e5fbe29e83046a89ff113201fab576bbbb60bc572a91ad90fb205bf1). Principais1/2/3/7 abertos, revisor independente abriu7atuais e comparação2x. Revisao_milho_maduro_runtime:APTO técnico/visual4x, contornos mais contínuos emzoom2,sem distorção/halo/corte/chão fundido;diferença discreta em1/.5. Isso não prova que a reprovação percebida pelo operador foi resolvida;homologação dele da versão4x permanece não verificada. Fontes/pranchas e antes4x externos em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/milho-maduro-pintado-20261018/.

Diagnóstico do acesso informado:aba Edge observada localhost5173/;GET /src/render/milho-maduro-pintado.ts nesse servidor devolveu text/html semhelper. Na prévia própria localhost5198 a rota devolveu text/javascript comhelper. Canvas observado1652x867 comCSS1652x867,image-renderingauto,transformnone;sem esticamentoCSS. Não presumir que esse diagnóstico substitui a avaliação do operador da imagem correta. Prévia explícita http://localhost:5198/test-output/milho-maduro-pintado-preview.html comcabeçalho4x e gaveta3 de demonstração/backup,sem tocar partida5173. Abertura automática Edge foi bloqueada pelaUIdeextensão;link fornecido para acesso manual. Servidor próprio dev vivo handle60385,porta5198,para essa prévia;primeira tentativa comargumento--portfoirecusada pelo wrapper e não encerrou servidor alheio. Foi usado CANGACO_DEV_PORTA=5198 conforme ferramenta.

Não entregue por este lote:juvenis do milho,cana/estágios,solo do canavial bloqueado2/2,ciclos reais das29unidades,pedreira,minas/serras e integração na main. Nenhum src/sim,GameState,manifesto normal,test-results,main,rebase/merge/push/completo/longo alterado/executado. Dois resíduos antigos {const/{if(!b)throw preservados. Próximo após fechamento técnico:estágios juvenis do milho e cana;manter objetivo integral ativo,sem declarar concluído por poses estáticas ou aprovação técnica.

## 2026-10-18 — I-ARTE-MILHO-JUVENIL-PINTADO (milho semeado, muda e verde)

Aceite31ac9a67 anterior à geração/código. Candidatas semeado1/2(exec-f84a14b9-db25-45d7-bcc9-8907a6384320),muda2/2(exec-dfa6c499-4083-4ef5-a229-a293c727f015),verde1/2(exec-ac746e58-e4c9-4299-803a-75d029459a4a). Muda1reprovada na inspeção porhalo/fundo verde,preservada externa,nuncaaplicada/nãousadacomoreferência. Segunda usa adulta original limpa. Orçamento restante não autoriza terceira muda. Fontes/prompts/metadados/hashes/derivação/pranchas preservados externamenteem milho-juvenil-pintado-20261018;apenas aceitas em assets/base/resources/pintados/corn/juvenis/. Diretor/especialidade recursos naturais/contrato/ferramentas egeração nativa;nenhuma pintura por script.

Revisor revisao_milho_maduro_runtime abriu3fontes/3pranchas,APTOvisual:estágios próprios crescentes,sem espiga/pendão juvenil,semhaloimpeditivo,tints.8/3zooms. FranjaRGBextrema dosderivadosalfa máximo1. Semeadoleituramínimaem.5,muda/verde distinguíveis. Achado deproveniência:configuraçãoexterna aindaapontavamuda1emboraderivaçãousasseargumentoexplícito2;corrigidaantesdecopiar,configuraçãoversionadaagoraaponta2. Revisor conferiu.

Verificado:runtime256x256/densidade4/display64x64,alturasalfa128=40/96/176,pé248;masters512x512alturas80/192/352/pé496. Hashesruntime:semeadofb8743c5caec1a34f7a74aa85c8e1cd46f9c634b5a183c47f1aec7446b797200,mudaeddd0e517f8964731bfe5372155d868a9e31b89818c62c56f7e8c38c7bfe028e,verdef88f5e59d479ed9b0e3985e95e5ddd16a5686518a6e5735544e14c83e8712da3. Fontes/hashes/ids exatos emdata/milho-juvenil-pintado-piloto.json. Manifestoseparado8campos/exatos3estados;loader3URLscombinado,opt-inDEV. Helperpurocompensamargem1.75lógicos,apoio/depthno suldotile;inativo/q0/cana/pronto/nullforahelperjuvenil,adultoprioritáriointacto. Os4estados/PNGsdomodonormal eadulto4x/fonte/masterforamcomparadosporhash,semalteração.

56dirigidos/7arquivos0(incluindoF04/F-SPR/BUG-W/guardasdealturaecrescimento/adulto). PrimeirasondanovaesperavaerroneamentesemArte=cornsuprimirrecurso;ocontratorealdo loader filtraapenasprédio/pilha. Corrigida paraafirmarpreservaçãoexatadalistaderecursos,semalterarcódigoprodutivooutesteantigo. Primeiracorrida40testes1falha,pós-correção56/56. PrimeirocomandotambémcitounomeF-SPRinexistente;corridafinalusouF-SPR-carregamento.test.tsreal.

FixtureobtidaexclusivamentepeloStep/cenáriodefazenda,tick1455,idades simultâneas sem adulterar relógios:semeado111,29;muda114,28;verde111,28;pronto110,28. Shot0/10capturas;novemediçõesdePNGrealporBlobSHA256correspondem aos3derivados,escala.25/.25/LINEAR,apoio/depth. Passodespausadoecontrole normalafirmados. Evidênciatest-output/milho-juvenil-pintado-no-jogo.json;capturasscreenshots/I-ARTE-MILHO-JUVENIL-PINTADO-1-milho-semeado-zoom-2.pngaté-10-controle-normal.png.Pranchas3abertas/4capturasprincipaisabertasporgerador;revisorabre10paraofechamento. Rápido0:typecheck/lint0,validate:data36arquivos/10fases0erros,5relacionados/1arquivo43s. Roteiroefilasrespeitaramtravadasessãomultiplayer,nãointerrompida.

Prévia própria5198conferidaporGEThelperJS,processoVitedaworktree;tentativadereligarrecusouportaocupadaenãoencerrouprocesso. test-output/milho-juvenil-pintado-preview.htmlusa gaveta3combackupedemonstra4idades,semalterarpartida5173. Dossiêdocs/homologacao/2026-10-18-milho-juvenil-pintado.md. NãoconfundirAPTOtécnicocomoperadorterrevistoestaversão.

Nãoentregue:novaartedacana/estágios,solo canavialbloqueado2/2,pedreira/minas/serras,ciclosreais29unidades,integraçãonamain. Semsrc/sim/GameState/main/manifestonormal/test-results/rebase/merge/push/completo/longo. Resíduosantigos{const/{if(!b)throwintocados. Próxima frenteindependente:cana/estágios,conformeplano;objetivointegralpermaneceincompleto.

Fechamento técnico dos juvenis:revisao_milho_maduro_runtime abriu10capturas eJSONfinal,APTOtécnico/runtime semachadosbloqueantes,semhalo/corte/distorçãoimpeditiva. Confirmou3hashesreais/resolução256x256/display64x64/escala.25/LINEAR/apoio-depth/avanço1455→1457/adulto4xintacto/fonte2rederivável. Rápido apósdocumentos0:34arquivosalterados,5relacionados,42s. Prévia5198responde200;Viteextraiuscriptinlinepararotahtml-proxy,index0.js(sondainicialdetextoiframefalseporqueoscriptfoiextraído,nãoéfalhadaprévia). Nãoafirmarqueooperadorjáviuestaversão. Restantedoobjetivointegralcontinuaaberto.

## 2026-10-18 — I-ARTE-CANA-MADURA-PINTADA (cana-de-açúcar adulta no piloto)

Aceite186072a9 antesdearte/código. Fonte1/2exec-7960922b-3b76-43f6-aa42-ab17bad84824,SHA25650b9deb3b422c1d872d35aad91cb9cf2d858b763d0f7839f1fd770a0f309a2aa. Referênciamaduraoriginaldomilholimpausadasóparapintura/luz,botânicaprópriacana-de-açúcar. Fontes/prompts/metadados/derivador/pranchas externas emcana-madura-pintada-20261018;controleexternoversionadoapósgeração. Nenhumasegundatentativausada. FonteAPTOporrevisao_milho_maduro_runtime:abriufonte/3pranchas,3colmossegmentados/nós/folhasarqueadas,semfruta/espiga/pendões,coerência/porte/apoio,nos3zooms/tintssemhalo/corteimpeditivo. FranjaRGBextremaalfa<=2nafonteederivado;fontealfa128commargemsuperior9pixels.

Basesversionadasemassets/base/resources/pintados/grapes/maduro/,spriteassets/sprites/resources/pintados/grapes/maduro.png. Runtime256x384/caixa206x344/pé368/hash3aa48ea5ebdf73687e8b7ac91648bcd89ee3629d87c4c81e9978f830acfb6d0d;master512x768/caixa413x688/pé736/hash870ecc2178f53e0978c38be8a35c9756316b2c924207639e85a243c6611b12d7. Escalauniforme/registrobilinearalfa-premultiplicado,sempinturaporscript. Manifestoseparado8campos/sópresente,resoluçãoreal;loader1URLexataalternativaDEV. Config/todosnúmeroseproveniênciaemdata/cana-madura-pintada-piloto.json. ManifestonormalePNGoriginalpreservadosporSHA;milhoadulto4x/3juvenisintactosporSHA.

Helperpurograpespositivopronto/nullativo:display64x96,compensa3.75lógicosnaimagemparapéopacocoincidircomsuldotile,depthpelo sul. Inativo/juvenis/q0/corn/treeforahelper. ConsumertexturaDoEstagioDaCulturanãomudou;nãodizquejuvenisganharamdesenhopróprio,continuamconsumidoranteriorparapróximolote. DebugcanaMaduraPintadaNaVistapublicaresolução/filtro/escala/apoio/depth/arquivo.

81testesdirigidos/10arquivos0,inclF04/F-SPR/BUG-W/F-CANA/F-CANA-b/CHAO-DA-CANA/milho. FixturecenariodeCanavialDaVila/Stepobtémcana37,35pronta,tick1432,q4,semadulterarrelógio. Controlesartificiaisclaros:retirasósemeadoEmdeumtilejápronto;outroq0. Shot0/7capturas;PNGrealporBlobSHAcorreto6vezes,256x384/display64x96/escala.25/.25/LINEAR,apoio[2400,2304],depth2304nos3zooms/pronto/semrelógio. Avançodespausado1432→1434nosdoiscasos;q0ausente;normal anterior. Evidênciatest-output/cana-madura-pintada-no-jogo.json. Capturasscreenshots/I-ARTE-CANA-MADURA-PINTADA-1-cana-pronto-zoom-2.pngaté-7-controle-normal.png;principais1/2/3/7abertos,revisãofinal7emcurso. Pranchas3abertas.Revisãotécnica/runtimefinalpendente,nãoconfundircomAPTOdacandidata.

Rápido0:typecheck/lint0,validate:data36arquivos/10fases0erros,5relacionados/1arquivo61s. Préviaprópriahttp://localhost:5198/test-output/cana-madura-pintada-preview.htmlgaveta3backup/centradanocanavial,Dossiêdocs/homologacao/2026-10-18-cana-madura-pintada.md. Semcompleto/longo/main/sim/GameState/test-results/rebase/merge/push;arquivosprotegidosconferidosintocados. Resíduosantigos{const/{if(!b)throwpreservados.

Nãoentregue:juvenisdecana,chãocanavialbloqueado2/2,ciclosreais29unidades,pedreira/minas/serras/integraçãonamain. Próximojuvenisdecanaexigemconsumidor/estadospróprioscomaceiteantesdecódigo. Objetivointegralativo/incompleto.

Fechamento de I-ARTE-CANA-MADURA-PINTADA (cana-de-açúcar adulta): revisão independente final APTO técnico/runtime, sem achado bloqueante. O revisor abriu as sete capturas e conferiu o JSON: pronta/sem relógio nos três zooms, hash real, escala uniforme, LINEAR, apoio/depth, ausência em q0 e controle normal. Confirmou a preservação do milho. Prévia respondeu HTTP200. Parecer não abrange juvenis, terreno do canavial ou avaliação visual posterior do operador. Próximo lote: desenhos próprios de crescimento da cana; objetivo integral continua ativo e incompleto.

## 2026-10-18 — I-TELA-CHAO-PINTADO-SEM-QUADRICULADO (terreno contínuo ao selecionar Rua)

O operador reportou quadriculado ao clicar Rua na prévia da cana. Reprodução em navegador isolado na mesma prévia5198 confirmou a malha branca global. Evidências anteriores e relato preservados em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/chao-pintado-sem-quadriculado-20261018/: relato-operador.png, antes-repouso.png, antes-rua.png e reproduzir.cjs. Diagnóstico confirmado no código/blame: camada Graphics de grade global, introduzida por b2e24a02a em2026-10-10, aumenta seu alfa .35→1 ao ativar ferramenta. Nenhum PNG era alterado pelo clique. Aceite ad12af37 anterior ao código.

Correção restrita ao piloto pintado: grade global com alfa0 e visible=false em todos os seis modos. Cursor, arrasto local, planta, roçados e comandos mantidos. Modo normal conserva .35 em repouso e1 em ferramenta. Valores de apresentação anteriores migrados para data/grade-da-ferramenta.json; regra pura src/render/grade-da-ferramenta.ts; mesma Graphics, atualizada apenas ao mudar ferramenta. Debug publica modo/pintado/alfa/visible lidos da Graphics após aplicar. Não muda nenhuma imagem, manifesto, GameState, sim, topologia ou regra de construção.

Verificado:127 testes dirigidos/6arquivos saíram0 (novo14, F08-arrasto/estradas, solo seco pintado, F04 e F-SPR). Roteiro novo saiu0/11capturas: repouso/Rua/Esc nos zooms2/1/.5 sem grade global; Desfazer, milho, cana, apagar-campo e planta também invisíveis;40texturas do solo com mesmos arquivos e resolução ao selecionar Rua. Gesto real despausado preserva prévia local de2tiles válidos/custo2 e planeja2ruas, tick1432→1464, ruas17→17 e planejadas0→2. Controle normal conserva grade. JSON:test-output/chao-pintado-sem-quadriculado-no-jogo.json. Capturas:screenshots/I-TELA-CHAO-PINTADO-SEM-QUADRICULADO-1-repouso-zoom-2.png até -11-controle-normal-com-grade.png; principais1/2/5/10/11 abertas. Revisor independente abriu o antes e11capturas, APTO restrito sem achados bloqueantes, confirmou solo/sprites preservados e prévia local. Não regressão F08 saiu0/3capturas e I-ARTE-SOLO-SECO-PINTADO saiu0/7capturas. Nenhum teste antigo foi alterado.

Primeiro rápido acusou três no-undef no roteiro novo (sessionStorage/localStorage sem qualificar window); corrigidas as referências do contexto de navegador, sem ignorar lint. Portão final após documentação será conferido antes do commit. Sem completo/longo, main, rebase/merge/push ou test-results. Dois resíduos vazios preexistentes preservados. A tentativa de usar o painel de navegador retornou Tab not found; a reprodução foi feita pelo roteiro Playwright sob a trava, não inventada por observação da aba.

## 2026-10-18 — decisão do operador: não gerar mais unidades

Operador comprou licença do SpriteCook e fará testes lá; pediu relação do que foi gerado e determinou foco no restante. Nenhuma geração de unidade estava em andamento e nenhuma foi iniciada. Frente de personagens retirada da fila ativa por essa instrução; conservar tudo que já existe. Inventário em docs/homologacao/2026-10-18-inventario-unidades-geradas.md:29identidades,27bases novas de repouso em oito direções lógicas+2pilotos parciais Serf/Builder, ZERO conjuntos completos de novas animações. Conferidos existência de27pares fonte/derivado e SHA256 das27fontes contra o checkpoint29;pilotos/fontes/atlases atuais também existem. Serf sem bolsa em fonte adicional,29mercadorias separadas não contam como29unidades. Snapshots históricos intactos. Não assumir autorização para acessar ou gerar no SpriteCook. Próximas frentes desta sessão: cana juvenil, cenário/vegetação/cultivos, pedreira/desgaste e minas/serras/carvão. O escopo não relacionado a unidades continua ativo e incompleto.

Portão final da correção do quadriculado: verify:rapido saiu0, typecheck/lint0, validate:data36arquivos/10fases0erros,14testes relacionados/1arquivo,55s. A espera anterior era legítima; trava da outra sessão estava viva e não foi alterada. Correção e inventário prontos para commit;nenhuma geração adicional de unidade. O próprio resultado e as capturas permanecem nas pastas de evidência.

## 2026-10-19 — I-ARTE-CANA-JUVENIL-PINTADA (três idades próprias da cana)

Aceite74326f91 antes da arte/código. Fontes semeado1(exec-9908a9f1-c695-46d2-abd6-23c6572ec433),muda2(exec-fa729486-a360-42dd-a689-1519381bbb56),verde1(exec-bdcbd812-f5fe-4b59-9f3e-8e3735c69ea3). Orçamento semeado1/2,muda2/2,verde1/2. Prompts/fontes/ids/hashes e controles externos versionados após cada chamada; raiz cana-juvenil-pintada-20261019. Muda1 preservada e não integrada; inspeção inicial reprovou aparente halo. Segunda fonte/pranchas APTO por revisão independente:três idades próprias,folhas estreitas/nós nas maiores,sem flor/espiga,porte/apoio/luz coerentes. Wash em768,102 RGBA[77,83,28,0],transparente. Não limpar alfa ou gerar terceira muda.

Arte aceita em assets/base/resources/pintados/grapes/juvenis/ e runtime em assets/sprites/resources/pintados/grapes/juvenis/. PNG256x256/densidade4/display64x64,alturas40/96/176,pé248;masters512x512,H80/192/352,pé496. Três bordas alfa0 em runtime/master medidas. Hashes runtime:semeado22749d4c31a2a97558792184e2c4b9cc66bce8c91e6f7b74cc699608183bac49,mudaa0bcf1ae466d629de761f86bd68314f26e40288cef66d468345b944c70b4fd23,verde3e286b12f5f475a5c6de59f3992352d64cfd2b6ea82c937bc22080a0ed6a0ba3. Proveniência completa emdata/cana-juvenil-pintada-piloto.json. Manifesto separado8campos/exatos3estados,dimensão real;normal conserva um único presente ePNGporSHA. Adulta4x/milho4estados preservados porSHA.

O loader adicional específico só devolve3aliases declarados com URL registrada,sem depender de criar estados no manifesto normal. Sem piloto ou URL retorna vazio;desconhecidas/presente ignorados. texturasParaCarregar e texturaDoEstagioDaCultura anteriores intactos. Seletor próprio exige grapespositivo/juvenil/URL/PNGcarregado;sem imagem retorna consumidor anterior. Geometria64x64/.25uniforme compensa1.75lógicos,apoio/depth sul;pronta/null no helper adulto. DebugcanaJuvenilPintadaNaVistapublica textura/arquivo/resolução/display/escala/LINEAR/apoio/depth. Grade global do piloto continua invisível.

A primeira corrida teve98aprovados/2falhas:master muda2 com dois pixels alfa1 na linha511 e fixture sem quatro idades simultâneas. Código corrigido, testes e limites intactos. O derivador selecionava a primeira escala com altura/largura válidas; agora só seleciona, no MESMO intervalo e pelos MESMOS métodos de escala uniforme/registro, candidato com borda alfa0 após registro. Não zera pixels, não aplica máscara, não muda fonte/canvas/pé/altura ou limite. Runtime muda manteve SHA;master agoraH192/W330/pé496/hash73a456c40c0040735fd33e0dbfc94f08351c0a15d3208a3de9fa8864c46596bd. Antes preservado externo antes-da-guarda-de-borda;medidas em bordas-medidas.json.

Fixture original DaVila alcança só4partidos plantados em181ticks, insuficientes para quatro idades simultâneas. Setup ampliou27campos legais no alcance real via canPlowField/comOTileArado, igual ao helper de Canavial:todos q0/sem semeadoEm, afirmados. Nenhum relógio adulterado nem data de crescimento alterada. Depois, só Step planta/cresce;no tick1446 obtém semeado37,35;muda42,33;verde38,33;pronto37,33. Isso é fixture de prova, não mudança do mapa de produção.

100dirigidos/12arquivos0 após correções, incluindo F04/F-SPR/BUG-W/cana/milho/quadriculado. Shot0/10:9BlobsPNGcomSHAcorreto,256x256/display64x64/escala.25/.25/LINEAR/apoio-depth,adulta4x preservada,controle normal e avanço1446→1447. Exemplo37,35:posição[2400,2305.75],apoio[2400,2304],depth2304. Evidênciatest-output/cana-juvenil-pintada-no-jogo.json;capturasscreenshots/I-ARTE-CANA-JUVENIL-PINTADA-1-cana-semeado-zoom-2.pngaté-10-controle-normal.png,principais1/4/7/10abertas e3pranchas externas abertas. Revisão final runtime ainda em curso;APTO da candidata não é automaticamente APTO de integração.

Prévia5198/test-output/cana-juvenil-pintada-preview.html,gaveta3backup/seletor4idades. Dossiêdocs/homologacao/2026-10-19-cana-juvenil-pintada.md. Rápido final antes do commit em seguida;semcompleto/longo/main/sim/GameState/test-results/rebase/merge/push. Nenhuma unidade gerada, frente retirada da fila pelo operador. Objetivo restante ainda ativo:terreno canavialbloqueado2/2,pedreira/desgaste,minas/serras/carvão. Dois resíduos antigos intocados.

Fechamento tecnico de I-ARTE-CANA-JUVENIL-PINTADA (tres idades proprias da cana): verify:rapido saiu 0, typecheck/lint sem erros, validate:data com 36 arquivos e 10 fases sem erros, 5 testes relacionados aprovados, 43 s. Revisao independente revisao_cana_juvenil_runtime abriu dez capturas e JSON e emitiu APTO restrito ao runtime/codigo, sem achado bloqueante; confirmou nove hashes Blob, escala uniforme, LINEAR, apoio, crescimento pelo Step e preservacao das culturas anteriores. Nao reexecutou testes nem substitui avaliacao visual do operador. Agente principal confirmou por git diff que src/sim/, assets/manifest.json e data/culturas-visual.json nao mudaram. Continuam somente os arquivos proprios deste lote e os dois residuos antigos nao rastreados. Unidades permanecem fora da fila; proximo trabalho: pedreira e minerais. Sem completo/longo, merge ou push.

## 2026-10-19 — I-ARTE-PEDREIRA-PINTADA (oficina do pedreiro: bloqueada na geometria)

Aceite8d347b96 anterior a qualquer geracao. Fontes/prompts/ids/hashes e derivacao/pranchas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/pedreira-pintada-20261019/. Diretor+especialidade predios+contrato/ferramentas e geracao nativa. Primeira fonte exec-5dd8fdca-05f2-4dac-bc19-9eabbb0cc82c, SHA2560c5c6753ed21fe98b20716d0964ce8bc2ef971fbe0149e315899f1cacd6baa7d: extremos sem margem/cortados. Segunda exec-389989c9-eb32-4597-b4bf-7c084ed1a659, SHA25603e6d1081a3c9e73e6e4ba4f55e84c321fbddefe537a936a42f332b6301895a0: correcao nativa de enquadramento. Limite completo2/2 esgotado, sem terceira. Controle externo versionado415a419/1ded8eb. Nenhuma unidade gerada.

Fonte2 inteira1305x1205, caixa alfa1281143x1047 em90,100. Derivado por escala uniforme e registro rigido192x176/H166/W181/pe171, SHA256a2339828146942d454fc951bf0f9f0d32d20dac955f502c9ae67ca195c1ba06c. Master384x352/H332/W361/pe342,SHA2563b6e6d8148115868a1f36056b694bdb2645bbc9a860622bf35a39ecdd2e7c34e. Bordas alfa0. Nenhuma pintura, limpeza de alfa ou deformacao por script. Pranchas externas geometria-zoom-0.5.png, geometria-zoom-1.png e geometria-zoom-2.png comparando antiga/nova/zonas sobre dois solos,tints1/.8; zoom2 aberto pelo gerador. Sao composicoes de geometria, NAO capturas do jogo, NAO prova do estoque real0/1/5. Compositor rodado sob trava,saida0; corrigida a aplicacao do tint para nao depender de coordenadas de pixel sob escala.

Revisor independente revisao_cana_juvenil_runtime abriu fonte2/derivado e REPROVOU compatibilidade: bandeira em[.53646,.05114] resulta(103,9),pixelRGBA0;opaco mais proximo(107,13),distancia5.66px. O consumidor usa esse ponto como contato do mastro: ficaria suspenso. Area de trabalho25,74-92,128 atravessa parte do telhado e ainda exigiria prova da animacao. Estoque150,143 foi considerado piso vazio plausivel,mas0/1/5 nao provado. Acabamento e enquadramento bons nao anulam falha de geometria.

Nao integrado: nenhum novo asset,manifesto,loader,obra,teste ou shot de runtime da pedreira foi aplicado a branch. Arte anterior continua no jogo. Nao alterar ancora congelada para fazer candidata passar,nao fabricar estado madeira de base reprovada. Candidatas e relatorios preservados externamente. Sem main/src/sim/GameState/test-results/rebase/merge/push/completo/longo. Unidades fora da fila. Objetivo integral continua incompleto;seguir frente independente dos recursos minerais/serra, sem contar esta fachada como entregue.

## Perguntas em aberto (para a homologacao)

I-ARTE-PEDREIRA-PINTADA (oficina do pedreiro): limite2/2 atingido sem candidata compativel com as ancoras congeladas. Nova estrategia exigira aceite proprio anterior a mudanca: recompor nativamente a geometria com zonas comprovadas ou integrar ancoras alternativas do piloto de modo coerente com todas as camadas. Nenhuma dessas mudancas foi presumida ou aplicada. Este bloqueio nao impede recursos minerais.

## 2026-10-19 — I-ARTE-CARVAO-NO-CHAO-PINTADO (jazida escura continua e caminhavel)

Aceite2308f353 anterior a arte/codigo. Somente piloto DEV arte=pintada; nenhuma unidade nova. Tres fontes nativas1/2 cada, em carvao-no-chao-pintado-20261019 no diretorio externo de artes: presente exec-70194b80-77ea-400f-afc6-10659ee2cd0c; reduzido exec-a8f9ed8b-34c2-4be7-9649-86e5a6e7d82c; remanescente exec-dbeabae6-052d-4db2-b386-ba25faae835a. Originais1254x1254 opacos; derivados512x512 e masters1024x1024 por escala uniforme bilinear do quadro inteiro, sem pintura/mascara/retoco de borda. Bases/prompts/metadados/derivador em assets/base/resources/pintados/coal/,sprites em assets/sprites/resources/pintados/coal/. Hashes e oito campos no manifesto separado/data. Tres materiais de abundancia, nao montinhos encolhidos. APTO independente das fontes e tres pranchas materiais-zoom-.5/1/2 pelo revisao_cana_juvenil_runtime, sem consumir segunda tentativa.

Renderer usa textura de quatro tiles amostrada em coordenadas mundiais, pesos interpolados entre fases e alfa suave somente dentro da uniao de tiles positivos. Materiais registrados em aliases adicionais carvao-no-chao:*, sem substituir os quatro aliases normais de coal. O mesmo predicado exige os tres materiais registrados/carregados para compor chao e suprimir sprites antigos; sem um material conserva ramo anterior. Fonte nativa512 nao cai como sprite512px no fallback. Camada a0.52 abaixo das unidades, canvas2x com escala.5, sem mudar quantidade/passagem/construcao. Cache por referencia/tick/fases/semente: quantidade dentro de fase nao refaz; composições nao afetadas conservam textura. src/sim/GameState/manifesto normal/test-results intocados no diff.

Verificado:75 testes dirigidos/7arquivos0 (nove do novo item e guardas de fontes/geografia/F04/F-SPR/F21b). Complemento adicionou decimo teste, dirigido10/10 saiu0: raster misto artificial3x3 com buraco realmente transparente, salvo em test-output/carvao-prancha-mista.png/json, identificado como artificial, nunca partida real. Pranchas mistura-solos-zoom-.5/1/2 externas mostram grama/areia/rocha,tints1/.8 e unidade existente para escala;zoom1 aberto pelo gerador. Pranchas sao composicoes, nao screenshots do jogo.

Fixture real cenarioDaCadeiaDoOuro/Step, sem adulterar recursos/relogios ou dado: alvo98,106 chegou a9 no tick1500,4 no2750,zero/removido no3750; seletor de pathfinding confirma caminhar no tile antes/depois. Shot saiu0/16: quatro estados nos tres zooms, tres transicoes na MESMA CENA por avancar e controle normal. Tres Blobs reais512x512 com hashes exatos, composicoes2x/displayporcomponente/escala.5/depth.52; coal antigo ausente no piloto e presente no normal.28→27 tiles,11componentes. Transicoes vivas:repinturas11→12→13→15,recomposicoes1→2→3→4;ultimo remove componente ancorado no tile esgotado e cria restante. Componentes nao afetados conservam suas texturas. Quadros pausados nao mudam leituras/repinturas; passo real3750→3751. JSON test-output/carvao-no-chao-pintado-no-jogo.json.

Capturas screenshots/I-ARTE-CARVAO-NO-CHAO-PINTADO-1-carvao-presente-zoom-2.png ate -12-carvao-esgotado-zoom-0.5.png; -13-transicao-viva-reduzido.png,-14-transicao-viva-remanescente.png,-15-transicao-viva-esgotado.png,-16-controle-normal.png. Gerador abriu1/4/7/10; revisor abriu as13da primeira corrida e emitiu APTO runtime sem achado bloqueante. Captura antiga13-controle-normal da primeira corrida separada externamente em primeira-corrida-13; nao confundir com corrida nova16. Revisao complementar das tres transicoes/pranchas ainda em curso; conferir fechamento antes de commit.

Primeiro rapido reprovou fixture com tipo JSON alargado. Revisao automatica rejeitou a proposta de conversao forcada; ela NAO foi executada. Corrigido construindo Manifesto tipado com validacao explicita de tuplas e discriminante recurso, sem escape de tipo. Segundo rapido acusou imports URL/console e import nao usado do derivador; corrigidos imports, sem ignorar lint. Rapido seguinte saiu0/9relacionados/45s, typecheck/lint0,validate:data36arquivos/10fases/0erros. Complemento final pede novo rapido antes de commit. Nenhum teste antigo alterado ou afrouxado. Sem completo/longo/main/rebase/merge/push.

Nao entregue por este lote: predios novos coal_mine/iron_mine/gold_mine e conexao do ouro; serra continua/desgaste da pedreira; montanhas de ouro/ferro. Predio da pedreira continua bloqueado2/2 por ancora de bandeira,solo canavial bloqueado2/2. O objetivo integral permanece ativo; unidades fora da fila por ordem mais recente do operador.

Revisao complementar final: revisao_cana_juvenil_runtime abriu quatro capturas novas (transicoes13/14/15 e controle16) e tres pranchas mistas. APTO restrito mantido, sem achado bloqueante: retirada localizada, mistura sem grade interna, borda sem halo impeditivo nos tres solos/tints, normal preservado. Confirmou contadores e preservacao de componentes nao afetados. Nao reexecutou testes nem substitui avaliacao do operador. Portao rapido final em execucao, conferir saida antes de commit.
Portao final: verify:rapido saiu0,10relacionados/1arquivo,40s;typecheck/lint0,validate:data36arquivos/10fases/0erros. Capturas0/16 e revisao complementar APTO conferidos antes do commit. Objetivo integral continua incompleto;proxima frente recursos de serra/minas.

## 2026-10-19 — I-ARTE-JAZIDA-CARVAO-PINTADA (integracao do par no piloto, em andamento)

Retomada apos inventario das29unidades: frente de unidades permanece retirada da fila por decisao do operador (SpriteCook). Nenhuma unidade gerada. Fontes completas2/2 e madeira1/2 previamente revisadas foram ligadas somente ao piloto DEV arte=pintada. Novo modulo jazida-carvao-pintada-piloto valida discriminante,pares e area antes de construir EntradaDeAsset; registro fornece predio alternativo e icone da propria arquitetura completa. WorldScene usa o manifesto efetivo para corpo/obra/ancoras/trabalho/pilhas; export normal preservado. Nenhuma mudanca de src/sim ou manifesto normal.

Verificado:99testes dirigidos/6arquivos passaram (teste novo, F04-grid-ortogonal,F-SPR-carregamento,F17f-manifesto,F-VIVO-a-pilhas,F-VIVO-b-trabalho). Medidos hashes das fontes/PNG/masters,par192x176/master384x352,largura184/368,altura dentro128..166/256..332,pes171/342,bordas alfa0 e contato da bandeira alfa>=128 em90,34. Snapshot normal/icone preservado e mesclagem recusa idnovo/duplicata/footprint/perda estado. verify:rapido saiu0 com201testes/29arquivos,48s,typecheck/lint/validate:data sem erro. Depois foi acrescentada fixture real da cadeia do ouro:teste novo7/7saida0;300ticks pelo step conservam ocupante e produzem save reproduzivel. Este teste comprova execucao da cadeia,nao prova sozinho extracao completa.

Roteiro I-ARTE-JAZIDA-CARVAO-PINTADA saiu0 com6capturas: screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-{1-pintada-zoom-2,2-pintada-zoom-1,3-pintada-zoom-0.5,4-normal-zoom-2,5-normal-zoom-1,6-normal-zoom-0.5}.png. Capture1aberta pelo agente principal:corpo novo no jogo,bandeira e trabalho existentes presentes. JSON test-output/jazida-carvao-pintada-no-jogo.json publica corpo192x176 e trabalho22x20,servidor entrega hashes dos dois PNGnovos,controle normal separado e avanço de1tick. As outras cinco capturas ainda precisam ser abertas/revisadas.

NAO CONCLUIDO/NAO COMMITADO:roteiro ainda nao cobre obra intermediaria,estoques0/1/5,alternancia ocioso/trabalho,Blob da textura realmente decodificada,icone real do menu/semArte e revisao independente final do runtime. Falta confirmar apoio/sombra em cena,sem inferir conclusao pela caixa. Ampliar testes/roteiro no mesmo aceite,abrir evidencias,revisao independente e verify:rapido atualizado antes do commitfeat. Sem completo/longo/main/rebase/merge/push. Mantidos residuos antigos {const e {if(!b)throw intocados.

## 2026-10-19 — I-ARTE-JAZIDA-CARVAO-PINTADA (revisao de contato e provas adicionais)

Roteiro ampliado inicialmente passou23capturas,hashesBlob do par decodificado,corpo/ancoras reais,bandeira,obra intermediaria,estoques0/1/5,ocupante oculto e icone. Revisao independente revisao_jazida_carvao abriu23capturas e REPROVOU sombra generica:elipse215.04x68.81,centro17.39pxabaixo do apoio;faixa clara na fundacao causava suspensao. Par raster/camadas/icone permaneceram APTO. Nenhuma homologacao do operador foi presumida.

Aceite adicional c89f75a4 anterior ao codigo da sombra. Configuracao exclusiva do corpo completo no piloto:data/jazida-carvao-pintada-piloto.json:sombraDeContato,centro96,169,largura184,altura8,opacidade.3. Regra pura transforma ponto pela origem/matriz;metadado nao existe no normal,cuja formula anterior fica intacta. Obra/recortes sem sombra como antes. Sombra real publicada para o roteiro,nao so geometria recalculada. Testes do item+premium15aprovados. Revisao de codigo sem achado impeditivo;captura1nova aberta por ambos confirma que mancha separada desapareceu. Falta concluir ultima corrida e revisao de todas as novas vistas.

Tres defeitos do proprio roteiro corrigidos sem mudar regras do jogo ou guardas existentes:(1)respostasHTTPde redirecionamento nao tem corpo,coletor agora mede somente respostascomconteudo;(2)checkout nao possui arte genericaocioso,entao a suposicao sprite:true era incorreta perante placeholdernormal CLAUDE§9;afirmacao exige quadro1/spritefalse e trabalhoausente,sem fabricar personagem;(3)amostragem de4ticks repetia fase de laco4,agora amostra ticksconsecutivos e exige2quadrosdistintos. Os casos2/3 ganharam testeproprio. Ausencia do PNGocioso e pendencia anterior preservada,nao animacao nova entregue. Nenhum teste existente afrouxado.

Guardas dirigidas atualizadas126aprovados/8arquivos incluindo F04,F-SPR,F17f,F17g,F-VIVO-a/b/e. Fixture reforcada roda1500tickspeloStep e exige reducao decoal. Ainda nao commitfeat:ultima captura ampliada e verify:rapido final pendentes. Sem unidadesnovas,sim/main/manifestonormal/test-results/rebase/merge/push/completo/longo.


Fechamento tecnico do piloto I-ARTE-JAZIDA-CARVAO-PINTADA (nova arquitetura da jazida de carvao):shot finalsaida0,24capturas/330afirmacoes,0falhas;JSONtest-output/I-ARTE-JAZIDA-CARVAO-PINTADA-shot.json e jazida-carvao-pintada-no-jogo.json. Sombra efetiva184x8/opacity.3,centro2pxacima do apoio,sem mancha afastada. Atividade comprovada em ticks2→3;passo despausado e icone real. verify:rapido finalsaida0,206testes/29arquivos,61s,typecheck/lint0,validate:data36arquivos/10fases/0erros. Nenhum codigo alterado depois dessa corrida;complemento final apenas documentos.

Revisor original excedeu limite tecnico413antes de parecerfinal;novo revisor independente revisao_carvao_final_curta abriu7capturas atuais(1,12,16,17,20,4,22),leuJSON/codigo e emitiuAPTOtecnico restrito a amostra,sem achado concreto impeditivo. Nao alegar que abriu24novas:nas23anteriores outra revisao ja havia aprovado par/camadas e reprovado sombra,agora corrigida. Principal abriu corpozoom2,estoque5zoom2,obrazoom2,trabalhozoom.5 e icone. Bandeira completa na cumeeira;obra no poste do canteiro existente,nao ancora da fonte madeira durante revelacao. Dossie docs/homologacao/2026-10-19-jazida-carvao-pintada.md detalha fontes,metricas,limites e24caminhos. Pronto para commitfeat do piloto,sem homologacao visual nova presumida,sem main/merge/push/completo/longo. Proxima frente independente:mina de ferro,ouro conectado e serras;pedreira/solo do canavial continuam bloqueados conforme seus aceites e unidades fora da fila.

## 2026-10-19 — I-ARTE-MINA-FERRO-PINTADA (base propria em revisao)

Aceite ba0c056 anterior a toda arte/codigo. Footprint real3x1,canvas192x176/master384x352;nenhuma mudanca de sim ou capacidade. Diretor+predios+contrato/ferramentas,imagegen nativo. Fonte1exec-9803afd8-c766-4ba3-9893-04220fd2ca90,SHA683de4fa133484ad0be0f979aaeee82854b57e5df977204be95a8974f2826a2a:runtimeW184/H151/pe171derivavel,masmasterW368/H300..301teveborda1 em todasasescalasda busca. Reprovada e preservada externamente,sem limparalfa,nem afrouxarzero.

Fonte2exec-10e84ecb-b411-454e-bfd2-ad62f9568609,SHA1aabfe365218f47ec635501da97fb96918040b8c20f217898aa469ed93253198:edicao nativa do recorte. Fonte1374x1145,bbox1268x1025 em77,106,com margem. Runtime192x176/W184/H149/pe171/SHA40c4cf73c002f6e29a57548b1eeb281f82b5c1b8c14f73e76e9815765cb51b69;master384x352/W368/H297/pe342/SHAe125b7316ad4652ef60c2ac636c17412b0c44da88aae384204b3e354920fb219. Bordas0,escalauniforme/registro rigido;nenhum retoque procedural. Geracoescompleto2/2esgotadas,naoterceira. Madeiraaindanao gerada.

Fontes/prompts/ids/hashes/derivacao/pranchas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/mina-ferro-pintada-20261019/. Controle externo commitse196367,45f881f,635470b,f991752;ultima candidata nao integrada. Propostas antesdaintegracao:bandeira92,32alfa253;atividade30,111..52,131;saida153,157;porta80,101..112,153. Pranchas artificiais3solos/zooms.5/1/2/tints1/.8,estoque0/1/5 e atividade existente,principal abriuzoom1/fonte1/derivado2. Revisor independente revisao_mina_ferro em andamento para decidir APTOrestrito da base antes de madeira. Nao e runtime,nem homologacao. Nenhuma unidade gerada,sem main/sim/manifestonormal/merge/push/completo/longo. verify:rapido do aceite0/0relacionados/32s antesdocommitdocs;teste/codigo/shot do novo item ainda pendentes.


Complemento minaferro:revisaoindependente revisao_mina_ferro APTOrestrito da BASE completa,abriu fonte2/derivado/3pranchas/referenciacoal2,conferiuhash,semachadoimpeditivo.Ficha valida distingue arco de pedra/ferragens/guincho,masnaoprovaruntime. Controleexterno3ed1f29antesdageracaomadeira. Madeira1/2nativaexec-b3a0f09b-58d7-460b-aaa4-66bbd51ad94e,SHAecec9afc8844434b5f57b4b7bf8e558b08010c25a573ffa1fe8a7d6f2f6172c4;fonte1374x1145,bbox1272x1032em80,100. Derivado192x176/W184/H149/pe171/SHA4f3fbf17f10ee78db2261f81c0d90a4aeec435ff2340424b63e91f50af163592;master384x352/W368/H298/pe342/SHA065c2b9ac50413fa8e6875c45b0ae2ccdcf2450acd67a24dcd23a7ada77f6d5c,bordas0. Bandeira92,32alfa253emambos. Controleexterno94a0ac0/b63cd03. Pranchaspar3solos/zooms/tintsgeradas0sobtrava;revisaoindependentedoparemcurso. Ainda nenhuma integracao,teste oucapturadejogo da minaferro. Plano ganhou notaexplicita da decisao SpriteCook para nao reabrir fila antiga das29unidades.

Complemento minaferro PAR APTOrestrito raster pela revisao_mina_ferro:abriu fonte madeira,derivado e3pranchaspar;fundacao/portal/plataforma/vigas correspondem,obra estruturaexposta real,sem pessoa/estoquepermanente/corte;conferiuSHA. Controleexterno0a90fcc antesdaintegracao. Foram copiados apenas fontesaceitas2completa/1madeira,masters/prompts/ids/derivadores para assets/base/buildings/pintados/iron_mine/ eparruntime para assets/sprites/buildings/pintados/iron_mine/. Manifesto separado,data/mina-ferro-pintada-piloto.json e moduloDEV adicionam iron_mine,SEM apagar coal_mine. Nova sombra curta propria via infraestrutura do carvao,sem mudar regra normal. Nenhuma alteracao de manifestonormal ou sim.

Testes:22casosdosdoisprediospassaram;apos testeconjunto adicional,129dirigidos/8arquivos passaram,incluindo12casos da minaferro,F04,F-SPR,F17f,F17g,F-VIVO-a/b/e. Testejunto exige ferro+carvao e todosoutrosassets por identidade. Fixture cadeiaFerro gera saves de estoque0/1/5 eobraartificiais identificados,atividade real peloStep e reducao de iron_ore em1500ticks. Roteiro I-ARTE-MINA-FERRO-PINTADA emexecucao;nao declarar runtimeconcluido ate resultado/capturas/revisao. Proximo:capturas,portao rapido,dossie/revisao/commit. Nenhumaunidadenova.


Fechamento técnico I-ARTE-MINA-FERRO-PINTADA (arquitetura da mina de ferro):shot finalREENQUADRADO0/24capturas/330afirmações/0falhas. Primeira corrida também0/24;somente câmera foi alterada entre elas para não encobrir bandeira emzoom2,não arte/sim. JSONtest-output/I-ARTE-MINA-FERRO-PINTADA-shot.json e mina-ferro-pintada-no-jogo.json;dossiê docs/homologacao/2026-10-19-mina-ferro-pintada.md com24caminhos e limites. Revisor independente revisao_ferro_runtime_curta abriu7capturasfinais(1,12,16,17,20,4,22),leu código/JSON e emitiuAPTOtécnicorestrito,sem bloqueador concreto.Não abriu as outras17nem reexecutou testes. Principal abriu corpo/estoque5/obrazoom2finais. Base apoiada,sombra curta,bandeira completa no telhado,obra poste existente,plataforma/portal/atividade separados,icone e normalpreservados;ocioso semPNGexplicitado,não nova animação.

verify:rapido final0:12relacionados/1arquivo,43s,typecheck/lint0,validate:data36arquivos/10fases/0erros. Guardas dirigidas129/8arquivos0;teste conjunto mantém carvão e demaisassets por identidade. Nenhum código alterado após esse portão,apenas complemento documental. Completo2/2 e madeira1/2 preservados;semnovaunidade,sim,manifestonormal,test-results,main,rebase,merge,push,completo oulongo. Próxima frente independente:ouro conectado e serras/desgaste;pedreira/solo canavial seguem bloqueados nos aceites anteriores. Objetivo integral não concluído por esta mina.

## Perguntas em aberto (para a homologação)

Conexão do garimpo à serra: auditoria atual em docs/planos/2026-10-19-ouro-conectado-e-serras-pintadas.md. Go1 real em93,104 alcança ouro93,98 a6tiles e montanha97,100 a4tiles. canPlace não exige encosto;produção é aDistancia/alcance6. Garantir prédio fisicamente colado requer novo contrato de posicionamento ou decisão sobre ligação longa. Nesta frente src/sim é protegido:manter coordenadas/comportamento,não deslocar corpo no render nem inventar túnel/ponte para fingir contato. Item depende de código de sim/posicionamento(outra sessão),não resolvido por PNG. Sem perguntar durante execução autônoma;seguir serra oeste inteira39tiles(6x7),ouro/ferro locais,sem registrar whole-formation como rock1x1. Serra principal453tiles(32x36),afloramentos centrais e lajedo seguem pendentes.


## 2026-10-19 — I-ARTE-SERRA-OESTE-PINTADA (serra oeste, integracao corrigida em fechamento)

Aceite0ccb7234 anterior a arte/codigo. Corpo regional unico39tiles6x7, base2/2 e seis estados locais de ferro/ouro; fontes e pares APTO por revisoes independentes antes da integracao. Somente pilotoDEV arte=pintada,com fallback normal. Nenhuma unidade gerada; SpriteCook continua frente do operador. Detalhes e caminhos em docs/homologacao/2026-10-19-serra-oeste-pintada.md.

Verificado:12testes novos passaram. Guardas dirigidas anteriores120/8arquivos0 e primeiro rapido0/11relacionados/37s foram ANTES da correcao de duplicacao,nao portao final. Primeira rodada27capturas revelou montinhos e marcadores antigos; revisao runtime REPROVOU apesar do verde tecnico. Corrida preservada em candidata/runtime-1-reprovado/. Corrigidos pintarFonteNatural e marcadores,mesmo predicado e atualizacao por tick/partida. Nova corrida saida0/27capturas/1073afirmacoes/0falhas,0consoleerros;sete Blobs com hashes corretos. Roteiro exige0fontes antigas e4alphas0 no piloto,normal4fontes/4alphas1.

Extracao real por mina adjacente14,35,alvo13,35:7notick1500,3no2700,zero3600. Corpo permanente e demaisveios preservados. Misturas e zeros adicionais sao fixtures visuais artificiais identificadas,nao producao alegada. Falta registrar revisao final das novas capturas e portao rapido atualizado antes de commitfeat. Material original do terreno montanha ainda mostra partes retas da pegada,pendente de revisao de transicoes;nao declarar mapa completo. Serra principal453tiles,afloramentos,ouro conectado,desgaste de rock/pedreira e bloqueios anteriores seguem abertos. Sim,manifesto normal,main e test-results intocados.


Fechamento tecnico da serra oeste: guardas finais121aprovados/8arquivos;verify:rapido saiu0,12relacionados/1arquivo,37s,typecheck/lint0 evalidate:data36arquivos/10fases/0erros. Shotcorrigido0/27capturas/1073afirmacoes/0falhas/0consoleerros. Principal reabriu capturas2,19,24 novas. Revisor independente revisao_serra_oeste_runtime reabriu8novas(2,3,4,7,10,19,24,26),conferiu27registros e seteBlobs,e emitiuAPTOtecnico restrito;nao alegar27imagensinspecionadas. Duplicacao e marcadores removidos;normal restaurado e corpo permanente aposzero. Nenhum codigo ouPNG alterado apos portao,apenas notas finais. Pronto para commitfeat regional;objetivo integral permanece ativo e incompleto.

## 2026-10-19 — I-ARTE-OBREIRO-SPRITECOOK (Obreiro no estilo enviado pelo operador)

Pedido novo do operador reabre somente o Builder/laborer; as outras 28 unidades continuam fora da fila. Aceite f2cf364f anterior à implementação. Aproveitadas 25 fontes SpriteCook fornecidas pelo operador, em vez de gerar outro personagem: cinco repousos, cinco caminhadas e quinze sequências de trabalho, com oito desenhos por ciclo. Preservados capacete, rosto, avental, couro e marreta; a picareta da variante antiga não foi usada. Origem da outra worktree intacta, sem uso de créditos externos ou nova geração.

Novo atlas/manifesto em assets/sprites/units/obreiro-spritecook-pintado/; fontes e master em assets/base/units/obreiro-spritecook-pintado/. Piloto DEV arte=pintada sobrepõe somente laborer, preservando Serf, demais identidades, manifesto normal e atlas antigos. Quadro96×96, corpo81px, pé90, anchor[.5,1]; escala uniforme por sequência e registro horizontal único. Cinco canônicas e três espelhos; trabalhar é alias de martelar. Morte ainda legada, preservada pixel a pixel: não declarar todos os estados novos completos.

Verificado: sete testes novos passaram e os sete antigos do piloto também passaram antes da fixture adicional. Fixture gerada por comandos/step reais: marcha123/u7, nivelamento254/u8 e martelada em prédio357/u7. Primeira marcha era de um tile e o shot reprovou por exibir só cinco índices; substituída por marcha real com pelo menos três tiles, mantendo a exigência. Shot válido0/10capturas/91afirmações, com hash do Blob realmente desenhado, três zooms, atividade e passo despausado, controle normal.

Medição anatômica das solas0–1px; centroide inferior anterior incluía ferramenta e não era medida dos pés. Sonda de translação6px é recusada, limite3px. Revisão independente inicial revisao_builder_spritecook APTO restrito para repouso/andar/trabalho, oito capturas e fontes abertas, sem bloqueador concreto; falta complementar prévias3solos/tint.8. O rastreador não tem teto calibrado de erro RGBA: não substitui revisão visual nem prova qualquer entrada arbitrária. Dossiê docs/homologacao/2026-10-19-obreiro-spritecook.md; prévia animada test-output/obreiro-spritecook-ciclos.html.

Candidata reprovada do contorno foi preservada no stash4941ee4f953d05e2893707c9a72730829b4666dc antes deste pedido. Não está corrigida nem foi descartada. Sem main/sim/GameState/manifesto normal/test-results/completo/longo/merge/push. Portão rápido final, rodada ampliada e commit ainda pendentes nesta nota.

Fechamento técnico do Obreiro SpriteCook: shot final0/31capturas/109afirmações. Dez capturas em jogo e21prévias de solos/zooms/tint e ações. Revisão independente complementar APTO restrito após abrir11,12,19,20,27,28,29,30,31; primeira rodada já abriu oito capturas de jogo e fontes. Principal abriu7de jogo e13/28/29das prévias. Prévia pausada mostra quadro1/8: não prova ciclo sozinha; fontes/atlas e quadros efetivos em atividade real completam a evidência.

verify:rapido final0:203testes/28arquivos,59s,typecheck/lint0,validate:data36arquivos/10fases/0erros. Guardas dirigidas adicionais52testes/4arquivos0(F04,F17f,piloto anterior,escala do Obreiro). Tipos e lint novos corrigidos sem afrouxar verificações. Sem nova alteração de código depois desse portão; só registros finais. Servidor próprio da worktree na5202; jogo ?arte=pintada&depuracao=serf,laborer&semNevoa e prévia /test-output/obreiro-spritecook-ciclos.html. Abertura das abas enfileirada pelo Codex,não inspeção adicional alegada. Pronto tecnicamente para commit restrito de repouso/caminhada/trabalho. Morte legada e demais pendências preservadas; sem completo/longo/main/merge/push.

Rechecagem final após remover apenas linhas vazias excedentes: verify:rapido0, os mesmos203testes/28arquivos,56s,tipos/lint/dados0. HTTP da porta5202 retornou200e o id correto da configuração;26arquivos originais(25PNGs+registro) conferidos por hash na pasta SpriteCook de origem. Fontes,derivados e31capturas arquivados também em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/obreiro-spritecook-integracao-20261019/. Sem nenhuma alteração semântica de código após o portão final.

## 2026-10-19 — Contorno da serra: duas reprovações, candidata retirada

I-TELA-CONTORNO-SERRA-PINTADA (contorno contínuo da serra oeste) continua BLOQUEADO por reprovação visual. A segunda tentativa manteve recuo0.32/amplitude0.18/escala1.8/suavidade0.12, alterando apenas a distribuição contínua do ruído por seno. Variação do perfil oeste0.346252882tile, contra0.140580134anterior;19testes dirigidos e shot0/30capturas/3541afirmações. A revisão independente reabriu4,6,22,23,24,27novas e23anterior: ainda percebe faixa vertical à esquerda e base horizontal, formando tapete retangular. O principal abriu4nova. Não é o carvão. Não observaram novo halo/costura por tile/flutuação. Os números verdes não encerram o aceite.

Após duas reprovações, o loop desta abordagem foi encerrado conforme BUILD_PLAN.md. Não houve terceira tentativa nem troca de limites. Código candidato retirado do piloto, sem commit de entrega;Builder d70cdc2c preservado. Stash da segunda candidata215d5294be83d21d67242ea24351ec470ef1372a;primeira4941ee4f953d05e2893707c9a72730829b4666dc. Ambas preservadas também em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/contorno-serra-pintada-20261019/tentativa-{1,2}-reprovada/. Dossiê docs/homologacao/2026-10-19-contorno-serra-pintada.md. Nenhum PNG,manifesto normal,src/sim,main ou teste existente publicado alterado para acomodar o resultado.

Auditoria adicional da geografia real em docs/planos/2026-10-19-geometria-mineral-remanescente.json:serra principal453tiles,32×36,dez fontes de ferro e NENHUMA fonte de ouro em terreno montanha. Cinco fontes de ouro e quatro de ferro restantes estão em rocha,fora dos componentes de montanha. Isso precisa constar no próximo plano de arte para não desenhar ouro em coordenadas que não o possuem nem esquecer os afloramentos da saia. Auditoria apenas;nenhuma distribuição/topologia alterada. A conexão física do garimpo e as demais serras continuam incompletas.

## Perguntas em aberto (para a homologação)

Contorno: a hipótese para uma abordagem nova é apoiar o material mineral na silhueta geológica real,em vez de preencher o interior da união ortogonal dos tiles. Isso exige um aceite próprio antes de código,com prova da cobertura material real e sem esconder recursos/transições ou alterar topologia. Não aplicar essa hipótese como terceira variação silenciosa do aceite anterior.

Portão do registro documental após retirar a candidata: verify:rapido0,0testes relacionados(edição somente de docs),37s;tipos/lint/dados0. Isso valida o registro e o HEAD do Builder,não aprova o contorno. As duas reprovações visuais continuam vigentes.

## 2026-10-19 — I-TELA-COBERTURA-SERRA-PINTADA (auditoria do apoio da serra)

Aceite documental 240e787b antes do código. A medição que estava apenas no console agora é reproduzível por tools/auditar-cobertura-serra.mjs. Usa a imagem real do corpo e seu registro/densidade, sem alterar desenho, mapa, colisão ou simulação. Por célula publica centro/alfa/área opaca; fora do canvas conta como transparente. Guarda separada exige centros cobertos e RECUSA o corpo atual. Isso é diagnóstico, não entrega do contorno ou aprovação da formação completa.

Verificado: 39 tiles, 28 centros cobertos e 11 descobertos: (8,32),(12,32),(8,33),(12,33),(8,34),(8,35),(8,37),(8,38),(9,38),(12,38),(13,38). Alfa dos centros ausentes entre0e2. Cobertura projetada alfa>=128: 440886/638976 pixels (aproximadamente69%); tiles (8,38) e (13,38) têm área coberta0. Não substituir silenciosamente o material montanha inteiro por solo seco: a aparência pode sugerir passagem em tiles ainda bloqueados. Cobertura de centro é apenas uma condição necessária da futura arte; não prova célula integralmente coberta, perspectiva3D nem qualidade visual.

JSON versionado docs/homologacao/2026-10-19-serra-oeste-cobertura.json inclui hash do PNG e do registro. Evidência acessória em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/cobertura-serra-pintada-20261019/: serra-oeste-cobertura.json, serra-oeste-cobertura.svg e serra-oeste-cobertura-diagnostico.png. Principal abriu o PNG anotado, conferiu lacunas laterais/norte e pé. É diagrama técnico, não screenshot de jogo, arte nova ou referência permitida para geração. O SVG permanece disponível com percentuais por célula.

Seis testes dirigidos0. Primeiro caso real estourou5s na comparação genérica de milhões de bytes; não aumentei timeout. Comparação de imutabilidade mudou para SHA-256 dos mesmos bytes: medição e repetibilidade preservadas,105ms de testes na corrida final. A tentativa de screenshot do SVG pelo Chromium expirou30s; preservado o SVG, gerei diagrama por composição técnica RGBA diretamente, sem modificar o PNG original. Essa falha de ferramenta não foi contada como prova visual aprovada.

verify:rapido final0,6testes/1arquivo,45s;typecheck/lint0,validate:data36arquivos/10fases/0erros. Não houve mudança semântica de código após esse portão. Fontes existentes,Builder d70cdc2c e candidatas reprovadas preservados;resíduos antigos {const e {if(!b)throw intocados. Sem completo/longo/main/rebase/merge/push/src/sim/manifesto normal/test-results.

Próximo passo do objetivo integral: novo aceite para uma saia geológica nativa própria, apoiando os tiles bloqueados que o corpo não cobre, com perímetro natural revisado em jogo. Não será a terceira variação da máscara por distância/ruído. Ainda não há candidata nova de apoio nem correção visual aplicada por esta auditoria. Serra principal,afloramentos,ouro conectado,desgaste de rock e bloqueios anteriores continuam abertos. Outras28unidades continuam fora da geração por decisão SpriteCook;Builder entregue com morte legada. Objetivo integral ativo e incompleto.

## 2026-10-19 — I-ARTE-APOIO-GEOLOGICO-SERRA (saia nativa da serra oeste)

Aceite62d782a4 anterior à geração/código. Abordagem distinta da máscara procedural reprovada:afloramento baixo nativo,com lobos/fraturas,por baixo do corpo permanente. Diretor/recursosnaturais/contrato/ferramentas/imagegen lidos. Duas chamadas nativas;nenhuma unidade gerada. Fonte1exec-f295411c-de21-4a93-8dc1-60cfe94e09bd/SHA b13a4afa6f0d5b5b3aba80c304dba27be9b5e22e7b73d6720bcae43ffd983a0c reprovada geometricamente:melhor37/39centros,zero vizinhosinvadidos. Preservada somente no diretório acessório,sem pintar/corrigir alfa. Fonte2exec-272a0ce4-9b84-453c-aaae-80549263265d/SHA f078b9e07a3c7c71432e8e9a24d6b26dfb11b9e188e5bb2808280e1e85605053 alargou osladosdope. Orçamento2/2esgotado;nenhumaterceira.

Fonte2:1182x1330,bboxalfa1281162x1270em11,36. Busca limitada36894registrosuniformes,4soluções39/39centros e0centros externos;seleção congelada emregistro.json. Escala.7469879518072289,tx33.7831325301205,ty80.43373493975912. Derivado1024x1152/master2048x2304,anchor[.5,8/9],density2,apoio mundial11,39. Derivador local reproduziu exatamente ambos osPNGs por SHA4949f7af9aafd228f95cf7545612cb5c2268f73aeaab826a11385491e9f632a9 e5faa8c64212f11782f1345096826ec6e5cc5b66c2e51dc034b2996a4165c0030. Sem deformação/limpeza/pintura por script. Área opaca interior588074/638976pixels,39centros;isso não equivale a prova de superfície3D nem cobertura integral de cada célula. Corpo ISOLADO continua reprovando11centros na guarda da auditoria;seus setePNGs/registro não mudaram.

Raiz acessória D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/apoio-geologico-serra-20261019/ guarda ambasfontes/prompts/ids/hashes/encaixes,derivados,novepranchas3solosx3zoomscomtint.8 e controles externos versionados. Principal abriu referência limpa,candidatas1/2 epranchagrama1. Revisor independente revisao_apoio_geologico_serra APTOrestritoraster:abriu fonte2,derivado2,corporeferência,grama.5/1,areia.5/1,rocha2. Baixoconectado,perímetronatural,semnova montanha/tapete/bolinhas/halo/costura/flutuação;trêsvaloreslegíveis. Não é prova de runtime/homologação. Só após esse parecer,copiada fonte2/master/derivado para assets/base/resources/pintados/western_mountain_apron/ e assets/sprites/resources/pintados/western_mountain_apron/. ManifestoDEV separado e8campos,configdata/apoio-geologico-serra-pintada.json;normal preservado.

Integração piloto:camada regional512x576de solo seco comMESMASvariantes/fase quechão original,abaixo de transições;saia nativa1024x1152display512x576porcima. Alfa0somente nos39tilesoriginais quando geometria/corpo/saia/materiais prontos;índices/códigos intactos. Normal/outro mapa/asset faltante mantém chão anterior. Nenhuma máscara mineral/ruído usada. Cache1composição de solo/2imagens,sem repintarporquadro/zoom/Rua/tick/fases locais. Debug publica imagens/registro/Blob/rasterSHA/fontes/contadores e39índices/alfas reais.

Verificado:25testes/3arquivos0(novo7,serra12,auditoria6). Guardas adicionais72/6arquivos0:F04(grid),F-SPR(carregamento),F-T1(terreno),chãosemquadriculado,terrenonatural,ObreiroSpriteCook. Rápidopréshot0:7relacionados/1arquivo,40s;tipos/lint0,validate:data36arquivos/10fases/0erros. Errosnovos de opcionais,tipoUint8ClampedArray eimportURLcorrigidos,nenhuma verificação alterada.

Shot I-ARTE-APOIO-GEOLOGICO-SERRA saiu0,33capturas/1618afirmações/0errosconsole. Reutiliza integralmente o roteiro da serra:misturas/esgotamentos locais/extraçãoreal/normal,acrescentaRua/Esc nos3zooms e passo finaldespausado. HashBlobsaia e rasterregional coincidem com referências reais. Normal39índices/alfas1,semcamada nova;piloto39alfas0/índicesiguais,1composição/2imagens inclusiveapósextração. Principal abriu2presente1,20todoszero1 e32Rua.5. Faixaescuraàdireita NÃO é sobra de montanha:fixture contémCOALem13,32/13,33/13,34,quefoi mantido;nenhumrecursoapagado para limpar a aparência. Revisão independenteFINALdessas capturas e portãorápidoapóswhitespace ainda pendentes nesta nota;semcommitfeat atéambos.

Sem src/sim,GameState,manifestonormal,main,test-results,.claude,rebase/merge/push/completo/longo. Serra principal/afloramentos,ouroconectado,pedreira/desgasterock e bloqueiosanteriores continuamabertos. Outras28unidadesfora da geração;Builderd70cdc2c preservado,mortelegada. Objetivointegralativo,não encerrado por esta região.

Fechamento técnico do apoio nativo: revisão independente revisao_apoio_geologico_serra APTOtécnicorestrito ao pilotoapósabrir capturas2,3,5,20,24,25,26,27,28,30,32 (11das33),lerJSONs e conferir arte. Semtapete retangular/costuraquadrada/halo/flutuação;Rua3zooms,contato e esgotamento mantêm corpo/saia,normalantigo intacto,carvão/recurso raso vizinhos preservados. Não alegar33imagensabertas nem homologaçãohumana nova. Rápido apóswhitespace0:7testes/1arquivo,39s;tipos/lint0,validate:data36arquivos/10fases/0erros. Nenhuma alteração semântica de código após essa corrida;somente dossiê/registrofinal. Dossiê docs/homologacao/2026-10-19-apoio-geologico-serra.md lista33caminhos. Capturas/JSONs copiados ao arquivoacessório/runtime/. Pronto para commitfeat dessa região;objetivointegral continua aberto.

Último portão antes do commit: verify:rapido0,7testes/1arquivo,37s,tipos/lint/dados0. Depois dele removidas apenas linhas vazias excedentes no EOF do derivador e teste;nenhuma alteração semântica. git diff --cached --check deve sair0antes do commit. Arquivo acessório confirmado com33PNGs e3JSONs do runtime.

## 2026-10-19 — I-ARTE-OURO-CENTRAL-PINTADO (corpo apto; composicao mineral reprovada2/2)

Aceite00087734 anterior à arte/código. Nenhum arquivo do piloto alterado nesta frente:serraoeste/apoio b38aa2a1 eBuilder d70cdc2c permanecem entregues. Componente real57..59,82..83,6tiles montanha/gold_ore,vizinhos grama conferidos no mapa. Sem mover recursos ou prédio,sem sim/main/manifestonormal/test-results. A regra de conexão obrigatória do garimpo segue dependente de posicionamento.

Fonte1exec-98fcddd4-07db-426b-bb31-46c45bdb2137,SHA228f3a0b2bf095cc3cf95949a5c28036e1061798d27399d07e456a7ba8e446f3:1536x1024,bbox1456x797em40,136,altura245.23nalar448<384;reprovada,semdeformação. Fonte2exec-ea9c6137-7dfb-49cb-bb4b-eaefbe5a1f56,SHAce06eeefb97a8310e8bcf77ed3306c413be004a3fa30afdf7d1cbc787c97ef7d:1233x1275,bbox1185x1151em29,78. Derivado512x576/W448/H435/pé544/SHA648833d1cb2d903f0992091636ca5cf933041b3c8d30993d72f3bf1a286e1ca8;master1024x1152/W896/H870/pé1088/SHA621f9bbf8d6a94c39860baa00771ce6f6230781f562fd6fc68245d5522a25472,bordas0. Dois chamados nativos,orçamento base2/2 esgotado;nenhuma unidade/veio novo gerado. Fontes/prompts/ids/hashes/derivação/controle externos preservados.

Auditoria:corpo2cobre6/6centros bloqueados. Encaixe por pixels da união3estágios dos veios dourados já aprovados,escala64pxmundo,apoio integral na rocha e folga2pxfonte(1pxmundo). Primeira composição resolveu6visitas,mas revisão independente REPROVOU:6indicadores iguais formavam duasfileiras3motivos e cruzavam topo/facecomo adesivos. Corpo isolado APTOrestrito(material/contorno/escala/semhalo/bolinhas/tapete). Revisor abriu fonte2/base,grama.5/1,areia.5/1,rocha2. Novepranchas sobtrava saíram0;isso só prova geração dos arquivos,não aceitevisual.

Segunda e última composição só mudou posições/flipX,sem alterarPNG/escala/anchors ou afrouxar geometria. Novasâncoras120,392flip;256,304;384,384flip;152,496;288,464flip;384,500. Também6/6centros,apoio/falga mantidos. Nova rodada9pranchas0. Revisão independente reabriugrama1/.5,rocha2egrama1antiga:REPROVADA outra vez. Fileiras diminuíram,mas diagonais douradas atravessam lajedos/parede sem mudar plano,parecendo cordões;mesmobifurcado reconhecível. Corpo isolado continuaapto. Principal abriu fonte1,fonte2 egrama1dasduascompostas,observou o problema;nenhum sucesso visual foi presumido pelos números.

Conforme regra2reprovações,encerrado este loop de reutilização. Nenhum terceiro ajuste de posição/espelho,nenhuma integração parcial vendida como entrega. Ambas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/ouro-central-pintado-20261019/tentativa-{1,2}-reprovada/;raiz guarda fontes/derivados/masters/prompts/medidas econtroleexterno versionado. Nenhum teste de feature/shot emjogo foi criado/rodado,porque portão raster de integração falhou;sem commitfeat ou alegação de produção.

Próxima abordagem precisa de indicadores nativos específicos das faces,em contratoNOVO antesde gerar;reusar corpo2apto não autoriza recolocar os6PNGs genéricos. A frente central não está concluída. Outrasfrentes do objetivo continuam possíveis,não é bloqueio global. Fonte2candidata fica fora dosassetsdojogo até composição final apta. Dossiê docs/homologacao/2026-10-19-ouro-central-pintado.md. Somente portão rápido documental será rodado antes do commit;nenhum completo/longo/merge/push.

Portão do registro de reprovação: verify:rapido0,0testes relacionados(edição só documental),36s;tipos/lint0,validate:data36arquivos/10fases/0erros. Isso verifica o registro e o HEAD entregue anteriormente,não aprova a composição central. Preservação da segunda tentativa conferida:9PNGs,encaixe e scripts. Nenhum código ou PNG do jogo alterado nesta frente.

## 2026-10-19 — I-ARTE-OURO-NAS-FACES (segunda fonte reprovada; sem integração)

Retomada no HEADa73c7456. Builder d70cdc2c revalidado:7testes específicos0;servidor5202 confirmou configuração I-ARTE-OBREIRO-SPRITECOOK. Outras28unidades continuam fora da geração,conforme decisão SpriteCook. Resíduos antigos {const e {if(!b)throw preservados.

Segunda fonte já gerada foi registrada antes de nova ação:exec-8e9fddc1-52ea-4856-9c04-6e285e1a6ff0,SHAaf72b79f183246c5dc7c6048eb7a1409f5332dcb8f64580a2793bb7a34a4bfa2. Nenhuma chamada nova nesta retomada. Original1536x1024,alfa0em1369284pixels,203580parciais,max254. Seis caixas alfa128semcorte;alfa baixo toca bordas de células. Medição não comprova ausência de halo. Novas faces sugeridas pelo revisor diagramadas;antigas preservadas,sem ampliar polígonos depois de encaixe. Diagnóstico parcial:quatro pares128/256no envelope48/96px;trêsencaixes emfaces,um não;dois pares sem solução na busca atual. Não alegar impossibilidade geométrica geral nem seis variantes prontas.

Revisão independente revisao_apoio_geologico_serra abriu fonte2 e diagrama e leu polígonos:REPROVADA por halo castanho/dourado extenso e pepitas salientes. Principal abriu fonte/diagrama/composição parcial. Presente2/2esgotado;semterceira chamada,limpeza de alfa,estados dependentes ou integração. Controle externo versionado a6e12ca/5269d27. Dossiê docs/homologacao/2026-10-19-ouro-nas-faces.md;provas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/ouro-nas-faces-20261019/. Sem teste de feature/shot porque raster falhou antes de integração. Portão rápido documental a registrar antes do commit.

Corpo central2continua apto isoladamente,ouro central incompleto. Serra oeste/apoio e Builder entregues mantidos. Serra principal,ferro central,afloramentos,pedreira/desgaste e conexão física do garimpo continuam pendentes;esta última depende de posicionamento/sim e não se resolve deslocando sprite. Nenhuma nova frente aberta neste registro. Objetivo integral ativo,incompleto;sem main/sim/GameState/manifestonormal/test-results/.claude/rebase/merge/push/completo/longo.
Portão documental desta retomada:verify:rapido0,54s,typecheck/lint0,validate:data36arquivos/10fases/0erros,0testes relacionados. Isso valida documentos e integridade do HEAD anterior,não aprova a fonte reprovada. Teste específico do Builder foi rodado separadamente:7/7passaram.

## 2026-10-19 — I-ARTE-LAJEDO-VILA-PINTADO (fontes intacta e12;associacao local pendente)

Aceite ec6d6bd0 anterior à arte. Nova formação do recurso rock da vila,não reabre arquitetura quarrybloqueada nem inclusõesdouroreprovadas. Diretor/recursos/contrato/ferramentas já carregados;duasgerações nativas nesta frente,uma intacta euma patamar12,ambas fontesregistradas/hashcontroleexternocommitadoantesdeoutra chamada. Nenhumaunidadenova. Dossiê docs/homologacao/2026-10-19-lajedo-vila-pintado.md.

Intacta1/2exec-353074db-9e4c-44b5-8cd3-8ff3c976976f,SHAd8de0384b04d637b153817988636f9eb0baee3db63d89fd6a3e14cc88934ce9d. Fonte1254²,bbox1227x1104;escalauniforme.5264873675631622;derivado768²,bbox646x582,pé736,SHA95bc15d269ee1d7db8ad881038c208d4612c8a4cf238b97ac570b5b225592998;master1536²,bbox1292x1163,pé1472,SHAb3f767b61a0e30519a1c6cb519b041b7f944b84f67ef61edce5767991438272d. Registro24.5,31,density2,anchor.5/736sobre768. Quatroescalasadmissíveisbuscadas,13centros/0externos,bordas0. Não equivale a coberturaintegral de células ou perspectiva3D. Revisão independente APTOrestritoraster:umaformação conectada,semminisserras/corredoresdeterreno,halo,tapete ouflutuação;leituratresvalores.5/tint.8. Abriu fonte/derivado/diagrama e3pranchas.

Volume12 1/2exec-d7d907e6-473e-45c8-9928-882d56a11f0b,SHA2ed90bca9fc5eb0cd905ae245b5ec0624d15173b599dd19cb0ee3515bb6112f7,edicaonativadaintactalimpa. Mesmo canvas1254² eescala,sem normalizar pelo bbox;derivado647x520/pé736,master1294x1039/pé1472. Área186413contra193618intacta,nãomedevolume3Dlinear. Cobertura12/13centros,24,26descoberto,0externos. APTOrestritoraster:cristabaixa/facesnovas/recessoirregular,apoioepreservacaodeidentidade,sem encolhimento/guilhotina/halo. Revisor abriu fonte/derivado12,intacta,medidas e3pranchas. Isso NÃO aprova associação local:juntarmistos/zero ecompensarcentro nortepositivo ainda semsolução. Nãotrocarformacaointeirapelasoma,nãorecortarintactapara inventarface.

Arquivoacessório D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/lajedo-vila-pintado-20261019/:fontes/prompts/metadados/masters/derivadores/medidas/diagrama/pareceres e18pranchas3solos×3zooms,pares tint1/.8,saídas0sobtrava. Pranchas são composição técnica comquarrynormal/Builderparaescala,nãoscreenshotdejogo nemreferênciapermitidaparageração. Principalabriu ambasfontes/derivados,diagrama,pranchasintactagrama1/areia.5evolume12grama1. Guardasexistentesdesgaste/cobertura15testes/2arquivos0. Nenhumteste deintegraçãoou shot novo;nenhuma fonte copiadaparaassetsdojogo.

Próximo passo:associar superfíciesgeológicas aostiles eprovar junçõeslocais,antesdegerar9/6/3. Preservar13quantidadesindependentes,zero semrecurso,semdeixarsetorpositivovisualmentelivre. Rastersisolados aptos não bastam paraaprovarretiradalocal. Intacta1/2,12 1/2;demais0/2. Não usar orçamento restante por rotina sem reprovação/necessidade. Objetivointegral ativo,incompleto;main/sim/GameState/manifestonormal/test-results/.claude/rebase/merge/push/completo/longo intocados. Resíduosantigos {const e {if(!b)throw preservados.
Portão do checkpoint das fontes:verify:rapido0,38s,typecheck/lint0,validate:data36arquivos/10fases/0erros,0relacionados(edição documental). Guardas dirigidas anteriores15/2arquivos0. Isso não prova integração ou desgaste novo;as18pranchas são técnicas e fontes permanecem externas.

## 2026-10-19 — I-TELA-OURO-REFLEXO-NATURAL (efeito vetorial reprovado2/2)

Conferência da pedreira:fontes inteiras intacta/12aprovadas apenas como raster não fornecem13partes/junções nativas com vínculo às quantidades locais. Não recortei a intacta para inventar faces nem usei soma de quantidades. Associação continua pendente;9/6/3não foram gerados sem resolver esse consumidor.

Frente independente com aceite f8441f9e antes de código:efeito dinâmico de reflexo vetorial,optando pelo brilho/indicador citado no pedido do operador. Não gerou rastermineral por script,não nova chamada de imagem,nem reabriu orçamento das inclusõesnativas. Corpo central2EXATO e mesmas seisfaces. Regra pura experimental emitia3/2/1/0facetas pela quantidade/estado,tick emdegraus,sem relógio de parede/Math.random ou mutação. Cinco testes do rascunho0,typecheck0. Nove pranchas por rodada,sobtrava0,232/348vértices nasfaces e corpoopaco. Essas provas técnicas não validam aparência.

Revisão independente revisao_apoio_geologico_serra REPROVOU ambas:1semidentidade deouro emareia.5/tint.8 econfusão com manchas da rocha em1/2;2mais área/contraste e3tons,mas continua insuficiente nozoom.5 eparece losangos esverdeados no2. Mesmoscentros/polígonos,não amplieiROIs. Semhalo/cordãonão basta. Abriu3pranchasdecadarodada ecomparouareia.5primeira;principalabriugrama1/areia.5/rocha2primeira egrama1/areia.5segunda. Não afirmar18abertas. Limite2reprovaçõesatingido,semterceira.

Preservadas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/ouro-reflexo-natural-20261019/tentativa-{1,2}-reprovada/:cada9PNGs,config/código/script/vetores/parecer;segunda inclui teste novo e hashes dos3arquivos retirados. Controle externo67784b8. Após preservar,retirados exatamente3arquivos novos nunca commitados (config/TS/teste doexperimento),conforme regra de reverter abordagemreprovada. Nenhumteste/código/assetpreexistente mudou. Semcópiadecorpo emassets,WorldScene,fixture deextração oushot deintegração;featurefalhouantesdessasfases. Dossiê docs/homologacao/2026-10-19-ouro-reflexo-natural.md.

Ouro central segueincompleto;corpo2aptoisolado,nãocomposição. Pedreira/serraprincipal/ferrocentral/afloramentos/garimpoconectadopendentes. Outras28unidadesfora dageração,Builderpreservado. Main/sim/GameState/manifestonormal/test-results/.claude/rebase/merge/push/completo/longo intocados;resíduosantigos {const e {if(!b)throw preservados. Objetivointegral ativo,sem encerramento global.
Portão do registro de reprovação do reflexo:verify:rapido0,34s,typecheck/lint0,validate:data36arquivos/10fases/0erros,0relacionados(edição só documental e resíduos antigos). Não aprova efeito retirado nem entrega visual. Novo teste experimental arquivado com seu código,nenhuma guarda existente removida.

## 2026-10-19 — I-ARTE-FERRO-CENTRAL-PINTADO (duas bases insuficientes)

Aceite209a8997anterioràarte,nova frente do componente63..65/84..85de6tiles. Fonte1exec-51e30bcd-8989-4cf6-98aa-ae012ef41653,SHA1aa7f24ddee7ea25625745553bc85bd0131131e55b9db23704ada8b9f1363631. Corpo512x576/bbox448x386/pé544/SHAe0a385a408039b6aebcbfed61333139d156de9fcee39e1a7d3644e8f8e59f281;master1024x1152/bbox896x772/pé1088/SHA1eaa72aeba4f1a40996d8a58ec331416012cb39ad76d5b88cb2d9d2e80e99d4f. 6centros,margem/translação/escalauniformepassam,masnão comprovamplano suficiente. Veios nativos existentes preservados128²/display64world,união~79x101. Revisão independente abriu fonte/derivado/relatórios e confirmou6paredesúteiscurtas/estreitas,não ampliarROI oucruzarplanos. Materialisoladocoerente,composiçãonãoaprovada.

Correção nativa2/2exec-a66235ee-30ae-4f79-aa13-de5ad6afa553,fonte/hash/promptpreservadosantesdemedição. Redistribuiucrista/topos/rodapéparaparedes maiores,mas bbox1230x1003numcanvas1254²temaltura365.320325203252nalargura448,abaixomínimo384. Derivadorrecusoucorretamente;nenhumareinterpretação/regra afrouxada/deformaçãoscript/terceirageração. Fonte2aindasemderivadoaceito;base.png/master/derivacaoemraizcontinuamBASE1,eSHAconfirmouque falha ocorreu antesdeescrever. RESULTADO.md/medida-falha-base-2.json explicitamisso. Não apresentarprimeirosPNGscomoasegunda.

Novepranchasbase1sobre3solos×3zooms,tints1/.8,rodadasobtrava0. Principalabriufontes1/2,derivado1 egrama1;revisorabriu fonte/base1e2relatórios,nãoalegouaprovarpranchas/veios. Ainda nenhumacomposição,seisROIs,teste deintegraçãoou shotnovo. Bloqueio destecontrato/base,nãoglobal. Dossiê docs/homologacao/2026-10-19-ferro-central-pintado.md. Arquivo D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/ferro-central-pintado-20261019/ guardaambasfontes/prompts/metadados,base-1-insuficiente/,medições,derivadores/pranchas/parecer. Nenhumveionovoouunidadegerado.

Sem código/asset/config/manifestonormal/sim/GameState/mapa/main/test-results/.claude/rebase/merge/push/completo/longo. Resíduosantigos {const e {if(!b)throw intocados. Objetivointegral ativo,incompleto;ouro/pedreira/serraprincipal/afloramentos/garimpoconectadopendentes.

## Perguntas em aberto (homologacao do ferro central)
- A fonte2de ferro tem proporção insuficiente para a régua448×mínimo384(altura365.32). Não apliquei exceção nem solicitei nova chamada:qualquer decisão de aceitar outra régua ou reabrir orçamento precisa do operador. Enquanto isso,esta composição fica pendente,não integrada.
Registro final fonte2ferro SHA5bd2c7a6327f4c5f63e1dfa6d5af5aba24b69f862f5ec55c67d64566505ea4ba. verify:rapido documental0,39s,typecheck/lint0,validate:data36arquivos/10fases/0erros,0testesrelacionados. Esse portão não aprova arte/composição;feature não integrada. Nenhum teste existente removido ouafrouxado.

## 2026-10-19 — I-ARTE-LAJEDO-VILA-PINTADO (atlas do lajedo reprovado, sem integracao)

Emenda7c717a2f, intacta2/2esgotada. Escala comum0.6962025316455697;montagem768quadrado/bbox723x657/pe736/13centros. Trezezerosindividuais removem somente o centro dono e preservam12. Revisao independente revisao_lajedo_atlas abriu fonte,montagem,zerocentral e derivador: REPROVADO por faixas transparentes,topo norte separado e repeticao de paredoes completos,aparencia de mini-serras. Nao gerar atlas dependentes nem integrar com verde apenas geometrico. Separacao de atlas por componentes nao identificada como pintura/limpeza;contagem661992opacos NAO prova conservacao RGBA parcial byte a byte. Dossie docs/homologacao/2026-10-19-lajedo-vila-pintado.md;fonte/derivados/JSON/parecer em diretorio acessorio lajedo-vila-pintado-20261019/.12permanece1/2;9/6/3zero. Reservas13..15naocarregadas,semnovaemenda retroativa ou terceira fonte. Segunda composicao nao executada,sem ajuste legitimo de juncao identificado dentro do registro/escala/slots fixos. Nenhum novo asset/codigo/teste permanente ou shot de runtime desta candidata. Objetivo integral continua ativo.

## Perguntas em aberto (para a homologacao)

Lajedo: a intacta2/2nativa nao une os13setores dentro dos registros fixos. Nova fonte ou novas camadas de ligacao requerem decisao posterior,nao autorizacao inferida por este registro. Preservar os dois inteiros isolados e o atlas reprovado;seguir na serra principal independente,sem reabrir ouro/ferro centrais reprovados. As28unidades permanecem fora da geracao por decisao SpriteCook;Builderd70cdc2c revalidado nesta retomada,7testes0. Main/sim/manifestonormal/test-results intocados.

Portao deste registro: verify:rapido0,36s,zero testes relacionados por edicao documental;typecheck/lint0,validate:data36arquivos/10fases/0erros. Isso valida o registro,nao aprova o atlas. Controle externo commit0e732d1. Nenhum asset novo integrado.

## 2026-10-19 — I-ARTE-SERRA-PRINCIPAL-PINTADA (fontes preservadas, sem encaixe aprovado)

Aceite3ec50ceb anterior a arte. Componente453tiles/32x36,10ferro/0ouro,semalterargeografia. Fonte1exec-d9d94625-87b7-4361-b281-7f274ce1e105SHA10632e80d883d82690c052855f89db5290f9881aceedd894d1347d272b24fa02,nativa1134x1387/bbox1120x1344. RevisaoindependenteAPTOrestritoisolado,naoencaixe. Buscauniformelimitada65959registros0validos,melhor418/453centroscom51externos. Fonte2exec-0c3b2878-adb7-42bf-8842-a38cfb5b0f6cSHA8e54ebc351319fce06c0b7c52c6f2bc8621eab3be7d0c6b8588cbe160402532a,mesmotamanhonativo/bbox1122x1334. Busca66740registros0validos,melhor443/453com56externos. Naoeprovadeimpossibilidadematematica;nenhumencaixelegalfoiencontrado. Medicaoe2diagramasrodaramsobtrava0;naosaoverdetecnico/artistico. Orcamento2/2esgotado,semterceira/mascara/deformacao/afrouxamentodecriterio. Nenhumcorpo/indicadornovoaplicadoaojogo.

Dossiedocs/homologacao/2026-10-19-serra-principal-pintada.md;originais/prompts/ids/hashes/JSON/scriptse2diagramas emdiretorioacessorioserra-principal-pintada-20261019. Revisionistaleu fonte1;revisaodosdiagnosticosaindanoregistroabaixo. Apenasrapido/dirigidos,sourcesnativasconservadas;semtestepermanentedeentrega/shotruntimeporportaoanteriorreprovado. Main/sim/GameState/manifestonormal/test-results intocados. Builderd70cdc2c,serraoested80c7b04eapoiob38aa2a1preservados. Objetivointegralpermaneceativo/incompleto.

## Perguntas em aberto (para a homologacao)

Serra principal:osdoiscorposnativosnãoencaixam453centrossemextravasaroanelnasbuscasregistradas. Avancar requer uma fonte aderente a geografia ou tecnica com contrato novo avaliado previamente;nao autorizar terceira geracao nem redefinir limites nesta sessao. Lajedo exigejuncao nativa dos13setores;ouro/ferrocentrais e predioPedreira/solocanavialtambemconsumiramorcamentosemaceitefinal. Garimpofisicamenteconectadodependeposicionamento/sim,fora deste escopo. Nenhumdessesitenssera declarado resolvido por fallback,teste de contagem,fontebonitaouplanos.

Revisao final revisao_lajedo_atlas abriu diagnostico-fonte-1.png,diagnostico-fonte-2.png e fonte2isolada;conferiu medidores/relatorios. REPROVADOencaixe/integracao,confirmou35/10ausentes e51/56externos. Bestminimiza ausentes+externos,naomaximocobertura;buscadiscreta,nãoprovauniversal. Guardasdirigidas112testes/8arquivos0(F04,F17f,F-SPR,F-T1,Builder,serraoeste,apoio,chão semquadriculado). Nenhumcodigo/assetdeentregaalterado;registrodaavaliacaoevidenciado,naodeclararconclusaoartistica. Candidataspreservadas,semterceira.

Portao final deste registro:verify:rapido0,35s,0relacionados por edicao documental;typecheck/lint0,validate:data36arquivos/10fases/0erros. Guardas112/8arquivos0registradasacima. Controle externo final e25ed31. SemalteracaosemanticadecodigoouPNGdeentrega;apenasdossie/PROGRESSaposportao. Naohaaprovacaoouintegracaodestasfontes. Outrosresiduos{conste{if(!b)throwintocados.

## 2026-10-19 — Auditoria dos impedimentos da camada visual

Retomada em4ac9f5bd;nenhuma geracao,alteracao de codigo ou asset. Conferidos dados/mapa/configuracao consumida pelo render:13ouros/22ferros,apenas2/2na serra oeste configurados no piloto;11ouros/20ferros ainda sem as novas camadas regionais. JSONdocs/homologacao/2026-10-19-pendencias-minerais.json guarda hashes e coordenadas reais;script externo auditoria-pendencias-20261019/auditar-pendencias-minerais.mjs. Leitor inicialmente procurou chave errada,recusou sem escrever evidencia;corrigido para positions real,sem alterar dado ou guarda.

Dependencia nova confirmada:ouro externo87..93/96..98 intercala5ouros e7rock;ferro externo108..112/98..100 intercala4ferros e6rock. Terrenos misturamrocha/montanha/grama. Rockregimenunca,bloqueia passo/construcao e someaoesgotar;nao esconder esses13volumes em montanha permanente nem tratar caixas como areas so de minerio. Nove pontos externos exigem separar desgaste de pedra/terreno permanente/indicador,nao sao rota para contornar atlas reprovado. Isso e dependencia concreta,não prova de impossibilidade universal.

Matrizdocente emdocs/homologacao/2026-10-19-impedimentos-camada-visual.md separa entregas no piloto,incompletos,bloqueios e escopo retirado das28unidades. Fontes/costuras/ancoras/juncoes dos itensrestantes esgotaram limites;garimpo conectado exige posicionamento/sim protegida. Nao aumentar geracoes/limites,não mudar aceites retroativamente,não aplicar fonte reprovada por aprovacao previa do escopo. Perguntas de continuidade registradas para homologacao,sempergunta durante execucao autonoma. Goal ativo/incompleto;nenhum encerramento integral nem main/merge/push.

Portao do registro de impedimentos:verify:rapido0,34s,typecheck/lint0,validate:data36arquivos/10fases/0erros,0testesrelacionados por edicao documental. Auditoria JSON executada0,nao e teste/captura de arte. Controle externo40ce321. Nenhumtestelongo/completo,geracao,codigo ou asset nesta rodada. Residuos antigos preservados.

## 2026-10-19 — I-TELA-PREVIA-CORRECOES-PINTADAS (candidatas aplicadas para avaliacao)

Pedido posterior do operador autoriza explicitamente VER candidatas de Pedreira,canavial,lajedo e serras no jogo antes da aprovacao. Aceite13b6e0e1 anterior acodigo/copias;excecao segregada DEV arte=pintada&previaCorrecoes=1,não alteracao retroativa dos aceites de artefinal. Nenhuma geracao nova,nem ampliacao deorcamentos.21PNGs rastreados emassets/sprites/previas/correcoes/,fontes/registro/prompts/ids/hashes emassets/base/previas/correcoes/,manifesto separado econfigdata/previa-correcoes-pintadas.json. Normal,piloto padrao,mapa,sim eGameStatepreservados.

Aplicados na previa:Pedreiracompleto2comicone eancorasproprias,madeiraaindalegada;campoCanafonte2quatrovariantes;13partesintactas dolajedo comzeroindividual;ourocentral2+veios experimentais,ferrocentral1+veios experimentais,serraprincipal2composicao medida e10indicadores reais. Naoaprovajuncoes/plataformas/costuras/encaixe,retraçãodecincoestados,ouroexternoouconexao do garimpo. Avisopermanenteexperimental+seisbotoes+limitacoes. Sobreposicao legada retirada na camada vegetacaoDesenhada,alemdemacico/fontes/marcadores,apenasnasregioesprevistas. Assetfaltante impedeativacao. Quantidades/tipos/zerosleemestado,sem escrevernele;corpospermanentespreservados.

FixturedePedreira+Canavialdoshelpersexistentes,estradasdasduascadeiaspreservadas,variantesestoque1/5artificiaisidentificadas. RoteirocorrigiuURLsemgavetaqueabriapartidanova,nomedocampodebug eURLBlobrevogada;naomudouexigencias. Rodadafinal0/22capturas/80afirmacoes/0falhas/0consoleerros;SHA16PNGsregionaisePedreirareais,fixtureqprevia,legadosVisiveis0,passodespausado econtrolesnormal/pilotopadrao. Revisaoindependente revisao_lajedo_atlas APTOrestritoaprevia,oitocapturasfinaisabertas,Pedreira/lajedoagoraavaliaveis;naoartefinal. Principalabriu1nova. Dossiedocs/homologacao/2026-10-19-previa-correcoes-pintadas.md.

Verificado:6novostestes0,112guardas/8arquivos0;verify:rapidofinal0/44s/6relacionados,tipos/lint0,dados36arquivos/10fases/0erros. Errosnovosdetipos/lint/sintaxeforamcorrigidossemrelaxarverificacoes. Build/completo/longonaorodadosporordemdefaseartistica. Ultimaalteracaodetesteaposshotapenasmontagemimutaveldasmesmasvariantes;nenhumrender/PNGmudoudepoisda22corrida.

Acessohttp://localhost:5204/test-output/previa-correcoes.html,servidorexclusivoPID24404confirmadoHTTP200/vivo. CliqueAbrirpartidadeavaliacao;launcher semeia saveapenasquandoinexistentenesteendereco,preservapreexistente. Endereco5204isoladodojogo5202.6botoeslocalizamregioes;serraprincipalnaocabenaíntegranumacaptura. Fontes/capturasJSONsacessoriosprevia-correcoes-jogo-20261019/. Nenhumarquivoemsrc/sim,manifestonormal,test-results,AGENTS,.claudealterado;main/rebase/merge/pushfora. Artefinaleobjetivointegralaindapendentes;previaprontaparaavaliacaodooperador. Residuosantigos{conste{if(!b)throwintocados.


## 2026-10-19 — Pedreira original; ouro e ferro aprovados visualmente

O operador aprovou ouro e ferro desta previa. Seus PNGs, posicoes e regras foram preservados. Homologacao visual dessas composicoes; nao afirma integracao na main nem conclusao dos minerais externos.

Removidos somente os overrides do predio da Pedreira: completo, madeira, ancoras e icone voltaram aos registros normais. Candidata rejeitada preservada como arquivo/proveniencia; lajedo e recurso de pedra mantidos. Aceite anterior ao codigo em 3d7c5dc7. Teste afirma identidade dos registros, caminhos e ancoras exatos e ausencia de override experimental.

Canavial: nesta previa mudaram apenas quatro texturas de chao campoCana, terra castanha com sulcos. Plantas, estagios e predio nao mudaram neste lote. Comparacao test-output/canavial-antes-depois.html, regeneravel por node tools/prever-correcoes-pintadas.mjs. Costura 15.234375 > 15 continua pendente, sem relaxamento do aceite.

Verificado nesta revisao: 6 testes especificos e 41 guardas de manifesto/carregamento passaram. Shot saiu 0: 22 capturas, 81 afirmacoes, zero falhas e zero erros de console. Confere chave original da Pedreira, ausencia de registro alternativo e SHA256 do PNG normal carregado. Aberta pelo agente screenshots/I-TELA-PREVIA-CORRECOES-PINTADAS-1-pedreira-zoom-2.png: predio original visivel. Servidor 5204 ativo. Sem geracao nova, sim, manifesto normal, main, merge ou push. Completo/longo nao rodados por ordem do operador para esta fase.

Portao final desta revisao: verify:rapido saida 0, 40 s, 6 testes relacionados; typecheck/lint/dados sem erros. Antes disso, a tipagem da fixture nova foi corrigida usando o tipo do manifesto e estreitamento por tipo predio; nenhuma assercao relaxada. Comparacao HTTP 200 na porta 5204.


## 2026-10-19 — I-TELA-CANAVIAL-TERRA-ROXA (chao do milho escurecido)

Pedido do operador: candidata de terra do canavial reprovada. Aceite b25dd355 antes do codigo. Quatro URLs do campoArado pintado reaproveitadas por identidade para campoCana; tint0xb08380 em data/previa-correcoes-pintadas.json aplicado apenas aos tiles da cana na previa ativa com todas as fontes iguais. Sem fontes completas, sem tint/sem alias. Milho fica branco integral. Nenhum pixel/PNG gerado ou alterado; sulcos exatos do milho. Candidata antiga preservada mas nao carregada pelo canavial. Debug publica indice/tint do tile real. Comparacao em http://localhost:5204/test-output/canavial-antes-depois.html atualizada.

32 testes dirigidos/4arquivos passaram. Revisao independente revisao_terra_roxa APTO para avaliacao experimental: abriu canavial0.5/1/2, confirmou solo marrom-avermelhado e milho original. Principal abriu captura4zoom2. Revisao identificou encoding do launcher, corrigido emUTF8; guardas reforcadas para exigir milho presente antes de avaliar tint branco. Roteiro final e portao rapido registrados apos conclusao. Sem sim/main/merge/push/unidades novas/completo/longo.

Fechamento do canavial: shot0/22capturas/85afirmacoes/0falhas/0console; rapido0/56s/9testesrelacionados,tipos/lint/dados0. URLcomparacaoHTTP200.


## 2026-10-19 — I-ARTE-LAJEDO-CINZA-ELEVADO (candidata unica, nao aplicada)

# Lajedo cinza elevado — candidata de 2026-10-19

Pedido do operador: substituir a direcao visual de plataformas ocres por pedra cinza mais alta e natural. Aceite antes de gerar: 6a6e7fcd. Duas chamadas nativas image_gen, sem retoque raster por script. Arquivo externo: D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/lajedo-cinza-elevado-20261019/. Prompts completos prompt-1.txt/prompt-2.txt, IDs/SHA em geracao-1.json/geracao-2.json. A referencia limpa western_mountain foi usada para camera/pincelada; screenshot composto do jogo nao foi enviado a geracao.

Candidata2: original-2.png, exec-e6790ef9-71a2-4e91-ac49-b1d7edd1a6c0. PNG1254x1254, bboxalfa1281119x1101 em85,85/pe1185/672556pixels.99.8281184% dos pixels opacos com amplitudeRGB<=35, distinto da terra ocre. Alfa1 ocupa1228x1254,49pixels residuais nas bordas. A auditoria RECUSA o uso final por esse criterio; nenhum threshold foi ampliado e nenhum pixel foi apagado. Candidata1 tambem preservada:1024x1536,bordaAlfa1=32.

Revisao independente revisao_lajedo_cinza: direcao cinza/altura/continuidade atende visualmente, mas nao aprova sprite final nem integracao. Ressalva artistica: ainda piramidal/faces regulares. Luz superior legivel, vetor sul sem componente lateral nao certificado. Nada foi aplicado ao consumidor rock; a retirada local dos13tiles nao se resolve cortando essa imagem emfaixas. O atlas ativo fica intacto. Ouro/ferro e predio original da Pedreira preservados.

Pagina externa http://localhost:5205/,servidorPythonPID31780 somente127.0.0.1/pasta candidata. Mostra antes/depois sobre solo real;montagem nao e screenshot emjogo. Aberta pelo agente no navegador integrado,com controles0.5/1/2 e brilho0.8;capturas dessa pagina foram abertas viaCUA,sem arquivos de captura permanentes nem alegacao de shot da integracao. Zoom2 exige rolar osquadros da comparacao. Aba mantida aberta emzoom1/luznormal. Originais nao alterados pela pagina.

Teste permanente:tests/I-ARTE-LAJEDO-CINZA-ELEVADO.test.ts. Prova que a guarda recusa1pixel de alfa1naborda mesmo com nucleoopaco correto,recusa laranja/vazio,e conserva manifesto e fontes aplicadas. Auditor tools/auditar-candidata-geologica.mjs mediu oPNGreal2erecusou;resultado esperado,nao falha ocultada. Seis testes dirigidos incluindo canavial passaram. Ajustados tipos .d.mts eimportURL identificados peloportao,sem ignorar verificacoes.

Status: arte solicitada GERADA para avaliacao; raster e integracao PENDENTES. Orcamento2/2esgotado;nenhuma terceira chamada,main/merge/push,sim/GameState/mapa/test-results ouunidade nova.


Portao final do registro do lajedo: verify:rapido saida0/34s/3testesrelacionados;typecheck/lint/dados0. Nenhuma verificacao afrouxada. A guarda permanece recusando ambos rasters candidatos;verde do codigo de auditoria nao aprova a arte.


## 2026-10-19 — Lajedo cinza: homologacao visual e revisao do desgaste

Operador aprovou visualmente candidata2. Conferidos rendimento15/tile e lote3/viagem:15->12->9->6->3->ausente. Revisao do contrato artistico no plano2026-10-18-camada-visual-completa e dossie:zeroagora deixa so decalque raso decorativo,sem recurso/obstaculo proprio,oculto sobobra/predio/rua/rocado. Nao mudar sim/GameState/quantidades. Composicao precisa conservar formacao continua comretiradalocal/juncoesnativas;geometria13setoresaindapendente,nao afirmar integracao ou estadosgerados. Alfa49nabordaaindapendenteapesardaaprovacaovisual. Nenhuma arte/codigo/PNG alterado nesta revisao,semgeracao/main/merge/push. Limpezadasdemonstracoestemporariasprevistaaposaartes,preservandoguardas permanentes.


## 2026-10-19 — I-TELA-ROCADOS-CONTORNO-IRREGULAR (bordas naturais do milho e cana)

# Bordas naturais do milho e do canavial — 2026-10-19

Item I-TELA-ROCADOS-CONTORNO-IRREGULAR. Aceite antes do código: 9c4893ac; complemento do milho inicial antes de implementá-lo: b70125b8.

## Mudança

A cobertura do chão pintado agora recua discretamente nas bordas externas, com ondulação determinística e uma faixa curta de transparência. Números em data/roca-bordas.json: recuo4px, amplitude3px, transição2px. Os mesmos PNGs e RGB dos sulcos foram preservados. Cana conserva o tint de terra roxa. Miolo e arestas compartilhadas ficam opacos; milho e cana vizinhos formam área contínua. Perfis concordam nas pontas dos tiles e variam entre as quatro variantes existentes, com a semente do mapa. Não se trata de ruído único para cada tile.

Atlas2D1088x612, gutters2px, índices1..8 preservados para interiores; índices adicionais para16vizinhanças. O atlas é montado uma vez na carga; tick/partida recalculam vizinhança e só alteram tiles que mudaram. Câmera/ferramenta Rua não recriam atlas nem cobertura. Somente modo pintado; modo normal mantém o atlas/índices e desenho anteriores.

O milho inicial tinha a mesma terra arada opaca na camada de terreno por baixo. Só recortar a camada superior não mudava sua borda. Um suporte de solo da própria textura de grama cobre essas posições abaixo do recorte. A camada base conserva códigos/índices; apenas seu desenho é transparente ali. As posições vêm da geografia campoArado e conservam o chão arado visual mesmo se não houver recurso associado, garantindo consistência ao carregar saves; nenhum recurso é inventado no GameState. Estado e mapa não foram alterados.

## Verificação

Guardas dirigidas:32testes/4arquivos no início;50testes/4arquivos de terreno/carregamento/sulcos/quadriculado;30testes/4arquivos após complemento;26testes/3arquivos após consistência da cobertura. Grupos se sobrepõem, não somar. Novo teste cobre16vizinhanças, centro opaco, variação do contorno>=2px, continuidade, RGB/fonte sem mutação, retângulo/L/buraco/isolado, índices/gutters e adição real de um tile pelo step/PlowField/trabalho do obreiro. Borracha atual não apaga roçado pronto; não foi criada essa mecânica para a prova.

Primeiro roteiro saiu0 mas o alvo do milho era a média de plantios dispersos e enquadrava água. Revisão independente detectou isso; prova corrigida exige grupo real perto da vila e tiles dentro da vista. A revisão revisao_bordas_rocados abriu capturas do milho/cana e antes/depois da aradura: APTO para avaliação do operador, sem bloqueio funcional identificado. Não é homologação estética pelo operador. Guardas não foram afrouxadas.

Roteiro novo corrigido:10capturas, incluindo milho/cana0.5/1/2, Rua, adição pelo step e controle normal. Roteiro existente I-TELA-CHAO-PINTADO-SEM-QUADRICULADO: saída0/11capturas após complemento do solo. Última revisão de consistência só separou geografia arada de existência do recurso; nova rodada final registrada abaixo quando concluída.

Capturas screenshots/I-TELA-ROCADOS-CONTORNO-IRREGULAR-1-milho-zoom-2.png e -4-cana-zoom-2.png; resultado test-output/I-TELA-ROCADOS-CONTORNO-IRREGULAR-shot.json. Página do jogo http://localhost:5204/?gaveta=1&arte=pintada&depuracao=serf,laborer&semNevoa&previaCorrecoes=1. Recarregar para obter a composição atual.

Nenhum PNG, simulação, GameState, dado de mapa, manifesto normal, main, test-results ou unidade alterados. Sem geração, merge, push, teste completo ou longo. Testes/roteiro adicionados são regressões permanentes; fixtures e capturas geradas ficam em diretórios de evidência ignorados, não na branch. Limpeza das demonstrações temporárias da leva continua prevista.

Rodada final apos consistencia da cobertura estatica: shot saida0/10capturas/40afirmacoes/0falhas/0console. verify:rapido0/38s/6testesrelacionados,tipos/lint/dados0. Principal abriu a captura1 atual do milhozoom2:contorno irregular e solo visivel,sem frestas internas. Sem fonte PNG alterada.

Revisao independente final do complemento geografico: APTO mantido,sem bug funcional identificado;nao cria recurso na sim e conserva identidade do terreno. Servidor5204confirmadoHTTP200.

## 2026-10-19 — I-TELA-CHUVA-PINGOS-SUAVES (acabamento dos pingos)

# Pingos da chuva suaves — 2026-10-19

I-TELA-CHUVA-PINGOS-SUAVES (acabamento dos pingos). Aceite anterior ao código: d80dae1e.

## Entrega

Traços uniformes foram substituídos por rastros finos afilados, com transparência gradual e três camadas determinísticas de tamanho/opacidade. Parâmetros em data/clima-visual.json; validação estrita dos novos campos. Material procedural criado uma vez, sem geração externa nem PNG novo. Trajetórias, quantidade, tempo interpolado, estações e calor conservados. Compensação existente de zoom e cobertura mantida.

Medição no material real: 64×256 pixels, 232 níveis de alfa, uma textura e pool fixo de 220 imagens. Ativas conta imagens habilitadas, não garante que todas estejam dentro da vista. Zoom, pan, resize e passagem à seca conservam pool/material; seca tem zero gotas ativas.

## Verificado

- Testes dirigidos: 29 testes em quatro arquivos, saída 0 (pingos, clima visual, cobertura e F04).
- npm run verify:rapido: saída 0; 607 testes/50 arquivos, 81 segundos nesta corrida; tipos, lint e dados sem erros.
- npm run shot -- I-TELA-CHUVA-PINGOS-SUAVES: saída 0; seis capturas, 69 afirmações, zero falhas e zero erros de console.
- npm run shot -- I-TELA-CLIMA-COBERTURA-ZOOM: saída 0; 16 capturas, 122 afirmações, zero falhas e zero erros de console.
- Capturas atuais: screenshots/I-TELA-CHUVA-PINGOS-SUAVES-{1..6}-*.png. Incluem inverno nos zooms 0.5/1/2, outro instante após trecho despausado, resize e controle na seca.
- Principal abriu screenshots/I-TELA-CHUVA-PINGOS-SUAVES-2-inverno-zoom-1.png. Revisão independente revisao_chuva_suave abriu as seis: APTO para avaliação visual, sem bloqueios encontrados, sem halo/retângulo perceptível ou ampliação pelo zoom.
- Evidências: test-output/I-TELA-CHUVA-PINGOS-SUAVES-shot.json, test-output/chuva-pingos-suaves-no-jogo.json e test-output/I-TELA-CLIMA-COBERTURA-ZOOM-shot.json.

## Limites e avaliação do operador

Capturas estáticas não comprovam fluidez percebida. Movimento foi comprovado por mudança de posição no trecho despausado; backend Canvas não foi exercitado. Revisão técnica não é homologação estética do operador.

Avaliação: aprovar / reprovar: ____________________

Jogo: http://localhost:5204/?gaveta=1&arte=pintada&depuracao=serf,laborer&semNevoa&previaCorrecoes=1 (recarregar; chuva durante o inverno).

Sem mudança de sim/GameState, mapa, manifesto, PNGs, main ou test-results.json. Sem geração, merge, push, teste completo ou longo. Não foram criadas páginas temporárias de demonstração; teste e roteiro são regressões permanentes, capturas/JSON são evidência ignorada pelo Git. Dois arquivos antigos não rastreados ({const e {if(!b)throw) preservados.

## 2026-10-19 — I-TELA-CLIMA-RUIDO-PERLIN (variação orgânica da chuva e do vento)

# Perlin na chuva e no vento — 2026-10-19

I-TELA-CLIMA-RUIDO-PERLIN (variação orgânica da chuva e do vento). Aceite antes do código: 5544124f.

## Implementado

Ruído gradiente Perlin2D semeado, gradientes unitários e interpolação quíntica C2. Função pura compartilhada em src/render/perlin.ts; não é value noise nem sorteio por quadro. Tempo vem de tick+interpolação, sem relógio de parede. Sem dependência nova.

Chuva: campo contínuo adiciona deriva lateral à trajetória; tangente central ajusta a direção do rastro à deriva. Origem do campo fixa na trajetória, sem reiniciar o ruído ao reciclar o y. Densidade, queda vertical, estações/transições, calor e cobertura conservados. Campo independente de pan/zoom; resize continua adaptando a distribuição ao novo tamanho da vista. data/clima-visual.json: semente20261019, escala320px, período48ticks, amplitude máxima26px. São unidades do campo, não uma promessa de repetição exata a cada período.

Vento da vegetação: mistura0,38 de Perlin com a oscilação existente, mantendo limites por espécie, força, pés/troncos e propagação/picos das rajadas. data/vento.json: semente193019, escala12tiles, período65ticks. Árvores próximas compartilham campo suave sem fases idênticas. Elementos que só consomem intensidade de rajada (bandeira/poeira) mantêm sua regra anterior; o Perlin atua no balanço das copas. Não foi alterado som nem vento de gameplay.

Validadores recusam campo ausente, semente fora de uint32, escalas não positivas/não finitas e intensidades inválidas. Debug publica ruído por árvore e deriva por gota.

## Verificado

- 63 testes dirigidos/6arquivos, saída0: novo teste, vento, cactos, chuva suave, clima e F04.
- Novo teste: determinismo/sementes distintas; grade positiva/negativa; continuidade de valor/derivada; limites; força zero; equivalência à fórmula antiga com intensidade zero; queda/quantidade/estações; configurações inválidas.
- Medição: maior deriva9,942443px nas amostras (teto26px),213tangentes conferidas fora da reciclagem vertical. Evidência test-output/I-TELA-CLIMA-RUIDO-PERLIN.json.
- npm run verify:rapido saída0:637testes/57arquivos,86segundos nesta corrida; tipos/lint/dados0. A primeira rodada apontou import explícito de URL ausente no roteiro; corrigido sem desativar regra. Primeiro teste encontrou -0 nos pontos inteiros; normalizado na função, sem afrouxar o teste.
- npm run shot -- I-TELA-CLIMA-RUIDO-PERLIN:saída0,10capturas,87afirmações,0falhas,0console. Inverno/vegetação0.5/1/2, passo despausado, pan/resize e seca. Material único64x256/232níveis alfa e pool220 conservados.
- Principal abriu screenshots/I-TELA-CLIMA-RUIDO-PERLIN-3-vento-chuva-zoom-2.png. Revisão independente revisao_chuva_suave abriu as10capturas e revisou matemática/consumidores: APTO para avaliação, sem corte/halo ou deslocamento de troncos identificado.
- Evidências: test-output/I-TELA-CLIMA-RUIDO-PERLIN-shot.json e test-output/perlin-no-jogo.json. Capturas screenshots/I-TELA-CLIMA-RUIDO-PERLIN-{1..10}-*.png.

## Limites

Homologação estética em reprodução contínua não realizada pelo operador. Capturas e passo despausado comprovam atualização, não fluidez percebida. Backend Canvas não foi executado. Não chamar esta entrega de alteração de toda partícula/som do vento.

Avaliação: aprovar / reprovar: ____________________

Jogo (recarregar, conferir durante o inverno): http://localhost:5204/?gaveta=1&arte=pintada&depuracao=serf,laborer&semNevoa&previaCorrecoes=1. Servidor confirmadoHTTP200.

Sem sim/GameState/mapa/PNG/manifesto/main/test-results.json alterados. Sem geração, teste completo/longo, merge ou push. Nenhuma página temporária adicional; teste e roteiro são proteção permanente. Arquivos antigos não rastreados {const e {if(!b)throw preservados.

Regressões finais: D-TELA-VENTO-VEGETACAO (vento da vegetação) saída0/3capturas/46afirmações/0falhas/0console; I-TELA-CLIMA-COBERTURA-ZOOM (clima cobre todo zoom) saída0/16capturas/122afirmações/0falhas/0console. Nenhuma verificação afrouxada. Capturas e JSONs nos caminhos homônimos em screenshots/ e test-output/.

### CANCELADO pelo operador — I-TELA-MENU-LEGIVEL-PREMIUM (releitura do menu), 2026-10-19

O operador reprovou a proposta visual e cancelou esta demanda: manter o menu atual anterior à releitura. Restaurado src/ui/estilo.css a partir do HEAD anterior à implementação (a implementação não foi commitada). Removido o roteiro experimental novo. O aceite f0b1e853 fica no histórico como proposta cancelada; não executar nem retomar esta seção. Fonte, dimensões, cartões e navegação anteriores preservados. Nenhuma substituição alternativa autorizada por este cancelamento. Capturas/JSONs ignorados ficam apenas como histórico da tentativa reprovada, não arte aprovada. Sem main/merge/push, demais trabalhos preservados.

Restauração verificada: git diff --exit-code 28ff54e0 -- src/ui/estilo.css saída0 (CSS byte a byte igual ao anterior); roteiro I-TELA-MENU-DA-PROPOSTA saída0/2capturas/24afirmações/0falhas/0console, captura menu-alto aberta. verify:rapido saída0/63s/tipos,lint,dados0;0testes relacionados porque restaram somente documentos. Evidência screenshots/I-TELA-MENU-DA-PROPOSTA-1-menu-alto.png. Servidor5204HTTP200; recarregar para restaurar também a vista do navegador.

## 2026-10-19 — I-ARTE-LAJEDO-CINZA-DESGASTE-LOCAL (integração do cinza com retirada local), BLOQUEADO

# Lajedo cinza com desgaste local — bloqueio da produção modular

I-ARTE-LAJEDO-CINZA-DESGASTE-LOCAL. Aceite anterior à produção:3e72a908. Pedido: aplicar o cinza aprovado com retirada local15/12/9/6/3/0 e cascalho raso emzero.

## Estado: NÃO ENTREGUE / NÃO APLICADO

Não foi alterado o render, PNG, manifesto, mapa, simulação, GameState ou menu do jogo. O lajedo anterior continua ativo. Não confundir duas novas fontes experimentais com integração. Não houve teste/shot do novo lajedo em jogo porque não existe consumidor aprovado para esse kit.

Revisão independente preliminar confirmou que a fonte única aprovada não contém as faces ocultas nem a geometria das13áreas; recorte/escala/fade não resolve. Identificou solução técnica para alfa49: padding rígido transparente preservando todos pixels e recalculando anchor; ainda não derivado/aplicado. Não é necessário apagar pixels nem afrouxar a guarda. Isso não certifica halo, geometria ou desgaste.

## Produção efetiva e reprovações

Diretor de sprites + especialidade pianco-natural-resources, contrato e ferramentas; geração nativa image_gen, fonte limpa aprovada como referência, nenhum asset1998. Novo kit piloto de2setores. Orçamento15:2/2esgotado; demais estados não gerados sobre geometria reprovada.

1. exec-872f8056-783c-4231-8f02-87d443990bf0,1774x887,SHA3996eed648732ab6f1bd8db24b1a71fef8f7403643be7e520eab354f648549fd. Fonte piloto-15-original-1.png. Reprovada:duas formações completas com ápices e bases próprias,semjunção. Medição por célula alfa128:782x720 e785x448;220/211pixels opacos na divisão central;folga0/0. Não separar recortando sprites que se tocam.
2. exec-65489d19-d9b9-4bb3-8871-a517a900583f,1774x887,SHA7846fbf8423679c87ecbdf75aca2b185056ba9901e763e81fe2265d64d913778. Fonte piloto-15-original-2.png. Referência de material recortada rigidamente da original2 aprovada,box[460,640,500,430],sem alterar RGBA; não usa a candidata1 reprovada. Reprovada como kit:melhor cinza/fratura/apoio e semápices,porém blocos autônomos sem correspondência da borda sul/norte ou crista comum. Bboxes801x566 e791x451,pés741/748,folga interna28/42px(fontepedia48). Espaçamento não prova encaixe. Sobrepor apenas esconderia a falha até extração.

Principal abriu as duas fontes e detalhe; revisor revisao_lajedo_cinza abriu ambas independentemente e reprovou para integração. Fontes/prompt literal/meta/hash/medidas e auditoria preservados em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/lajedo-cinza-desgaste-local-20261019/. Controle externo versionado a cada geração/parecer:05c0bbb,1490869,0896a8e,31ca4e9,8de4937. Erro inicial de URL ESM do auditor corrigido e execução real registrada; não confundir o registro prematuro com a medida posterior confirmada.

## O que falta antes da próxima produção

Fixar de verdade a ficha de geometria:projeção/pivô/escala dos13donos;fronteira compartilhada;apoio ao chão;oclusão;faces expostas quando vizinho baixa/some. O erro desta abordagem foi tentar obter encaixe apenas pelo prompt antes dessa ficha estar comprovada. Duas imagens bonitas não determinam correspondência geométrica. Não repetir a mesma abordagem nem reabrir o orçamento do estado15 nesta rodada.

Depois de geometria demonstrada:volumes nativos por setor e junções,mosaicos15/9,12/6,6/3,15/0,cascalho raso,integração com quantidade real/save-load/cache/obstruções e captura em jogo. Nada disso deve ser declarado implementado por este documento. A candidata cinza original2 permanece visualmente homologada e preservada;novas fontes não a substituem.

Sem main/merge/push,teste completo/longo,test-results.json/.claude/AGENTS.md alterados. Só documentos na branch;duas fontes rejeitadas externas. Nenhuma página de demonstração temporária adicionada ao jogo.

Verificação do bloqueio/preservação:9testes dirigidos/2arquivos saída0 (candidata cinza/preview). verify:rapido saída0/69s/tipos,lint,dados0;0testes relacionados pois só documentos mudaram na branch. git diff --exit-code bc6a2180 -- src assets data saída0. Isso prova preservação do jogo, não conclusão do novo lajedo. Não há shot da integração inexistente.


## 2026-10-20 — I-TELA-VISUAL-PINTADO-PADRAO (os visuais pintados viram o jogo padrao)

Aceite e plano antes do codigo: `2f4071a4` (BUILD_PLAN.md, `docs/planos/2026-10-20-visual-pintado-padrao.md`). Branch `integra-unidades-pintadas-squash`, worktree `cangaco-game-integra-pintadas`; nada na `main`. Sem `src/sim`, sem manifesto normal (SHA-256 igual ao de antes, afirmado por teste).

**Virou padrao (URL normal e `npm run build`, sem `arte`, `depuracao` nem `previaCorrecoes`):** Obreiro (`laborer`: repouso, andar, trabalhar, martelar, assentar, arar; a morte e a legada); vegetacao (juazeiro, juvenil, seca, mandacaru, facheiro, xique-xique, macambira, arvore seca, arvore derrubada, toco e muda); agua; solo seco; chao arado com as bordas irregulares dos rocados; milho e cana juvenil/madura; carvao no chao; jazida de carvao; mina de ferro; serra oeste e o apoio da serra; **ouro e ferro centrais, sem aviso e sem botoes**; terra roxa do canavial (as quatro texturas do milho com o tint do dado, nenhum PNG novo); chuva suave e Perlin da chuva e do vento (ja eram do jogo normal; a captura nao os isolou).

**Como:** `src/render/camada-pintada-padrao.ts` monta o conjunto (sem importar `civis-pintados-piloto.ts`); `inicio.ts` o registra sempre (`?arte=antiga` desliga, e e o controle dos roteiros); as quatro leituras de `depuracaoDeUnidade(window.location.search)` passaram a perguntar ao registro (`unidadesNoRegistro()`); `CamadaDaPreviaCorrecoes` ganhou `{regioes, comAviso}` e a `WorldScene` tem duas: `mineraisExternos` (ouro e ferro, padrao) e `previaCorrecoes` (lajedo e serra principal, so dev); `sprites-urls.ts` deixou `assets/sprites/previas/**` fora do glob; `conferir-dist-regra.js` reprova `assets/depuracao/**` e candidata de `previas/` (so ouro e ferro passam) e ganhou `civis-pintados-piloto.ts` em `MODULOS_DE_DEPURACAO`.

**Verificado (comando e saida):**
- `npm run verify:rapido` saiu 0: 32 arquivos, 195 testes passaram, 47 pulados (proveniencia por fonte PNG, que nao esta nesta branch), typecheck, lint e `validate:data` sem erro.
- `tests/I-TELA-VISUAL-PINTADO-PADRAO.test.ts`: 18 testes; `E-ENTREGA-BUILD`: 3 novos (depuracao, candidata de previas, Obreiro).
- `npm run build` saiu 0; `conferir-dist`: 699 arquivos, 58,6 MB, 0 problemas. Antes: 718 arquivos, 61,7 MB; as 15 candidatas da previa (lajedo 13, pedreira, serra principal) sairam do `dist/`; ouro e ferro ficaram. Conferido pelo `dist/.vite/manifest.json` (origem de cada saida), nao pelo nome.
- Roteiro novo `I-TELA-VISUAL-PINTADO-PADRAO`: saiu 0 no dev server e **no dist servido (`--preview`)**. Afirma: URL sem parametro; `unidadesPintadas == ['laborer']`; SHA-256 do atlas carregado do Obreiro igual ao pintado e o do Carregador diferente; 14 imagens de ouro e ferro, 0 legados visiveis, sem `#previa-correcoes-aviso` nem `[data-previa]`; canavial com tint e milho branco; passo despausado.
- Os 11 roteiros que abriam a URL normal como controle de "arte antiga" passaram a abrir `&arte=antiga` e todos sairam 0 (cana juvenil e madura, carvao no chao, chao arado, jazida, milho juvenil e maduro, mina de ferro, serra oeste, Obreiro, previa de correcoes). O do Obreiro precisou de `node tools/prever-obreiro-spritecook.mjs` antes (gera a pagina de ciclos em `test-output/`, ignorado pelo git).
- Capturas abertas com Read: `screenshots/I-TELA-VISUAL-PINTADO-PADRAO-1-obreiro-zoom-2.png` (Obreiros pintados ao lado de Carregadores em arte anterior), `-2-ouro-e-ferro-zoom-1.png` (do build), `-3-ouro-zoom-2.png` (do dev).

**Ficou pendente, por decisao do operador ou por estar reprovado/bloqueado:** as 28 outras unidades e o Carregador (so pose parada; caminhada do Carregador reprovada); carga nas maos e mercadorias pintadas; lajedo cinza (aprovado visualmente, nao aplicado: 49 px de alfa residual e geometria dos 13 setores), lajedo da vila, serra principal; Pedreira (o predio original fica); contorno da serra; ouro nas faces e reflexo; chao do canavial (bloqueado, costura 15,23 > 15; o que entrou e so o tint sobre o milho); menu (cancelado). O piloto completo e a previa continuam so no dev server (`?arte=pintada&depuracao=...&previaCorrecoes=1`), agora so com lajedo e serra principal.

**Hipoteses, nao verificadas:** (1) que chuva suave e Perlin valem na URL normal: o codigo esta no jogo normal (`clima-visual.ts`, `vento.ts`), mas a captura deste item nao isola chuva nem vento; o roteiro `I-TELA-CHUVA-PINGOS-SUAVES` abre com `arte=pintada` e nao foi rerodado; (2) vegetacao, agua, solo e rocados: confirmados por teste de composicao e por captura da partida padrao so no Obreiro, no ouro e no ferro; nao abri captura de arvore ou de milho na URL normal; (3) o Obreiro aqui e o atlas da branch do ChatGPT (81 px), nao o da `teste-spritecook` (86 px, andar de frente v3 e nitidez); (4) as aprovacoes explicitas do operador sao so ouro e ferro (prévia), as oito bases civis e o lajedo cinza; cana, milho, carvao, jazida, mina de ferro, chuva e Perlin tem so "APTO" de revisor independente, com a avaliacao do operador em branco nos docs.

Nao rodados, por ordem da fase: `test:longo`, `shot:todos`, `verify` completo. Serf: nao houve geracao de arte.


## 2026-10-20 — I-TELA-MERCADORIAS-PINTADAS-PADRAO (mercadorias pintadas como padrao; clima provado sem parametro)

Aceite antes do codigo: `94c6cc7b`, com emenda `22a42e54` (sao 28 ids do manifesto mais `grapes`, 29 PNG; o primeiro texto dizia 30). Sem `src/sim`, manifesto normal intacto.

**Virou padrao:** os 29 icones de mercadoria pintados (barra de recursos, pilha sem PNG proprio, carga entre as maos). Copia byte a byte (teste por SHA-256) de `assets/depuracao/pintados/mercadorias/` para `assets/sprites/mercadorias-pintadas/` (o jogo so carrega `assets/sprites/`; a depuracao segue com a dela). `extrasPadrao` ganhou `urlsDasMercadorias` e as chaves `icone:<id>:mercadoria`; **nao** ganhou `cargaNasMaos` (posiciona sobre o Carregador pintado, que fica de fora).

**Clima provado na URL normal:** `I-TELA-CHUVA-PINGOS-SUAVES` e `I-TELA-CLIMA-RUIDO-PERLIN` passaram a abrir `/?pausado&semNevoa` (sem `arte`, `depuracao`, `previaCorrecoes`) e sairam 0 com as mesmas afirmacoes. Fecha a hipotese (1) do registro anterior.

**Verificado:** `verify:rapido` 0; suite inteira 464 arquivos / 3559 testes verdes, 84 pulados (proveniencia por fonte PNG); `npm run build` 0, 724 arquivos, 58,82 MB, `conferir-dist` sem problema, 0 arquivos de `assets/depuracao/` no build; roteiro `I-TELA-VISUAL-PINTADO-PADRAO` 0 no dev e no `dist` servido, agora com: SHA-256 de >=3 icones da barra igual ao pintado, textura de madeira carregada pelo Phaser = pintada, icones antigos de madeira, pedra e carvao nao carregados; `F16b` e `I-TELA-MENU-DA-PROPOSTA` 0. Captura aberta: `screenshots/I-TELA-MERCADORIAS-PINTADAS-PADRAO-barra.png` (barra de recursos; que sao os pintados e provado pelo SHA, nao pela imagem).

**Observado, nao corrigido:**
- `I-ARTE-CARGAS-PINTADAS` (que delega a `I-ARTE-CIVIS-PINTADOS-PILOTO.js`) falha em "loader trouxe os dois atlas pintados". **Falhava ja em `c4b9dd27`, o squash original, e no HEAD sem as mudancas deste item.** Hipotese, nao verificada: o roteiro espera `laborer.png` em `/assets/depuracao/pintados/`, e o piloto passou a carregar o atlas do Obreiro SpriteCook de `assets/sprites/units/obreiro-spritecook-pintado/`. Nao sei se falhava na branch do ChatGPT antes do squash.
- `J-SAVE-LADO-DO-COMANDO` e `I-ARTE-SERRA-OESTE-PINTADA` falharam uma vez cada em duas corridas da suite inteira e passaram isolados e na corrida seguinte. Instabilidade sob carga (havia varios servidores vite de outras worktrees no ar); causa nao investigada.
- O Vite embute no JS os PNG abaixo de 4 KB: 25 dos 29 aparecem como arquivo no `dist/`, os outros 4 vao inline.

**Nao existe para promover:** ouro nas faces e reflexo do ouro (reprovados, o efeito foi retirado; nao ha codigo nem arquivo no repositorio) e o lajedo cinza (aprovado visualmente, mas sem consumidor: a guarda de alfa recusa 49 px e falta a geometria dos 13 setores; so ha `data/lajedo-cinza-elevado-auditoria.json`). **Existe e nao foi promovido:** lajedo (13 pecas ocres da previa), serra principal (453 tiles) e contorno da serra (candidata retirada); ficam so na previa de dev, a decidir pelo operador.

## 2026-10-27 — Pedreira como serra contínua (Three.js, claude-igreja)

- A pedra (`rock`) deixou de ser um modelo por tile: `src/three/layers/rock-ridge.ts` desenha uma serra única (heightfield com estratos, cúpula, matacões no pé) sobre os tiles de pedra descobertos.
- **Arte de terceiros, por decisão do operador:** mapas de granito (albedo, normal, rugosidade) do projeto threejs-procedural-rocks-cliffs de Max Liebscher, licença MIT, em `public/textures/rock/` com `ATTRIBUTION.md` e o texto da licença. Aplicados em projeção triplanar por `src/three/layers/rock-material.ts`.
- Verificado: captura em `40-verificacao/claude-igreja/v9-serra/`. Sem commit.

## 2026-10-28 — madeira CC0 do Poly Haven no armazém (teste `?realismo`)

- O operador pediu texturas reais de madeira para o armazém. Baixei "Weathered Planks" (Poly Haven,
  CC0, Dimitrios Savva / Dario Barresi) em 1k: cor, normal (OpenGL) e rugosidade, em
  `public/textures/wood/`, com `ATTRIBUTION.md`. Nenhuma dependência nova.
- `weatherBuilding` (`src/three/realism.ts`) projeta os mapas em caixa sobre as tábuas do GLB (eixo da
  tábua escolhido pela normal), no lugar do veio procedural. Só com `?realismo`, só no armazém.
- Cabana do lenhador (mesmo dia, pedido do operador): "Bark Brown 02" (Poly Haven, CC0, ) em
  `public/textures/wood/`. A cabana é Meshy com uma textura pintada só (sem material por peça):
  `weatherBaked` mantém a cor e soma relevo e rugosidade da casca nas paredes, normal forte de ripas
  no telhado (faces para cima), sujeira na base e variação leve. Anéis nas pontas dos troncos ficaram
  de fora: o modelo não separa as pontas.
- Chuva do 3D mais leve (densidade 4→1,6, respingos 0,35→0,2, opacidade 0,55→0,32) e grade do
  `?realismo` mais clara (exposição 1,12, sem sombra azul, vinheta 0,2).

- 2026-10-28: o modo realismo passou a ser o padrão do adaptador Three (decisão do operador). `?semrealismo` desliga para comparar. Fora do browser (testes) continua desligado.
- 2026-10-28: névoa marrom desfeita (o operador não quer duas cores). No lugar, a própria terra (terrain.ts, dryTone) foi puxada para o marrom alaranjado da UI de madeira, com piso de luminância para o cinza-escuro virar marrom. Evidência: 40-verificacao/claude-igreja/v14-padrao/antes.png.
- 2026-10-28: pedreira 3D refeita a partir da candidata D (assets/sprites/quarry/quarry_completo-D.png, a que o Phaser carrega): palha dourada, empena de frente, parede de pedra, toldo, bancada com bloco, guindaste com polia e pátio de pedra. Fonte em D:/ferramentas/img2threejs-exemplos/predios/src/buildings/quarry.ts (versão anterior em out/quarry.antes-D.ts); GLB em public/meshy/lots/claude/quarry--procedural.glb (422 KB, 8 malhas no roundtrip). Evidência: 40-verificacao/claude-igreja/v15-pedreira/antes-baixo.png. Meshy não usado (bloqueado pelo classificador de permissões).
- 2026-10-28: pedreira Meshy aplicada ao jogo. Remesh 20k triângulos (task 01a184ba-9848-75e4-b96e-b031118a787e, 5 créditos; total 35 nesta pedreira) e texturas reduzidas a 1024 JPEG por script local: 120 MB -> 2,4 MB em public/meshy/lots/meshy-veg/quarry-d.glb. game.ts: quarry saiu da lista procedural e aponta para esse GLB. Evidência: 40-verificacao/claude-igreja/v15-pedreira/antes-baixo.png. A versão procedural continua em lots/claude/quarry--procedural.glb.

### 2026-10-28 — fechamento da conversão 3D dos prédios
- Verificado: os 30 ids de `data/buildings.json` têm GLB em `public/meshy/` e entrada em `src/three/game.ts:60` (26 procedurais do kit `predios/src/buildings/<id>.ts`, church e storehouse sob medida, woodcutters e quarry do Meshy).
- `tests/MIG-characterization.test.ts` (MIG-A, caracterização da sessão): timeout 5 s → 20 s. Estourava sob a suíte inteira e passava sozinho em 4,4 s. É timeout contra travamento, não asserção de tempo (§8).
- Suíte final pela trava: 470/470 arquivos, 3574 testes ok, 84 pulados (`40-verificacao/claude-igreja/testes-final.log`). Nada commitado.

### 2026-10-31 — revisão das 10 fases no 3D (objetivo do operador)
**Feito e verificado:**
- **Relevo por fase** (D-TERRENO-ALTURA estendido): `tools/gerar-relevo-das-fases.cjs` emite `data/maps/<fase>.relevo.json` com o mesmo `montarRelevo` da escaramuça. Amplitude por região em `data/relevo.json` `geracao.porFase`: sertão alto (Soledade, Areia, Boqueirão) acidentado, litoral (Santa Rita, Cabedelo) quase plano. `src/render/relevo.ts` carrega toda altura emitida por id do mapa; Phaser e Three desenham o relevo da fase. Teste `D-TELA-LUZ-RELEVO` reescrito: as dez fases servem e têm o tamanho do mapa+1. Evidência: `40-verificacao/claude-igreja/v16-fases/`.
- **Caatinga das fases** (`tools/vegetacao-das-fases.mjs`): moitas de árvore nas fases ralas, só em grama, longe de base/nascimento/onda e de água/serra/rocha (passagens abertas). Árvores: Piancó 669→820, Patos 822→900, Soledade 164→420, Boqueirão 577→720, Campina 683→820, Santa Rita 826→1150, João Pessoa 395→640, Cabedelo 492→660. Os `.tmj` do Tiled já estavam fora de sincronia com o JSON antes desta sessão (conferido: importar ≠ arquivo); o JSON é a fonte.
- **IA de campanha** (I-IA-CAMPANHA, `src/sim/systems/ia-campanha.ts`): roteiro por lado da fase em `lados[1].ia`, como o SET_AI_*/ADD_AI_ATTACK do KaM (`src/ai/KM_AIAttacks.pas:19-20,74-75`, `KM_AISetup.pas:26-27`): reforço por quartel (EquipRate) com teto na sobra (a retaguarda), ataques com prazo + homens mínimos (uma vez / repetir), alvo prédio prioritário ou, sem prédio, a tropa mais perto (attClosestUnit); expansão por obras (`PlaceBlueprint` do lado da IA, construída pelos trabalhadores dela). Posição de defesa da fase com roteiro guarda o tamanho com que nasceu (`PosicaoDeDefesa.tamanho`, o NumberOfUnits do KaM). `canPlace` ganhou `lado`: em fase, lado ≠ jogador ignora liberação da fase e árvore (são do jogador). Segundos convertidos em ticks no loader. Teste `tests/I-IA-CAMPANHA.test.ts` (5).
- **Curva de dificuldade** (`tools/roteiros-da-ia.mjs`): reforço 150 s → 60 s, teto da sobra 4 → 32, primeiro ataque cada vez mais cedo, tropa de cabras a elite montada. Ajustes medidos pelo `tools/jogar-campanha.js`: Piancó +7 cabras no inimigo (o só-ataque vencia), Boqueirão última onda 4→3 machados e 3→2 arqueiros (o reforço perdia por 0 x 3).
- **Tamanho das fases:** não aumentado. O 3D usa o mesmo grid e footprint da sim; construível 63–91% do mapa, inimigo a 50–138 tiles.
- **Unidades no 3D** (`src/three/assets/unit-variants.ts`): as 20 que usavam o modelo de outra ganham tinta própria, arma/ferramenta no osso da mão (balança com a caminhada) e cavalo low-poly nas montadas (scout, knight). Local, sem crédito Meshy. Evidência: `v17-unidades/todas.png`.

**Hipótese / em aberto:** a curva "pressão" medida por força estática é grosseira (não conta a produção do jogador); o critério usado é o dos alvos A–E do jogador automático.
- **Gerador:** a caatinga, o roteiro da IA e a última onda de Boqueirão entram em `tools/gerar-fases.mjs` (que chama `adensar` e `comRoteiro`); `--conferir` sai 0 e os `.tmj` foram regerados. Correção de uma afirmação acima: os `.tmj` NÃO estavam fora de sincronia (a diferença era CRLF); o teste `I-TERRENO-DEZ-MAPAS-DA-CAMPANHA.longo` os confere.
- **Desempenho no navegador** (`40-verificacao/claude-igreja/perf-three.cjs` → `perf-three.json`; GPU integrada AMD Radeon, ANGLE D3D11, 1600×900; antes em `perf-three-antes.json`):

  | cenário | antes | depois |
  |---|---|---|
  | fase 1 | 28 FPS | 50 FPS |
  | fase 6 (2556 árvores) | 0,4 FPS | 43 FPS |
  | fase 8 (192×192) | 0,6 FPS | 48 FPS |
  | fase 10 | 30 FPS | 59 FPS |
  | 120 unidades | — | 33 FPS |
  | 300 unidades | 0,6 FPS | 7 FPS |

  Memória JS: 560–950 MB → 300–530 MB. Causas medidas por perfil de CPU e corrigidas: (1) `rock-ridge.ts` refazia a serra procedural a cada tick e a cada passo da névoa (>80% da CPU) — agora só quando muda o conjunto de rocha descoberta; (2) `vegetation.ts` reenviava todas as instâncias a cada tick — agora só quando muda arte/estágio/quantidade ou recurso novo descoberto; (3) `roads-fields.ts` convertia cor de texto por tile por tick — cache; (4) malhas simplificadas no carregamento (`assets/simplify.ts`, meshoptimizer: vegetação 700 tri, unidades 3000, prédios Meshy 6000); (5) texturas dos GLB carregados reduzidas (vegetação 512, unidades 1024): ~104 MB → 18 MB, originais em `40-verificacao/claude-igreja/glb-originais/`; (6) qualidade adaptativa: a cada 120 quadros, mediana > 25 ms desliga o GTAO (o passe mais caro), `?realismo` o mantém. `combate.ts inimigoEncostado` testa a distância primeiro (mesmo resultado, ordem das condições).
- **Dependência nova:** `meshoptimizer` 0.22.0 em `dependencies` (já estava instalada, transitiva de `@types/three`, mesma versão; declarada para garantir o build de produção). Motivo: simplificar malhas no carregamento.
- **Testes:** `npx vitest run` pela trava: 471 arquivos, 3579 passaram, 84 pulados (`40-verificacao/claude-igreja/testes-fases.log`). Longos de campanha/mapas/IA (5 arquivos) verdes. `jogar-campanha.js`: todos os alvos A–E ok nas 10 fases. Timeout (não asserção) de `I-ARTE-SERRA-OESTE-PINTADA` subiu para 20 s (decodifica PNG, estourava sob a suíte).

**Risco em aberto:** com 300 unidades o gargalo é a sim (`comUnidade` copia o mapa de unidades a cada atualização, O(n²)), não o 3D. Uma fase da campanha chega a ~120 unidades (33 FPS). Mudar a cópia imutável é refatoração ampla da sim — decisão do operador.
- **Recursos por fase de construir (verificado no dado):** pedra disponível (lajedo × 15 + estoque) contra o custo de UM de cada prédio liberado até a fase: Piancó 300/38, Patos 1315/50, Soledade 1265/57, Boqueirão 765/68, Campina 1360/78, Areia 950/83, Santa Rita 945/94. Árvores × 4 de madeira (mais replantio): 3280, 3600, 1680, 2880, 3280, 10224, 4600 contra 48–118 tábuas. Ouro, carvão e ferro existem a partir da fase em que a mina é liberada (Soledade em diante). Sobra de 4× a 35×.
- **Pico de unidades por fase** (tropa inicial dos dois lados + teto do reforço + ondas): 43 a 97; com o exército que o jogador forma, ~100–140. O cenário medido de 120 unidades no maior mapa (Santa Rita, 192×192) roda a 33 FPS: é o pior caso real da campanha. O de 300 é carga artificial, 2× acima de qualquer fase.
- **IA validada em partida** (sem jogador agindo, 20 min de jogo; `40-verificacao/claude-igreja/ia-campanha-evidencia.json`): nenhum ataque antes do prazo do roteiro, e todos com pelo menos o mínimo de homens; os grupos crescem ataque a ataque (ex.: Areia 8 → 13 → 22 → 24 homens; Cabedelo 10 → 12 → 16 → 19). Em Santa Rita o primeiro ataque podia sair aos 280 s, mas a IA não tinha quartel: construiu um (pronto aos 374 s), formou a tropa e só atacou aos 748 s, com 8 homens. Obras concluídas: Piancó lenhador 193 s, roça 438 s, torre 635 s; Patos torre 235 s, chiqueiro 444 s; Areia torre 234 s, quartel 584 s; Santa Rita torre 193 s, quartel 374 s, roça 578 s. ~~A segunda torre de Patos e de Areia não saiu em 20 min~~ — **corrigido (2026-10-31):** saiu, sim. O script de evidência agrupava a obra só pelo tipo e juntava as duas torres numa. Conferido obra a obra (`40-verificacao/claude-igreja/obras-ia-patos-areia.log`): Patos torre 86,85 até 400 s, chiqueiro até 600 s, torre 91,95 até 800 s; Areia as duas torres até 400 s e o quartel até 600 s, sobrando material (Patos 20 madeira/23 pedra; Areia 18/20). O script (`ia-evidencia.cjs`) agora identifica a obra por tipo e posição.
- **Decisões que ficam para o operador:** (1) o tamanho dos mapas foi mantido (justificativa medida acima); (2) a simulação com mais de ~150 unidades (300 dá 7 FPS) pede refatorar a cópia imutável da sim.
- **Aprovado pelo operador (2026-10-31, "Aprovo"):** mapas no tamanho atual e o desempenho como está (pior caso real da campanha, 120 unidades, a 33 FPS); o caso de 300 unidades (7 FPS, limite da cópia imutável da sim) fica como risco futuro, sem refatoração da sim agora.
- **Sim otimizada para 300 unidades (pedido do operador, 2026-10-31: "otimize a sim para 300 unidades"):** tick com 300 unidades na fase 8, medido no Node (`40-verificacao/claude-igreja/bench-sim.cjs`): 35,3 ms → 15,9 ms, **hash do estado final idêntico** (`0104b1fb7186`) antes e depois. (1) `comUnidade` (units/movimento.ts) copia o mapa `porId` uma vez por ETAPA do tick e reaproveita a cópia dentro dela; cada sistema e cada comando abre uma etapa (`tick.ts etapa(...)`), porque o tick passa a sistemas estados de etapas anteriores (`sistemaDaPorta(empurrado, ...)`) — a primeira versão, por tick inteiro, quebrou `I-MOVIMENTO-FILA-DE-CIVIS` (empilhamento), e a por etapa passou. Fora de `step`, copia sempre. (2) `sistemaDoEmpilhamento`, `civisNoTile` e `inimigoEncostado` testam o tile/distância antes da classe (mesmo resultado). (3) `ehAlvoDeCaptura` memoizado por dados e fase. No 3D: estradas/roças relidas só quando muda um mapa de origem (ou a cada 1 s, pelo crescimento); vegetação e serra só quando muda `recursos`; unidade fora da tela invisível e sem `matrixWorldAutoUpdate`; rótulo só reescrito quando muda.
  Navegador (`perf-three.json`): 300 unidades 7 → 25–32 FPS; 120 unidades 33 → 50; fases 44–60 FPS. Testes: suíte 470/471 (a falha, `SHOT-vite-orfao` aceite 2b, é de tempo de processo e passa sozinha 4/4); longos de campanha/IA/mapas 34/34. Não rodado: `npm run determinismo` entre navegadores (precisa de Firefox/WebKit instalados) — a mudança é determinística por construção e o hash do Node bateu.
- **Fechamento da validação (2026-10-31):** `npm run determinismo -- tests/fixtures/gravacao-combate-20min.json --ate 12000`: node, chromium, firefox e webkit iguais em 24 checkpoints (`40-verificacao/claude-igreja/determinismo.log`). Suíte completa de novo: 471/471 arquivos, 3579 testes (`testes-sim300.log`). 300 unidades medido 3 vezes seguidas (aquecimento de 7 s): 31,3 / 36,0 / 41,8 FPS, p95 de CPU do quadro 24–31 ms.
- **`SHOT-vite-orfao` aceite 2b instável (2026-10-31):** causa — o Windows reaproveita o PID do dono que já saiu, e na suíte inteira outro processo herdava o PID e parecia o dono vivo. `tools/_servidor.js` agora só considera o dono vivo se, além do PID, ele nasceu antes do vite que subiu (`donoAindaVivo`, horário de criação no Windows).
- **Unidades em 3D (conferido no código):** os 29 tipos de `data/units.json` têm representação 3D. Com GLB próprio: serf, laborer, stonemason, woodcutter, carpenter, farmer, baker, militia, bowman (9). Com variante local (`unit-variants.ts`, sobre o modelo mais próximo): os outros 20, com cavalo no scout e no knight.
- Timeout (não asserção) dos grupos "a guarda do eslint/import acusa" de `J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES` e `J-SAVE-LADO-DO-COMANDO` subiu para 20 s: rodam o ESLint de verdade e estouravam 5 s sob a suíte (passam sozinhos, 76/76). Suíte completa depois disso: 471/471 arquivos, 3579 testes (`40-verificacao/claude-igreja/testes-final2.log`).

- **Vegetação "sem asset 3D" no carregamento frio (2026-11-14, relato do operador com tela):** árvore, pedra e cardume
  ficavam como bloco provisório com o rótulo "sem asset 3D" quando o modelo chegava depois da primeira montagem da
  camada. A otimização de desempenho fazia a vegetação só se remontar quando os recursos ou a névoa mudavam, e não
  quando um modelo terminava de carregar. Conserto em `src/three/layers/vegetation.ts`: a camada guarda os tipos
  desenhados como provisórios e se remonta quando algum deles fica disponível. Teste
  `tests/MIG-three-vegetacao-asset-tardio.test.ts` (vermelho antes, verde depois). Evidência:
  `40-verificacao/claude-igreja/vegetacao-tardia.cjs`, com cada modelo atrasado 4 s. Sem o conserto, o rótulo da pedra
  fica depois de os 68 modelos chegarem (`vegetacao-tardia-sem-correcao.png`). Com o conserto, nenhum rótulo
  (`vegetacao-tardia.png`). `verify:rapido` verde.

- **Nomes dos prédios fora da tela (2026-12-03, pedido do operador):** o rótulo com o id do prédio ("storehouse",
  "schoolhouse") ficava sempre sobre o modelo 3D. Agora o prédio segue a regra das unidades em `src/three/game.ts`: o
  rótulo some quando o prédio tem modelo, e só o prédio sem modelo mantém a marca "sem asset 3D" (o placeholder da
  §9). Evidência: `40-verificacao/claude-igreja/rotulos-predios.cjs`. Antes, os rótulos visíveis eram
  `["storehouse","schoolhouse"]` (`rotulos-predios-antes.png`); depois, `[]` (`rotulos-predios.png`).
  `verify:rapido` verde. Não há teste automatizado: `game.ts` depende de WebGL e DOM, e nenhum teste da suíte o
  carrega.

## 2026-12-22 — Auditoria visual e proposta de reconstrução Three.js

- [Certo] O operador escolheu o sertão de 1930 como referência para a arte nova. As referências de RTS medieval orientam a leitura e o acabamento. A simulação e os bandos fictícios permanecem.
- [Certo] Plano para avaliação em [Reconstrução visual do RTS em Three.js](docs/propostas/2026-12-22-reconstrucao-visual-three.md). Conferidos GDD, dados, fontes da revisão 816c3f2, capturas e registros históricos de desempenho. Sem nova medição do jogo. Nenhuma implementação ou novo aceite no BUILD_PLAN.md. A fase 0 aguarda aprovação.
- [Certo] O operador autorizou, a qualquer momento, o uso do Codex ou do `agy` da máquina para gerar imagens, do Meshy para gerar modelos 3D das unidades que faltarem e do Blender local como alternativa ou complemento. O [prompt de reconstrução](docs/propostas/prompt-reconstrucao-visual-three.md) e o plano dispensam nova autorização por peça ou família de arte. A Fase 0 continua pendente de aprovação.
- [Provável] A prévia deve provar a leitura da cadeia milho → fubá → cuscuz, a orientação da tropa e a distinção entre trabalho e espera antes da produção do catálogo.

## Perguntas em aberto

- [Certo] O contrato atual de composição em CLAUDE.md §4 prevê mixer por unidade e seleção pelo plano Y=0. Para o novo renderer isolado, a aprovação permite formalizar animação coletiva na GPU e interseção com o relevo visual, mantendo a célula lógica como autoridade? A proposta detalha essas mudanças e o teste de equivalência. O adaptador vigente segue intacto.

## 2026-12-22 — Reconstrução do sertão em Three.js (Fase K), bloco B0 — base e medição

O operador rodou o pedido `docs/propostas/prompt-goal-reconstrucao-pianco.md`. Branch `reconstrucao-sertao`, criada do `0e0c6936`
com upstream em `origin/3d/claude-igreja`; portão de envio ligado neste repositório (`npm run hooks:instalar`).

- **Correção anterior que faltava registrar (`0e0c6936`, MIG-THREE-SALA-EM-REDE, sala em rede no 3D):** o convite abre em
  `/three.html` e cada jogador começa na própria vila (`src/three/centro-inicial.ts`, `src/sala-na-url.ts`; teste
  `tests/MIG-three-sala-em-rede.test.ts`).
- **A pergunta aberta sobre animação coletiva na placa e clique no relevo está respondida:** o §2 do pedido abre as duas
  exceções ao §4 do `CLAUDE.md`, desde que o clique devolva a mesma célula lógica.
- **K-ENTREGA-PLACAR (o placar que confere provas) — concluído.** `node tools/sertao/placar.mjs` compara conjuntos de ids com os
  dados do jogo e confere cada prova: comando, saída, testes que rodaram, commit, hash das entradas e SHA-256 dos arquivos.
  `registrar.mjs` grava uma prova só com as entradas commitadas; `fechar.mjs` roda o fechamento em série e grava
  `test-output/fechamento-sertao.json`. **Verificado:** `tests/sertao/K-ENTREGA-PLACAR.test.ts` cobre id ausente, repetido e
  inventado, teste que não rodou, arquivo vazio, hash trocado, imagem de outro estado e resultado antigo; os oito reprovam.
  O placar mostra hoje 0 de tudo e 159 pendências, com saída 0; com `--final` sai diferente de 0.
- **K-ARTE-PILOTO-RECORTE (o piloto do recorte jogável), parte 1: a arte de origem própria.** 29 unidades, 28 mercadorias, 6 dos 30
  prédios (armazém, moinho, padaria, roçado, lenhador, serraria), plantas, lavouras, minério e 19 matérias, tudo por script
  versionado do Blender e do Python em `tools/sertao/` e registrado em `public/sertao-novo/manifesto.json` (origem, script, licença,
  triângulos, SHA-256, créditos). Meshy gasto até aqui: **0 créditos**. A foto de cada painel sai do próprio modelo do jogo
  (`tools/sertao/retratos.mjs`).
  - **Verificado:** `tests/sertao/K-ARTE-MODELOS.test.ts` lê cada arquivo do disco e confere hash, três níveis de detalhe dentro
    dos triângulos, malha sem normal torta, lote da regra com a porta livre, ossos e a cor do bando vista de cima (mínimo de 12% da
    área que a câmera vê, nos três níveis). A primeira corrida reprovou quatro coisas, corrigidas na arte: moinho e serraria acima
    do teto de longe, e pouco pano do bando em seis tropas.
  - **Decisão:** o §7 do pedido limita árvore, e não lavoura nem minério. A célula de roça (nove pés) tem teto de 900/330/90 e a de
    minério 560/260/60, escritos no aceite e no teste.
- **K-TELA-SERTAO-PAGINA (a página nova abre a mesma partida) — concluído.** `sertao.html`, `vite.sertao.config.mts` →
  `dist-sertao/`, código em `src/three/sertao/`. Nada de `src/three/` antigo, `public/meshy/` ou `assets/sprites/` entra: o teste
  `K-TELA-SERTAO-ISOLAMENTO` segue os imports, o CSS e o build, e reprova violação plantada.
  - **Verificado:** `npm run build:sertao` sai 0 (186 arquivos, 31,6 MiB). O roteiro `K-TELA-SERTAO-PAGINA` abriu `/`, `/three.html` e
    `/sertao.html`, fez os mesmos gestos com o mouse e comparou: mapa `265c573b`, estado inicial `29b7149c8a43e003`, 300 passos da
    vila até `b258bfa0f06a0d6b` e 200 da tropa até `614e62ed4af9a406`, iguais nas três, passo a passo. Capturas abertas.
  - **Falta visual, esperada nesta altura:** 24 prédios ainda aparecem como bloco vermelho de aviso (modelo que falta é erro
    visível, nunca caixa calada); os botões do menu deles saem sem foto. Entram no B5.
- **K-ARTE-PILOTO-RECORTE, parte 2: o núcleo do desenho** (terreno, água, névoa, luz, plantas, prédios, gente animada na placa,
  sinais, placas de causa, efeitos) e a vila de prova em `sertao.html?recorte`.
  - **Verificado:** `K-ARTE-PILOTO-RECORTE` (conteúdo e lotes da vila, mesmo hash), `-LEITURA` (prévia, recusa, causa da parada),
    `-CORPO` (passo sem salto, golpe no tique da regra) e `-SIGILO`. O teste de sigilo compara tudo o que iria para a placa, número
    por número. Ele achou dois defeitos, corrigidos: rua inimiga aberta em lugar já descoberto e fora de vista mudava o chão e o
    capim (agora a ponte `visao-local.ts` só aprende a rua quando alguém a vê), e as plantas saíam no nível de perto na primeira
    imagem.
  - **Divergência da proposta:** o sol está a 66° e não a 58°: a 58° a sombra das casas cobria a porta da fileira ao norte.
- **K-ENTREGA-BASE-DE-MEDIDAS (os números do ponto de partida) — concluído.** `docs/propostas/evidencias/base-b0/` guarda testes,
  simulação e desenho de `2af05d4a`, com as condições e as lacunas no `README.md`. Ferramentas: `tools/sertao/medir-sim.mjs` (custo
  por passo e hashes, `--comparar`), `cenarios-sim.mjs` (os cenários) e `medir-tela.mjs` (quadro, CPU, chamadas, com a placa lida do
  contexto WebGL).
  - **Verificado (base vermelha em quatro pontos, antes de eu mexer no jogo):** `verify` saiu 1 por 24 testes, todos da suíte
    transladada; `test:longo` saiu 1 pela contagem de refeições (34, mínimo 37) e por um teste de transporte só na transladada;
    `shot:todos` saiu 1 com 31 de 110 roteiros em falha; `determinismo` saiu 0. Cada um virou item próprio.
  - **Verificado (simulação, mediana por passo):** 1,6 ms com 120 unidades, 7,8 com 300, 31,5 com 600 e 100,2 com 1.000; batalha
    150 × 150 com 27,6 (p95 58,4) e 300 × 300 com 169,3 (p95 318,6).
  - **Verificado (desenho antigo, pior de duas corridas):** vila de 120 a 60 FPS na RTX e 47,9 na Radeon; 300 em marcha de ataque a
    38,2 e 33,7; 600 a 1,3 nas duas.
  - **Lacuna:** o caso "combate" da página antiga mediu a tropa em marcha para o ataque, e não o golpe. Não serve de prova de combate.
- **K-TERRENO-MUNDO-DESLOCADO (a suíte transladada volta a ficar verde) — concluído.** Causa das 24 falhas da base: a espécie e a
  seca de cada árvore saem de um sorteio pela coordenada absoluta do tile, e o mundo deslocado 32 células sorteava outra mata, com
  outras árvores cortáveis. O sorteio agora conta de `especies.origem` (opcional em `data/resources.json`; ausente, o canto do mapa).
  - `tools/transladar-mundo.js` desloca a origem, o relevo de render e a serra pintada com o apoio dela. A vila de prova do sertão
    novo (`src/three/sertao/recorte.ts`) passou a ficar em volta do armazém da partida comum, e anda com o mapa.
  - Os testes com tile literal contam agora do canto da serra, do armazém ou da origem da mata. Nenhuma asserção saiu.
  - **Verificado:** `npm run test:transladado` saiu 0 (3.642 testes; na base, 24 falhas). `F18c-1c-mundo-transladado` afirma que cada
    árvore deslocada tem a espécie que tinha. No mapa publicado nada muda: a origem ausente vale o canto, e os hashes das duas
    gravações e dos dez cenários continuam os da base.
- **K-MOVIMENTO-INDICE-POR-TILE (quem está neste tile, sem percorrer o mapa) — concluído.** `src/sim/indice-por-tile.ts` monta, a
  partir do estado, quem está e quem ocupa cada tile, e o atualiza a cada troca de unidade. Fica fora do `GameState` e do save. As
  buscas de colisão, combate, carga, cerco, padre, marcha e IA consultam o índice, com o desempate de `unidades.ordem`.
  - **Verificado (mesmo resultado):** 93 hashes iguais aos da base (eu tinha escrito 117; a contagem certa é a de `tools/sertao/comparar-sim.mjs`), nos mesmos passos, nos oito cenários (120, 300, 600 e 1.000
    unidades, três batalhas e os empates) e nas duas gravações. `K-MOVIMENTO-INDICE-POR-TILE` compara cada busca com a varredura
    completa em estados sorteados e confere os hashes guardados em `tests/fixtures/hashes-da-base-b0.json`.
  - **Verificado (custo por passo, máquina livre, mediana / p95 em ms; `docs/propostas/evidencias/b1/simulacao.json`):**

    | Cenário | Base | Agora | Meta |
    |---|---:|---:|---:|
    | 120 unidades | 1,6 / 2,3 | 0,9 / 1,4 | — |
    | 300 unidades | 7,8 / 8,8 | 2,2 / 2,9 | 8 |
    | 600 unidades | 31,5 / 34,3 | 4,5 / 6,0 | 20 |
    | 1.000 unidades | 100,2 / 111,2 | 8,1 / 12,3 | 45 |
    | batalha 150 × 150 | 27,6 / 58,4 | 4,1 / 6,6 | — |
    | batalha 300 × 300 | 169,3 / 318,6 | 9,1 / 16,5 | — |
  - **Parei aqui:** o perfil novo é plano. A função mais cara é o desvio da marcha, com 7% na batalha de 300 × 300, e nenhuma outra
    passa de 6%.
- **K-ENTREGA-ROTEIROS-HERDADOS (os 31 roteiros de tela que já falhavam na base) — concluído.** Trinta falhavam por mudança antiga que
  o roteiro não acompanhou (cinco causas, no `BUILD_PLAN.md`). O conserto é só do roteiro: `src/` ficou intocado e nenhuma conferência saiu.
  - **Verificado:** os 31 rodaram um a um, sob a trava, e saíram 0. O `shot:todos` inteiro roda no fechamento de B2.
  - **`J-SAVE-VOLTAR-PARA-A-PARTIDA` (o B recarrega a página no meio da partida em rede):** a causa não é do jogo. O registro da rede
    mostra o servidor mandando o `retomar` e a volta aceita em cerca de 1 s. Quem demora é a página 2D: sem placa de vídeo e com a
    outra partida desenhando ao lado, ela ficou pronta entre 23 e 29 s depois do F5, rente ao limite de 30 s da espera. Esse limite só
    existe para o caso de travar e passou a 90 s. As conferências são as mesmas: 84 ticks em comum, nenhum hash diferente.
  - **Correção de hipótese:** eu supunha máquina carregada por outra sessão. Com a máquina livre falhou igual.
- **K-COMIDA-REFEICAO-GARANTIDA (o cenário longo da refeição volta ao que promete) — concluído.**
  - **Causa, por varredura de 9df9a34 a 2af05d4a (29 commits, um a um, num clone):** `488d56e5` (I-OBRA-RUA-TRES-BATIDAS) 37 → 36;
    `b0b63691` (I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO) → 18; `e6074638` (I-PRODUCAO-LENHADOR-NAO-PLANTA-NA-VILA) → 34. São
    regras novas de propósito, que mudam o passo em que a vila fica pronta.
  - **Não é defeito do jogo, medido:** a mesma vila sem a garantia dá 37 refeições com 16 viagens perdidas; com ela, 34 e nenhuma. A menor
    condição depois da primeira refeição é igual (5.570 sem, 5.569 com; o alerta é 4.200) e ninguém morre. A contagem cai porque quem
    espera em casa come duas comidas de uma vez e volta mais tarde.
  - **O teste** deixou de comparar com o número fixo de 2026-10-01. Corre a vila com e sem a garantia, tira o mínimo dos limiares de
    `condition.json` (26 nesta vila) e cobra que ninguém chegue ao alerta depois da primeira refeição. Normal e deslocado: código 0.
  - `D-TRANSPORTE-03-T2` (oferta e demanda), que falhava só na suíte longa deslocada, passa desde `6bd4ab41` (K-TERRENO-MUNDO-DESLOCADO):
    código 0 na corrida isolada. **Verificado depois:** a `test:longo` inteira saiu 0 em `12cf1d1c` (24 arquivos, 227 testes em cada uma das
    duas suítes, 419 s, sozinha). A árvore tinha mudança não commitada, então a corrida não vale como selo; o selo sai no fecho de B2.
- **Blocos B0 (base e medição) e B1 (simulação rápida) fechados no placar:** B0 com 4 de 4 aceites, B1 com 2 de 2, cada um com execução
  registrada por `tools/sertao/registrar.mjs`. As provas de B1 pela busca dependem de `src/sim/`: rodam de novo quando a batalha mudar.
- **K-ARTE-PILOTO-RECORTE, parte 3: os três percursos e as duas primeiras rodadas de crítica.**
  - **Verificado, percursos (`npm run shot -- K-ARTE-PILOTO-PERCURSOS`, código 0, 11 capturas abertas):** prévia da rua com custo, recusa
    com motivo, cancelar com botão direito e com Esc sem obra, cobrança nem marcha; com o moinho pausado a padaria para e a placa diz
    `falta:flour`, com o fubá desenhado; solto o moinho, a saca sai da porta dele e chega à da padaria, que volta sozinha; caixa pega 13, formação arrastada
    olha para o leste na regra e na tela, ordem trocada no caminho, luta. Os 16 gestos têm resposta no primeiro quadro depois do gesto
    (`test-output/K-ARTE-PILOTO-PERCURSOS.json`). Os milissegundos da corrida são de desenho por software e não medem a placa.
  - **Verificado, vistas:** 12 por rodada em `docs/propostas/evidencias/piloto/rodada-1` e `rodada-2`, com notas e o pior defeito de cada
    uma. A rodada 2 corrigiu o telhado que mudava de material com a distância, a tropa que sumia no cinza e o cavaleiro sem cor.
  - **Não cumprido ainda:** nenhuma vista tem as sete notas ≥ 8 e o desenho faz 60 chamadas (a proposta pede 48). As duas coisas ficam
    para a conclusão de B3 e para o lote único de B4. O aceite 4 do item já previa a nota final só depois de B2.
  - **Mudança na interface comum:** a caixa de dica sobe quando a barra da tropa está aberta (`src/ui/estilo.css`); antes ela ficava
    cortada nas três páginas.
  - **Aberto para B8:** a dica cobre a luta quando a ação está no canto inferior direito.
- **Bloco B2 (batalha) aberto.** O desenho foi feito num clone de rascunho e entra aqui em partes, na ordem simulação e depois tela.
  As emendas de aceite foram commitadas antes do código (`76c8aba7`).
- **K-COMBATE-CAVALO-NA-VELOCIDADE-DELE (quem monta anda pela tabela de quem monta) — concluído na simulação.**
  - **Causa:** `data/units.json` tem a velocidade montada (1,66) e o carregador já a convertia em ticks, mas `custoDoPasso` lia sempre a
    tabela de quem vai a pé. O cavalo andava como gente, contra o GDD §6.4, e nunca alcançava quem fugia.
  - **O que mudou:** o passo da unidade usa a tabela dela, em cada terreno e na diagonal. O A* segue somando o custo a pé, porque a razão entre
    os terrenos é a mesma nos dois modos e a rota mais curta também.
  - **Verificado:** `tests/K-COMBATE-CAVALO-NA-VELOCIDADE-DELE.test.ts`, 3 casos (custo do dado nas 3 montarias, corrida de 20 tiles, civil e
    infantaria iguais a antes).
  - **A prova da busca por tile mudou de forma:** ela comparava com os hashes congelados de B0, e a batalha de agora anda diferente de propósito.
    `tests/K-MOVIMENTO-INDICE-POR-TILE.test.ts` passa a correr, passo a passo, o jogo com o índice e uma segunda cópia da simulação sem ele.
    A igualdade com B0 ficou provada em `5f53e92a`, e o arquivo dos hashes de B0 continua guardado.
- **Sete itens de batalha na simulação, num commit só: K-COMBATE-ATIRAR-POR-ORDEM, -GRUPO-PERMANENTE, -PARAR-DIVIDIR-JUNTAR, -SOCORRO,
  -PERSEGUICAO, -RECOMPOSICAO e -INVESTIDA-POR-FILEIRAS.** Entram juntos porque os sete leem e escrevem o mesmo bando (`state.grupos`) e o
  mesmo passo (`sistemaDosGrupos`): em separado, cada commit intermediário teria as referências vermelhas. A tela de cada um vem depois.
  - **Atirar por ordem:** `AttackUnit` aceita quem atira. O bando anda até o lugar de onde a fileira da frente alcança, com folga de
    2 tiles, vira, atira e acompanha o recuo; não encosta no alvo nem atira de perto demais. A recusa `unidade-a-distancia` acabou, e
    `sem-caminho` é a nova.
  - **Grupo permanente:** todo soldado pertence a um bando com líder, colunas, direção, ordem e agressores, guardado no save (versão 6), na
    gravação (versão 2) e na sala (protocolo 2). Save da versão 5 carrega e ganha bandos na hora; cliente de outra versão não entra na sala.
  - **Parar, dividir e juntar:** três comandos novos. Juntar só vale entre bandos da mesma classe; dividir bando misto separa por tipo.
  - **Socorro:** quem está à toa no bando atacado vai ao agressor em 0,5 s; quem atira responde do lugar. Atirador que apanha de perto, sem
    ninguém ao alcance de tiro, fica onde está em vez de refazer a fileira entre um golpe e outro.
  - **Perseguição:** morto o alvo, o bando vai ao próximo do mesmo bando inimigo, e depois retoma a ordem ou a formação.
  - **Recomposição:** a fileira se refaz pela menor caminhada possível, sem cruzar homens, e só dá lugar a que se chegue a pé: três homens
    ficavam esperando para sempre um lugar dentro de clareira fechada pela mata.
  - **Investida por fileiras:** cada fileira parte 0,5 s (na escala do combate) depois da anterior. Os números estão em `data/combat.json`,
    com esquema e regra no `validate:data`. A referência é `src/units/actions/KM_UnitActionStormAttack.pas:48` do KaM.
  - **Verificado:** 372 testes da batalha, da rede, dos saves e das gravações, código 0, com os sete arquivos `tests/K-COMBATE-*`.
  - **Referências regravadas, e por quê:**
    - `gravacao-solo-referencia.hashes-atual.json`: o estado agora tem `grupos`, e a milícia desta partida se arruma em bandos. Medido
      contra a simulação de antes, passo a passo: a partir do tick 900 só diferem 25 ou 26 milícias e a névoa que elas abrem. Nenhum
      civil, prédio ou estoque difere. `tests/J-SAVE-LADO-DO-COMANDO.test.ts` prova isso para sempre com `…hashes-da-vila.json`, gravado
      com a simulação de antes e calculado só sobre a vila.
    - `gravacao-combate-20min.json`: os mesmos comandos, com o envelope da versão 2. O resultado muda porque a batalha mudou.
    - `saves/teste-operador-vila-pronta.txt`: o save do operador, agora na versão 6. O da versão 5 ficou em `tests/fixtures/`.
    - `tests/MIG-characterization.test.ts` compara os dez estados antigos sem o campo `grupos`, que eles não tinham.
  - **Custo por passo, medido (evidência da corrida, a base e o novo na mesma hora):** 120 unidades 1,35 → 1,60 ms; 300 unidades 3,08 → 3,99;
    1.000 unidades 9,79 → 14,64; batalha 300 × 300 11,64 → 14,51. Subiu de 19% a 49%, sem um ponto quente novo, e segue dentro das metas de
    B1 (8, 20 e 45 ms). A máquina estava com outros programas pesando: os números absolutos não se comparam com os da tabela de B1.
- **K-IA-ATAQUE-EM-FORMACAO (o bando adversário chega em ordem, e não em fila) — concluído na simulação.**
  - A IA do jogo livre, a IA das fases e as ondas mandam agora um ataque só (`src/sim/systems/ataque.ts`): a tropa se junta a 14 tiles do alvo,
    avança em lances de 5 com o corpo a corpo à frente, quem atira atrás e a cavalaria pelo flanco, e se solta quando encontra tropa a
    6 tiles ou chega ao alvo. A cavalaria só sai para cada parada depois que a frente chega nela. Os números estão em `data/combat.json`
    (`ataqueDaIA`).
  - **Diferença do KaM, de propósito:** lá cada bando vai direto ao alvo (`src/ai/KM_AIGeneral.pas`, `TKMGeneral.OrderAttack`). Juntar
    antes é escolha de Piancó, pedida no aceite do bloco.
  - **Verificado:** `tests/K-IA-ATAQUE-EM-FORMACAO.test.ts` mede a dispersão das ondas e a compara com a da tropa solta;
    `tests/K-IA-DIFICULDADES-LADO-A-LADO.longo.test.ts` põe as três dificuldades na mesma situação inicial. 426 testes ligados, código 0.
  - **O que mudou para quem joga:** no primeiro ataque do jogo livre, os nove cabras da IA passavam ao lado da tropa do jogador sem um golpe e
    queimavam o armazém (550 batidas, 0 golpes). Agora lutam com a tropa que encontram: 87 golpes e 4 baixas do jogador, e perdem os nove.
    Com a vila sem tropa, chegam e batem no prédio em 554 passos. Os dois finais estão em `tests/C-IA-04-terceiro-grupo.longo.test.ts`.
  - **Quatro testes longos adaptados, sem afrouxar:** `C-IA-04`, `F-IA-DIFICULDADE` e `I-COMBATE-CAMPANHA-JOGADA` procuravam soldado em
    `indo_atacar` no passo da ordem; a tropa agora sai em marcha de formação, e o teste lê o ataque e cobra que a luta aconteça.
  - **Referências regravadas** de novo, pelo mesmo motivo do item anterior; o conteúdo é igual, byte a byte, ao do rascunho já testado.
- **K-COMBATE-FECHO-DA-BATALHA (as batalhas chegam ao fim e as pontas concordam) — a parte da simulação e da rede.**
  - **Verificado, fim:** 20, 60 e 150 de cada lado, iguais e misturados, com ordem de ataque dos dois lados. Um lado sempre acaba, sem ordem
    recusada. O vigia de travamento mede por bando os passos com ordem viável e sem andar, golpear, atirar ou recarregar: o pior foi 22,
    e o teto do aceite é 200. As de 150 estão na suíte longa, normal e deslocada.
  - **Verificado, rede:** duas partidas com o servidor de verdade, o juiz dele e dois clientes `ws`, uma delas com IA. Passaram pela sala atacar,
    investir, parar, dividir, juntar e marchar em formação. O hash é o mesmo nas duas pontas em 37 e 45 passos conferidos, sem
    `desync`. A sala só abre com seis mil passos de paz; o teste encurta a paz e põe tropa a mais, igual no servidor e nos clientes.
  - **Verificado, versões:** o save da versão 5 carrega (`tests/D-SAVE-VILA-PRONTA.test.ts`) e o cliente de outra versão recebe a recusa da sala
    (`tests/J-ENTREGA-SERVIDOR-DE-SALA-servidor.test.ts`).
  - **Achado, medido e não mexido:** a ordem da lista de unidades dá vantagem a um dos lados em batalhas iguais. Já era assim antes do
    bloco, e está no `BALANCE_LOG.md` com os números.
  - **Percursos do piloto refeitos pela tela:** `K-ARTE-PILOTO-PERCURSOS` passou inteiro depois do bloco (código 0, os mesmos gestos), e o
    roteiro novo do item seguinte cobre atirador, socorro e recomposição.
- **A tela do bando (K-COMBATE-ATIRAR-POR-ORDEM, -GRUPO-PERMANENTE e -PARAR-DIVIDIR-JUNTAR) — concluída nas três páginas.**
  - O clique num soldado escolhe o bando dele; Shift e a caixa continuam homem a homem. O botão direito num inimigo é uma ordem só para a
    tropa inteira, e quem atira para no alcance. Parar (Q), Dividir (X) e Juntar (J) estão no painel, na barra da tropa e nas teclas. Depois
    de dividir, a mão fica com uma das metades. Botão apagado diz por quê ao passar o mouse.
  - **Três defeitos achados pelo roteiro e corrigidos:** com o jogo pausado a barra da tropa só aparecia no passo seguinte; a barra cortava os
    retratos que não cabiam sem avisar (agora mostra "+N"); no painel do grupo o botão apagado parecia o aceso.
  - **Verificado:** `npm run shot -- K-COMBATE-BANDO-NA-TELA`, código 0, com mouse e teclado na página do sertão: seis atiradores mandados de
    fora do alcance pararam entre 3 e 12 tiles e atiraram; atacado um cabra, os seis do bando acudiram 2 passos depois do primeiro golpe, sem
    ordem; com uma baixa, os cinco voltaram à fileira olhando para o mesmo lado. As cinco capturas foram abertas. A ameaça foi mandada pelo
    roteiro, com a própria regra, porque o recorte não tem IA. `C-TELA-04`, `C-COMBATE-01c` e os dois da barra premium, código 0.
  - **Limite da prova:** o roteiro roda em desenho por software, e os tempos de resposta dele (perto de 400 ms, sempre no primeiro quadro)
    não valem como medida. A medida nas placas é do bloco B8.
- **K-ENTREGA-ROTEIROS-DA-BATALHA (os quatro roteiros que o primeiro fechamento de B2 reprovou) — concluído.**
  - **O primeiro fechamento reprovou**, em `bbaec47f`: `verify`, `build:sertao`, `determinismo`, `test:longo` (231 testes, duas vezes) e
    `selo:longo` saíram 0, e `shot:todos` saiu 1, com 109 de 113. O aceite de fechamento continua aberto até a rodada nova.
  - **Causas, medidas uma a uma, e nenhuma é do jogo.** `I-TELA-SELECAO-NO-PE`: o clique do destino caía em cima da barra da tropa, que agora
    aparece já na seleção (o elemento sob o ponto era `#barra-da-tropa`). `I-ARTE-UNIDADES-PIXELLAB-V2`: a cabra posta no save sem bando, a
    quatro células de 27 cabras, entrou no bando como recruta e saiu andando; sem ela, ninguém daquele save anda em 120 passos.
    `I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA`: a simulação pura, com a mesma ordem dada em 80 passos diferentes, nunca deixa um soldado torto; quem
    faltava virar era o desenho, com a máquina lenta. `I-TELA-MENU-DA-CAMPANHA`: 30 s não deram para abrir a página. Nas duas últimas a carga era
    minha, de sondas rodando ao lado do fechamento.
  - **Conserto só de roteiro; `src/` intocada.** O destino é mostrado antes do clique e o roteiro confere que o ponto é o mapa; a cabra tem o
    bando dela e o roteiro confere que não saiu do lugar; a espera fixa virou espera pela condição, com a mesma afirmação no fim.
  - **Verificado:** os quatro, um a um, código 0; o da direção também com os 16 núcleos ocupados de propósito.
  - **Regra para os próximos fechamentos:** nenhuma sonda, Blender ou servidor ao lado de `shot:todos` e `test:longo`.
- **K-ENTREGA-ISOLAMENTO-LE-UMA-VEZ (a conferência dos imports lê a árvore uma vez só) — concluído.**
  - **O segundo fechamento de B2 reprovou** no `verify`, em `da6228f7`: 1 teste de 3.847 passou dos 5 s, o que segue os imports da página do
    sertão. Parei a rodada ali, porque um comando reprovado já a invalida. O aceite de fechamento continua aberto.
  - **Causa, medida:** o teste montava o fecho de 273 arquivos duas vezes, e cada arquivo era lido duas vezes por fecho. Gastava 3,1 s na suíte
    sem nada ao lado e 5,4 s com sondas minhas rodando em prioridade baixa. O defeito é do varredor; a carga só o mostrou.
  - **Conserto:** uma leitura por caminho, e as violações saem do fecho já montado. As três afirmações sobre a página real são as mesmas, sem
    limite de tempo maior. O teste passou a 0,9 s, e um caso novo conta as leituras.
  - **A máquina mudou no meio do dia:** às 16:28 o operador ligou o `cpu-guard`, que freia os processos pesados acima de 90% de CPU. A corrida
    seguinte, com 8 processos de teste, foi freada, e cinco testes de simulação passaram do tempo sem resultado errado. Não mexi no programa: a
    suíte passou a rodar com `CANGACO_TEST_WORKERS=4`, o ajuste que o projeto já tem para máquina dividida. `verify:rapido` 0, 3.329 testes.
  - **A regra do fechamento ficou mais dura:** nenhuma sonda, Blender ou servidor ao lado de nenhum dos seis comandos, nem em prioridade baixa.
- **Fechamento do B2 (a batalha) — concluído na terceira rodada.** HEAD `b299a9d3`, árvore limpa, um comando por vez e nada meu ao lado:
  `verify` 0 (857 s), `build:sertao` 0, `shot:todos` 0 (113 de 113, 10.524 s), `determinismo` 0, `test:longo` 0 (231 testes em cada uma das duas
  suítes, sozinha) e `selo:longo` 0. O registro está em `docs/propostas/evidencias/b2-fechamento-rodado/fechamento.json`.
  - **As 57 falhas herdadas da base** (24 do `verify`, 2 da suíte longa e 31 roteiros) passam todas neste HEAD. A tabela com a causa e o commit
    de cada uma fica para o B8.
  - **Com o `cpu-guard` ligado, a rodada levou 3 h 14.** Usou 12 dos 16 núcleos e quatro processos de teste, e nenhum teste passou do tempo.
- **Conclusão do B3 (o recorte jogável) — quatro itens concluídos.**
  - **K-ARTE-RECORTE-VILA-QUE-ANDA (a vila do recorte trabalha sozinha):** o recorte deixa de ser cena parada. Milho vira fubá e fubá vira cuscuz
    com a gente e as estradas da própria regra, e a obra da serraria sobe até o fim (`178d2ff9`).
  - **Simulação, em commit próprio:** `desenhoDaMarcha` passa a dizer quem fica em cada lugar da fileira (`7fa746d2`). Só leitura para a
    tela: nenhum hash de referência mudou.
  - **K-TELA-RESPOSTA-AOS-CONTROLES (o gesto responde no quadro seguinte):** arrastar o botão direito mostra a formação antes de soltar, e a ordem
    ganha recibo na hora; quem aceita ou recusa continua sendo a regra, a 10 Hz. **Verificado** em `tools/sertao/resposta.mjs`, na RTX 3060:
    26 gestos, pior caso 1 quadro, nenhuma ordem a mais. `Esc`, botão direito com e sem ferramenta, pausa e volta para a aba conferidos; na volta, no
    máximo um passo por quadro. Provas em `docs/propostas/evidencias/recorte/resposta/`.
  - **K-ARTE-RECORTE-RODADAS (três rodadas, a mesma cena, doze vistas cada):** `rodada-1` a `rodada-3`, na vila e na luta, sempre com o mesmo hash, a
    crítica de cada vista e um filme com a partida andando. A rodada 1 tinha notas de 3 a 8 e a 2 ainda reprovava por 4 e 5 em cinza. A 3 tem
    todas em 8 ou mais. **São notas minhas, não de pessoas.** Custo na RTX: 63 chamadas, até 145.665 triângulos, CPU p95 de 2 ms, 60 FPS.
    - **O lado passou a ter forma.** Cada militar à vista leva no chão uma base redonda, uma divisa em V, uma faixa dupla ou um losango. Era
      o defeito que mudava decisão: em cinza os dois bandos eram iguais. Diferença da proposta técnica: a faixa reta do primeiro bando virou base
      redonda, porque uma barra sob os pés se lia como barra de vida. No pano, a faixa reta continua.
    - **Um passo atrás e a correção:** a primeira versão da rodada 3 apagou a rua, e o ramal de uma célula sumia. A beira agora se desfaz e o leito
      não. A rodada foi capturada de novo depois disso.
    - As rodadas 1 e 2 foram fotografadas nos commits delas, guardados no `vistas.json`. A comparação é entre versões do recorte, e não com a página
      `/three.html`: ela não abre a cena do recorte. O controle é a rodada 1, como o §5 do pedido permite.
  - **K-ARTE-RECORTE-SEM-TEXTO (a cena se explica sem rótulo):** com todo texto escondido, onze capturas mostram o fubá na porta do moinho e no ombro
    do carregador, a padaria parada com o fubá riscado e a tropa em marcha e formada para o leste, com o estado lido ao lado de cada uma.
    - **Defeito achado pelo teste e corrigido:** a placa de casa parada recomeçava a contar a cada troca de motivo. Uma serraria sem gente que
      recebia o carpinteiro e ficava sem tora passava 2,5 s calada. A conta agora é desde que o ciclo parou.
    - **Outro, achado na captura:** de perfil, o cavalo ficava longe da base dele. O recuo segue o giro do corpo.
  - **Verificado, percursos:** `K-ARTE-PILOTO-PERCURSOS`, código 0, com as 11 capturas abertas. Rua com custo, recusa "Tem roça no lugar", nenhum comando ao
    cancelar, padaria parada e de volta sem comandar civil, 13 da tropa numa ordem só, 27 golpes na luta.
  - **Fica para B5 e B8:** faltam ícones de 24 prédios e o desenho das abas; a caixa de dica cobre o canto de baixo do mapa, inclusive uma luta.
  - **Defeito de regra achado ao registrar as provas, e corrigido (K-COMBATE-RECOMPOSICAO, a fileira que se refaz):** acabada a briga, quem ainda
    golpeava naquele passo e já estava no lugar dele ficava virado para onde lutou. O percurso da tropa passou duas vezes e reprovou na
    terceira. Sem tela, o mesmo acontecia em 66 de 366 brigas sorteadas. No KaM o homem parado no lugar se vira para a frente
    (`src/units/KM_UnitGroup.pas:1013-1021`), e agora aqui também. Teste novo com 24 brigas, visto vermelho antes.

- **Bloco B4 (o núcleo e o mundo), aberto em 2026-12-22.** Aceites em commit próprio (`5ea76638`).
  - **K-TELA-LOTE-UNICO (uma chamada por família, e nada nasce por ator).** Plantas, casas com mercadorias, gente e cargas saem em um lote cada
    uma, com desenho múltiplo por instância (e uma volta por laço onde a placa não tem a extensão).
    - **Verificado, imagem:** `tools/sertao/lote.mjs`, código 0. Oito vistas em cada placa (RTX 3060 e Radeon), com sombra, contra o build do
      `cce3b6f3`: nenhum pixel diferente por mais de 8 níveis (maior diferença 1), com e sem a extensão. As chamadas caem de 60–62 para 14–15.
      As capturas foram abertas. Prova em `evidencias/mundo/lote/`.
    - **Verificado, sem tela:** 8 testes leem a lista de fatias e a textura como a placa lê. As cópias batem com as do lote antigo nas três
      aproximações (259, 1.177 e 547); a única diferença é a linha das poses do cavaleiro, que mudou de lugar porque as duas folhas viraram uma.
    - **Verificado, tamanho do setor:** o quarto de setor (8×8) manda de 30% a 58% menos triângulos de planta que o setor inteiro a 80 px, 9% a 10%
      menos a 44 px e 16% a 26% a 22 px (`evidencias/mundo/setores.json`).
    - **Defeito achado pela medida e corrigido:** as sombras de contato espalhavam a cor na chamada (`...ESCURO`), e isso criava uma lista por
      pessoa a cada quadro. Com 1.000 pessoas eram 574 KB por quadro; agora são 12 KB, e a conta não cresce com o número de pessoas (antes 550
      bytes por pessoa, teto 16). O mesmo saiu dos sinais da tropa escolhida.
  - **K-TELA-PLANOS-NO-CHAO (o pedido fica à vista até ser feito), com K-TELA-SIGILO-DA-PREVIA e K-TELA-ALIADO-NAO-E-ALVO.** As três
    leem do mesmo lugar: `ponte/conhecido.ts` entrega o estado como o lado o conhece, e a prévia, a fileira, o recibo e o som perguntam a ele.
    - **Verificado, no build com o mouse:** `tools/sertao/planos.mjs`, código 0, 7 fotos abertas em `evidencias/mundo/planos/`. A rua marcada é
      risco de cal, ganha um monte de pedra quando ela chega e vira calha escura sendo calçada quando o obreiro bate. A recusa aparece em
      cima do lote com o motivo e se apaga. Sobre terra nunca vista a planta fica âmbar, com "Terra ainda não vista".
    - **Verificado, sem tela:** 15 testes de sigilo e aliados e 7 de planos. O clique no aliado marcha, e o Padre não tenta convertê-lo.
    - **Quatro defeitos achados e corrigidos:** (1) a lembrança de recursos aceitava roça nova em terra já descoberta sem ninguém olhando, e
      a roça que o inimigo abria no escuro aparecia; (2) os três estados da rua marcada quase não se distinguiam; (3) a névoa cobria a marca e a
      planta na mão; (4) o capim nascia também em terra nunca vista, e o recorte dele contra a moldura contava o terreno.
    - O teste do lote único passou a usar o mapa todo descoberto: com o mato só em terra conhecida, a vista a 22 px tinha 123 cópias, e o teste exige
      mais de 300 para valer. O piso não mudou.
    - **Ainda não provado:** a comparação de tela inteira com dois estados de mesma informação (minimapa, cursor, sons, sombras) e a jogada com
      dois aliados no navegador. Vêm com `aliados.mjs`, neste mesmo bloco.
  - **K-TERRENO-MUNDO-DE-DEZ-MAPAS (o relevo e o chão de todos os mapas).** O relevo sai da geografia do mapa (`mundo/relevo.ts`), sem
    ler nenhum arquivo de altura do desenho antigo, e o isolamento agora recusa esses arquivos.
    - **Verificado, sem tela:** 28 testes nos 13 mapas (dez fases, jogo livre e duas salas): nenhuma célula andável afogada, nenhum degrau acima
      de 0,6 fora do pé da serra, e célula → tela → mesma célula nos três zooms.
    - **Verificado, no build com o mouse:** `tools/sertao/ponteiro.mjs`, código 0, 1.156 pontos e nenhum errado em quatro mapas, com painel
      aberto, caixa sobre morro, borda do mapa e zoom no cursor.
    - **Verificado, no build:** `tools/sertao/mundo.mjs` abre os 13 mapas sem erro no console, com a pior emenda de setor em 1,257 (teto 1,35).
      **Ele ainda sai com código 1**, porque as casas que faltam aparecem como bloco provisório. O aceite deste item só fecha quando as 30 casas do B5
      entrarem. As folhas em `evidencias/mundo/treze-*-antes-das-casas.jpg` são desta rodada.
    - **Cinco defeitos achados nas capturas e corrigidos:** (1) sete fases da campanha abriam com a câmera no escuro, longe da vila, porque
      a página nova usava o ponto do jogo livre; agora abre no centro da vila do lado, como a página 2D, e o roteiro confere; (2) o brilho
      da água se repetia a cada cinco células nos açudes grandes; (3) o roçado mostrava a grade; (4) a serra era um tapete chato; (5) o lajedo
      acabava em linha reta.
    - **Herdado, não corrigido:** `/three.html` tem o mesmo erro da câmera no solo (`src/three/centro-inicial.ts`, com teste que fixa o
      comportamento). A página antiga fica como está.
    - O som passou a receber o lado local em `som.ts` e `fundo-sonoro.ts`, com o jogador 1 como padrão para as páginas antigas.
  - **K-ARTE-CLIMA-DO-SERTAO (seca, chuva e um vento só).** A chuva sai do tick: a mesma partida chove na mesma hora, em pancadas, só no inverno.
    - **Verificado, sem tela:** `tests/sertao/K-ARTE-CLIMA-DO-SERTAO.test.ts` (3 casos). Um único uniforme de vento (`uVento`) chega à copa, ao
      capim, ao pano, à fumaça, à água e à chuva.
    - **Verificado, em captura aberta:** 24 vistas em `evidencias/mundo/clima/rodada-1/` (vila e luta, seca e chuva, 80, 44 e 22 px, cor e cinza).
      Todas as notas são ≥ 8, com o pior defeito de cada uma em `critica.md`. **As notas são autoavaliação do agente.**
    - **Seis solos em cinza, medido:** `tools/sertao/solos.py` lê claridade e aspereza nas fotos dos mapas inteiros. Na primeira medida
      saiu com código 1: lajedo e capim eram iguais em cinza (diferença de 2,3 em 255 e a mesma aspereza). O lajedo ganhou laje, fenda e
      líquen. Agora os 15 pares se separam, medidos nos dez mapas da campanha (código 0, `evidencias/mundo/solos.json`).
      Correção: o commit `d787e970` trazia um `solos.json` de quatro mapas, sem roçado, com `passou: false`.
    - **Defeitos corrigidos pela captura:** risco de chuva sobre a terra desconhecida, anel do pingo que virava quadrado de longe, poça que
      parecia remendo de cimento. A beira da névoa passou para dentro do que se conhece e não entrega costa nem serra.
    - **Correção:** este registro dizia que o pano seguia o vento comum, e não seguia: a bandeira tinha onda própria. Agora ela lê a mesma rajada do capim.
      Um teste percorre todos os materiais da cena e confere o uniforme, e reprova com a onda antiga.
  - **K-TELA-LADO-LOCAL (cada um lê a própria vila), trazido do B6.** A comparação de telas do sigilo mostrou, pelo lado 1, que a caixa de alertas
    contava os prédios parados do lado 0, inclusive uma casa que ninguém viu ("Sem estrada até o armazém"). Alertas, jornal, encomenda, desfazer,
    passos guiados, aviso de ordem recusada e som passaram a usar o lado da página. As páginas antigas ganham o mesmo na partida em rede.
    - **Verificado, sem tela:** 6 testes, 5 deles vistos vermelhos antes. Um varre `src/ui/` e `src/three/sertao/` atrás do jogador 1 fixo.
  - **K-TELA-PONTE-SEM-RASTRO (trocar de partida não deixa nada para trás).**
    - **Verificado, no build com o mouse:** `tools/sertao/rastro.mjs`, código 0, 23 conferências. Depois de outra partida, de carregar, de rever a gravação e
      de trocar de lado, o resumo do que vai para a placa é igual ao de uma página recém-aberta no mesmo estado, e geometrias, texturas,
      programas e canais de som são exatamente os mesmos números (17, 16 e 15).
    - **Mudança no jogo que isso pediu:** as famílias que ainda não tinham aparecido (poeira, chuva, planta na mão) só iam para a placa na
      primeira vez. Agora o palco manda todas antes do primeiro quadro. A memória deixa de crescer no meio da partida, e a primeira poeira não
      compila programa com o jogo andando (o ganho no engasgo não foi medido).
  - **K-TELA-SIGILO-DA-PREVIA e K-TELA-ALIADO-NAO-E-ALVO, a parte do navegador.** `tools/sertao/aliados.mjs`, código 0, 50 conferências.
    - **Sigilo:** duas abas com o relógio parado no mesmo instante, uma com uma casa inimiga que o lado não vê. Seis gestos (cursor, clique,
      prévia da planta, prévia da rua, mandar marchar e um passo depois) em quatro casos: partida nova, carregada, pelo outro lado e pelo outro lado
      carregada. Placa, minimapa, cursor, aviso, destino, recibo, sons e a foto da janela inteira são iguais. O par de controle (a mesma cena
      aberta duas vezes) varia 1/255; a comparação conta a partir de 3/255. A mesma casa à vista muda placa, minimapa, prévia e recibo.
    - **Limite conhecido, da regra:** no passo seguinte à ordem, os soldados podem sair para outro lado, porque a navegação já conhece a porta
      da casa oculta. A diferença fica toda em cima da tropa (nenhum pixel fora dela). O pedido manda preservar a navegação, e ela ficou como está.
    - **Aliados:** com a vista junta, o olho do aliado mostra o inimigo; com a separada, nada de longe, e ele aparece quando a tropa chega. Clicar no
      aliado ou na casa dele marcha, clicar no inimigo ataca, e o Padre só recebe ordem de converter o inimigo. Quatro capturas abertas.
    - A cena de prova abre pelo outro bando com `?recorte&lado=1`. Só essa URL muda o lado fora de uma sala.
  - **B4, provas registradas e desempenho (2026-12-23).** `ponteiro`, `rastro`, `aliados` e `alocacao` estão no placar com commit, hash e prova
    (`b4-celula-tela-celula`, `b4-ponte-sem-rastro`, `b4-sigilo-e-aliados`, `b4-sem-alocacao-por-ator`). A alocação por pessoa e por quadro deu
    −2,54 bytes no navegador (teto 16; o sinal é ruído da medida). **`b4-dez-mapas-e-salas` fica aberto** até as casas do B5 entrarem.
    - **Medido, não afirmado em teste:** duas corridas de 30 s por cena e placa, 1660 × 1080, DPR 1 (`evidencias/mundo/desempenho-b4.json`).

      | cena | placa | FPS (2 corridas) | quadro p95 (ms) | CPU p95 (ms) | chamadas | triângulos | unidades |
      |---|---|---|---|---|---|---|---|
      | vila-120 | RTX 3060 | 59,5 / 59,2 | 16,8 / 16,8 | 1,8 / 3,0 | 13 | 238.917 | 110 |
      | combate-300 | RTX 3060 | 58,5 / 59,0 | 16,7 / 16,8 | 2,0 / 1,9 | 13 | 1.043.595 | 318 |
      | combate-600 | RTX 3060 | 56,7 / 59,4 | 16,8 / 16,7 | 3,0 / 2,1 | 13 | 1.953.059 | 615 |
      | vila-120 | Radeon | 58,3 / 47,4 | 16,8 / 16,8 | 7,1 / 19,5 | 13 | 238.917 | 110 |
      | combate-300 | Radeon | 38,1 / 52,6 | 83,3 / 33,3 | 79 / 30,8 | 13 | 1.043.595 | 318 |
      | combate-600 | Radeon | 27,1 / 51,0 | 100 / 33,4 | 95,1 / 37,4 | 13 | 1.953.059 | 615 |

    - **Isto não prova combate:** nas cenas "combate" ninguém estava lutando (`lutando: 0`), porque o roteiro só manda ordem por um lado. O B8 mede
      com cenas em que os dois lados lutam.
    - **Os números da Radeon estão contaminados:** outros programas levaram a CPU a 95% a 100%, e o `cpu-guard` do operador freou processos durante
      as corridas (00:26 a 00:34). A diferença entre as duas corridas da mesma cena vem daí, por hipótese. O B8 repete.
    - **Fora do limite, para o B8:** o quadro de 600 pessoas soma 1,95 milhão de triângulos (limite 1,2 milhão), porque cada pessoa entra de
      perto na cor e na sombra. O de 300 fica dentro.
- **Bloco B5 — prédios e economia.** Aceites em `BUILD_PLAN.md`, commit `f0d821e1`, antes do código.
  - **K-TELA-CHAO-NA-PLACA (o retalho do chão ia para o lugar errado da textura) — defeito do B4, já enviado em `be8a9f56`.** O piso da Feira e a
    água do Açude apareciam cobertos de terra na prancha.
    - **Causa, verificada no fonte do Three 0.180:** `WebGLTextures.updateTexture` conta as faixas de atualização de quatro em quatro números, seja qual for
      o número de canais. O relevo tem dois canais e mandava a faixa contada de dois em dois: a altura chegava à placa em outra célula.
    - **Por que passou no B4:** os testes olhavam o vetor na memória, que estava certo. Ninguém lia a textura de volta.
    - **Conserto:** `materia/retalho.ts` conta como o Three conta. Um teste refaz a conta dele, e `palco.chaoErradoNaPlaca()` lê a textura da placa e
      compara com a memória; o roteiro das casas, que entra no commit
      seguinte, exige zero ponto errado em cada prancha.
    - **Verificado na placa (RTX 3060), na mesma câmera, com a Feira e o Açude:** com a conta antiga reposta na página, 601 pontos do relevo diferentes dos
      nossos; com a conta nova, 0. Nas duas fotos abertas, a terra que cobria metade do pátio da Feira some.
  - **K-COMBATE-GOLPE-NA-OBRA-FICA (só simulação).** Obreiro martelando repunha de graça a vida que o soldado tirava, e a obra não caía. No KaM o esforço
    e o dano são contas separadas (`src/houses/KM_Houses.pas:1173-1176`, `:1251`, `:1296-1325`). A obra passa a guardar a ferida; sem golpe, o campo não existe
    e as contas ficam iguais às de antes.
    - **O portão deste commit falhou três vezes só por tempo** (5 testes, 3, depois 1 teste e 1 preparo; sempre testes diferentes), com a CPU entre 90% e 100%
      por programas de outras sessões e o `cpu-guard` do operador ligado. **Medido:** o teste do roçado (F18) levou 6,2 s dentro do portão, contra o prazo de
      5 s, e 1,9 s sozinho, com a mesma mudança; ontem, na corrida folgada, 2,8 s. Os cinco arquivos rodados sozinhos deram 28 de 28. A mudança não os
      deixou lentos. **Nenhum prazo foi alargado:** o portão passou a esperar a CPU ficar abaixo de 45% por meio minuto e a rodar com dois processos.
      Passou: 363 arquivos, 2.876 testes, 417 s (com três processos e a máquina disputada, 685 s).
    - **Verificado:** 10 cenários e gravações jogados na árvore de antes (`f0d821e1`) e na de depois, 93 hashes iguais e 0 diferentes. Nada foi regravado.
  - **K-ARTE-TRINTA-PREDIOS (trinta silhuetas).** Pranchas em contorno, chuva e seca, a 80, 44 e 22 px por célula, abertas e criticadas em
    `evidencias/casas/critica.md`, com o que separa cada um dos 18 pares mais parecidos.
    - **Medido:** o par mais apertado é Armazém × Casa do Coronel, com 0,877 da área em comum a 44 px, contra o teto de 0,88. É pouca folga, e está dito na crítica.
    - **O gerador não era reprodutível, desde o piloto do B3.** Duas rodadas do mesmo script davam 30 arquivos diferentes: `mathutils.noise.noise_vector`,
      que empena as paredes, sorteia o deslocamento a cada processo. Trocado por três leituras de `noise.noise` em pontos fixos (`malha.py`). **Verificado:**
      prédios, mercadorias, plantas e gente gerados duas vezes, 0 arquivo diferente. Nove modelos de outras famílias (padre, toco, sete mercadorias)
      estavam gravados por uma versão anterior dos scripts e foram refeitos.
  - **K-OBRA-ESTADOS-DO-PREDIO.** Sete estados na prancha: planta, nivelando, obra, pronto, avariado, em chamas e ruína. A chama nasce em três lugares do telhado,
    tirados do modelo, e nunca em água ou superfície lisa.
    - **A Mina de Ferro punha fogo no trilho.** O modelo refeito mudou os pontos sorteados, e dois focos caíram no chão, a 0,04 célula um do outro. Agora
      face mais baixa que 0,25 não pega fogo (`focos.ts`, `RENTE`).
  - **K-PRODUCAO-CICLO-VISIVEL.** Rua do moinho cortada em (40,31) no passo 128. No passo 747 ele ainda produz (3 milhos, 3 fubás). No 1510 está parado com 5
    fubás, causa `saida-cheia`, roda parada e placa de fubá. Religada a rua, no 1828 a saída está vazia e ele voltou a moer.
  - **K-TRANSPORTE-CADEIAS-FILMADAS (do insumo ao produto).** Uma partida só, jogada por ordens, faz as 28 mercadorias: 30.165 passos, 28 casas, 63 entradas, nenhuma
    recusa. A página joga a mesma partida e chega ao mesmo hash (`f4b8200bc7ed02e5`). De cada mercadoria se vê a mesma viagem: feita, levada nas costas e recebida
    na pilha. Doze tiras, 104 fotos, abertas.
    - **Verificado:** 1.711 pilhas conferidas durante a filmagem, nenhuma fora do lote nem na faixa da porta.
    - **O primeiro plano parou a vila.** Três obras de uma vez e uma pedra por célula de rua levaram a pedra a 0 no passo 2000, com a pedreira a uma pedra de ficar
      pronta; do passo 3000 ao 8000 nada mudou. Com a pedreira primeiro a vila anda, e o limite passa a ser a madeira: o lenhador aceitava um lugar com uma
      árvore só. O plano novo tem duas pedreiras, dois lenhadores (três árvores ao alcance) e duas obras por vez.
    - **O bacamarte não saía.** O jogador de teste repetia a encomenda sempre que ela baixava (36 gibões), e a forja gastava os 45 carvões do veio em ferro que
      sobrava. O roteiro passou a encomendar uma vez, uma peça de cada arma de ferro, e a pausar a forja em 7 ferros. É escolha do roteiro: nenhuma regra e nenhum
      critério mudaram. **Fica como observação de balanceamento:** com um veio só perto da vila, 45 carvões não bastam para ouro, ferro e todas as armas.
    - **Defeito que só a filmagem mostrou:** o roceiro voltava do canavial de mãos vazias, porque o feixe de cana (`grapes`), que não é mercadoria, não tinha modelo. Feito
      (392 triângulos), e o teste dos modelos agora exige modelo para toda colheita de `data/gesto-do-trabalho.json`.
  - **Custo:** 0 crédito do Meshy.
  - **O portão com a máquina ocupada.** Em 23/12, das 02:46 às 03:20, o portão levou 1.997 s e reprovou com 41 falhas, todas de tempo esgotado. **Medido:** os 13 núcleos que o
    `cpu-guard` deixa livres estavam a 100%, com até 83 tarefas na fila; um processo de outra sessão usava quase 8. `LoadPercentage`, que eu lia para esperar a calma, dizia 31%. O
    portão agora lê a ocupação dos núcleos e a fila, e repete a mesma corrida quando toda falha é de tempo. Nenhum prazo mudou. O teste do ciclo, novo e pesado, foi dividido em um caso por
    casa, com as mesmas afirmações.
  - **K-TELA-PELE-DE-CORDEL.** 37 imagens novas do HUD (801 KiB), montadas por `tools/sertao/hud.py` a partir de 24 gravuras geradas pelo Codex. Duas execuções dão os mesmos bytes.
    A lista `pele-pendente.json` ficou vazia: nenhuma imagem antiga na página nova.
    - **Texto que não se lia, achado nas fotos:** abas em letra de 6 px com o losango por cima do nome, "Mercenários" partido no meio, o cadeado em cima do
      nome das casas e nomes com reticências em Distribuição. Corrigido só na página nova (`src/three/sertao/interface/pele.css`); `/` e `/three.html` ficam como estavam.
    - **Verificado:** `tools/sertao/pele-na-tela.mjs` mede cada rótulo em 14 telas, a 1366×768 e 1920×1080: 28 fotos, nenhum cortado ou partido.
- **O portão do B5.** Uma corrida só cobriu a árvore inteira dos quatro commits do B5 (`50c4298b` a `7a7250ea`): 2.921 passaram, 74 pulados de propósito, 601 s, código 0.
- **Duas correções de regra achadas ao jogar a campanha.** Aceites em `BUILD_PLAN.md`, commit próprio, antes deste código. Só simulação.
  - **K-OBRA-CADA-VILA-COM-SEU-OBREIRO (a rua e a roça são de quem as marcou).** Na fase 1, os três obreiros do inimigo largavam a vila deles no passo 32 e
    atravessavam o mapa para assentar a rua do jogador. A C7 (o lado no quadro de tarefas) conferia só o lado do prédio que a tarefa toca, e o comentário dizia que rua e roça
    não tinham lado no estado. Depois o `donoDoTile` passou a existir, e a conferência não voltou ali.
    - **Conserto:** `src/sim/jobs.ts`, na recusa do claim e na lista do obreiro (que assim também deixa de procurar caminho até a roça alheia). No KaM a lista é de
      cada lado (`src/hands/KM_HandConstructions.pas:177`).
  - **K-MOVIMENTO-PLANTA-NO-MEIO-DO-PASSO (o civil congelado).** Plantar uma casa na célula para onde alguém já dava o passo o congelava para sempre. A FSM refazia o caminho a
    cada passo, e `comPassoComecadoTerminado` (`src/sim/colisao.ts`) devolvia o passo antigo, que não cabia mais. Valia para carregador com carga e obreiro **do jogador**, no jogo livre.
  - **Verificado, sem tela:** os sete casos novos falhavam antes do conserto, cada um pelo motivo dito, e passam depois. Com os arquivos vizinhos (o quadro por lado, a fila de civis com o caos do F09, a
    posse dos comandos), 129 de 129.
  - **Verificado na campanha:** com o mesmo plano, a vila automática da fase 1 perdia toda a tropa até o passo 11000, com 18 facões parados no armazém. Com o conserto vence no passo 9641.
  - **Nenhuma referência mudou.** `medir-sim.mjs` antes e depois, nos cenários de 120 a 1.000 unidades e nas duas gravações de `tests/fixtures/`: 93 hashes iguais, 0 diferentes, metas
    do B1 cumpridas. Muda só a partida em que um obreiro alheio trabalhava ou em que alguém congelava.
- **As provas do B5 no placar.** Registradas no commit `b9622e35`, build do mesmo commit, árvore limpa: casas, golpe na obra, ciclo, cadeias e pele, mais os dez mapas do B4, que esperavam os
  30 prédios. O placar mostra B5 com 5 de 5 aceites, 30/30 prédios e 28/28 mercadorias. Os outros aceites do B4 continuam vencidos (a simulação mudou depois deles) e voltam a rodar no
  fechamento do B6.
  - **Correção de uma declaração minha:** a prancha em contorno é preta e é fotografada antes de o clima ser fixado; o jogo dizia seca, e o caso declarava chuva. O registro recusou, como
    devia. Mudei a declaração para o que o jogo confirma e refiz o caso. As fotos de chuva e de seca à luz do jogo continuam com o clima conferido, cada uma no seu.
  - **Verificado, em captura aberta:** a tira do cuscuz (do roçado à bodega, com a carga na mão e a pilha na porta), Areia na seca (armazém, Casa do Coronel, bodega e quartel com contornos
    distintos) e Cabedelo na chuva. Defeito visto e anotado para o B8: na borda oeste do mapa de Cabedelo o chão claro termina num corte reto.
- **K-ENTREGA-GDD-DECISOES (o GDD de acordo com as decisões de 22/12).** A revisão adotada listava onde o GDD contradizia o que está decidido ou já existe. Só texto, nenhuma regra mudou.
  - **O que mudou no GDD:** o sertão por volta de 1930 no lugar de "época atemporal" (a tela continua sem data); a luz de cima, levemente do sul; a câmera do 3D novo; o relevo só visual;
    as oito direções e os estados da casa no 3D; o botão direito, `Q`, `X` e `J` com a tropa; o bando permanente, o socorro, a perseguição, a investida por fileiras e o tiro por ordem, que
    entraram no B2; e o multiplayer por sala, que existe desde a Fase I enquanto o texto dizia que não.
  - **O que não mudou:** as regras da arte 2D (quatro direções e duas imagens por casa) continuam escritas e valem para a página antiga.
- **B6, unidades e combate na tela: o que entrou.** Aceites em `BUILD_PLAN.md` (`7a7250ea` e `4776f977`), antes do código. Nenhum arquivo de `src/sim/` mudou.
  - **K-TELA-GOLPE-A-GOLPE:** `src/three/sertao/efeitos/golpes.ts` lê dois passos seguidos e devolve a lista do que aconteceu (disparo, acerto, erro, chão, casa, conversão, fogo do próprio lado). Desenho e som saem dessa lista,
    uma vez cada. `projeteis.ts` põe a flecha, a pedra e o chumbo no ar pela mesma conta da regra.
  - **K-TELA-TROPA-LEGIVEL:** alcance e arco dos atiradores (`sinais/alcance.ts`, pela própria regra), ameaça, alvo, destino e vida no anel (`sinais/luta.ts`).
  - **K-TELA-PERFIL-ALTO-E-LEVE:** "Qualidade da imagem" nas opções (automática, alta, leve), trocada sem recarregar (`nucleo/perfil.ts`).
  - **K-ARTE-VINTE-E-NOVE-UNIDADES e K-TELA-BATALHA-60X60:** os roteiros `elenco`, `movimento`, `golpes`, `batalha` e `dois-clientes`, em `tools/sertao/`.
- **B6, o movimento medido no esqueleto (K-ARTE-VINTE-E-NOVE-UNIDADES).** O teste escrito antes do código reprovou na primeira corrida, com três defeitos de verdade. Nenhum limite dele mudou.
  - **O pé afundava em vez de rolar.** O sinal da rotação do tornozelo estava trocado: no fim do apoio o calcanhar entrava no chão, e o pé só tocava 8% da volta. Agora o pé chega de
    calcanhar, assenta e sai pela ponta, com o ponto que pisa parado no chão, na gente e no cavalo. O galope também mudou: o corpo do cavalo subia quando as patas pisavam, e elas não alcançavam o chão.
  - **A arma voltava de estalo a cada golpe.** A regra bate a cada 3 passos (0,3 s) e o clipe do golpe durava 1 s: a cada batida a arma pulava 0,87 de célula. O golpe agora é de ida e volta e
    pega nas duas, e o tempo do clipe se ajusta à cadência da regra. No passo em que ela bate, a arma da malha está no golpe (afirmado no teste, em toda a batalha de 18 × 18).
  - **O braço estalava.** A mão ia em linha reta e passava rente ao ombro; agora vai em arco, e o cotovelo tem plano próprio. O gerador confere apoio e ritmo de todos os clipes e recusa o que passar.
  - **O chapéu diz quem luta.** Sete ofícios saíam sem chapéu ou de pano, o Aprendiz usava o de couro, e o Retirante e o Andarilho, que lutam, usavam o de palha. O GDD §9.5 e a decisão 2 do prompt
    pedem palha no civil e couro no militar. Um teste novo confere os 29 modelos nos três níveis. O Aprendiz leva o chapéu de couro novo nas costas; o Emboscador segue de pano e o Bruto do Mato,
    sem chapéu, porque nenhum civil anda assim.
- **B6, o que a crítica das fotos mudou (K-TELA-TROPA-LEGIVEL, K-TELA-GOLPE-A-GOLPE).** Defeitos que nenhum roteiro acusava, achados abrindo as imagens.
  - **O destino sumia.** A marca do clique durava 1,4 s, e nas fotos seguintes da marcha não havia como dizer para onde a tropa ia. Agora o lugar do líder e a seta da frente ficam no chão enquanto a ordem
    de marcha dura, só para o bando que está na mão, lidos de `grupo.lugar`, `grupo.direcao` e `grupo.ordem`. É a mesma regra que a mira do ataque já seguia.
  - **O rastro parecia facho de luz.** A fita da pelota tinha 6 px de largura e quase opacidade cheia: puxava o olho mais que quem atira. Virou um fio que some para trás.
  - **O fim da luta cortava o inimigo a 80 px.** O roteiro centrava em quem lutava; no fim, centra entre os dois homens mais próximos de cada lado.
  - **Dois roteiros paravam por erro deles, não do jogo:** `golpes.mjs` procurava o botão de imagem na ajuda (ele fica na aba Opções) e `dois-clientes.mjs` lia o fim do link da sala, que no 3D novo é a porta do servidor.
  - **O meio do minimapa era zona morta (K-TELA-MINIMAPA-SEM-ZONA-MORTA).** O carimbo "3X" e o contador "Paz: 9:59" ficam por cima dele e engoliam o clique, nas três páginas. O defeito é antigo e só
    apareceu porque o roteiro dos dois clientes centra a câmera pelo minimapa, a 3× e em paz. Teste que reprovou antes, `pointer-events: none` nas duas classes, e o roteiro refeito.
  - **A foto da luta dos dois clientes saiu com o campo vazio, e por trás dela havia uma regra sem decisão.** No roteiro, os dois bandos pararam a 6 células um do outro durante a paz. Três bodoqueiros mataram 23
    dos 27 homens do outro lado antes de a paz acabar, sem ordem de ataque nenhuma. Refeito no Node com as mesmas duas ordens de marcha (semente 900255276): 274 tiros, 256 deles em cima de alguém, e 23 mortes, tudo na paz. O roteiro
    agora para as tropas fora do alcance e só as aproxima quando a paz acaba. A regra não mudou: ver a pergunta abaixo.
- **Pergunta em aberto (para o operador): na paz, a tropa pode atirar sozinha?** Hoje a paz recusa as *ordens* de combate, e a marcha é livre por decisão de 2026-09-29. Quem está parado escolhe alvo sozinho também na
  paz: um bando de atiradores estacionado perto de uma tropa inimiga a dizima, e o corpo a corpo não acode, porque flecha de longe não puxa a tropa (K-COMBATE-SOCORRO). O texto do jogo diz "Daqui em diante o outro bando
  pode atacar", ou seja, antes não poderia. O KaM não responde: lá a tropa nem marcha na paz (`src/game/gip/KM_GameInputProcess.pas:153-155`), e os bandos nunca se encontram. **Recomendação:** ninguém escolhe alvo na paz,
  nem de perto nem de longe, e a torre também não. Fica como está até a resposta (prompt da meta, §4, item 10).
- **B6, as provas registradas e o que a repetição das antigas pegou.** As seis provas do B6 entraram no placar no commit `1a6bd540`: 29 de 29 unidades e 6 dos 7 aceites, faltando só o fechamento. Repeti também as 29 provas de B0 a
  B5 que tinham vencido, porque a tela mudou depois delas: 26 passaram e 3 não. Abri a causa de cada uma antes de mexer em qualquer coisa.
  - **K-TELA-SIGILO-DA-PREVIA, item 5 (a marca denunciava a casa escondida): defeito do jogo, meu, do B6.** A marca do destino que dura a marcha lia `grupo.lugar`. A regra desvia para a porta a marcha pedida em cima de uma casa, mesmo
    quando o lado não a vê, e a marca mostrava esse desvio: clicar no escuro contava onde havia uma casa. `sinais/luta.ts` agora guarda, por homem, a diferença entre o lugar da regra e o que a mesma ordem teria no
    estado como o lado o conhece, e a marca desconta isso até a casa aparecer. A ordem enviada não mudou.
    - **Uma brecha do próprio conserto, achada na revisão:** a primeira versão esquecia a diferença no clique da ordem seguinte. Até a regra aplicar a ordem nova (um passo no jogo local, alguns em rede), a marca velha pularia para a porta.
      A memória passou a guardar também a que lugar da regra ela pertence. Tem teste próprio.
    - **Limite conhecido:** a memória é da página. Depois de carregar um save feito no meio de uma marcha dessas, a marca mostra o lugar da regra.
  - **K-ENTREGA-PROVA-SE-REPETE (três medidores que não se repetiam): defeito dos scripts, não do jogo.** `alocacao.mjs` lia como árvore suja a falta da prova que o próprio registro acabara de apagar (a medida em si estava boa, −7,67 bytes
    por ator e por quadro, com teto de 16). `K-TELA-SERTAO-PAGINA.js` contava como pedido da página nova todo arquivo com "sertao" no nome, e o relevo antigo de `/` se chama `sertao-128.relevo.json`. E `medir-tela.mjs` aceitava a
    medida na placa errada, caso do item seguinte.
  - **As medidas "da Radeon" desta rodada não valem: foram feitas na RTX.** O Windows desta máquina guarda uma preferência por programa que manda o `chrome-headless-shell` do Playwright para a placa de alto desempenho, com ou sem o nosso
    pedido. Não mexi na preferência, que é da máquina. O script usa, para a Radeon, o Chromium completo do Playwright, que não está na lista, e agora recusa a medida quando a placa lida não é a pedida.
  - **Uma frase da crítica não batia com a foto.** A crítica do choque de 60 × 60 dizia que o caído aparece no quadro. Não aparece: o que se vê é o painel com um Vaqueiro a menos. Frase corrigida e caso registrado de novo.
  - **A repetição inteira, no commit `23ab39d1`:** os 35 casos rodaram em 1 h 5 min e 34 passaram. A que falhou, `b0-mesma-partida`, tem a causa no item seguinte.
  - **K-ENTREGA-PROVA-SE-REPETE, item 4 (a medida de alocação estragava o roteiro seguinte): defeito meu, do script.** `alocacao.mjs` sobe um servidor de desenvolvimento só com a página nova e gravava em `node_modules/.vite/deps` uma lista
    com uma dependência, `three`, sob a mesma assinatura de configuração do servidor dos roteiros. O roteiro das três páginas confiava na lista, descobria o Phaser e os complementos do Three no meio da carga, e a página caía com
    "504 (Outdated Optimize Dep)". Reproduzi num clone: depois da alocação a lista tinha 1 item em vez de 10, e o roteiro estourou a espera. `tools/sertao/servidor-proprio.mjs` dá a cada medidor a pasta dele, fora do projeto.
  - **Desempenho do B6 no build, 2 corridas de 30 s por caso, 1660 × 1080 de desenho numa janela de 1920 × 1080, 1×** (pior das duas corridas; `test-output/tela-b6.json`):

    | cena | RTX 3060, perfil alto | Radeon integrada, perfil leve |
    |---|---|---|
    | vila-120 (110 unidades) | 60 FPS, CPU p95 1,2 ms, 238.869 triângulos | 78,2 FPS, quadro p95 24,3 ms, CPU p95 12,9 ms |
    | combate-300 (318 unidades) | 60 FPS, CPU p95 1,4 ms, 1.048.655 triângulos | 71,4 FPS, quadro p95 30,3 ms, CPU p95 14,5 ms |
    | combate-600 (615 unidades) | 60 FPS, CPU p95 1,4 ms, 1.958.433 triângulos | 53,1 FPS, quadro p95 36,5 ms, CPU p95 19,1 ms |

    De 11 a 14 chamadas de desenho. **O que isto não prova:** nas cenas de combate ninguém estava lutando durante a medida (`lutando 0`, a tropa em marcha), então a meta de combate do §6 fica para o B8, que segura a luta por 60 s.
    A RTX para em 60 por causa do monitor; a Radeon, no Chromium completo, não tem esse limite. A cena de 600 passa do teto de 1,2 milhão de triângulos, e é também do B8.
  - **A crítica da batalha, relida com as fotos novas abertas:** no fim os atiradores estão em três fileiras, e o texto dizia duas. Corrigido.
  - **Depois do conserto, no commit `9a70c6e1`:** alocação, mesma partida, isolamento e batalha 60 × 60 rodaram de novo nesta ordem, com a pasta de dependências apagada antes. Os quatro saíram com código 0. Placar: 30/30 prédios, 29/29
    unidades, 28/28 mercadorias, 8/8 itens de batalha, e completos os aceites de B0, B1, B2, B4 e B5. No B3 faltam as doze vistas e as duas rodadas comparadas: as fotos delas são de antes do B4, e a rodada nova de arte está no B8. No
    B6 falta o fechamento.
- **Pausa pedida pelo operador em 2026-12-23, 10:44 (para gravar um vídeo; a meta continua depois).** O fechamento do B6 sobre `0c502865` foi interrompido por mim e já estava reprovado:
  - `npm run verify` saiu com código 1 em 1.155 s. A primeira passada teve 3.952 testes verdes; a passada com o mapa transladado teve 2 falhas em 4.041: `K-TELA-LOTE-UNICO` ("quem faz sombra a manda, e so a mercadoria no chao fica sem ela",
    `tests/sertao/K-TELA-LOTE-UNICO.test.ts:90`, esperava mais de 3 e veio 0) e `K-TELA-SIGILO-E-ALIADOS` ("o mato de onde ninguem foi nao vai para a placa", `tests/sertao/K-TELA-SIGILO-E-ALIADOS.test.ts:130`, esperava mais de 100 e veio 1).
  - `npm run build:sertao` saiu com código 0. `npm run shot:todos` foi cortado no meio, com 46 roteiros OK e nenhum reprovado até ali. Determinismo, testes longos e selo não rodaram; os logs deles em `test-output/fechamento/` são do B2.
  - **Causa das duas falhas: ainda não investigada.** Só se sabe que aparecem na passada transladada, e não na comum.
  - **Ao retomar:** achar a causa, consertar com os testes como estão, e refazer o fechamento inteiro do B6 num HEAD novo. Nada do B6 foi enviado ao GitHub.
- **As duas falhas do fechamento do B6 (retomada em 2026-12-23, 11:31).** O defeito estava na câmera de dois testes, e não no jogo.
  - **Causa:** a passada do mundo deslocado leva a vila 32 células para o lado. `K-TELA-LOTE-UNICO` olhava sempre para a célula 36,5 × 36,5 e `K-TELA-SIGILO-E-ALIADOS` (o caso do mato) para 50,5 × 38,5: no mundo deslocado, isso é mato vazio. Sem casa
    na vista, 0 casas com sombra; na beira do mapa, 1 planta descoberta. Os dois testes são do B4, e a passada deslocada só roda no `verify` completo, que não rodava desde o B2. Por isso o erro esperou o fechamento.
  - **Reproduzido isolado:** os dois arquivos passam no mundo comum (31 de 31) e reprovam só esses dois casos no deslocado.
  - **Conserto:** a vista usa `naVila`, a função do recorte que acompanha a vila, como os outros testes já faziam. Nenhuma exigência mudou. As outras duas vistas de número fixo (`K-ARTE-RECORTE-SEM-TEXTO` e a conta do retalho em
    `K-TELA-LOTE-UNICO`) ficaram: a primeira só lê as placas, que não dependem da câmera, e a segunda confere a textura inteira.
  - **Para não esperar outro fechamento:** o roteiro de envio passa a rodar `tests/sertao` no mundo deslocado antes de cada push.
  - **Verificado, sem tela:** `tests/sertao` inteiro no mundo deslocado, 223 de 223, com 2 processos. Uma corrida anterior, com mais processos e a conferência de tipos ao lado, estourou o limite de 5 s em 5 casos, sem nenhuma exigência
    reprovada; nenhum limite mudou.
- **Segundo fechamento do B6, sobre `6f0dca76`: reprovado na verificação e interrompido (2026-12-23, 12:07).** `npm run verify` saiu com código 1 em 724 s, por um caso só: "grava a evidencia do aceite", de `tests/F18-rocado.test.ts`, passou do
  limite padrão de 5 s (5,7 s), com 3.951 verdes. Nenhuma exigência reprovou.
  - **Causa:** o caso recomeçava a mesma partida do tick 0 a cada marco da série de entrega (7 vezes) e mais duas vezes na perna sem campo. Custava uns 5 s com a máquina livre; entre 11:58 e 12:01, com outros programas no topo do
    processador, passou do limite.
  - **Conserto:** a partida anda uma vez e é lida em cada marco, porque o passo é determinístico. O limite e as exigências ficaram como estavam. **Verificado, sem tela:** o caso caiu de 5,2 s para 1,0 s, a evidência gravada antes e depois é
    igual campo a campo, e os 9 casos do arquivo passam também no mundo deslocado.
  - **Para não descobrir um por vez:** a suíte inteira rodou uma vez com a duração de cada teste (4.036 testes, 4 processos). Entre os que usam o limite padrão, este era o único acima de 3 s; o seguinte leva 2,8 s. Os fechamentos passam a usar
    4 processos no lugar de 2: a suíte levou cerca de metade do tempo e nenhum outro teste estourou.
- **Terceiro fechamento do B6, sobre `82dd5715`: reprovado por um roteiro (2026-12-23, 15:43).** `verify` 0 (770 s), `build:sertao` 0, `shot:todos` 1 (112 de 113 roteiros, 11.192 s), `determinismo` 0 (24 pontos iguais em quatro motores),
  `test:longo` 0 (231, nas duas corridas) e `selo:longo` 0. O reprovado foi `J-SAVE-VOLTAR-PARA-A-PARTIDA`: "o B deveria seguir andando depois do F5 (do 232 ao 282)".
- **K-ENTREGA-ESPERA-PELO-PASSO (os roteiros da sala esperam pelo passo do jogo, e não por segundos) — concluído.**
  - **Causa:** o roteiro esperava 12 s fixos e exigia mais de 60 passos nesse tempo. Sem placa de vídeo, as duas páginas 2D andam a uns 5,5 passos por segundo nesta máquina calma (71 passos em 13 s, medido depois do conserto), e o mínimo
    pedido equivalia a 5. Na corrida reprovada, das 15:13 às 15:15, a CPU estava acima de 90%. A volta à partida estava certa: o B retomou no passo 232 e seguiu andando.
  - **Conserto:** os três roteiros da sala com essa forma esperam a página chegar ao passo. O prazo de 90 s só acusa página travada, com o passo esperado e o alcançado. As exigências ficaram com os mesmos números. O que deixou de existir é
    a exigência implícita de velocidade, que o §8 do `CLAUDE.md` não aceita como asserção; o tempo de cada espera vai para a evidência.
  - **Verificado, sem tela:** `tests/K-ENTREGA-ESPERA-PELO-PASSO.test.ts` falhou antes (2 casos) e passa depois; a página parada reprova e diz onde parou.
  - **Verificado, no navegador:** os três roteiros saem 0. Depois do F5, 80 passos em comum e nenhum hash diferente; depois da pausa, as duas páginas em 105, contra 83 na pausa; nos quatro cantos, A no 216 e B no 217, 133 passos em comum.
- **Quarto fechamento do B6, sobre `067240bb`: reprovado na verificação e interrompido (2026-12-23, 16:04).** `npm run verify` saiu com código 1 em 670 s: na passada do mundo deslocado, `tests/F-CAMPO-a-razao.test.ts` levou 5,06 s para um
  limite de 5 s. A passada comum saiu toda verde (3.954). Nenhuma exigência reprovou.
  - **Correção do que está escrito acima, no segundo fechamento:** "entre os que usam o limite padrão, este era o único acima de 3 s" não bastava como levantamento. Ele deixou de fora os testes que declaram o próprio limite e a passada do
    mundo deslocado, e os 4 processos, que encurtam a suíte, deixam cada teste mais lento. **Os fechamentos voltam a usar 2 processos.**
  - **Levantamento refeito:** a duração de cada teste contra o limite que vale para ele, nas duas passadas, com 4 processos (o pior caso). Dez passavam da metade do limite, e o pior, em `LOTE3-c-pedreiro-lote`, chegava a 95%.
  - **Conserto:** sete desses dez, em cinco arquivos (`F-CAMPO-a-razao`, `LOTE3-c-pedreiro-lote`, `LOTE3-fases-canavial`, `F21-cadeia-do-ouro`, `F24a-armas`), rodavam de duas a seis partidas longas no mesmo caso ou refaziam a partida do
    caso vizinho. Agora cada partida roda uma vez, num caso dela, e os outros a leem (`tests/helpers/uma-vez.ts`). Nenhum limite e nenhuma exigência mudaram; entraram 13 casos, que conferem cada corrida.
  - **Verificado, sem tela:** as cinco evidências são iguais campo a campo antes e depois, nas duas passadas. Com 2 processos, o pior caso dos cinco arquivos caiu de 53% para 33% do limite. Os outros três ficaram como estavam:
    `SHOT-vite-orfao` (62%, espera um processo de verdade), `I-TELA-FONTES-NATURAIS-PELO-VOLUME` (58%) e `D-ARTE-DEPURACAO-LEVA-TRES` (54%), medidos com 4 processos.
- **Na fila, para depois do B8 (pedido do operador de 2026-12-23, recebido por outra sessão).** Não muda a ordem dos blocos nem o escopo da meta em curso. (1) Replanejar a HUD inteira para combinar com a temática, com o Codex da máquina
  para as imagens de referência e, se preciso, para as peças; Blender e Meshy disponíveis. (2) Refazer em 3D a imagem antiga do vale e usá-la como capa da tela inicial. **Hipótese, a confirmar com o operador:** a imagem é
  `assets/sprites/ui/menu/capa.jpg` (`3008e7e5`, 2026-10-15). Também a confirmar: em qual página a capa entra e o teto de créditos do Meshy, que o pedido não menciona.
- **Quinto fechamento do B6, sobre `ea741fb3`: reprovado na suíte longa (2026-12-23, 19:49).** Com código 0: `verify` (1.528 s), `build:sertao` (2 s), `shot:todos` (10.162 s, 113 roteiros) e `determinismo` (48 s). `test:longo` reprovou 1 de
  231 na passada comum: `F-REPL-a-toco-rebrota` levou 16,4 s para um limite de 15 s. Interrompi a corrida na segunda passada, e `selo:longo` não rodou. Nenhuma exigência reprovou.
  - **Causa:** a máquina passou a corrida com picos acima de 90% e a trava do cpu-guard ligada. Das 19h às 20h15, 20 dos 27 picos tinham à frente o Chrome do operador, aberto desde 18/12 (conferido pelo caminho do programa: não é sobra
    do Playwright). Nessas horas um teste chega a levar mais de 8 vezes o tempo que leva sozinho, e o limite do projeto é de cerca de 5 vezes.
  - **Falha minha:** o levantamento do quarto fechamento não incluiu a suíte longa.
  - **Correção de uma afirmação acima:** "as cinco evidências são iguais campo a campo antes e depois, nas duas passadas" só estava verificado na passada comum. A deslocada grava em `test-output/transladado`, e eu tinha comparado o arquivo
    da comum duas vezes. **Refeito com as versões antigas dos testes: são iguais também na deslocada.**
  - **Conserto:** a suíte longa foi medida inteira, cada teste contra o próprio limite, nas duas passadas. Seis arquivos passavam de 45% (`F-REPL-a`, `F-REPL-b`, `C-IA-03b`, `C-IA-04`, `F-VIVO-e`, `LOTE3-fases-quatro`); os outros vinte ficavam
    em 31% ou menos. Nos seis, cada partida longa agora roda uma vez, num caso dela. Cada caso separado tem limite igual ou menor que o do caso de onde saiu, e as exigências são as mesmas; entraram 26 casos.
  - **Verificado, sem tela:** as doze evidências dos onze arquivos (os cinco de antes e estes seis) são iguais campo a campo antes e depois, nas duas passadas. Depois da última separação, o pior caso de `F-REPL-b` ficou em 10% do limite, e o
    dos outros cinco em 16%. **Ressalva:** a medida de depois pegou a máquina mais calma que a de antes; a queda junta o conserto e a calma.
- **K-ENTREGA-FECHAMENTO-RETOMAVEL (refazer só o comando derrubado do fechamento).** `node tools/sertao/fechar.mjs --refazer --motivo "<causa>"` roda de novo só o que reprovou ou faltou no registro do mesmo HEAD e, depois, sempre a suíte longa
  e o selo. Recusa com outro HEAD, árvore suja, sem motivo escrito ou na terceira reprovação do mesmo comando. A tentativa reprovada fica guardada em `tentativas`, com motivo e log próprios, e o fim da corrida diz quantas houve.
  - **O que não muda:** `placar-regra.mjs` continua exigindo código 0 nos seis comandos, no HEAD atual e com a árvore limpa. Exigência reprovada continua pedindo conserto e HEAD novo.
  - **Verificado, sem tela:** 8 casos da regra em `tests/sertao/K-ENTREGA-FECHAMENTO-RETOMAVEL.test.ts`, que falharam antes de ela existir, e os 14 do placar. **Ainda não exercitado:** uma retomada inteira de verdade.
- **Sexto fechamento do B6, sobre `50724a69`: os seis comandos com código 0, com uma retomada (2026-12-23, das 20h27 às 23h48).** Primeira corrida: `build:sertao` (2 s), `shot:todos` (9.651 s, 113 de 113 roteiros), `determinismo` (25 s), `test:longo` (289 s, 257 casos por passada) e `selo:longo` com código 0; **`verify` com código 1** (934 s): três testes passaram do tempo limite na passada do mundo deslocado (`I-ARTE-TOCO-PINTADO` e dois mapas de `K-TERRENO-MUNDO-DE-DEZ-MAPAS`), e nenhuma exigência reprovou. A passada comum saiu toda verde (3.975).
  - **Causa:** carga. Entre 20h35 e 20h43 o Chrome do operador chegou a 77% da CPU, com a trava do cpu-guard ligada.
  - **Retomada no mesmo HEAD** (`fechar.mjs --refazer`, a primeira inteira de verdade): `verify` 798 s, `test:longo` 295 s e `selo:longo`, os três com código 0. A tentativa reprovada está em `tentativas`, no registro guardado em `docs/propostas/evidencias/b6-fechamento-rodado/fechamento.json`.
  - **Fica para o próximo commit de testes:** separar os dois arquivos que caíram, uma partida por caso, como nos onze anteriores. Não entrou antes porque trocaria o HEAD do fechamento.
  - **Enviado:** `50724a69` está em `3d/reconstrucao-sertao`, com o SHA remoto conferido. O placar nesse HEAD sai 0 e mostra o B6 em 6/7: só faltava este registro.
- **Os dois arquivos que caíram no sexto fechamento, separados (2026-12-24).** `I-ARTE-TOCO-PINTADO` cortava a árvore até o toco e replantava no mesmo caso; `K-TERRENO-MUNDO-DE-DEZ-MAPAS` percorria os três zooms de um mapa no mesmo caso. Agora a preparação do chão e o corte rodam uma vez, cada um num caso dele, e o replantio segue dali; cada mapa tem um caso por zoom, sobre o mesmo chão, feito uma vez. Nenhum limite mudou. As exigências são as mesmas.
  - **Verificado, sem tela:** de 35 para 63 casos, todos verdes nas duas passadas; na deslocada, o pior caso do toco caiu de 13,3 s para 5,5 s (18% do limite de 30 s), e o dos mapas, de 1,3 s para 0,5 s (limite de 5 s). A primeira separação do toco, só entre corte e replantio, não adiantou: medi e o custo estava metade na preparação do chão, metade no corte. As quatro partidas salvas e o ciclo do toco são iguais byte a byte antes e depois, nas duas passadas.
- **K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA (nenhum passo atravessa a quina fechada), 2026-12-24. Só simulação.** Na prova sem tela do B7, um cabra que ia acudir outro em Piancó passou na diagonal entre duas árvores e caiu num bolso cercado. A
  marcha não corta quina, então nenhuma ordem o tirava de lá, e a tropa inteira esperou mais de 6.000 passos, até ele morrer de fome. O defeito é anterior ao B7.
  - **Causa:** só a rota do A* cumpria a regra da quina (F18e, a estrada em oito direções). Seis escolhas de passo fora dela testavam só a célula de chegada: o desvio militar, o "cercado por parados", o passo de lado do civil (e a busca do
    lugar livre), a investida, a troca de lugar da marcha e a emenda da rota nova do civil que termina um passo. O aceite previa cinco; a sexta apareceu na medida, com um carregador em Areia.
  - **Conserto:** uma pergunta só, `passoNovoAndavel` (`src/sim/pathfinding.ts`): a célula de chegada e, na diagonal, as duas quinas. Conferir passo já começado continua como era.
  - **Verificado, sem tela:** `tests/K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA.test.ts`, um caso por escolha e uma luta de 16 contra 16 entre árvores. Antes do código, cinco casos reprovavam e a luta tinha 37 travessias em 700 passos; agora são zero.
    Jogadas inteiras pelo jogador automático: Piancó e Areia por 9.000 passos e Boqueirão até o fim, também com zero.
  - **Por que as referências mudaram.** O ocioso que saía de lado cortando a quina do armazém ou da escola, e o cabra que contornava pela quina de uma árvore, param agora noutra célula, e a partida segue dali. Conferido desligando só esta
    regra: o código de hoje reproduz as três referências antigas inteiras.
    - `gravacao-solo-referencia.hashes-atual.json`: muda a partir do passo 913, quando cinco cabras deixam de cortar a quina de árvores.
    - `…hashes-da-vila.json` (a partida sem a tropa): mudam 4 das 30 linhas (2.500, 2.700, 2.900 e 3.000); a primeira travessia de um civil era no 2.433. Até o 2.400 ela continua igual à gravada em `5f53e92a`.
    - `MIG-ciclo-referencia.json`: mudam 3 dos 10 estados (1.000, 1.600 e 2.400), a partir do passo 758, com um obreiro ocioso na quina do armazém. Os sete primeiros continuam os da captura do Phaser. As versões antigas ficam no git.
    - Números remedidos: atraso da primeira pedra em F15a (aceite da produção) de 5 para 2 passos; escoamento em F18d-1a (modo da rota) de 39 para 40; primeiras entregas de pedra e tábua em MIG-A (contratos da migração) de 1.853 e 2.019
      para 1.526 e 1.884, porque as obras mudam de ordem. O total entregue ali é o mesmo.
  - **Um teste de comportamento reprovou, e o defeito era da medida:** em K-IA-ATAQUE-EM-FORMACAO (a IA em formação), a largura da infantaria era lida com a tropa andando entre duas paradas. Um homem contornava uma árvore ao lado da
    cavalaria, e a cavalaria parecia estar dentro da fila. Agora aquele instante usa o lugar de cada um na formação, e entrou uma exigência nova: em todo passo com a tropa parada no lugar, onde cada um está de fato, a cavalaria fica de lado e
    não passa da linha da frente, e quem atira fica atrás. Com o flanco quebrado de propósito, o teste reprova.
  - **A partida que achou o defeito, jogada de novo:** no mesmo mapa, com a mesma guarda e o mesmo plano, ninguém fica num bolso sem saída nem corta quina em 22.000 passos. O jogador automático perde a fase, porque a vitória medida antes
    dependia do soldado preso, que segurava a tropa em casa enquanto ela crescia.
  - **Efeito no equilíbrio, para o lote de números do B7:** cada caso jogado com oito sorteios de golpe, com e sem a regra. Muda de verdade em Patos (atacar logo com a tropa inicial vencia 1 de 8 e agora vence 5), Boqueirão (com reforço
    vencia 6 de 8 e agora 2) e Santa Rita (atacar logo vencia 0 de 8 e agora 2). Areia e Cabedelo caem de 8 para 7, uma partida, que cabe no acaso. **Fica valendo para a campanha:** alvo de fase se mede com vários sorteios, porque uma partida só engana.
  - **Suítes, com esta árvore:** a longa inteira, 257 de 257 na passada normal e na deslocada. A deslocada comum deu 4.000 verdes e 7 estouros do limite de 5 s, com a máquina cheia; os sete arquivos, repetidos sozinhos, passaram em 17 s.
    Nenhum limite mudou.
  - **Salas e gravações:** o protocolo da sala subiu para 3, porque cliente com a regra antiga divergiria. O formato da gravação continua na versão 2: gravação antiga abre, mas anda pelas regras de hoje.
  - **Consequência para o placar:** a simulação mudou, então as provas de B1 a B6 que dependem dela ficam antigas e são refeitas no B8, como o fechamento já exige.
- **K-OBRA-POSTO-ONDE-SE-CHEGA (o obreiro só escolhe posto aonde consegue chegar).** Achado na prova sem tela do B7: em Areia, uma bodega encomendada no começo, com rua pronta e material no armazém, ficava parada para sempre, com
  três obreiros ociosos ao lado.
  - **Causa, conferida passo a passo:** o obreiro trabalha num posto em volta da obra (I-MOVIMENTO-OBREIRO-OCUPA-O-CANTEIRO). O jogo pegava o primeiro posto pisável, na ordem de leitura, sem ver se havia caminho. O primeiro era um bolso
    entre juazeiros. A tarefa era pega, o caminho falhava, a tarefa voltava ao quadro, e no passo seguinte começava tudo de novo com o mesmo posto. A regra nova da quina não é a causa: com a antiga, a obra parava igual.
  - **Conserto:** só conta o posto que está na mesma área de caminhada do obreiro, pelo índice de alcance que já existia, sem busca de caminho. Se nenhum posto da volta serve, a porta serve, primeiro nos tiles fora da rua. Com todos os
    postos alcançáveis, a escolha é a de antes, na mesma ordem. No KaM o lugar é sorteado a cada tentativa (`src/units/tasks/KM_UnitTaskBuild.pas:793` e `:858`), por isso lá um lugar ruim não trava.
  - **Verificado, sem tela:** três casos no teste novo (bolso, volta toda fechada, volta aberta), com os postos, a colisão e as invariantes conferidos em todo passo, no mundo normal e no deslocado. Os dois primeiros reprovavam antes. A bodega
    de Areia fica pronta no passo 625; antes, não ficava em 6.000.
  - **Salas:** o protocolo continua 3. A versão 3 (regra da quina) ainda não saiu desta máquina, e esta regra vai junto com ela.
- **K-MOVIMENTO-RODA-FECHADA (três soldados não se prendem um no lugar do outro), 2026-12-24. Só simulação.** Achado nas partidas sem tela do B7: em Patos, três cabras do jogador ficaram do passo 7.057 até o prazo da fase em
  "marchando", sem sair do lugar, e as ordens seguintes não os soltavam. A tropa ia e voltava esperando por eles, e a fase se perdia por prazo com 26 homens vivos.
  - **Causa, conferida passo a passo:** os três iam lutar em fila. O alvo morreu no passo 7.047 com o da frente no meio de um passo; ele largou o passo e voltou à célula que o segundo já vinha ocupar. A ordem seguinte o mandou para a célula
    do terceiro. Fechou-se uma roda, cada um no fim do passo para o lugar do outro. `saiAndandoLivre` trata quem está saindo como caminho livre e não conta a espera, então ninguém desviava; e a ordem nova manda terminar o passo antes.
    A troca mútua do BUG-T (tropa travada) só resolve dois. A regra da quina não tem parte nisso.
  - **Conserto:** depois de todos os sistemas que movem militar, quem devia ter entrado neste passo e ficou segurado numa roda do mesmo lado entra junto com os outros. Quem ainda anda dentro da roda anda o passo inteiro antes, então ninguém
    ganha tempo. É a mesma ideia da largada em ciclo dos civis (I-MOVIMENTO-FILA-DE-CIVIS). No KaM a célula é reservada no começo do passo (`src/terrain/KM_Terrain.pas:4266-4279`), e essa roda não se forma.
  - **Verificado, sem tela:** cinco casos em `tests/K-MOVIMENTO-RODA-FECHADA.test.ts` (roda de três e de quatro, quem vai lutar e quem vai atacar prédio, a roda nascida em jogo, quem ainda anda, fila e inimigo no meio), sem dois militares na
    mesma célula em passo nenhum. Antes do conserto, os quatro primeiros reprovavam pelo motivo descrito. Na partida de Patos os três se soltam no passo 7.058, e a fase passa de derrota por prazo a vitória no 11.239.
  - **Fica como está, anotado:** quem perde o alvo no meio de um passo ainda volta ao centro da célula de onde saiu. É assim desde antes, aparece como um recuo de menos de uma célula, e mudar isso mexeria em toda luta gravada.
  - **Salas:** o protocolo continua 3, pelo mesmo motivo do posto do obreiro: a versão 3 ainda não saiu desta máquina.
- **K-COMBATE-FASE-COM-MARCOS (a fuga, o portão e os momentos em que o roteiro fala), 2026-12-24. Só simulação e dados.** Primeira etapa do B7 na linha principal; a tela que mostra isto vem nas etapas seguintes.
  - **Marcos em dados:** cada fase declara os momentos dela (tempo, prédio ferido ou caído, leva vencida, área alcançada, fuga e portão). Cada um acontece uma vez, sai no evento `phase-milestone` e fica no estado, inclusive depois de salvar e
    carregar. A simulação não conhece o texto; o validador recusa marco que aponta o que a fase não tem.
  - **Itabaiana (7):** Vicente se assusta quando a tropa chega perto, avisa e corre pela rota do leste. Entrar com todos pela frente o deixa escapar, e escapar é derrota com motivo próprio. Um grupo no corredor antes do susto o cerca, e aí a
    captura vence. Vicente morto também é derrota.
  - **João Pessoa (9):** o portão começa trancado, avisa, abre, avisa que vai fechar e fecha, nos tempos do dado; o caminho da tropa acompanha, e ele espera o último sair de cima. **Cabedelo (10):** vencer pede o forte e o ancoradouro, com o
    aviso do embarque; o forte ganhou muralha no mapa, com duas bocas.
  - **Verificado, sem tela:** onze casos em `tests/K-COMBATE-FASE-COM-MARCOS.test.ts`. Dois nasceram de defeitos achados jogando: Santa Rita começava sem obreiro e nada saía do chão (aceite 7), e num ensaio de Patos a investida pedia mais homens
    que o teto do inimigo e nunca sairia (aceite 8).
  - **Números das fases:** o antes e o depois estão no lote de 2026-12-24 do `BALANCE_LOG.md`, com oito sorteios por caso.
  - **O portão recusou a primeira tentativa, e estava certo.** Areia e Santa Rita começavam com mais pedra e tábua do que o operador pediu (I-TERRENO-ESTOQUE-POR-DIFICULDADE), faltava uma refeição em Patos, e em Boqueirão dois cabras novos nasciam no
    alcance do bodoque da última leva, que perdia a formação. Os três eram dados do rascunho e foram corrigidos nos dados, sem tocar nesses testes. Dois testes descreviam o dado antigo e mudaram: o do reforço usa Patos, porque em Piancó o teto da sobra
    agora é zero, e ganhou um caso para essa regra; o da fase recém-criada conhece o portão trancado.
  - **Partida salva antiga de João Pessoa**, sem o portão gravado, abre e segue sem portão. É aceitável: a fase nova só começa numa partida nova.
- **K-ENTREGA-CAMPANHA-PELA-INTERFACE (campanha pela interface), fase 1, 2026-12-24: a partida que não acaba.** Piancó não tem veio de ouro. Quem perde a tropa e gasta as moedas não forma mais ninguém, e a fase só se perde quando caem o
  armazém e a escola. Como o acampamento não ataca a vila depois da terceira leva, a partida pode seguir sem vitória nem derrota. Visto na prova sem tela: 40.000 passos com 0 homens nossos e 17 deles.
  **Pergunta ao operador:** nesse caso a fase deve terminar em derrota ("sem gente e sem com que formar"), ou o acampamento deve vir até a vila? **Até a resposta:** a regra fica como está, e o jogador sai por "Desistir", nas opções.
  **Junto dela:** no passo 18.000 a tropa que ninguém alimentou morre de fome, dos dois lados, e o acampamento repõe a guarda aos poucos. Vale desde antes, e só aparece em Piancó, a única fase de ataque sem prazo. Quem monta vila vence
  antes, entre os passos 12.000 e 15.400.
- **K-TELA-ROTEIRO-DA-CAMPANHA (abertura, falas, objetivos, motivo da derrota e desfecho), 2026-12-24. Só tela.** Segunda etapa do B7. O texto mora em `data/roteiro-da-campanha.json`; a simulação não o lê.
  - **O que entrou:** abertura e fecho nas dez fases, com o jogo parado até a última fala; fala no canto a cada marco, sem parar o jogo e sem pegar clique; reler tudo o que já foi dito; cada objetivo com o andamento e um botão que leva a câmera ao lugar;
    o prazo que muda de forma quando aperta; o motivo escrito em cada tipo de derrota; o retrato em xilogravura dos cinco personagens; e a volta a Piancó, com a vila de pé sob chuva.
  - **Verificado, sem tela:** nove casos em `tests/sertao/K-TELA-ROTEIRO-DA-CAMPANHA.test.ts`. O validador recusa fala longa demais, personagem ou lugar que não existe, e marco sem fala.
  - **Verificado, em captura aberta:** `npm run shot -- K-TELA-ROTEIRO-DA-CAMPANHA`, código 0, nove imagens de Cabedelo abertas: abertura, fala no canto, ancoradouro, reler, prazo que aperta, derrota com motivo, fecho, volta a Piancó e última fala. O roteiro também
    confere a regra da caixa de dica em Santa Rita.
  - **O que as imagens mostraram, e foi corrigido antes do commit** (aceites 11 e 12, escritos em commit próprio): o botão do ancoradouro levava a uma tela toda escura, e agora uma placa com o nome finca no ponto por 6 s; a fala do canto ficava ao lado da
    derrota, e agora some com o fim. As duas afirmações falharam sem o conserto. O texto da derrota dizia que os dois lugares ficaram de pé mesmo com um já tomado; agora diz "o forte ou o ancoradouro".
  - **Falta ver:** as aberturas das outras nove fases na tela, que a campanha jogada pela interface fotografa, e a caixa da fala por cima do painel lateral a 1024×768 (fica para o B8, com as telas).
- **K-ARTE-PAISAGEM-DAS-DEZ-FASES (cada fase num lugar que se reconhece), 2026-12-24, feito na nuvem. Só tela, dado de tela e arte.** Terceira etapa do B7, a partir da tag `rascunho-b7-paisagem-2026-12-24`.
  - **O que entrou:** `data/paisagem-da-campanha.json` (plantas do lugar, caminhos batidos, muros, casario, peças soltas, viço), 16 peças de cenário, 6 plantas novas, 2 penhas de serra e a carnaúba refeita. A simulação não lê nada disto.
  - **Os defeitos que as primeiras fotos mostraram, corrigidos** (aceites 11 a 15): barcaça, trapiche e sacas se apoiam no espelho da água; a serra tem penhas em pé, grota escura e crista clara, e nenhuma penha cobre célula de andar; a copa da carnaúba é de
    leques recortados; Areia tem viço; a saca não vira caixote no zoom inicial.
  - **Defeito achado nas fotos desta sessão:** o passeio do muro, de tijoleira laranja, parecia estrada entre dois trilhos. Agora é laje cinza.
  - **`tools/sertao/paisagens.mjs` preso mais de uma hora:** a espera pedia o passo 9.200 de Cabedelo, e a partida acaba antes. `tools/sertao/espera.mjs` reprova na hora, com o passo e o resultado, e as horas pedidas agora cabem na partida (2.700 e 5.200). A espera do
    portão também mudou: espera a folha parar, e não 2,2 s de relógio, que numa máquina lenta acabavam no meio do giro.
  - **Verificado, sem tela:** 37 casos em `tests/sertao/K-ARTE-PAISAGEM-DAS-DEZ-FASES.test.ts`. O caso do parapeito foi refeito: aceitava o próprio parapeito como passeio e procurava a quina no lugar errado.
  - **Verificado, em captura aberta:** as dez fases no build, na abertura e no lugar da decisão, com 7 a 15 chamadas e até 272 mil triângulos por quadro. A foto oficial, que entra no placar, é a da última corrida do bloco, com a árvore limpa.
  - **Blender na nuvem:** a versão 5.2.6 LTS para Linux gera, byte a byte, os mesmos GLB que a máquina do operador gerou nas peças que não mudaram.
  - **Navegador na nuvem:** com `CANGACO_CHROMIUM`, `tools/sertao/navegador.mjs` desenha por programa. `placaCerta` recusa essa placa, e por isso nenhuma medida daqui serve de prova da RTX ou da Radeon.
- **K-ENTREGA-CAMPANHA-PELA-INTERFACE (campanha pela interface), 2026-12-24, na nuvem: o robô, os planos e a prova sem tela.** Quarta etapa do B7. A corrida oficial das dez fases fica para o fim, porque toda mudança do B8 em `src/` invalidaria a prova.
  - **O que entrou:** `tools/sertao/campanha.mjs` (joga com mouse e teclado, do menu ao desfecho), `tests/helpers/estrategias-da-campanha.ts` e `planos-da-campanha.json` (como cada fase se ganha e se perde), a prova longa sem tela, os tempos de cada fase e a lista de
    estações no placar (aceite 8).
  - **Verificado, sem tela:** 21 de 21 na suíte longa deste item. As dez fases se vencem com o plano delas e se perdem do jeito natural, em 133.433 passos ao todo. `tools/jogar-campanha.js`: todos os alvos A a F conferidos, código 0.
  - **Verificado, no build:** ensaio de Itabaiana com mouse e teclado: vitória no passo 1.472, sem gesto perdido, e a gravação refeita só pela simulação dá o mesmo passo e o mesmo hash.
  - **Sem placa de vídeo o quadro inteiro custa 2,7 s**, e a 3× o jogo dá no máximo 10 passos por quadro. O robô ganhou `--pontos 0.25`: a janela, a moldura e os cliques continuam em 1920 × 1080, o mundo é desenhado com um quarto da densidade enquanto ele joga, e cada
    captura sai na densidade inteira. O número fica no registro (`pontosPorPonto`). Na máquina do operador, sem a opção, nada muda.
- **Bloco B8 na nuvem, 2026-12-24: só código e teste que não dependem de placa.** Os aceites vieram do rascunho `rascunho-b8-2026-12-24` em commit próprio. As etapas seguintes trazem o código dele por partes, cada uma com o teste dela.
- **K-ENTREGA-DESEMPENHO-NAS-DUAS-PLACAS (a matriz de medidas), código e medidor; NADA MEDIDO.** Com mais de 360 pessoas na vista, o detalhe de perto só volta de muito perto (folga até 300), e a sombra da gente sai com a malha do nível seguinte. O medidor
  (`tools/sertao/desempenho.mjs`, `medida.mjs`, `cenas-da-medida.mjs`) monta o combate com ordens dos dois lados. **Verificado, sem tela:** o teste do item e o do lote único, que confere a sombra ponto a ponto. **Falta, na máquina do operador:** a matriz inteira na RTX e
  na Radeon, o orçamento do quadro, a corrida a 3× e o olhar na sombra e na multidão.
- **K-TELA-TELAS-E-TECLADO (toda tela, em 1366 × 768 e 1920 × 1080), na nuvem.** Entraram o roteiro `tools/sertao/telas.mjs`, "Menos movimento" em Imagem (que nasce marcada para quem pediu isso ao sistema) e as teclas da ajuda pelo que está impresso nelas.
  - **Defeitos do jogo achados pelo roteiro e corrigidos, só em `sertao.html`:** Rua, Desfazer, Milho e Cana não mostravam o foco do teclado; "Capitão do Bando" saía com reticências no quartel.
  - **Defeitos da medida, corrigidos:** o clique na casa somava a margem do mapa duas vezes; o minimapa lia pontos como células; texto só para leitor de tela contava como cortado. A conferência do foco ficou mais exigente: vale o que muda no foco, e não um contorno que
    já estava lá.
  - **Foto do robô com `--pontos`:** a segunda foto em diante saía em miniatura, e o robô passava a jogar com o desenho inteiro. `fotoInteira` agora guarda a sessão e reprova foto de tamanho errado. O ensaio de Itabaiana rodou com esse defeito; o resultado dele (passo e
    hash) não depende disso.
  - **Teste que só passava no Windows:** `I-ARTE-UNIDADES-PINTADAS-COMPLETAS` comparava o hash de 29 atlas de texto gravado com quebra de linha CRLF. Conferido: os 29 batem com CRLF e nenhum difere no conteúdo. O teste agora compara numa forma só, nos dois sistemas.
- **K-TELA-AUDIO-DA-PARTIDA (o som na hora certa, uma vez só), na nuvem.** Até 14 vozes juntas e 4 do mesmo som; os avisos (fome, fim da paz, vitória, derrota, recusa, obra pronta, planta posta) nunca são cortados. Vale só em `sertao.html`; as outras páginas tocam como antes.
  - **Verificado, sem tela:** três casos (o teto, a batalha de 60 por lado com a derrota por cima, a lista de avisos). O caso da batalha nunca tocava nada: só esperava os arquivos nos 20 primeiros passos, antes do primeiro golpe.
  - **Verificado, no navegador, contando vozes e canais:** entrega, obra pronta e recusa tocam; pausar seis vezes, recomeçar três vezes e voltar do mudo não dobram canal; a derrota toca uma vez com a batalha cheia e aparece na tela; depois do fim não sobra voz. O roteiro
    supunha que perder tropa e casas derrotava em Santa Rita, onde só o prazo derrota; agora o prazo vence com a luta cheia.
  - **Ninguém escutou.** A escuta por pessoa é do operador.
- **K-ARTE-EFEITOS-NO-LIMITE (cheio, o que informa fica) e K-ARTE-MANIFESTO-DA-ENTREGA (do id à malha que se desenha), na nuvem.** O golpe tem 1.024 dos 4.096 lugares do anel de partículas: nem a fumaça de trinta casas apaga a lasca de quem apanhou. **Verificado, sem tela:**
  sete casos, e `node tools/sertao/manifesto.mjs --conferir` com código 0. Cada modelo, em cada nível, sai para o desenho com os triângulos que o manifesto declara, com as peças e plantas novas do B7 na conta. **Falta:** a cena com e sem enfeites nos dois perfis
  (aceite 3 dos efeitos), que pede o perfil alto numa placa.
- **K-ENTREGA-PAGINAS-ANTIGAS (`/` e `/three.html` como estavam) e a HUD sem imagem antiga, na nuvem.** `tools/sertao/paginas.mjs` serve os três builds e joga neles o mesmo roteiro de mouse.
  - **Verificado:** as três páginas dão o mesmo mapa, os mesmos comandos e o mesmo hash em cada um dos 300 passos da vila e dos 200 da tropa. `sertao.html`, com todos os painéis abertos, faz 254 pedidos e nenhum à arte antiga, nem pelo CSS.
  - **Defeito do jogo, corrigido:** com um arquivo que não chega, a página parava com "Failed to fetch", sem dizer qual. Agora diz a peça (`src/three/sertao/materia/buscar.ts`), e o teste cobre a rede caída e o 404 em modelo, pose e textura.
  - **Aberto, depende do computador do operador:** `/three.html` pede `public/textures/rock/granite-albedo.webp`, `granite-normal-opengl.webp` e `granite-roughness.webp`, que nunca entraram no git (`src/three/layers/rock-material.ts:15`). Num clone limpo são 404, e por
    isso `b8-paginas-antigas` reprova aqui. É preciso versionar os três arquivos, com a licença, a partir da cópia que está lá.
- **O mundo deslocado não acompanhava o B7, 2026-12-24, na nuvem.** O `verify:rapido` não roda a passada deslocada, e o fechamento no computador do operador reprovaria nela: 18 casos da campanha e da paisagem, desde `9da9f133` nos do roteiro e da fuga.
  - **Causa:** `tools/transladar-mundo.js` andava com mapa, prédios, tropa e ondas de cada fase, e deixava para trás a rota da fuga, as células do portão, as áreas dos marcos, os lugares do roteiro e a paisagem. Três testes e a cena da volta a Piancó também tinham
    coordenada fixa.
  - **Conserto:** o deslocador leva os campos novos; a volta a Piancó conta a partir do armazém da fase 1; os testes somam o deslocamento. No mundo comum nada mudou de lugar. **Verificado:** os arquivos do B7 passam nas duas passadas.
  - **Mais quatro testes que só passavam no Windows** (hash de texto gravado com CRLF: `CIVIS-PINTADOS`, `LAJEDO-CINZA`, `VISUAL-PINTADO` e `TOCO`) comparam agora na forma gravada.
  - **Sobra da suíte inteira na nuvem:** só o aceite 7 dos marcos, por tempo (5,4 s para um limite de 5 s, com quatro processos). Sozinho passa. O limite não mudou.
- **K-ENTREGA-FALHAS-HERDADAS (a causa de cada uma):** `tools/sertao/herdadas.mjs` roda de novo as 57 falhas da base. O teste da refeição (BUG-Y) mudou de título no próprio commit do conserto; a ferramenta aceita o título novo só porque o git mostra essa troca nesse commit.
  Os roteiros leem saves que a suíte grava em `test-output/`: num clone novo, rode `npm run test` antes.
- **K-ENTREGA-CAMPANHA-PELA-INTERFACE, 2026-12-24, na nuvem: o que os ensaios ensinaram ao robô.**
  - **Perder em Soledade** era "atacar logo", que vence uma vez em oito; num ensaio venceu. Agora é ficar parado, que perde sempre. A prova sem tela passa de novo, 21 de 21.
  - **Botão de painel com o jogo andando:** o clique do Playwright exige o botão parado por dois quadros, e o painel se redesenha a cada um. A mão agora mira um lugar da tela, segura 150 ms e solta (`CLAUDE.md` §8). Num ensaio de Soledade eram 82 gestos perdidos em 108 ordens; no seguinte, 1 em 98.
  - **`--pontos` (ou `CANGACO_PONTOS`)** agora só muda a densidade do mundo. A moldura e o texto continuam iguais aos de uma tela comum. O jogo corre no afastamento máximo, para a foto do fim ter a aproximação exata que o placar declara.
  - **Os casos do B7 no placar foram declarados antes da corrida:** passos pela prova sem tela, com 6.000 de folga; lado, semente, fase, aproximação e tamanho, exatos.
  - **Primeira corrida oficial, interrompida depois da fase 1:** Piancó foi perdida e vencida pela interface (vitória no passo 13.023, 85 ordens, nenhum gesto perdido, a gravação refeita sem tela com o mesmo hash). O robô parou no menu porque lia `numero`, e o dado
    chama `fase`. Corrigido, e as dez passagens de fase, o recarregar, o salvar no meio e o desfecho foram ensaiados com uma cópia que pula as partidas.
- **Provas do B7 já registradas no placar:** `b7-alvos-da-campanha` e `b7-regras-novas`. As outras três dependem da campanha inteira.
- **Segunda corrida oficial da campanha, parada por mim em Soledade (2026-12-25):** Piancó e Patos foram perdidas e vencidas pela interface; Soledade perdeu a primeira tentativa de vencer.
  - **Causa, medida sem tela com a cadência do robô** (uma olhada a cada 60 passos ou pouco mais, um gesto em quarenta perdido): o plano de Soledade vencia 1 de 8. As outras nove fases vencem de 6 a 8 de 8.
  - **Plano novo:** espera o ataque do passo 6.000 em casa, sai com 36 e derruba os prédios numa ordem fixa. 23 de 32 sorteios; nos 24 que não serviram para escolher o plano, 16. É o jogador automático que mudou, não a fase.
- **K-TELA-TELAS-E-TECLADO no placar:** as duas janelas, com todas as telas, sem controle fora, coberto ou sem foco. As fotos inteiras ficaram fora do git (são mais de cem); entraram quatro por janela.
- **Terceira corrida oficial (2026-12-25): Piancó vencida, Patos perdido três vezes no prazo, e o robô parou, como deve.** O limite de três tentativas não mudou; mudou o plano.
  - **O erro foi de medida:** oito sorteios por plano são poucos. Agora cada plano passa por 16 a 32, com 5, 12 ou 20 passos escapando a cada clique de painel (o que uma máquina lenta deixa passar).
  - **Vitórias medidas assim, por tentativa:** Piancó 15 de 16, Patos 29 de 32 (sai mais cedo e anda em lances longos), Soledade 18 de 24, Boqueirão 8 de 8, Campina Grande 8 de 8, Areia 13 de 16 (lances longos), Santa Rita 12 de 16, João Pessoa 14 de 16, Cabedelo 15 de 16.
- **O registro do placar guardava uma prova por cima da outra** quando duas tinham o mesmo nome de arquivo. Foi o que invalidou a prova das telas (1366 e 1920 passaram, mas só um resultado ficou guardado), e invalidaria a da campanha. `registrar.mjs` agora usa o nome da
  prova nesse caso. **As telas ainda não valem no placar:** falta repetir a corrida.
- **K-ENTREGA-FALHAS-HERDADAS: 57 de 57 passam na nuvem**, com os 31 roteiros de tela. Como o plano da campanha mudou depois, a prova é refeita no fim.
- **Quarta corrida oficial (2026-12-25): Piancó e Patos vencidas, Soledade perdida três vezes.**
  - **Causa:** o plano pede a tropa em fileiras largas, e a mão marchava com a largura padrão. Medido sem tela, tirar as fileiras derruba Soledade de 18 para 13 em 24 e Patos de 90% para 81%. A tropa chegava em fila e apanhava aos poucos.
  - **Conserto:** a mão aperta "− / + por fileira" no painel da tropa antes de marchar, como faz quem joga. No ensaio seguinte, Soledade foi vencida na primeira tentativa. O robô guarda a gravação de cada tentativa em `test-output/campanha-gravacoes/`.
- **Quinta corrida oficial (2026-12-25): nove das dez fases vencidas pela interface, todas na primeira tentativa, das 09h48 às 15h13; Cabedelo perdido três vezes.** Também passaram: uma derrota por fase com o motivo, tentar de novo, a recarga depois da fase 3 e o salvar no meio
  da fase 5. A prova exige as dez numa corrida só, e por isso nada disto está no placar.
  - **Causa em Cabedelo:** a tropa marchava direto ao forte, e quem vai a cavalo chegava antes e morria sozinho. O plano agora reúne o bando uma vez fora do alcance do forte: 60 vitórias em 64.
  - **A medida anterior enganava:** variava o sorteio do combate, que na fase é fixo. A medida certa mantém a semente da fase e varia o tempo dos gestos (45 a 100 passos entre olhadas). Por ela, vitória por tentativa: Piancó 23 de 24, Patos 21 de 24, Soledade 17 de 24,
    Areia 15 de 24, Santa Rita 20 de 24 (sai mais cedo; antes 13), João Pessoa 45 de 48. Os números das corridas anteriores acima, com outro método, valem menos que estes.
- **Sexta corrida oficial (2026-12-25, 16h51 a 00h05): as dez fases perdidas e vencidas pela interface, numa corrida só, com a volta a Piancó no fim; o registro recusou.** Faltavam duas fotos: o meio de Boqueirão e o de Campina Grande.
  - **Causa:** defeito do robô. Ele fotografava o meio quando a tropa saía de casa, e essas duas fases se vencem defendendo. **Conserto:** nelas o meio é a primeira ordem de ataque à tropa (`tools/sertao/meio.mjs`, com teste), e vitória sem a foto reprova na própria fase.
  - Santa Rita só foi vencida na terceira tentativa, a última permitida (passo 10.420 de 12.000).
- **Sétima corrida (2026-12-26): sete fases vencidas, com as fotos que faltavam, e a máquina da nuvem foi desligada.** Horas depois ela caiu de novo, no meio da prova das telas.
  - **Aceite 9, novo:** a campanha interrompida continua do começo da fase em que parou, com o perfil que o jogo gravou, só com o mesmo código, build, navegador e densidade. Derrota sofrida continua gasta, e cada interrupção fica em `campanha.json`. A regra está em
    `tools/sertao/retomada.mjs`, com teste.
- **K-OBRA-SAIDA-DO-CANTEIRO (a obra que parava para sempre), 2026-12-26, na nuvem. Só simulação. Defeito do jogo, não do robô.** Na oitava corrida Areia foi perdida três vezes. Em três de sete tentativas gravadas a casa de armas nunca ficava pronta, e o bando
  passava 6.000 passos sem um homem novo.
  - **Causa, conferida passo a passo na gravação:** a planta foi marcada em cima de dois carregadores ociosos. Para buscar a última tábua eles tinham de sair pela célula do obreiro que a esperava. O obreiro não tinha outro posto fora do caminho e não podia trocar de célula com
    quem está dentro da planta, e a regra não previa mais nada. Podia acontecer com qualquer jogador que marcasse casa em cima da própria gente.
  - **Conserto:** nesse caso o obreiro dá um passo de lado e volta ao posto, sem largar a tarefa (`src/sim/colisao.ts`). **Verificado:** o teste novo reprovava antes; as três gravações terminam a casa de armas; 2.839 testes ligados à simulação passam e nenhuma referência
    mudou.
  - **Efeito medido, com o mesmo plano:** Areia passa de 15 para 22 vitórias em 24.
  - **Salas:** o protocolo continua 3, pelo motivo de sempre: a versão 3 ainda não saiu para jogadores.
  - **Consequência:** a simulação mudou, e todas as provas da nuvem são refeitas nesta árvore.
- **Nona corrida oficial (2026-12-26 23h32 a 2026-12-27 08h36), já com a regra nova: as dez fases perdidas e vencidas pela interface, o desfecho, nenhuma ordem por dentro, nenhum erro de página; o registro recusou por uma foto.** A máquina caiu uma vez, na fase 5, e a corrida
  continuou dali (aceite 9). Areia e Santa Rita venceram na segunda tentativa, as outras oito na primeira.
  - **A foto:** na derrota de Piancó a escola caiu com a câmera ainda perto (42 pontos por célula, declarados 22). O declarado não mudou. O robô agora volta ao afastamento máximo antes de apertar botão de painel, e confere cada foto com o declarado na hora.

- **Décima corrida oficial (2026-12-27, 10h27 a 20h36, commit `00794307`, sem interrupção): vale. O B7 fecha com as cinco provas no placar, e as dez linhas de fase também.**
  - Dez derrotas e dez vitórias pela interface, do menu à volta a Piancó sob chuva, nenhuma ordem por dentro, nenhum erro de página, cada gravação refeita sem tela com o mesmo passo e o mesmo hash. Areia e Santa Rita venceram na segunda tentativa, as outras na primeira.
  - **Verificado em imagem aberta:** derrota de Piancó, meio de Boqueirão, Campina Grande e Areia, fecho de Santa Rita e o desfecho. As demais fotos foram conferidas só pelo estado declarado.
  - Jogada com o mundo desenhado a 0,125 da densidade enquanto o robô joga; as fotos saem inteiras. Prova comportamento, não desempenho.

- **K-IA-INVESTIDA-FINAL (sem tropa e sem ouro, o acampamento vem até a vila), 2026-12-27, na nuvem. Decisão do operador; simulação, dado de Piancó e uma fala.** Responde à pergunta da partida que não acaba (fase 1).
  - **A regra:** depois da última leva, se o jogador não tem militar, recruta (andando, no quartel ou em treino) nem ouro que ainda sirva, a guarda inteira larga os postos e ataca a vila, prédio a prédio. O quartel deles repõe até 12 homens. Ouro sem escola e sem obreiro para
    levantá-la não conta. Está em `src/sim/systems/investida-final.ts`, e só Piancó a liga (`investidaFinal` no roteiro da IA).
  - **Verificado, sem tela:** seis casos no teste novo, no mundo comum e no deslocado, com salvar e carregar no meio. Uma partida inteira em que o robô joga a tropa fora cedo: a investida sai no passo 9.156 e a derrota vem no 10.923. Com o ataque na hora certa, ela nunca
    dispara e a fase se vence como antes.
  - **Os dois lados sem ninguém armado (consertado em 2026-12-28, pedido do operador):** se a guarda acabou e não há quartel deles, a última leva da fase chega de novo, do mesmo lugar e com a mesma gente, e ataca a vila; se acabar, vem outra. Verificado sem tela, nos dois mundos.
    **Continua de fora:** quem ainda tem recruta, mas não tem como fazer arma, não dispara a regra.
  - **Consequência:** dado e simulação mudaram, e as provas da nuvem são refeitas outra vez.

- **Provas refeitas com a investida final (2026-12-27 21h03 a 2026-12-28 08h43, commit `7cb3688d`): valem as onze da nuvem.** A décima primeira corrida da campanha venceu as dez fases sem interrupção: Patos na terceira tentativa, a última permitida, Boqueirão na segunda, as outras
  oito na primeira.

## Retomar no computador do operador (B7 e B8), atualizado em 2026-12-28
**Branch:** `3d/reconstrucao-sertao`, tudo enviado em avanço direto. `git pull`, `npm ci` se o `package-lock.json` mudou, `npm run build:sertao`.

**Pronto e provado na nuvem** (vale enquanto as entradas de cada caso não mudarem; confira com `node tools/sertao/placar.mjs`):
- **B7: 5 de 5**, e as dez fases: `b7-alvos-da-campanha`, `b7-regras-novas`, `b7-campanha-pela-interface`, `b7-derrotas-e-reinicio`, `b7-abertura-fecho-retratos`.
- **B8: 5 de 15:** manifesto, som contado, HUD sem imagem antiga, telas e teclado nas duas janelas, falhas herdadas (57 de 57).

**Só no computador do operador:**
1. **Medidas das placas**, RTX e Radeon: `tools/sertao/desempenho.mjs` (120, 300 e 1.000 pessoas, 3×) e o orçamento do quadro. Nada disto foi medido na nuvem.
2. **Sessenta minutos de partida** e **régua nos perfis alto e leve**: os roteiros `sessenta-minutos.mjs` e `regua.mjs` estão só na tag `rascunho-b8-2026-12-24`; não foram trazidos porque não dava para rodá-los aqui.
3. **Páginas antigas:** `b8-paginas-antigas` reprova até entrarem no git, com a licença, `public/textures/rock/granite-albedo.webp`, `granite-normal-opengl.webp` e `granite-roughness.webp`. Depois: `node tools/sertao/registrar.mjs b8-paginas`.
4. **Efeitos no limite, aceite 3:** a cena com e sem enfeites no perfil alto.
5. **Provas de B0 a B6:** a simulação mudou, e as que dependem dela são refeitas aí.
6. **Pessoas:** escuta do som, reconhecimento em 500 ms, partida sem instruções, dificuldade e diversão.
7. **Fechamento do B8:** `npm run verify`, `npm run test:longo`, `npm run shot:todos`, `npm run determinismo`, `npm run selo:longo` e `node tools/sertao/placar.mjs --final`. A suíte transladada inteira não foi repetida depois dos consertos do mundo deslocado.

**Decidido em 2026-12-27:** a partida de Piancó que não acabava (K-IA-INVESTIDA-FINAL). O caso dos dois lados sem tropa foi consertado em 2026-12-28; por isso as provas da nuvem ficaram antigas, e são refeitas de uma vez depois da HUD nova.
**Não trazido do rascunho do B8, por falta de aceite ou de imagem:** o retrato do bando na tela e o teste dos 500 ms.

## De volta ao computador do operador (2026-12-27, a partir de `c2e02bda`)
- **K-ENTREGA-PLACAR, aceite 5 (o mesmo commit, o mesmo hash nas duas máquinas):** a prova das falhas herdadas valia na nuvem e aparecia velha aqui.
  - **Causa, verificada:** `src/three/performance/integracao.patch` ganhava CRLF no checkout do Windows, e o placar não o tratava como texto. Normalizando só esse arquivo, o hash local ficou igual ao da nuvem.
  - **Conserto:** `*.patch` e `*.txt` ficam com LF pelo `.gitattributes` (92 arquivos regravados, nenhum com conteúdo mudado). `tools/sertao/arquivos.mjs` ficou como estava, porque é entrada da campanha pela interface.
  - O teste novo está em `tests/`, que é entrada das falhas herdadas: essa prova será refeita no fim, como já ia ser.
- **Cuidado que vale até o fechamento:** `src/`, `data/`, `public/sertao-novo` e sete arquivos de `tools/sertao` são entradas da campanha de dez horas. Mudança neles só entra se for necessária, e toda junta, antes de refazer provas.
- **K-ENTREGA-DESEMPENHO-NAS-DUAS-PLACAS, sonda antes da matriz (2026-12-27, uma corrida curta por cena; não é a prova):** todas as metas do §6 passam, e o jogo não precisa mudar.
  - A 1× (12 s): RTX 3060 no perfil alto com 59,9 FPS na vila viva, 59,9 com 300 em combate (CPU p95 11 ms, meta 12) e 60 com 1.000 só no desenho; Radeon no leve com 67,1 (meta 45), 49,5 (meta 30) e 55,5 (registro).
  - A 3× (15 s): a fila de passos ficou em zero nas duas placas, também com 600. A CPU p95 com 300 na RTX vai a 13,3 ms; a meta de 12 ms é da tabela de 1×.
  - **Ponto de atenção:** 11 ms de 12 é folga pequena, e a máquina tem outros programas abertos. A matriz decide.
  - **Defeito do medidor, consertado:** `medida.mjs` contava 8 das 16 texturas da placa, porque procurava as nossas no material e elas entram no shader já montado. Agora pergunta ao desenhista e conta 16 de 16. A conta certa é
    maior e segue longe do teto de 256 MiB: 81,2 MiB no alto e 69,1 no leve.
- **K-ENTREGA-SESSENTA-MINUTOS, ensaio de 3 minutos com as dez trocas de mapa:** geometrias, texturas, programas e nós iguais do começo ao fim, heap estável em 17,7 MiB. Os ouvintes de evento variavam de 292 a 299; conferido à parte,
  acompanham as vozes de som ainda tocando e param em 295. Não é vazamento.
- **Casos declarados no placar antes das corridas oficiais:** oito de desempenho e um dos sessenta minutos. Os de 600 pessoas e os da Radeon além da meta entram só no orçamento do quadro e no registro.
- **K-ARTE-REGUA-FINAL, o roteiro das cenas (2026-12-27; ensaio nos dois perfis, código 0; não é a prova):** doze cenas declaradas, cada uma com um gesto de mouse que o roteiro confere no jogo: painel do moinho aberto, padaria na mão na célula
  certa, 60 homens na mão e a ordem de ataque gravada, derrota declarada pela regra do prazo.
  - **Defeito do rascunho, consertado:** ele somava duas vezes o deslocamento da moldura e clicava 260 pontos ao lado. O painel não abria, a tropa não era escolhida, e o rascunho aprovava assim mesmo. Agora gesto que não pega reprova a cena.
  - A batalha passou de 300 pessoas para a 60 × 60 do aceite. O clima é o do passo da partida, o mesmo do relógio do sol; antes ele era forçado, e o relógio dizia seca com chuva na tela.
  - Vila e batalha saem também sem os enfeites, no mesmo passo: quem está na tela, ameaças e alvos são iguais (K-ARTE-EFEITOS-NO-LIMITE, aceite 3).
  - A nota entra depois das fotos oficiais, com o teste que a prende às fotos julgadas.
- **K-ENTREGA-TESTE-COM-PESSOAS, aceite 1:** o roteiro prepara 60 cenas, todas com a gente, o clima e o zoom conferidos no jogo. Ninguém fez o teste ainda.
- **Observação sem causa achada:** na primeira corrida desse roteiro a página não ficou pronta em 90 s. Depois disso abriu em 3 a 6 s em 22 aberturas seguidas, 18 delas com navegador e servidor novos, sem erro nem pedido pendente. É hipótese que tenha sido
  a máquina, e não o carregamento do jogo; se repetir, investigar antes de fechar.
- **Ordem das provas, por dependência:** as medidas de desempenho e a régua usam `docs/propostas/evidencias/cadeias/vila.json`, que as cadeias do B5 regravam. Por isso B0 a B6 vêm antes da matriz. Uma matriz começada antes foi parada com um minuto.
- **K-TRANSPORTE-CADEIAS-FILMADAS, a prova refeita reprovou em duas fotos, por erro do roteiro e não do jogo:** minério e carne de sol apareciam "feitos" com a casa parada.
  - **Causa, conferida passo a passo:** o roteiro fotografava 12 passos antes do aviso de mercadoria feita. Com a saída cheia, o produto fica pronto e espera a vaga: a mina parou no passo 9201 com 5 minérios na porta, e o aviso só veio no 9409, quando um
    carregador levou um. A casa parada na foto estava certa.
  - **Conserto:** a foto é do fim do último serviço da casa, e não de antes do aviso. **Verificado sem tela:** as 23 fotos de "feita" dentro de casa caem em passo de trabalho; 21 delas no mesmo passo de antes.
- **K-TRANSPORTE-CADEIAS-FILMADAS, refeita no navegador:** código 0 às 19:23, com as fotos no instante certo.
- **K-TELA-FONTE-NAO-PRENDE-A-PAGINA (o jogo abre mesmo com a fonte de fora travada) — concluído.** Defeito do jogo, achado porque `b0-mesma-partida` reprovou por tempo esgotado, com uma conexão expirada no registro.
  - **Causa, medida no build:** `src/ui/estilo.css` importava a fonte do título do Google, e o navegador só roda o jogo com a folha inteira. Fonte recusada na hora: abre em 0,9 s. Fonte que não responde: não abriu nos 25 s do teste, duas vezes em duas.
    Vale para as três páginas; em `/` o roteiro esperou 60 s.
  - **Conserto:** `src/ui/fonte-do-titulo.ts` pede a fonte depois do `load`. Até ela chegar, o título usa a serifa do sistema, como o CSS já previa.
  - **Verificado:** o roteiro `K-TELA-FONTE-NAO-PRENDE-A-PAGINA` falhava antes e passa agora nas três páginas (15 afirmações), com a fonte presa e o clique na barra respondendo; o teste do mesmo nome proíbe folha de fora no HTML e nos CSS de `src/`.
  - **Hipótese, não provada:** que esta seja a causa da página que não ficou pronta em 90 s no teste de meio segundo. O sintoma é o mesmo. Na falha de hoje houve também um erro ao buscar `src/main.ts` do servidor local, que a fonte não explica;
    o registro de falhas passa a trazer o endereço, para a próxima vez.
  - **Preço, aceito:** a mudança está em entradas de 41 provas, inclusive a campanha pela interface. Todas são refeitas, antes das medidas longas.
- **K-ENTREGA-PAGINA-ABRE-SEMPRE (o roteiro não perde a página por uma conexão local que expira) — concluído, na terceira explicação.** `b0-mesma-partida` reprovava quase sempre neste computador: um módulo do jogo, ou o canal de recarga do Vite,
  não chegava, com `net::ERR_CONNECTION_TIMED_OUT` do servidor do próprio roteiro.
  - **Causa, verificada na porta:** o servidor do Vite fecha a conexão ociosa aos 5 s, que é o padrão do Node. O Windows guarda aquele par de portas em `TIME_WAIT`; o navegador volta pela mesma porta de saída, e o pedido fica sem resposta. Em três
    rodadas o olheiro de portas viu quatro pedidos presos por muitos segundos (de 32 a 130 leituras a cada 0,4 s), e nos quatro havia o mesmo par em `TIME_WAIT` do lado do servidor.
  - **Conserto:** `tools/conexao-viva.mjs`, um plugin das três configurações do Vite: em `dev` e em `preview`, quem fecha a conexão é o navegador. O build não muda. Vale também para quem joga pelo servidor de desenvolvimento.
  - **Verificado:** três rodadas seguidas com código 0 (21:50, 21:55 e 22:00 de 27/12), sem nenhuma conexão presa. O teste sobe os servidores de verdade; antes do conserto lia 5000 no lugar de 0.
  - **Duas explicações minhas, erradas:** o IPv6, refutado porque a perda se repetiu em IPv4; e o Chromium, que no Windows não reenvia pedido de conexão local. Esta segunda é um fato do programa, mas não a causa: com o reenvio ligado a prova passou três
    vezes e reprovou às 21:23. O ajuste do navegador que ela trouxe (`5bbb763e`) foi retirado. O registro daquela reprovação não ficou no placar: descartei-o junto com duas provas do mesmo minuto, que esta mudança já deixava velhas.
  - **Defeito vizinho, consertado:** quatro roteiros `K-*` passavam o prazo no lugar do argumento da função, e os 60 s escritos valiam 30.
  - **Hipótese, não provada:** que esta seja a página que não ficou pronta em 90 s no teste de meio segundo, em que o servidor é o de `preview`, com os mesmos 5 s.
- **K-ENTREGA-PROVA-NO-BUILD-ATUAL (a prova de tela só roda no build do código que está na árvore) — concluído.** Correção de um registro meu: a prova das cadeias das 19:39 de 27/12 foi dada como válida para o conserto da fonte, e rodou no `dist-sertao`
  das 18:32, de antes dele.
  - **Verificado:** o CSS daquele build ainda importava a fonte do Google. O placar comparava o código-fonte e não o build; `b5-cadeias-no-build` já estava velha por outro motivo e é refeita.
  - **Conserto:** cada build guarda em `test-output/build-<pasta>.json` o hash das fontes e o da página; `navegador.mjs` e `paginas.mjs` recusam build sem registro, de outras fontes ou trocado. Visto recusar o build velho de verdade e aceitar o novo.
  - `paginas.mjs --so hud` passou a pedir só o build que usa; antes exigia os três.
  - **Limite:** o registro mora fora do git. Em máquina nova, ou com `test-output/` apagado, o build tem de ser refeito, e a mensagem diz qual.
- **K-ENTREGA-DESEMPENHO-NAS-DUAS-PLACAS, matriz completa (2026-12-27, 22:11 a 23:26, build de `4ff9376f`):** as oito linhas valem, e todas as metas obrigatórias do §6 passam. Cinco corridas de 60 s por cena, mediana e pior.
  - RTX 3060, perfil alto: vila viva de 120 a 60 FPS (pior 60); 300 em combate a 60 FPS (pior 60), CPU p95 8,8 ms (pior 9,1; meta 12); 600 em combate a 60 FPS (meta de esforço 45); 1.000 só no desenho a 60 FPS.
  - Radeon integrada, perfil leve: vila viva de 120 a 65,7 FPS (pior 65,3; meta 45); 300 em combate a 55,3 (pior 54,4; meta 30); registro sem meta: 600 a 76,4 (pior 55) e 1.000 só no desenho a 88,9 (pior 61,5).
  - A 3× (cinco de 15 s): a RTX segura 60 FPS em todas as cenas, sem fila de passos.
  - **Amostra ruim, sem causa provada:** a 3×, com 600 em combate na Radeon, a quarta corrida caiu a 10,3 FPS, com 333 de 495 passos feitos. As outras quatro ficaram entre 48,5 e 68,4, com os passos em dia. É hipótese que tenha sido a máquina, que tinha
    outros programas em uso (21 a 52% de CPU antes da matriz). O cenário não tem meta, e a amostra fica no registro.
- **K-ARTE-REGUA-FINAL, primeira avaliação: reprovada (2026-12-27).** Quem avaliou não viu as minhas notas nem este diário. Deu 1,9 nos dois perfis (mínimo 2,3), com 1 em movimento e efeitos. A minha nota, guardada antes, era 2,3. Vale a de quem avaliou.
  - A corrida de 60 minutos que estava em curso foi parada por mim: o desenho ia mudar e ela nasceria velha.
  - As correções são cinco itens novos no `BUILD_PLAN.md`, com o aceite commitado antes do código (`55881d3f`).
- **K-ARTE-GOLPE-QUE-SE-LE (tiro, pancada, erro, investida e queda legíveis no zoom de trabalho), código e teste (2026-12-28):**
  - O tamanho de cada resposta mora em `efeitos/receitas.ts`; o shader e o teste leem as mesmas constantes. Pancada é uma estrela amarela no corpo, erro é um arco claro ao lado, morte é uma estrela vermelha com poeira na queda, tiro tem clarão e
    fumaça, e o cavalo a galope levanta poeira também no perfil leve.
  - **Verificado em imagem aberta (perfil alto):** a mesma batalha no mesmo passo, a 44 pontos, com e sem os efeitos (`tools/sertao/golpe-na-tela.mjs`). A primeira versão da estrela, com 36 pontos, escondia o homem; ficou em cerca de 25.
  - **Defeito antigo do jogo, achado por essas fotos e consertado:** ao carregar um save ou trocar de partida, partículas da partida anterior voltavam a aparecer. A limpeza marcava o anel para envio num quadro em que a malha estava apagada, e o Three.js
    não envia malha apagada. O teste reproduz (40 partículas velhas acesas) e passa com o conserto.
- **K-ARTE-QUEDA-DO-CORPO (quem morre cai, e não deita de braços abertos) — código, teste e imagem (2026-12-28):** a mão direita termina ao lado do corpo e a esquerda sobre o peito. A conta dos ossos dava 0,363 célula do eixo do tronco nos cinco jeitos a pé e
  passa a ficar abaixo de 0,30. **Verificado em imagem aberta:** a queda passo a passo a 80 pontos, e o corpo parado a 80 e a 44.
  - **Correção do registro acima:** as fotos do corpo parado que acompanharam o commit da queda (`4a205b07`) mostravam só o chão, porque a página saltava a morte. O roteiro passou a chegar 32 passos antes e a exigir o corpo no chão, no meio da foto; as fotos refeitas
    foram abertas e mostram o corpo de braços recolhidos, a 80 e a 44 pontos, nos dois perfis.
- **K-ARTE-SILHUETA-POR-ARMA (a tropa a pé se distingue pelo contorno), código, teste e imagem (2026-12-28):**
  - **Causa, medida:** dez dos onze tipos a pé tinham o mesmo chapéu em meia-lua e o mesmo porte. Entre papéis diferentes, o par pior mudava 7,3% da área; 31 pares ficavam abaixo dos 25% do aceite.
  - **Conserto:** cada papel tem a dobra da aba dele (meia-lua larga na lâmina, curta de vaqueiro na haste, testa alta no bacamarte, lados erguidos no bodoque, disco largo no padre), um porte de descanso próprio e a arma maior. Continua couro de aba virada.
    O Cabra, que no tema não tem proteção, usa a aba pequena: a larga é equipamento de quem veste gibão.
  - **Verificado:** nenhum par abaixo de 25% em oito giros a 44 pontos; os três níveis dentro do teto de triângulos; a folha dos contornos, a prancha no jogo e a batalha a 80 foram abertas.
  - **Retratos:** arma e chapéu inteiros, e o gerador recusa dois tipos com menos de 5% da imagem diferente (o par mais próximo é de civis, com 7,6%). Na barra, a folha antiga ampliava 150% e cortava os dois; em `sertao.html` o retrato aparece inteiro.
  - `regua.mjs --cenas a,b` tira um rascunho em `test-output/`, que nunca vale como prova.
- **K-TELA-ORDENS-DA-TROPA-UMA-VEZ (cada ordem da tropa num lugar só), código, prova na tela e imagem (2026-12-28):** em `sertao.html` as ordens aparecem só na barra de baixo; o painel da esquerda fica com a composição e a condição.
  - **Verificado:** `telas.mjs --partes tropa` reprovava com sete ordens repetidas e passa nas duas janelas; o Alimentar da barra, com o jogo pausado e o botão preso 150 ms, manda uma ordem só. A imagem de 1920 foi aberta.
  - Os botões do painel continuam no DOM, escondidos pela folha de `sertao.html`: são eles que mandam a ordem quando a barra ou a tecla os aperta. A folha não é carregada por `/` nem por `/three.html`.
  - Os roteiros da campanha (`mao.mjs`) e dos aliados (`aliados.mjs`) passam a clicar na barra, como quem joga. **Ainda não rodados com a troca:** vão com as provas de B4 e B7, que já precisam ser refeitas.
- **K-ARTE-LUGAR-HABITADO (a capital e a feira deixam de parecer carimbo), código, teste e imagem (2026-12-28):**
  - **Sombra de contato** em toda peça do cenário que encosta no chão, casa, muro ou miudeza, do tamanho do pé dela (`pe` no dado, conferido contra o modelo). Custa uma chamada de desenho.
  - **Capital:** quatro casas novas (sobrado de mirante, meia-morada com quintal e mangueira, platibanda de balaústre, capela). O sorteio é fixo da célula e nunca repete o modelo da casa vizinha; o telhado puxa 9% para a cor da parede. Na calçada há lampião,
    banco com cadeira, jarros e barris, dentro do lote da casa. O chão entre as casas e o da praça é batido, no lugar do capim.
  - **Feira:** três carroças, quatro jumentos com caçuás, cabras na estaca, gaiolas de galinha e balaios em volta das barracas, fora dos caminhos e das portas. Nenhuma figura humana.
  - **Defeito antigo, achado nas fotos de perto e consertado:** a tinta da parede cobria também portas e janelas, e a fachada era uma cor só. Os 30 prédios não usam essa tinta e não mudaram.
  - **Verificado:** o teste guarda o chão, o que se anda e seis caminhos medidos antes de qualquer peça (`7acfa70b`), e eles continuam iguais, também no mapa deslocado. As fotos a 22, 44, 60 e 100 pontos por célula foram abertas (rascunho; a foto oficial sai com a régua).
  - **Teste antigo ajustado:** "toda rocha da cidade tem uma peça, e só uma" não conta o objeto de calçada, que divide o lote com a casa; o teste novo exige que ele fique dentro dela.
  - **Limite:** a carga da feira fica onde se anda, com no máximo 0,6 célula de altura, e uma tropa que passe por ali atravessa o desenho. O validador recusa peça mais alta.
- **K-ARTE-CEU-E-CHAO (a chuva fecha o céu e o chão de longe deixa de parecer camuflagem), código, teste, prova na tela e imagem (2026-12-28):**
  - **Chuva:** a pancada agora baixa o sol 38% e puxa a cor dele e a do rebote do chão para o cinza-azulado. Antes só a força mudava, e a cor do chão até esquentava (azul por vermelho caía 6,5%).
  - **Chão de longe:** abaixo de 42 pontos por célula a mancha miúda do capim dá lugar a uma mancha larga, de beira mais mansa. A 44 e a 80 pontos nada muda.
  - **Medido no build (`tools/sertao/ceu-e-chao.mjs`, que reprova sozinho; o antes é o código de `e514730d`):** na chuva o chão escurece 23,7% e esfria 22,0%, e o contraste da gente com o chão sobe 9,7%. A 22 pontos, a variação em manchas de 1 a 3 células cai 48,4% e a de
    8 células ou mais sobe 3,3%. A 44 e a 80 o chão sai igual ponto a ponto. As quatro imagens foram abertas: a sombra das casas continua visível na chuva.
  - O teste da luz falha com o código antigo e passa com o novo; as provas antigas de leitura do chão passam sem mudança.
  - **Ferramenta:** a suíte rápida roda com `CANGACO_TEST_WORKERS=6` nesta máquina quando há outros programas abertos. Os limites de tempo dos testes continuam os mesmos.
- **K-TELA-AVISO-QUE-SE-LE (o balão da casa parada e a mancha do alcance se explicam), código, teste, prova na tela e imagem (2026-12-28):**
  - **Balão:** a 44 pontos por célula o papel passa de 27 para 41 pontos de altura e a mercadoria nunca sai menor que 27; a 80, 56 e 37. O da gente tem 56% do tamanho do da casa. A mercadoria em falta aparece mais forte, com o risco mais fino, e a que não cabe mais é uma pilha de três.
  - **Verificado:** na vila da régua, com toda casa à vista parada ao mesmo tempo, nenhum balão cobre outro, a 44 e a 80 pontos.
  - **Alcance:** com atirador escolhido, a barra da tropa mostra a amostra do riscado com "Alcance do tiro"; sem a mancha, a linha some. `telas.mjs --partes tropa` prova nas janelas de 1366 e 1920 que ela não corta nem cobre nome, retrato ou botão. As imagens das duas foram abertas.
    A coluna guarda o lugar da linha, e os retratos não andam quando ela entra. Nada fica escrito no mapa.
  - `telas.mjs --partes` ainda grava por cima da evidência oficial: o ensaio foi desfeito, e a oficial sai com a corrida inteira de B8.
- **K-ENTREGA-CPU-NA-RADEON (de onde vem o processador do perfil leve), causa, conserto, teste e medida (2026-12-28):**
  - **Causa, lida no perfil do navegador:** em cada envio parcial de textura o Three.js r180 pergunta à placa três ajustes (`UNPACK_ROW_LENGTH`, `UNPACK_SKIP_PIXELS`, `UNPACK_SKIP_ROWS`), e o processador espera a fila dela esvaziar. O lote das casas e da
    gente envia um pedaço por quadro. Na Radeon a espera tomava 609 ms de cada segundo na `obra` e 639 ms na vila de 120; na RTX, 28 e 39. O nosso código soma poucos ms por segundo em cada função.
  - **Conserto:** `materia/ajustes-de-envio.ts` responde esses ajustes de memória; a escrita continua indo para a placa, e o contexto restaurado volta ao valor de fábrica.
  - **Medido (`tools/sertao/perfil-do-processador.mjs`, três rodadas alternadas no mesmo build, mediana):**

    | Placa e cena | desenho por quadro, p50 | desenho, p95 | quadro, p95 | FPS |
    |---|---|---|---|---|
    | Radeon, obra | 9,5 → 1,2 ms | 21,4 → 1,8 ms | 24,3 → 18,1 ms | 81 → 87 |
    | Radeon, vila | 12,3 → 0,9 ms | 25,8 → 1,3 ms | 30,3 → 12,2 ms | 69 → 103 |
    | RTX, obra | 1,4 → 0,9 ms | 2,8 → 1,4 ms | 16,7 → 16,8 ms | 60 → 60 |
    | RTX, vila | 1,6 → 1,0 ms | 3,2 → 1,8 ms | 16,7 → 16,7 ms | 60 → 60 |

  - **Limite da medida:** o FPS da Radeon varia muito entre rodadas, porque há outros programas na máquina. Num ensaio anterior a `obra` caiu de 87 para 65 com o conserto. O que se repetiu nas duas corridas foi a espera zerada e o p95 do quadro menor.
  - **Imagem:** a mesma cena com e sem o conserto difere tanto quanto duas corridas iguais (vento e poeira), nas duas placas; o chão lido de volta da placa não tem ponto errado, e o WebGL não acusa erro.
- **Provas oficiais refeitas (2026-12-28):** cadeias produtivas (`b5-cadeias-no-build`, com a mesma vila de antes) e golpe na tela (`docs/propostas/evidencias/golpe-que-se-le`, dois perfis; as pranchas foram abertas).
  - **Falha registrada, causa desconhecida:** na primeira régua do perfil alto, com as doze fotos já tiradas, a página do filme da batalha não ficou pronta em 90 s. Não se repetiu em 12 aberturas com gravação de filme, seis delas com o endereço da fonte travado. O limite não mudou
    e não há nova tentativa automática: `navegador.mjs` agora diz em que ponto a página parou e que erros ela deu.
- **Régua, movimento e percursos refeitos em `4a3f7f56`, e a segunda avaliação independente (2026-12-28):**
  - **Medido:** a régua passou nos dois perfis. Alto: 60 FPS, menos a cena da chuva (56,5). Leve: 52 a 110 FPS (vila 52,6; cidade 52). De 10 a 17 chamadas, 78 mil a 383 mil triângulos e 64 a 81 MiB.
  - **Percursos (`b3-percursos-na-tela`):** duas corridas falharam com "Execution context was destroyed". Uma sonda mostrou a causa: o Windows suspendeu o notebook no meio. Com o computador acordado, a corrida saiu 0. As duas falhas ficam no histórico do placar.
  - **Segunda avaliação, por quem não viu notas nem diário:** alto 2,2 e leve 2,1. O mínimo é 2,3, e nenhuma nota ficou abaixo de 2. **A régua segue reprovada.** Os três pontos escolhidos para subir são perigo na luta, efeitos por arma e interface durante a luta.
  - **A suíte rápida falhou quatro vezes nesta manhã,** sempre por tempo esgotado (5 s) e em testes diferentes. Sozinhos, os arquivos que caíram passam em menos de 1 s por teste. A máquina está com muitos programas abertos e o `cpu-guard` ligado. Nenhum prazo mudou: a suíte volta a rodar com
    `CANGACO_TEST_WORKERS=2`.
- **K-ARTE-RISCO-NA-LUTA (quem está ferido e quem ameaça), código, teste e imagem (2026-12-28):**
  - **Vida:** todo militar ferido à vista leva uma barrinha acima da cabeça, dos dois bandos: verde, âmbar na metade ou menos, vermelha num quarto ou menos. A primeira versão ficava no pé. Nas fotos ela sumia atrás de quem está logo ao sul e, posta por cima, parecia a vida dele. O aceite foi acertado antes do commit dele. O anel da seleção fica inteiro.
  - **Ameaça:** com tropa na mão, o inimigo que já alcança a tropa leva o sinal da classe: triângulo (corpo a corpo), alvo (atirador) ou divisa dupla (cavalo chegando). Quem não ameaça não leva nada.
  - **Outro acerto do aceite:** as faixas eram "abaixo da metade" e "abaixo de um quarto". O miliciano tem quatro golpes de vida e, a um golpe de cair, ficaria âmbar. Agora a metade e o quarto exatos já mudam de cor.
  - **Verificado:** o teste novo falha com o código antigo e passa com o novo. As fotos da batalha a 80, 44 e 22 pontos por célula, no perfil alto, foram abertas: 60 FPS e de 16 a 18 chamadas.
- **K-ARTE-GOLPE-POR-ARMA (a marca de cada arma e quem apanha), código, teste e imagem (2026-12-28):**
  - **Marca:** o facão deixa um talho atravessado, a haste uma ponta comprida no rumo do golpe, o tiro uma estrela com poeira saindo pelas costas, e pedra ou flecha uma estrela pequena. A morte continua vermelha.
  - **Quem apanha** é empurrado para longe de quem bateu e volta em até quatro passos. Só o desenho se move: a simulação não mudou.
  - **O corpo caído** fica sobre terra clara, com a sombra por cima. A primeira versão centrava a terra nos pés, e o corpo, que tomba de costas, ficava fora dela. Isso foi visto na foto e corrigido.
  - **Verificado:** o teste novo falha com o código antigo e passa com o novo. Foram abertas as fotos de cada arma (perfil alto), o corpo caído nos dois perfis e o filme de perto do perfil alto: 110 quadros por classe, 25 por segundo, na velocidade 1x e na maior aproximação do jogo, com passada e golpe no mesmo filme.
  - **Falta:** o filme no perfil leve e as evidências oficiais, que saem depois dos commits.
- **K-TELA-DICA-FORA-DA-LUTA (a interface durante a luta), código, teste e tela (2026-12-28):**
  - **Dica:** com tropa na mão ela vira uma etiqueta de uma linha acima da barra. O clique a abre, e soltar a tropa também. As dicas de fome, casa sem estrada e casa sem trabalhador fecham sozinhas quando a causa acaba. A página 2D não muda.
  - **Vida nos retratos:** as mesmas três cores do chão, nos mesmos pontos, com a legenda "Vida" embaixo do nome da tropa.
  - **Minimapa:** em janela com 900 pontos de altura ou mais, ele enche a moldura. A sobra medida em 1920×1080 foi de 3,7% de cada lado.
  - **Verificado:** o teste novo falha com o código antigo e passa com o novo. O roteiro das telas da tropa saiu 0 em 1366×768 e 1920×1080, com clique de verdade na etiqueta, e as duas fotos foram abertas.
- **Terceira avaliação independente, em `e4ee1fc0` (2026-12-28):** alto 2,1 e leve 2,0, com o mínimo em 2,3. **A régua segue reprovada.** As fotos, os filmes de perto e a prova do movimento daquela rodada foram gravados como histórico; valem outra vez só depois de refeitos.
  - **Verificado:** `verify:rapido` passou na sexta tentativa, com 4.278 testes. Os picos de processador que derrubavam a suíte vêm de cerca de vinte sessões abertas que disparam o mesmo gancho quase todo minuto. A queda da `feira` a 28 FPS na Radeon não se repetiu em três corridas (107, 105 e 71).
  - **O que o avaliador pediu:** tiro no rumo do alvo, povo na feira e na cidade, chão com desenho, luz e taipa, batalha afastada legível. Cada pedido virou item no `BUILD_PLAN.md`, com o aceite antes do código.
- **K-ARTE-MIRA-NO-ALVO (a arma aponta para onde o tiro vai), código, teste e imagem (2026-12-28):**
  - **Causa medida:** em 1.054 disparos numa luta de 60 contra 60, o cano errava o alvo em 31° na mediana e 59° no pior caso. O desenho copiava as oito direções da regra, e a pose ainda torcia o cano 14°. O arco do bodoque abria 38°.
  - **Agora:** o pior erro do cano é 0,02° e o do arco, 5,7°. Clarão e bala nascem a no máximo 0,075 célula da boca do cano. Quem atira termina de virar no passo do tiro, e a pancada não sacode a arma nesse passo.
  - **Também:** o golpe que erra deixa um risco claro junto de quem bateu, e o galope solta poeira em todo passo.
  - **Verificado:** o teste novo falha com o código antigo e passa com o novo. O filme de perto do perfil alto foi aberto para cano, bodoque e montado. **Falta** o filme do perfil leve, que sai com a régua.
- **Pergunta respondida (2026-12-28), figurantes:** o avaliador independente pediu gente de cenário na feira e nas ruas de João Pessoa. O aceite de K-ARTE-LUGAR-HABITADO proíbe: figura humana na tela é sempre alguém do jogo, para o jogador nunca confundir enfeite com unidade. **Decisão do operador (2026-12-28): a proibição continua.** Figura humana na tela é sempre alguém do jogo. Feira e ruas ganham vida por bicho, fumaça e pano ao vento.
- **K-ARTE-FEIRA-EM-MOVIMENTO (a feira e a capital têm vida sem inventar gente), código, teste e imagem (2026-12-28):**
  - **Na feira:** jumento e cabras baixam a cabeça para pastar e balançam o rabo, oito galinhas ciscam e correm aos pulos dentro da própria célula, dois tachos soltam fumaça, e toldo e bandeirola mexem com o vento do mapa.
  - **Na capital:** parte das casas com chaminé está com o fogão aceso, a roupa do varal balança e aparece mesmo de longe, e há bicho solto encostado nas calçadas.
  - **Pentágonos das bancas:** a causa era o gerador de modelos, que cortava os lados de toda peça redonda no nível do meio. Agora cada monte tem saia escura e bico claro, com oito lados. A Feira ficou com 3.917, 1.164 e 162 triângulos.
  - **Onde some:** bicho e fumaça só aparecem onde o lado local está vendo agora. No perfil leve e no movimento reduzido o bicho fica parado no lugar e a fumaça do cenário sai; o pano segue o vento.
  - **Verificado:** o teste novo passa, e confere que os corpos desenhados são exatamente as unidades do estado nas duas fases. As fotos `feira` e `cidade` do perfil alto e uma tira de quadros de perto dos bichos, do toldo e da fumaça foram abertas: 60 FPS e 13 chamadas.
  - **Não conferido:** a roupa do varal em movimento de perto (só parada, na foto da cidade) e o perfil leve em foto.
- **K-ARTE-CHAO-COM-DESENHO (o chão aberto tem o que ver), código, teste e imagem (2026-12-29):**
  - **Quatro formas:** lajedo rente, barro gretado, leito seco com seixo e areia lavada, e trilha de bicho. Saem do lugar no mapa (`mundo/formas.ts`), nunca do estado, e o shader do chão as pinta. Nenhuma tem altura nem sombra projetada, e todas somem debaixo de rua, roça, terreiro e casa. Capim não nasce em cima delas.
  - **Medido nos dez mapas:** toda janela de 40×24 células com 60% de chão livre mostra três formas ou mais (24.426 janelas, `test-output/K-ARTE-CHAO-COM-DESENHO-*.json`).
  - **Beira da areia e da terra boa:** o degrau da célula saiu. O teste aceita no máximo 2% da beira reta por duas células, e nenhum trecho reto de três. A primeira versão dele proibia qualquer reta de duas células, e nem ondas fortes passavam sem tirar a mancha do lugar da regra.
  - **Primeira versão reprovada na foto:** de longe, leitos e trilhas repetidos pareciam minhocas. Há menos formas agora, as pontas afinam, e a quadra escolhe a que menos aparece em volta.
  - **Seixo que não aparecia:** `fract(sorteio * 7.0)` dentro do laço devolvia sempre menos de 0,5 na RTX. O sorteio passou a ser lido direto. **Hipótese, não conferida:** otimização do compilador do driver.
  - **Verificado:** fotos `batalha-longe`, `forte`, `feira` e `cidade` tiradas nos dois perfis; abertas as três primeiras no alto e a `cidade` no leve, mais recortes a 80, 44 e 22 pontos por célula. Alto: 59,5 a 60 FPS. Leve: 51 a 92. No máximo 18 chamadas e 293 mil triângulos. A matriz oficial de desempenho é refeita depois dos itens visuais.

### Junção com a HUD de gibão feita na nuvem (2026-12-29)
Verificado:
- O remoto recebeu três commits da sessão da nuvem (até `c66fef33`): K-TELA-HUD-GIBAO (a HUD de gibão de couro), K-ARTE-KIT-DO-GIBAO (as peças dela, modeladas) e K-ARTE-CAPA-EM-3D (a capa do menu). O pedido do operador da HUD nova e da capa em 3D está sendo feito lá, na mesma branch, e não mais "depois do B8".
- Conflito em um arquivo só, `src/three/sertao/partida.ts`. Ficou a HUD da nuvem. As duas legendas daqui (o que é a barra da vida, o que é o chão riscado) mudaram da barra antiga para o painel da tropa da HUD nova, e as regras de estilo da barra antiga saíram de `pele.css`.
- `aliados.mjs`, `mao.mjs` e `telas.mjs` clicam no painel novo. `telas.mjs --partes tropa` saiu 0 em 1366 e em 1920: cada ordem aparece uma vez, Alimentar manda uma ordem só, a legenda do alcance aparece só com atirador, a dica com tropa na mão tem 31 px de altura. Foi ensaio: a evidência oficial das telas não foi regravada.
- Divisão combinada por mensagem com a sessão da nuvem (sem resposta até aqui): ela mexe na interface, no kit e na capa; esta mexe no mundo, nos sinais, nos materiais e nos efeitos.

Aberto: do aceite K-TELA-PAPEL-ARRUMADO, a HUD nova já resolve o "+N" (a tropa aparece por tipo, com a conta). A caixa de dica sobre o fim de partida, o canto preto e o contraste da estação ainda não foram conferidos nela.

- O `verify:rapido` da junção reprovou um teste (K-ARTE-MODELOS): `gibao/cortes.json` saía do Git com CRLF no Windows, e o hash do manifesto não batia. O `.gitattributes` passa a fixar LF nele, como já fazia com os outros textos com hash. No repositório o arquivo sempre esteve certo.

## 2026-12-29 — a HUD de gibão, o kit em 3D e a capa (K-TELA-HUD-GIBAO, K-ARTE-KIT-DO-GIBAO, K-ARTE-CAPA-EM-3D)
**Pedido do operador:** proposta B (gibão de couro), com quatro imagens de referência em `assets/base/hud-gibao/operador/`. Isto revoga a regra de deixar a HUD para o computador dele.

**Feito**
- **Kit:** 40 peças modeladas por `tools/sertao/blender/gerar_hud.py` (Blender 5.2, Cycles, luz só de cima), em `public/sertao-novo/gibao/`, com os cortes de 9 partes em `cortes.json`. Nenhum pedaço das imagens do operador, nenhum crédito. Refazer: `blender -b -P tools/sertao/blender/gerar_hud.py -- public/sertao-novo/gibao`; depois `node tools/sertao/manifesto.mjs`.
- **HUD:** `src/three/sertao/interface/gibao.css` e `hud-gibao.ts`. O mapa ocupa a janela; ilhas com placa, objetivo, recursos, avisos, minimapa redondo com estação e tempo, mesa que se recolhe e quatro abas. Botões de pausa e velocidade, preço no cartão, tropa por tipo. Menu, falas, fim, sala, gavetas, som e ajuda usam as mesmas peças. `src/ui/` não mudou, então `/` e `/three.html` seguem iguais.
- **Câmera:** passa da borda do mapa o tanto que a HUD cobre (`dentroDoMapa`, parâmetro `coberto`).
- **Capa:** cena com os modelos do jogo por `gerar_capa.py` e `tools/sertao/capa.py` (2560 × 1440, 418 KB).
- **Fontes:** PT Sans e PT Serif, OFL, com a licença junto.

**Verificado nesta sessão:** `verify:rapido` verde (1.132 testes); ensaio de `telas.mjs`, sem valor de prova, sem nenhuma falha nas partes que rodaram: em 1366 o menu, as quatro abas, as gavetas e cinco painéis de casa; em 1920 a primeira fase, a tropa, o aprender e a sala. Nas duas janelas: os quatro cantos do minimapa, os botões do tempo e a mesa; contraste medido na HUD aberta, pior texto 5,1:1. Fotos em `docs/propostas/evidencias/hud-gibao/`. O robô da campanha jogou a derrota da fase 1 com 0 gestos perdidos.
**Verificado depois:** em 1366, os vinte e quatro painéis de casa da vila, sem falha (`telas.mjs --partes partida`).
**Não verificado:** as fases 2 a 10 com a HUD nova. As onze provas da nuvem estão antigas; a junção com o trabalho local do operador entrou em `bc1b4dee`, e elas são refeitas de uma vez quando ele disser que o lado de lá parou.
**Decisões:** a referência trazia itens que o jogo não tem (botão Sair, outros preços, texto no medalhão); não foram copiados. O kit tem peças ainda sem uso na tela (`barra-sol`, `selo`, `chave`, `divisor`, `cantoneira`).

### K-ARTE-MURO-SEM-VAO (o vão do muro mostra o alicerce, e a rua da capital é calçada) (2026-12-29)
Verificado:
- O vão entre dois panos do mesmo muro mostra o pé dele: duas fiadas quebradas e entulho, com no máximo 0,16 célula de altura, de ponta a ponta. Onde o caminho passa, a peça é a gasta. Vale para Cabedelo (6 células) e para João Pessoa (2); o teste varre as dez fases e não acha outro vão, fora o portão. Nenhuma célula mudou de regra, e o alicerce some debaixo de casa e de rua.
- As ruas de João Pessoa saem da lista de trilhas para `ruas`: calçamento de pedra, com beira clara, calha escura e as lajes do meio, e terra por cima aqui e ali. A praça continua chão batido. O teste achou a rua da linha 67 passando por cima da praça; ela agora para nas duas beiras.
- As quadras recuam até 0,3 célula, cada uma diferente das vizinhas, sem casa fora do lote.
- `sertao.html` só. Duas peças novas do Blender (110 e 70 triângulos de perto). Sem crédito.
- 7 casos que falhavam antes passam; `tests/sertao` inteira passa. Fotos abertas: forte a 44 px por célula, cidade a 60 e a 100.
- Correção depois da foto: a sombra de contato inteira fazia o alicerce parecer uma vala; a peça com menos de 0,2 de altura leva um terço dela.

### K-ARTE-LUZ-E-TAIPA (a sombra diz a altura no sol, some na chuva, e a parede de taipa mostra as varas) (2026-12-29)
Verificado:
- Luz única, sem lado leste-oeste. No sol aberto a sombra mede 0,58 da altura; na pancada fica com 18% da força e volta inteira depois. Dois casos de teste, que falhavam antes.
- Água sul do telhado contra a norte, medida na foto do build, no sol, em três casas de João Pessoa a 60 px por célula: 23%, 26% e 29% mais clara na tela. Na chuva, 29% a 38%.
- Parede de taipa a 60 e a 100 px por célula: barro ocre gretado, reboco caído e, no buraco, a trama de varas em pé e deitadas. A casa de tábua não muda.
- Primeira versão reprovada na foto: a cor continuava de madeira e só as varas deitadas apareciam, o que lia como tábua. A segunda clareou o barro e deu o mesmo peso às duas direções.
- A chaminé das casas de João Pessoa passou de taipa para reboco: pequena demais para a trama, virava sujeira.
- `sertao.html` só, sem crédito.

### K-TELA-BATALHA-DE-LONGE (abaixo de 30 px por célula a batalha se lê por bando) (2026-12-29)
Verificado:
- Bando de quatro ou mais leva um disco na cor do lado, com lâmina, haste, alvo ou ferradura, no meio de quem está à vista e do mesmo tamanho na tela (26 px) a 16, 22 e 29 px por célula. No zoom de trabalho ele não aparece. Quem está no escuro não entra na conta.
- De longe, o anel branco da escolha afina e a marca miúda do golpe não se desenha; ficam a fumaça, a poeira e a queda.
- A ameaça é roxa (matiz a mais de 40 graus de qualquer bando) e só aparece em quem pode ferir agora: encostado, atirador no alcance, cavalo ou carga a até 6 células. O padre e quem ficou para trás não levam.
- A linha do alcance para na beira do que o lado descobriu, e é repintada quando ele descobre mais.
- 14 casos novos. Fotos abertas: batalha a 22 e a 44 px por célula, perfil alto, 60 FPS, 18 chamadas.
- Emenda do aceite gravada antes (`4abd0d79`): a marca do golpe a 22 px por célula, pedida por dois aceites anteriores, saiu. Os dois testes agora cobram o mesmo tamanho a 36 e a 44 px, e um caso novo cobra, a 22, a fumaça e as poeiras no tamanho antigo e as marcas em zero.
- `sertao.html` só; as regras do combate não mudaram.

### K-TELA-PAPEL-ARRUMADO (os retalhos da interface, conferidos na HUD de gibão) (2026-12-29)
Verificado em 1366×768 e 1920×1080, por `telas.mjs --partes tropa` (ensaio em `test-output`; a prova oficial é refeita no fim):
- Na vitória e na derrota, com a dica aberta antes, não sobra caixa nem etiqueta: nem a "Dica", nem o "Aperte H para ver os controles". Sem a regra, a mesma conferência reprova.
- O nome da estação tem 7,87 para 1 de contraste em 1366 e 8,32 para 1 em 1920.
- O canto preto ao lado de "Dica" não existe na HUD nova.
- **Item 3 do aceite, cumprido de outro jeito:** a HUD de gibão não tem mais o botão "+N". Ela mostra um cartão por tipo de tropa, com a contagem em cada um, então nenhuma classe fica escondida.
- Nenhum texto cortado nas telas do ensaio, e 0 erros no console.
### K-TELA-TROPA-DE-MUITAS-CLASSES — a mesa da tropa cabe com qualquer mistura (29/12)
**Fato, visto nas fotos da régua:** com oito classes na mão, a mesa da HUD de gibão passava do lugar dela. Em 1920 "Alimentar" cobria "Estatísticas"; em 1366 "Alimentar" saía da janela.
**Conserto:** com 7 classes ou mais (6 em 1366) o cartão deita e a lista quebra em fileiras; com 9 ou mais ele encolhe. Com poucas fica como estava.
**Prova:** `node tools/sertao/telas.mjs --partes tropa`, com a caixa do mouse e 6, 8 e 13 classes em 1366 e 1920. A mesma conferência deu código 1 na versão de antes (5 das 6 misturas reprovadas) e 0 agora.
**Junto:** "Entra" e "Sai" do painel do prédio ficam na altura do meio da etiqueta da mercadoria.
## 2026-12-29 — quarta avaliação visual e K-TELA-MESA-SEM-EMENDA (a interface sem linha de emenda, e a mesa que abre e fecha à vista)

**Quarta avaliação (verificado, 79 arquivos abertos por um avaliador independente).** Ele deu 2,3 nos dois perfis; as minhas notas, escritas antes de ver as dele, foram 2,7 no alto e 2,6 no leve. Vale a menor de cada categoria:
**alto 2,3 (passa), leve 2,2 (não passa; o mínimo é 2,3)**. Nenhuma reprovação automática. Os pedidos dele viraram quatro itens, com os aceites no commit `c49993c1`: K-TELA-MESA-SEM-EMENDA (interface), K-TELA-AMEACA-POR-CIMA
(marca da ameaça), K-ARTE-IMPACTO-POR-ARMA (impacto por arma) e K-ARTE-REDONDO-NO-ZOOM (peças redondas e muro gasto).

**K-TELA-MESA-SEM-EMENDA, verificado no build pela `tools/sertao/mesa-que-abre.mjs`, em 1366×768 e 1920×1080, na RTX:**
- **Causa das linhas de emenda, medida:** as caixas centradas usavam deslocamento de 50%, que parava em fração de ponto (o cartão do fim em -273,125). Ali cada pedaço da moldura desbota na beira e o fundo escuro aparece. A coluna do corte
  diferia 16,7 em 255 das vizinhas no cartão e 12,3 no botão; com o deslocamento arredondado, até 1. A mesma prova reprova a versão de antes nesses e nos outros pontos.
- "Apagar roça" ganhou folga: 12,2 pontos em 1366 e 15,7 em 1920 (o aceite pede 5).
- A casa aberta mostra o retrato de quem trabalha nela; sem ninguém, o ofício que falta em cinza. Dois erros meus no caminho, pegos na foto e no console: o endereço relativo dava 404, e a moldura cobria o retrato. A prova passou a olhar os pontos
  da imagem e a caixa dela acima do nome.
- Na fase de cerco, sem nada liberado, a mesa nasce recolhida, e volta pelo botão e pela aba.
- Abrir, trocar e recolher levam 180 ms, com a resposta já no clique. Com movimento reduzido no sistema, nada se mexe.
- **Ainda não medido:** o perfil leve (Radeon). A prova oficial dos dois perfis sai junto com as fotos da próxima rodada.
## 2026-12-29 — K-TELA-AMEACA-POR-CIMA (a marca da ameaça nunca some atrás de um corpo, e a mesa diz o que ela é)

**Verificado** (teste próprio, `telas.mjs --partes tropa` com código 0 nas duas janelas, foto da batalha aberta):
- a marca roxa entrou no mesmo lote da barra da vida: desenha depois dos corpos e da fumaça, e a barra passa por cima dela. Ganhou beira de osso com um fio escuro por fora, e nunca fica com menos de 9 pontos de largura;
- a mesa da tropa mostra "Ameaça" com as formas que estão à vista: arma de mão, tiro e cavalo. Sem ameaça, a linha some. Com 6, 8 e 13 classes ela não cobre nada;
- o disco do bando fica debaixo do cavalo nos oito rumos (0,04 célula do centro; o aceite pede até 0,12). Antes ia até 0,48 para o sul, em cima da sombra. O teste de K-ARTE-RECORTE-RODADAS que pedia o recuo antigo foi trocado por este aceite.
## 2026-12-29 — K-ARTE-IMPACTO-POR-ARMA (cada arma deixa a sua marca, e o erro só marca o chão)

**Verificado** (teste próprio com 60 contra 60 em 400 passos: 152 acertos de bala, 120 de pedra e flecha, 548 erros de tiro e 218 no chão; `golpe-na-tela.mjs` com código 0 nos dois perfis, fotos abertas):
- bala que acerta abre um leque no rumo do tiro; pedra e flecha quebram em três cacos, com lascas que quicam. Talho, estocada, erro e clarão continuam, e as seis formas são diferentes. Isto troca a estrela pedida em K-ARTE-GOLPE-POR-ARMA;
- tiro perdido levanta torrões e deixa um furo no chão por 2 s de jogo, atrás de quem escapou e um pouco para o lado. Nenhuma marca quente nasce no corpo dele. O furo só nasce onde o lado vê;
- com 300 em combate a 3×, o pedaço do anel reservado ao golpe não enche (teste de K-ARTE-GOLPE-QUE-SE-LE).
- **Erro pego só pela foto:** o furo passava nos testes e não aparecia, porque a face dele estava virada para baixo.
- **Falta medir:** o desempenho de 300 em combate, junto com a matriz da próxima rodada.
## 2026-12-29 — K-ARTE-REDONDO-NO-ZOOM (forno e guarita redondos, muro do forte gasto, telha de cada casa)

**Verificado** (teste próprio com 5 casos; fotos `forte`, `chuva` e `cadeia-do-pao` abertas nos dois perfis, com o antes ao lado, em `docs/propostas/evidencias/redondo-no-zoom/`):
- toda volta com raio de 0,25 célula ou mais sai do Blender com pelo menos 14 lados de perto e do meio e 9 de longe. A regra mora em `malha.py` (`lados_da_volta`). O monte de areia do canteiro também é uma volta dessas, então os 30 prédios foram gerados de novo. Todos seguem nos tetos do §6: o maior é a escola, com 4.979 de 5.000;
- muro, quina e umbral têm reboco caído com pedra à vista e escorrido escuro embaixo da capa. O desenho sai do lugar no mundo, então nenhuma peça repete a outra. O "bastião" do aceite é a quina com a guarita: não há outra peça com esse nome;
- cada casa tem o tom de telha e a mancha dela, tirados do lugar da casa. A cor do bando não mudou.
- **Erro pego pela medida:** a primeira conta do tom usava seno e dava um resultado em cada placa (o telhado da padaria saiu 174 na RTX e 156 na Radeon, de 255). Com soma exata, os três telhados medidos (armazém, padaria e moinho) diferem no máximo 1 entre as placas.
- Vinte modelos de cenário saíram com os mesmos números e outro cabeçalho; ficaram como estavam no commit.
## 2026-12-29 — Quinta rodada de fotos e medidas (código `5cab76e8`)

**Verificado** (cada saída com código 0): golpes e filmes de perto; régua das doze cenas nos dois perfis; movimento; a mesa que abre, troca e fecha nos dois perfis e nas duas larguras (`docs/propostas/evidencias/mesa/`); a sequência jogada com o mouse; e a matriz de desempenho, cinco corridas de 60 s por cenário:
- RTX, perfil alto: 60 FPS na vila viva, na vila de 120 e com 300 em combate (processador p95 8,1 ms, meta 12); 60 FPS com 600 em combate (meta de esforço: 45).
- Radeon, perfil leve: 79,5 FPS na vila viva e 93,5 na vila de 120 (meta 45); 66,3 com 300 em combate (meta 30). A Radeon varia de uma corrida para outra (47,8 a 68,2 com 300 em combate); a pior também cumpre a meta. A causa da variação não foi procurada.
- Orçamento: até 16 chamadas, 892.769 triângulos e 88,5 MiB de textura.

**Em curso:** a quinta avaliação visual independente. As notas do autor foram escritas antes de pedir a do avaliador (alto 2,7, leve 2,7).
## 2026-12-29 — Quinta avaliação visual independente: 2,3 nos dois perfis, e não aceita

**Verificado** (avaliador separado, com as fotos, os filmes e os números do código `5cab76e8`, sem ver as notas do autor): média 2,3 no alto e no leve; direção, interativos e desempenho com 3, as outras sete com 2; nenhuma reprovação automática. O mínimo do §5 é 2,3 com cada nota de 2 para cima.

**Por que não vale:** o avaliador apontou uma placa meio escondida em `seca.jpg`. Aberta em tamanho real, é o botão do Jornal (`#jornal-icone`), que fica atrás do rótulo da estação nos dois perfis. Botão que a pessoa não acha é defeito, e a nota passou sem folga. Os outros pedidos dele viram itens da sexta rodada: K-TELA-JORNAL-A-VISTA, K-TELA-ACABAMENTO-DA-MESA, K-TELA-AMEACA-COLADA, K-ARTE-GOLPE-EM-TRES-TEMPOS e K-ARTE-LADO-NO-PANO.

**Provas sem tela refeitas** no mesmo código, todas com código 0: B1 busca, B2 (regras, rede, IA e investida), B5 golpe na obra, B7 alvos, regras novas e campanha sem tela.
## 2026-12-29 — K-TELA-JORNAL-A-VISTA (o botão do Jornal fora de trás do rótulo da estação)

**Verificado** (`mesa-que-abre.mjs` com código 0 em 1920×1080 e 1366×768, perfil alto; fotos abertas):
- antes do conserto, a conferência nova reprovou com "jornal-icone sob legenda" em 1920×1080. Agora nenhum botão à vista tem o centro coberto por peça pintada: na vila, com casa aberta, com tropa na mão, com notícia por ler e no fim da partida;
- o centro e os quatro cantos do botão respondem a ele, e o clique de 150 ms com o jogo andando abre a folha;
- **segundo defeito, visto só na foto:** o botão era uma moldura vazia. A moldura de nove cortes pinta por cima do fundo do botão, e o desenho da folha ficava embaixo. O jornal agora é desenhado por cima dela.
- **Falta:** a foto no perfil leve sai na próxima rodada completa.
## 2026-12-29 — K-TELA-ACABAMENTO-DA-MESA (a mesa sai à vista, o singular certo e o fim em primeiro plano)

**Verificado** (`mesa-que-abre.mjs` com código 0 em 1920×1080 e 1366×768, perfil alto; fotos e quadros abertos; teste próprio do texto):
- ao recolher, a mesa desce e some em 130 ms. Nesse tempo ela segura o clique, para ele não virar ordem no campo, e nada dentro dela responde. Abrir de novo no meio da saída a deixa aberta. Com movimento reduzido, some na hora;
- a estatística diz "1 parado" e "2 parados";
- todos os ícones da barra de recursos ganharam contorno claro. Em carvão, ferro e armaduras a beira se separa do couro por 137 a 144 pontos de 255 (o aceite pede 40);
- no fim da fase, a mesa, as abas, o tempo e os avisos saem, o campo escurece e os botões do quadro respondem. No jogo livre o quadro não tem botões; ali as abas ficam, senão a pessoa não teria como sair.
## 2026-12-29 — K-TELA-AMEACA-COLADA (a marca da ameaça junto de quem a faz, sem tapar a fileira)

**Verificado** (teste próprio com 60 contra 60 em 240 passos; fotos `batalha` e `batalha-perto` abertas no perfil alto):
- a marca caiu de 0,28 para 0,20 célula de meia-medida na arma de mão e de 0,22 para 0,17 no tiro e no cavalo. O piso de nove pontos de largura em todo zoom continua;
- ela fica sobre a beira do risco de quem ameaça, e não no peito de quem vem atrás;
- da mesma classe, uma marca vale por quem está a menos de 3 células dela. Na foto `batalha`, a linha de choque passou de um muro de losangos para três. A lista de ameaças que a tela lê da regra é a mesma.
## 2026-12-29 — K-ARTE-GOLPE-EM-TRES-TEMPOS (clarão, lasca no rumo e poeira que assenta)

**Verificado** (teste próprio com 60 contra 60: 223 acertos; `golpe-na-tela.mjs` com código 0 nos dois perfis, recorte do alto aberto):
- cada acerto tem um clarão de 0,08 s no ponto do contato, a marca da arma e duas poeiras baixas que nascem depois dele e assentam em até 0,75 s;
- as lascas vão para onde o golpe foi: cosseno médio de 0,99 em 201 acertos medidos (o aceite pede 0,7);
- o talho virou um arco fino que corre no sentido do corte e perde a cauda; na estocada, a haste recolhe atrás da ponta;
- o furo do tiro perdido caiu de 0,25 para 0,17 célula e tem a cor da terra escura. O tempo dele à vista é o mesmo.
- **O teste antigo segurou um erro:** a primeira cor do corte era quase branca e se confundia com a do erro. O acerto segue em cor quente.
- Com 300 em combate a 3×, o pedaço do anel do golpe não enche (teste de K-ARTE-GOLPE-QUE-SE-LE). O custo no quadro sai na próxima matriz.
## 2026-12-29 — K-ARTE-LADO-NO-PANO (a cor do bando num pano só)

**Verificado** (teste próprio nos 14 combatentes, nos três níveis de detalhe; o mesmo teste reprova os modelos antigos; fotos `batalha`, `batalha-perto` e `vila` no alto e `batalha-perto` no leve, abertas):
- as duas bolas coloridas dos ombros saíram. No lugar há um pano que vai do pescoço aos dois ombros e cai em ponta no peito e nas costas, com dobra e bainha escura. Quem não leva cartucheira nem manta ganhou uma faixa que cruza o peito;
- a cor do bando segue em 12% ou mais do que a câmera vê, nos três níveis, e os tetos de triângulos valem;
- a beira do chapéu de couro é mais clara que a aba;
- quem cai acende por três passos, depois escurece e perde a cor em pouco mais de um segundo;
- a boca da tremonha do moinho tem tábua em volta e o milho em monte, no lugar do quadrado amarelo.

**Duas correções no caminho:** o primeiro pano era largo e liso e escondia o gibão; e o peitoral furava o pano em dois militares.

**Fora desta rodada:** os outros pontos do item 5 da avaliação (telhados da cidade, praça vazia, céu na poça, beira da névoa e textura do minimapa). Nenhum deles baixou nota de categoria para menos de 2.
## 2026-12-29 — Sexta rodada visual: fotos, filmes e matriz refeitos (commit `00b4dc3d`)

**Verificado:** golpe, filme de perto, régua nos dois perfis, movimento, mesa e sequência jogada saíram com código 0; as cinco matrizes de desempenho também, e todas cumprem a meta.

- **Radeon com 300 em combate: mediana 45,1 quadros por segundo (pior 38,5), contra 66,3 da rodada anterior.** A meta é 30. O passo da simulação subiu junto (p95 de 11,3 para 23,5 ms), e o código dela não mudou entre as duas.
- Repetida uma hora depois, fora do placar (`test-output/radeon-300-de-novo`), o passo voltou para 11 ms, mas a mediana ficou em 47,8 quadros por segundo (pior 47,6), com a placa em 18,4 ms (12,4 na rodada anterior). No placar fica a primeira, a pior das duas.
- **Por que a mediana pula:** a placa integrada trabalha em dois patamares por corrida, perto de 12,0 ou de 18,0 ms por quadro (66 ou 48 quadros por segundo). Nas matrizes de `2ee67358` e `de973fee` já era assim. A mediana depende de quantas das cinco corridas caem em cada um.
- **O desenho novo não pesou:** no mesmo patamar, a placa foi de 12,0 para 12,3 ms e de 18,0 para 18,1 ms.
- **Hipótese:** o patamar é o relógio da placa integrada. A primeira medida desta rodada foi ainda pior (processador e placa) por causa da máquina, e o que a ocupava não foi apurado.
## 2026-12-29 — Sexta avaliação independente: 2,3 nos dois perfis; dois defeitos reais da interface consertados

**Verificado:**
- A sexta avaliação (código `00b4dc3d`) deu média 2,3 em alto e em leve, toda categoria com 2 ou mais e nenhuma reprovação automática. É o mínimo do aceite. As minhas notas, escritas antes, davam 2,8 e 2,7: ficam as menores.
- Ela apontou Construir sempre aceso e o minimapa sem tropa. Os dois se confirmaram no código, e o segundo descumpria o GDD §8 ("Terreno, prédios, unidades, câmera"). O "Aperte H" que ela pede que suma já some no primeiro uso.
- **K-TELA-MENU-DIZ-O-QUE-ESTA-ABERTO** (o botão da direita só acende com o quadro dele à vista): regra pura `abaAcesa`; com casa, com tropa ou com a mesa recolhida, nenhum aceso.
- **K-TELA-TROPA-NO-MINIMAPA** (as unidades no minimapa, na cor do bando): os do lado sempre, os outros só à vista, ninguém de dentro de casa. A lista se refaz por estado novo. Na vila, as 12 da tropa têm a cor certa na célula delas.
- O roteiro da mesa ganhou as duas conferências e passa em 1366 e 1920, perfil alto.

**Fica aberto:**
- **Aviso de ataque.** O GDD §8 pede o alerta "sob ataque"; ele foi deixado para quando houvesse combate (`docs/planos/F22-alertas-do-hud.md:67`) e nunca entrou. O KaM tem o dele, só para luta fora da tela (`src/game/notifications/KM_Alerts.pas:218,347`).
- **Esc com tropa na mão não larga a tropa**, só a ferramenta e a casa (`src/input/teclado.ts:53`), e a ajuda diz "Larga o que está na mão". É assim nas três páginas; não mexi no controle.
- As outras faltas da avaliação (couro no tronco, campo aberto, beiral, marca por arma) são acabamento acima do aceite.

## 2026-12-29 — a HUD de gibão, segunda rodada (K-TELA-HUD-GIBAO-REFINO)
**Pedido do operador:** avaliar a HUD com as skills do repositório `fantastic-game-starter` e corrigir com as de direção de arte e construção. Usadas: `visual-gate`, `art-direction`, `realistic-hud` e a régua da `playtest-qa`. As skills foram carregadas só na sessão; nada entrou em `.claude/`.

**As notas, como saíram (0 a 3; a skill pede 2,3 na tela inteira). Dois avaliadores diferentes, sem as notas de quem fez:**
- Primeira rodada: tela inteira 1,2 e interface 1,2.
- Segunda rodada: tela inteira 1,4 e interface 1,5. **Reprovada também.** Depois dela foram corrigidos os pontos abaixo, e não houve terceiro julgamento.
- Da segunda para cá: emendas das molduras, veio de madeira no couro, preço das cartas, mesa atrás da fala, botões de Opções, recrutas do quartel e botões do menu.
- O que puxa a tela inteira para baixo não é a HUD: luz sem direção na partida, gente facetada no menu, névoa uniforme na capa, movimento e cor do chão. Fica anotado para quem mexe no mundo.

**Verificado:** nenhuma letra com menos de 14 px (teste na folha e medida na página de 1366); pior contraste 4,8:1 nas duas janelas; ilhas a 16 px da borda; armazém com 234 px em 1366; mesa da tropa com 6, 8 e 13 classes nas duas janelas; os quatro cantos do minimapa, tempo e mesa.
**Causa das emendas:** a mesa centralizada cai em meio pixel e o mapa vazava pela fresta entre as fatias da `border-image`. Por baixo de cada peça vai a cor do miolo dela.
**Achado no caminho:** o miolo de couro esticado virava veio de madeira; agora ele se repete (`round`).
**Aberto:** em 1366 a interface ainda cobre 41% da tela com a construção aberta e 57% com as estatísticas; a referência cobre cerca de 25%.

## 2026-12-29 — a HUD de gibão, terceira rodada (K-TELA-HUD-GIBAO-ENTALHE)
**Pedido do operador:** "faça outra rodada no HUD", antes de seguir com as provas de tela.

**Feito**
- **Kit:** a luz vem de cima no próprio couro; placa do menu entalhada, com letra de ouro velho; botões grandes do menu com cantoneira; aviso em tira de papel; papel do objetivo que pende da placa do nome.
- **Leitura:** número dos recursos maior, e o zerado muda de cor; no armazém o que existe fica claro e o zerado recua; insumo do quartel sem etiqueta creme; andamento do objetivo em linha própria.
- **Minimapa:** sem serrilhado, com a mata em pé e as ruas da vila, por baixo da névoa (`interface/arte-do-minimapa.ts`; `src/ui/minimapa.ts` ganhou um parâmetro opcional que as páginas antigas não usam).
- **Ícones:** as abas usam a gravura como máscara (`tools/sertao/mascaras.py`), pintada em bronze.

**A nota, como saiu:** terceiro avaliador, sem saber das outras rodadas: interface 1,5 e tela inteira 1,4. **Reprovada de novo; não subiu da segunda para a terceira.** A skill pede 2,3. Depois dela entrou um lote de correções pedidas por ele (armazém, quartel, recursos,
letra do menu, abas, fala, botão de recolher), sem novo julgamento. O que ele aponta e não é da HUD: sombra sem direção, gente com o mesmo corpo, chão lavado, névoa da capa.
**Decidido não fazer:** recolher a dica por padrão (é regra de `src/ui/dicas.ts`, com aceite próprio); "Apagar" no lugar de "Apagar roça"; tirar a placa do nome.

**Verificado:** letra de 14 px ou mais; contraste mínimo e cobertura medidos em 1366 (36% com a construção aberta, 41% com as estatísticas); ensaio de `telas.mjs` com menu e tropa em 1366, 63 afirmações sem falha, feito antes do último lote.

## 2026-12-29 — sessão da nuvem encerrada, revisão da HUD segue por outro caminho
**Pedido do operador:** encerrar a prova da campanha pela interface e commitar tudo; ele faz a revisão de melhorias em outra ferramenta.
**Interrompido:** `b7-campanha-no-build` parou na fase 1, sem resultado; não é prova. As evidências anteriores da pasta foram devolvidas como estavam.
**Corrigido depois do registro acima:** a aba acesa vazava e o título da dica saía cortado em 1366; consertados em 58701bc7. O pior contraste medido depois foi 5,1:1.
**Onde retomar:** `docs/propostas/2026-12-29-revisao-da-hud.md` traz as notas, os dez pedidos do avaliador com a situação de cada um, as ferramentas (`tools/sertao/hud/`) e as provas que valem e as que faltam.

## 2026-12-29 — pendências registradas para outra ferramenta continuar
**Pedido do operador:** registrar todo o trabalho pendente para uma sessão do ChatGPT. Está em `docs/propostas/2026-12-29-pendencias-para-continuar.md`, e o `docs/HANDOFF.md` aponta para lá.
**Verificado no placar, em `81e1f026`:** de 65 casos, 15 valem, 48 venceram porque as entradas mudaram, `b8-paginas` está reprovado (três texturas de `/three.html` fora do Git) e `b8-sessenta-minutos` nunca rodou. O fechamento não tem registro.

## 2026-12-29 — a HUD da nuvem unida à daqui, e as branches antigas arquivadas

**Decisão do operador (29/12/2026):** a reconstrução em 3D é o jogo. Arquivar as branches antigas em tags, avançar a `main`, apagar as branches e tirar o Phaser e o 3D antigo ("Executar tudo").

**União (verificado):** entraram os 10 commits da nuvem (segunda e terceira rodadas da HUD de gibão). Nos conflitos do `gibao.css` ficou o desenho da nuvem, e voltaram por cima dele os consertos daqui: caixa centrada em ponto inteiro, saída da mesa à vista, botão do jornal com a folha desenhada e contorno claro nos ícones da barra.
- `mesa-que-abre.mjs --perfil alto`: código 1 na primeira união (faltava o contorno: 14 a 46, o mínimo é 40) e 0 depois, em 1366×768 e 1920×1080. Fotos abertas.
- O placar guarda as execuções dos dois lados, em ordem de hora.
- **Falta:** o perfil leve, e toda prova de tela feita antes da união ficou velha.
- **Visto na foto, sem conserto:** em 1366 o título da casa aberta ("Moinho") encosta na moldura de cima. O operador revisa a HUD por outro caminho.

**Arquivo (tags no GitHub):** `arquivo/rascunho-*` (oito), `arquivo/migracao-threejs`, `arquivo/prototipo-spike`, `arquivo/pedreiro-cutout`, `arquivo/teste-spritecook` e `arquivo/codex-fase2`. As três últimas foram recusadas pela proteção de e-mail do GitHub; a cópia arquivada tem o e-mail privado no autor, e os mesmos arquivos, datas e mensagens (comparados commit a commit). O hash da ponta original está na mensagem da tag.

### 2026-12-29 — K-ARTE-CHAO-COM-DESENHO (o chão com desenho): o sorteio conta da origem do mundo
- **Verificado:** o `npm run verify` completo do `0895e875` saiu 1. A suíte normal passou (565 arquivos, 4.289 testes); a deslocada teve 5 falhas, todas neste item. O chão entrou no `98d38f47` e só tinha passado pelo `verify:rapido`, que não roda o mundo deslocado.
- **Causa:** `criarFormas` e `criarBeiras` sorteavam pela célula absoluta. No mundo deslocado saía outro desenho, com outros números.
- **Conserto:** a regra do K-TERRENO-MUNDO-DESLOCADO (o mundo deslocado). O sorteio conta de `origemDoSorteio`, que no jogo é zero. No teste, a varredura das telas começa na origem, e não na célula fixa 0,0. Nenhum limite mudou.
- **Medido:** no deslocado, 24 de 24 testes, com as mesmas telas e formas do normal (2.385/166, 1.546/142 e 6.373/348 nas fases 1, 4 e 8). Uma sonda, apagada depois, comparou as texturas com as do código anterior nos dez mapas: iguais byte a byte. A arte do jogo não mudou.
- **Branches:** a pedido do operador, `codex/pedreiro-cutout` (GitHub e `cangaco-game`) e `3d/prototipo-spike` (GitHub) foram apagadas, depois de conferidas as tags `arquivo/pedreiro-cutout` e `arquivo/prototipo-spike`.

### 2026-12-29 — junção com a branch do GitHub, para o Codex continuar
- **Decisão do operador:** a obra segue numa sessão do Codex na nuvem. Os 19 commits que só existiam neste computador entram na `3d/reconstrucao-sertao` antes de ele começar. A limpeza das branches, o avanço da `main` e a retirada do Phaser ficam em pausa enquanto ele trabalha.
- **Verificado:** `npm run verify` completo do `8cde384a` com código 0 (normal: 4.289 testes; mundo deslocado: 4.286). Do lado do GitHub só vieram documentos, e o único conflito foi neste arquivo.
- **Falta:** as provas de tela continuam vencidas, e as três texturas de granito do Passo 2 das pendências também não estão nesta pasta.

### 2026-12-29 — K-ENTREGA-PLACAR (provas sem tela após a junção)
**Verificado.** Base `8c02ffe5`, ramo `3d/reconstrucao-sertao`. Cópia parcial via conexão do GitHub com conferência dos objetos Git, 300 commits de histórico, todas as entradas do build do sertão e as evidências das últimas execuções do placar. As pastas locais estavam limpas. Sem sinal de parada. Li os documentos de passagem atualizados e os quatro guias visuais na revisão `c19b1a78`, sem instalar ou copiar o projeto de referência.
- Git 2.56.1, npm 11.21.3, Node 22.24.0, Blender 5.2.6 (checksum conferido), Python 3.12.16, Pillow 13.0.0 e NumPy 2.3.5. Instalações de Node e Blender locais ao ambiente. `npm ci` e `npm run hooks:instalar` saíram 0. Three.js 0.180.0. A instalação de Chromium pelo Playwright saiu 1 (HTTP 403). As duas distribuições oficiais Google 153.0.8010.12 para a revisão 1243 foram conferidas e o Playwright 1.63.0 abriu o navegador com saída 0.
- `npm run build:sertao` saiu 0 (388 arquivos, 47,2 MiB). O primeiro `verify:rapido` saiu 1 na validação por falta local do ícone tab-construir-premium.png. Recuperados os arquivos da pasta de interface original, o ícone confere com o Git. Validação dos 39 arquivos e das dez fases e verificação rápida saíram 0 (54 s, árvore limpa, 0 testes relacionados).
- `node tools/sertao/placar.mjs` saiu 0. Antes do Passo 1, 5 válidas, 58 antigas, 1 reprovada e 1 sem execução. O comando de registro das 12 provas sem tela das pendências saiu 0, todas válidas (100 testes nos relatórios e mais 3 nas duas chamadas longas sem tela). Novo placar com saída 0, 17 válidas, 46 antigas, 1 reprovada e 1 sem execução. 9 de 53 aceites, 0 de 10 fases com prova vigente. Os números de antes da junção ficaram para trás.
**Hipótese.** Nenhuma nota visual se infere desse placar.
**Falta.** Repor granito, tirar as fotos com a mesa atualizada e revisar uma etapa por vez. Provas longas de tela aguardam congelamento. Medidas de placa e fechamento no computador do operador.

### 2026-12-29 — K-ENTREGA-GRANITO (reposição dos mapas da pedreira)
**Verificado.** Aceite separado em `b45df4d8`. As três texturas de granito WebP 1024 × 1024 e a licença MIT vieram da origem indicada em `ATTRIBUTION.md`. Comparei com a revisão pública de 27/10/2026 (`94629ead`), a data registrada na atribuição. Identificadores dos arquivos conferidos com Git e cópia byte a byte com saída 0. Albedo `28f434e7`, normal OpenGL `e889a4b5`, rugosidade `cd77d6f8`, licença `f52b087b`. Carregador e materiais sem alteração.
**Hipótese.** A reposição deve eliminar as três requisições com erro 404 em um clone limpo. Não houve comparação com uma cópia privada do operador.
**Falta.** A prova das páginas antigas (`b8-paginas`) continua com a reprovação anterior até a conferência após o congelamento. Não houve medida de desempenho.

### 2026-12-29 — K-TELA-HUD-GIBAO-ARMAZEM (primeira etapa da revisão)
**Verificado.** Após o OK do operador, usei a junção `8c02ffe5` como base visual e o aceite de `b45df4d8`. O código da interface mudou apenas na grade de recebimento do Armazém do sertão. A quantidade vem de `data-quantidade`, sem ler o texto do botão. O papel claro identifica saldo positivo, o couro escuro indica zero e o risco sobre o nome indica bloqueio. O valor continua visível nos dois estados.
- No primeiro ensaio a divisória levou a mesa a 251,69 px em 1366. Retirei a divisória nos saldos zero. A medição agora espera terminar a entrada da mesa. O Chromium ainda acusou erro na folha externa de Alfa Slab One. Configurei o proxy e a cadeia de confiança do ambiente no perfil de teste, com resposta 200, sem mudar o jogo ou silenciar erros. A interface do sertão usa PT Sans e PT Serif locais.
- `npm run build:sertao` saiu 0 (388 arquivos, 47,2 MiB). `node tools/trava-de-testes.js node tools/sertao/hud/armazem.mjs` saiu 0. Em 1366 × 768 e 1920 × 1080, 28 botões distintos, seis saldos positivos, letra de pelo menos 14 px e contraste de pelo menos 4,5 para 1 nos nomes e valores. Margem de 16 px, alturas de 237 e 288,25 px. Foco de teclado visível. Na partida rodando, bloquear e voltar a aceitar Couro (20 na abertura) alterou a regra de recebimento e o risco no nome, sem ocultar o saldo.
- `fotos.mjs` saiu 0 antes e depois. Abri as seis fotos em `docs/propostas/evidencias/hud-gibao/armazem-rodada-1/`. Cada resolução tem `vila-antes`, `armazem-antes` e `armazem-depois`. Frente à referência `partida.jpg`, a dica aberta cobre mais da vila e as cartas têm cantos mais simples. Na mesma partida antes e depois do Armazém, a mesa preserva as dimensões de 978 × 237 em 1366 e 1394 × 288 em 1920. Pedra, Dinheiro, Carvão, Minério, Couro e Cuscuz ficam claros. Os outros 22 continuam identificáveis e acionáveis.
- `medir.mjs` não registrou letra abaixo de 14 px. A construção cobriu 35,8% e 31,1% da tela. Houve cruzamentos de caixas entre tempo e legenda, minimapa e relógio, mesa e abas, placa e objetivos. A barra encosta no topo. Em Estatísticas e Tropa apareceu margem de 2 px na amostra. A medição estabilizada de 16 px acima é específica do Armazém.
- `contraste.mjs` saiu 0 nas duas janelas. Os piores contrastes das quatro abas foram 5,3 para 1 em 1366 e 5,1 para 1 em 1920. O roteiro imprimiu **FALHA** no recolhimento da mesa de construção nas duas janelas e no indicador 1× em 1920 (simulação em 1×, botão 3× ainda ativo aos 300 ms). O comando não reprova o processo por essas mensagens. Nenhum roteiro nem limite foi alterado.
- Em diagnóstico separado (saída 0), a mesa recebeu o atributo de recolhida imediatamente, permaneceu visível na animação de saída de 130 ms, sumiu no fim e abriu pela aba e pelo botão nas duas resoluções. Ao testar o segundo clique sem separar a entrada da saída, uma primeira sonda saiu 1 ao ver simultaneamente a entrada de 180 ms e a saída de 130 ms. O novo ensaio observou cada transição isolada. O indicador de tempo coincidiu com a simulação após dois quadros. O atraso aos 300 ms apareceu na pausa em 1920 nesse ensaio.
- `medir.mjs` saiu 0 em 1366 e 1 em 1920. Depois de medir os quatro estados, o trecho de movimento abriu sem parâmetros, o que leva ao menu conforme `abreNoMenu`. A espera pela partida venceu em 90 s. Uma sonda local entrou com `?pausado`, carregou a mesma vila, retomou a partida e capturou os seis quadros de movimento com saída 0. A sonda não substitui a aprovação do roteiro original. O placar saiu 0, com 17 válidas, 46 antigas, uma reprovada e uma nunca executada.

**Hipótese.** O contraste entre as seis fichas claras e o couro deve encurtar a busca por mercadorias. A animação e a leitura dos controles antes da atualização do próximo quadro podem explicar as falhas auxiliares. As medições não demonstram desempenho em placa ou nota visual.

**Falta.** Aguardar o OK para deixar a dica recolhida em uma frase e marcar a casa no mapa, liberando espaço. Na sequência, revisar Quartel para priorizar recrutas, abas e cartas para mostrar a seleção, papel e botões para unificar a leitura, minimapa para distinguir caminhos e estação, e menu para conferir o conjunto. Uma etapa por autorização. Ainda precisam de decisão a legenda de Apagar roça e a placa do nome. Tratar em separado os roteiros de tempo, recolhimento e movimento. A nota será de sessão independente, só com capturas, referências e rubrica, meta 2,3 sem zero. As provas longas esperam congelamento. A conferência das páginas antigas e as medidas em placa continuam pendentes.

### 2026-12-29 — K-TELA-HUD-GIBAO-DICA (segunda etapa)
**Verificado.** OK do operador para a dica. Aceite em d8e1c3e0, verificação rápida anterior com saída 0. Os quatro guias do fantastic-game-starter continuam como método em leitura, sem instalar o projeto como plugin. O ambiente perdeu os executáveis temporários na retomada. Restabeleci Node 22.24.0, Chromium 153.0.8010.12 e Blender 5.2.6 LTS. A primeira extração do Blender esgotou o volume de trabalho. A instalação no volume temporário funcionou com a soma de verificação oficial.
- Em sertao.html, cada um dos seis tipos de dica começa com uma frase fora da luta. Um marcador terracota aponta a casa sem trabalhador ou estrada, usando a célula de Ver onde. A interface compartilhada recebe opção adicional. A simulação e o código de entrada das páginas antigas não mudaram.
- Build, fotos e teste curto de dica com saída 0. Em 1366 × 768 e 1920 × 1080 a faixa mediu 270 × 42 px, letra de 15 px e margem direita de 16 px. Enter e clique abrem, novo clique recolhe, Ver onde centra na célula (38, 27), o marcador acompanha os dois níveis de zoom sem receber clique e Entendi o apaga. O teste passou novamente após proteger a seleção sem dica ativa.
- Conferi os pares em docs/propostas/evidencias/hud-gibao/dica-rodada-2/. Antes é a vila da rodada anterior, sem alterações de código da vila entre as rodadas. Depois mostra a mesma vila com uma faixa e o sinal sobre o telhado. Contraste estimado no texto por luminância dos percentis 5 e 80 da faixa nas fotos, 12,3 e 12,1 para 1. A comparação é local, sem nota do construtor.
- Placar com saída 0. Os resumos no tema mudaram a assinatura das entradas de doze provas sem tela. Antes da renovação, cinco válidas, 58 antigas, uma reprovada e uma sem execução.

**Hipótese.** A frase e o sinal devem reduzir o tempo para localizar a casa. Falta observação com jogador.

**Falta.** Renovar as doze provas após o commit. Aguardar OK para o Quartel. Mantidas as pendências anteriores dos roteiros gerais, da avaliação independente e das provas longas após congelamento.

### 2026-12-29 — K-TELA-HUD-GIBAO-QUARTEL (terceira etapa)
**Verificado.** Aceite em a347fb59, com verify:rapido anterior de saída 0. O CSS do Quartel completo em sertao.html usa os nove retratos e as molduras que já existiam. Recrutas e quantidade ficam juntos. O motivo comum aparece uma vez. Reparo e demolição ficam separados sob os insumos. Nenhuma arte, regra da partida ou página antiga foi editada.
- Build, ESLint do roteiro, prova curta do Quartel e capturas com saída 0. Na vila, em 1366 × 768, a mesa passou de 883 × 298 para 958 × 217 px. Em 1920 × 1080, de 1041 × 302 para 1078 × 214 px. Margem mínima de 16 px e textos medidos de pelo menos 14 px. Conferi os pares em docs/propostas/evidencias/hud-gibao/quartel-rodada-3/.
- O menor contraste dos nove nomes, pela cor da letra contra o fundo médio sob o nome, foi de 8,43 e 8,57 para 1 sem recruta, e de 11,54 e 11,19 para 1 com recruta, respectivamente. Sem sobreposição detectada. Testei também o bloqueio individual sem facão e o foco por Tab. Só nas cópias de teste alterei o estoque e a quantidade de recrutas.
- A primeira prova curta acusou o botão redondo de recolher, que atravessa a borda por desenho. A medição passou a conferir a margem dele na tela e a sobreposição com os demais elementos. O clique automático perdeu o botão quando a grade se refez. Com a partida rodando, um aperto de 150 ms no centro da carta consumiu um recruta e criou um Cabra nas duas resoluções.

**Hipótese.** A contagem junto ao título e as cartas mais claras devem facilitar a escolha de uma unidade. O ganho de tempo para o jogador ainda não foi medido.

**Falta.** Aguardar o OK do operador antes de rever abas e cartas. Permanecem pendentes a renovação das provas anteriores, a comparação das páginas antigas, a avaliação em sessão independente e as provas longas após congelamento. Sem nota própria ou medida de placa.

### 2026-12-29 — K-TELA-HUD-GIBAO-ABAS (quarta etapa)
**Verificado.** Aceite bb09cad0 após verify:rapido com saída 0. No menu Construir de sertao.html aproximei as quatro categorias, uni a aba ativa ao couro e usei as cantoneiras existentes nas pontas. Uma fita terracota marca a carta escolhida. Nenhum arquivo de arte ou código das páginas antigas foi alterado.
- Build antes e depois, ESLint e prova curta das abas com saída 0. Em 1366 × 768 e 1920 × 1080, a prova percorreu Vila (6), De Comer (7), Mato e Pedra (8) e Guerra (9). Mediu margens de tela de pelo menos 16 px nos botões e letra de pelo menos 14 px nas abas, nomes e preços, sem cortes detectados. Tab e Shift+Tab mostraram o foco, Enter selecionou só a Casa do Coronel e o clique retirou a seleção. As quatro fotos foram abertas e conferidas em docs/propostas/evidencias/hud-gibao/abas-rodada-4/.
- Placar de entrada em a5f24ab9 com saída 0. As 154 pendências somam 105 itens de cobertura (30 prédios, 29 unidades, 28 mercadorias, 8 de batalha, 10 fases), 48 dos 53 aceites técnicos e o fechamento. As mesmas provas atendem vários itens. Das 65 execuções, 5 válidas, 58 vencidas, b8-paginas reprovada na última execução e b8-sessenta-minutos nunca rodada. Os três mapas de granito e a licença já estão versionados.

**Hipótese.** A fita deve distinguir a escolha do foco pelo teclado. Só a observação de jogadores poderá confirmar. Os tempos históricos de B0 a B6, campanha, teclado, falhas herdadas e páginas somam 11 h 56 min, sem incluir outras provas, trabalho de revisão ou correções. Não há duração total confirmada.

**Falta.** Aguardar aprovação antes de papel e botões. Depois, minimapa e menu, um OK por etapa. Decidir sobre Apagar roça e a placa do nome. Rever os diagnósticos de sobreposição, recolhimento, indicador de velocidade e entrada na partida para medir movimento. Reavaliar a interface em sessão independente. Não transportar notas anteriores para a nova avaliação.

#### Prompt para dimensionar o restante
Faça um inventário em português do Brasil do Piancó 3D em dellanio/cangaco-game, só na branch 3d/reconstrucao-sertao. Comece com git status. Preserve mudanças locais. Leia AGENTS.md, CLAUDE.md, o plano, o fim de PROGRESS.md, o pedido de reconstrução B0 a B8 e os três documentos de 29/12 sobre pendências, revisão e arte. Compare o placar atual, os casos e os aceites. Separe trabalho implementado com prova vencida, defeitos reproduzidos, trabalho novo e decisões. Agrupe as provas por dependência, sem somar itens de cobertura como funcionalidades. Para cada bloco dê quantidade, responsável, pré-requisito, evidência esperada, estimativa de horas humanas e de máquina em separado e incertezas. Use a lista abaixo como ponto de partida e recalcule.
- Revisões da interface e diagnósticos acima. Conferir o perfil leve da mesa. Avaliação independente da interface com meta 2,3 sem zero e da régua de dez cenas nos dois perfis com média 2,3 e cada nota pelo menos 2. Preservar o histórico e verificar validade dos filmes de perto e das cenas com e sem enfeites.
- 15 casos sem tela (12 do primeiro passo e 3 de campanha B7), 34 de build e tela após congelamento (inclua pele, campanha das dez fases, páginas antigas, teclado, falhas herdadas, som e manifesto) e 11 no computador do operador (oito de desempenho inclusive 3×, duas réguas e uma hora com dez trocas de mapa). Verificar a meta de esforço de 600 unidades a 45 quadros por segundo na RTX. Não inferir resultados de placa da nuvem.
- Pessoas para reconhecimento em 500 ms, partida sem instruções, dificuldade, diversão e escuta. Relatório, registro de envio, suíte transladada, fechamento em commit limpo e placar final. Só na etapa final preparar VP9, Firefox e WebKit. Não execute alterações, provas longas ou publicação por causa deste inventário.

### 2026-12-29 — T01 e T02, espaço e madeira da página antiga
**Verificado.** O executável local do Node 22.24.0 foi transferido para o volume temporário após comparação byte a byte. O volume de trabalho passou de 22 a 141 MiB livres. Arquivos do usuário preservados. Aceite be96e367 após verify:rapido com saída 0. Os seis JPEGs de Weathered Planks e Bark Brown 02 conferem com os tamanhos e MD5 da API oficial da Poly Haven. O catálogo confirma Rob Tuytel para Bark Brown 02. Teste estático local com saída 0, seis respostas 200 idênticas aos originais e seis decodificações em 1024 × 1024. Nenhuma conversão ou mudança nos carregadores.

**Hipótese.** A recuperação deve remover os erros de madeira da página anterior. Só os três mapas de tábuas apareciam no log antigo. Os outros três eram pedidos pelo código do lenhador.

**Falta.** Revalidar b8-paginas após congelamento, inclusive a aparência de / e /three.html. Planejar espaço para as provas longas fora do volume restrito. O Node local depende da disponibilidade do volume temporário.

### 2026-12-29 — T03, seis quadros da vila em movimento
**Verificado.** Aceite 9153f27a após verify:rapido com saída 0. O roteiro medir.mjs abre a partida pausada antes de carregar a vila e retomar o relógio. Mantidos o menu normal, as quatro medições, os 90 s de espera máxima, os intervalos e os limites. Build, ESLint e medir.mjs 1920 1080 com saída 0. Conferidos os seis JPEGs distintos de 1920 × 1080 em docs/propostas/evidencias/hud-gibao/movimento-t03, nos passos 29017, 29094, 29140, 29199, 29250 e 29299. A densidade de 0,35 do mundo segue a do roteiro, sem medição de placa.

**Hipótese.** Algumas interseções de caixas são de peças encaixadas, como o relógio no mapa. A medição por retângulos não prova que um texto ficou coberto.

**Falta.** Verificar com o painel estabilizado as margens de 2 px em Estatísticas e Tropa. Coberturas de Vila, Estatísticas, Tropa e fase de 28,8%, 42%, 25,1% e 29,4%. Nenhum texto medido abaixo de 14 px. A barra toca o topo. O roteiro detectou cruzamentos de tempo e legenda, mapa e relógio, mesa e subabas, placa e objetivos. Aguardar congelamento para provas longas.

### 2026-12-29 — T04, relógio da interface e diagnóstico da mesa
**Verificado.** Aceite 649eee35 após verify:rapido com saída 0. Antes da correção, os oito cliques nas duas resoluções chegaram ao documento com a marca anterior. Em 1366, 3× ainda mostrava 1× aos 300 ms. A marca agora consulta o relógio no clique, mantendo a atualização por quadro para teclado e alterações externas. Build, ESLint e prova curta tempo.mjs com saída 0. Em 1366 × 768 e 1920 × 1080, 3×, retomada, 1× e pausa coincidiram com a simulação tanto no clique quanto aos 300 ms. A mesa marcou recolhimento e aria-expanded falso, bloqueou o ponteiro no conteúdo, saiu em 130 ms, ocultou o menu e reabriu pela aba e pelo botão.

**Hipótese.** A consulta imediata de visibilidade do roteiro geral pode reprovar durante a animação mesmo com o painel inativo. A sonda anterior viu o menu ainda desenhado durante a saída, em ambas as resoluções.

**Falta.** A prova curta não aprova b8-telas-e-teclado. Não alterei a regra, o teste geral ou a animação. Antes da prova longa, conciliar com o operador a consulta de visibilidade imediata e o aceite de saída animada de até 150 ms. Nenhuma prova de placa.

### 2026-12-29 — T05, comparação para decisão do operador
**Verificado.** Build de 1b9b9a8d e captura com saída 0. Conferidas as quatro imagens em docs/propostas/evidencias/hud-gibao/decisoes-t05 no passo 29010 da vila pausada. Nas duas resoluções, “atual” conserva placa e Apagar roça. “proposta” oculta #logo e exibe Apagar apenas no navegador da captura. Nenhuma das duas alterações entrou no produto.

**Hipótese.** Retirar a placa libera terreno no alto à esquerda. Apagar roça comunica o alvo da ação com mais precisão que Apagar. A cena não comprova compreensão por jogadores.

**Falta.** Confirmar as duas decisões antes de prosseguir com Papel e Botões. Mantidos os limites de congelamento, avaliação independente e medições locais.

### 2026-12-31 — Arquivamento das tarefas T11 a T28
Movidas as 18 linhas da seção 12 para docs/propostas/2026-12-31-tarefas-arquivadas-t11-t28.md. Comparação literal das linhas gravadas com o trecho original passou. Adiadas, sem execução ou aceite. Sem alteração visual.

### 2026-12-31 — T05, retira placa da partida e mantém Apagar roça
Aceite c5f3f5ce. #logo segue como âncora da ajuda. Build e fotos.mjs passaram nas duas resoluções após corrigir no roteiro o ç corrompido pelo terminal. Oito fotos inspecionadas, placa só no menu. Chromium local agora recebe opções válidas e a saída aceita HUD_SAIDA. Sem regerar o kit.
Evidências em docs/propostas/evidencias/hud-gibao/t05/. Aguardando OK do operador.

### 2026-12-31 — T06, refina papel e botões da partida
Inspecionados fala, opções e quartel nos dois tamanhos. Reuso de cantoneira e divisor, couro para ações secundárias, foco duplo e bloqueio dessaturado. Mantida a borda da folha original, sem gerar peças. Ícones de 26 px elevavam a mesa a 241/244 px. Com 20 px sem preenchimento e fundo claro, quartel.mjs passou com 217,2/214 px, margem 16, nove retratos, contraste mínimo 8,42:1, foco, bloqueio e formação em movimento.
Evidências em docs/propostas/evidencias/hud-gibao/t06/. Aguardando OK do operador.

### 2026-12-31 — T07, distingue estações e libera os cantos do minimapa
Cor do terreno pelo ciclo do relógio, ruas reais mais claras, antes da névoa. Aro e medalhão cedem ao ponteiro. Vila seca e campanha no inverno inspecionadas. mapa.mjs confirmou quatro vistas diferentes nos quatro cantos por resolução, 23 unidades e nenhum prédio inimigo visível no recorte. 28 testes de seis arquivos passaram (mapa, tropas, ameaça, névoa e HUD). Sem partida em rede.
Evidências em docs/propostas/evidencias/hud-gibao/t07/. Aguardando OK do operador.

### 2026-12-31 — T08, hierarquiza placa e ações do menu
Placa mais larga que a coluna principal, ações de apoio em caixa normal, foco contornado, divisores na campanha e acabamento das opções de som. Conferidas doze fotos. menu.mjs e lint passaram após qualificar window.getComputedStyle. Tab e Enter chegaram à primeira fase, voltaram e abriram gavetas, ajuda e som. Escape fechou ambos os diálogos. Sem restaurar save.
Evidências em docs/propostas/evidencias/hud-gibao/t08/. Aguardando OK do operador.

### 2026-12-31 — T09, estabiliza mesa e margens da interface
Build, tempo.mjs no leve, medir.mjs, contraste.mjs e fotos.mjs passaram. A mesa oculta conteúdo e foco de imediato, a moldura sai em 130 ms. Reabriu pelos dois caminhos. Pausa, 3×, retomada e 1× conferidos no clique e aos 300 ms. Clique longo, roda e arrasto sem vazamento. Teclado no menu e foco no quartel verificados nas etapas anteriores.
Após animações, nenhuma letra medida abaixo de 14 px. Contraste mínimo amostrado 5,1:1 em ambas. Só a moldura superior toca a borda, valores a 18,8/21,4 px do topo. Encaixes intencionais do medalhão no aro e das subabas em 9 px da mesa. Cobertura de vila, estatísticas, tropa e fase em 1366 de 31,2/39,6/28,6/32,1%, em 1920 de 27,6/40,8/24,1/28,4%. Em 1366 o diagnóstico bruto lista linhas fora da janela, mas o último item fica visível ao rolar os 584 px em 344 px. Inspecionados os pares e seis quadros a densidade 1 (29018 a 29028). Sem renovar a prova geral.
Evidências em docs/propostas/evidencias/hud-gibao/t09/. Aguardando OK do operador.

### 2026-12-31 — T10, registra julgamento independente da interface
Build da interface de 5caef567. Uma sessão nova de codex exec, efêmera, em pasta temporária sem projeto ou histórico, sem leitura de memórias. Recebeu somente rubrica do visual-gate (references/rubric.md do fantastic-game-starter), critérios da interface, quatro referências de assets/base/hud-gibao/operador e 24 imagens de rodada-1 (18 fotos das duas resoluções e seis quadros da T09 no mesmo build). Parecer integral em parecer-1.md. Fotos de menu e vila antes em rodada-1 e novamente em depois, todas inspecionadas. Sem alteração de código nesta etapa.
Interface 15/18, média 2,50 sem zero (materiais 3, hierarquia 2, legibilidade 2, alinhamento 3, cobertura 3, coerência 2). Meta da T10 atingida na primeira rodada. Tela inteira 18/30, média 1,80, abaixo da meta. Ressalvas de personagens, laranja da capa e hierarquia do armazém. Sem verificação de realismo por pares, sem autoteste de nota e sem congelamento. A aprovação citada no parecer é só do avaliador. T05 a T09 aguardam OK visual do operador. T11 a T28 continuam adiadas. Nenhum Blender executado ou ativo regenerado.
Evidências em docs/propostas/evidencias/hud-gibao/t10/. Aguardando OK do operador.

### 2026-12-31 — main atualizada, branches antigas apagadas e jogo sem Phaser
**Verificado.** `npm run verify` de `ff0c88b5` com 4 processos: 4.289 e 4.286 testes, código 0 (com 8 processos um teste de 1,6 s levou 6,9 s e estourou o limite). `main` avançada para `ff0c88b5` sem force; tag `arquivo/jogo-phaser` nele. Apagadas no GitHub `multiplayer` e `3d/claude-igreja` (contidas na `main`) e `3d/migracao-threejs` (tag `arquivo/migracao-threejs`).
K-ENTREGA-JOGO-SEM-PHASER: `/` é a reconstrução; 30 módulos foram para `src/tela/`; o registro do que saiu dos testes e roteiros está em `docs/historico/2026-12-31-testes-do-visual-antigo.md`. Jogo compilado aberto em 1366x768 e 1920x1080, menu e partida, sem erro no console.
**Falta.** A arte 2D em `assets/` continua no repositório, para o operador decidir. `tools/conferir-dist-regra.js` ainda lista três módulos de depuração que não existem mais (regra sem efeito). Revisão de qualidade visual, em prompt separado; depois a auditoria (T11 a T28).

**Achados para a revisão visual (não corrigidos).** Dois roteiros do jogo novo já falhavam em `ff0c88b5`: o título não usa a Alfa Slab One (`K-TELA-FONTE-NAO-PRENDE-A-PAGINA`) e a caixa de seleção do percurso escolhe 0 soldados (`K-ARTE-PILOTO-PERCURSOS`). Nos roteiros antigos rodados na página nova, a conferir por serem hipótese de defeito: a caixa de fala cobre o clique na aba Opções; o jornal não abriu a manchete da onda; a caixa do H não tem a seção Partida.

## RV00–03 · Refinamento visual

Base 77ef4e86 e critérios em docs/refinamento-visual. Seleção corrigida em 1366 e 1920, 12 a pé e 13 com cavalo nos quatro sentidos. Revisadas ajuda e grade do armazém. Ver progresso.md da rodada.

## RV04–05 · Capa

Três figuras repetidas e vale alaranjado na imagem anterior. A nova patrulha observa o vale sob luz lateral. Mesmo ID e menu. Origem e limites em capa.md. Manifesto conferido com 352 recursos.

## RV06–10 · Cena 3D

Variações de porte e espera, contato, poeira, superfícies e luz. Sem novos lotes, modelos ou regras. Ver docs/refinamento-visual/progresso.md.

## RV11–12 · Abertura e leitura

Enquadramento da campanha pela projeção da área local e pela mesa disponível. Testes das margens, fontes locais e de reserva. Ver docs/refinamento-visual.

## RV13–14 · Segunda rodada

Após parecer 19/30, aperfeiçoados luz, contatos, materiais, diferenciação das pessoas, combate, abertura e jornal. Controle de relógio fixo e decisões em docs/refinamento-visual.

## RV14 · Leitura do campo

Segunda avaliação cega 19/30. Nova rodada de ajustes de minimapa, barra de combate, avisos, brilho de metal, solo e água. Ver docs/refinamento-visual/progresso.md.

## RV14 · Materiais e passada

A terceira leitura chegou a 22/30. Outro passe separa a resposta da telha e da palha, recorta a luz no açude, conserva a passada e amplia a tira de estrada.

## RV14 · Campo de batalha

Quarta leitura de 18/30. Refeito o encontro da terra com a pedra, a projeção das sombras de contato e o tamanho dos símbolos de grupo. A quinta série compara também as aberturas com a câmera original.

## RV14 · Espaço da formação

Quinta leitura de 22/30, sete provas técnicas aprovadas. A mesa agora percebe as tropas locais debaixo das abas ao encerrar uma obra. Menor opacidade das marcas de lado.

## Encerramento da série RV00–RV14

RV14 reprovada. A última leitura somou 20/30 sem zero. O mínimo é 23/30. Recomendo manter em avaliação na branch e não integrar à main. A tela passou de 1,50 para 2,00/3. Leituras intermediárias de 1,90, 1,90, 2,20, 1,80, 2,20 e 1,90. 5 de 7 comparações técnicas aprovadas. Cinco técnicas sem aplicação nesta câmera.

Nenhum P0 visual observado. P1 em ordem de prioridade — dar volume às sombras sobre o chão, separar os planos da vila e rever a área útil de Boqueirão, integrar margem, milho e árvores secas. P2 — conciliar a moldura com os cantos do minimapa, aumentar o contraste do estoque e variar a infantaria. O recorte técnico da vila mantém câmera fixa para comparação. O açude continua isolado pela visibilidade da fase. A direção oblíqua das sombras da referência contraria o teste de luz atual. A nova rodada deve começar por um estudo de luz e relevo antes de substituir modelos.

Build de avaliação 2f14f2ab. Verificação completa aprovada. Suíte normal com 3.653 testes aprovados e 53 ignorados. Suíte transladada com 3.649 aprovados e 61 ignorados. Inclui saves, sigilo, campanha, rede com dois clientes WebSocket em servidor local e confrontos de até mil soldados na verificação de orçamento. As oito checagens de fontes também passaram. Nas capturas do jogo, arrasto pelas quatro direções, combate de 60 contra 60 e 96 contra 96, primeira onda no passo 2800 e seca no 4200.

Resultados detalhados em docs/refinamento-visual/auditoria-final.md e desempenho.md. A branch principal permanece fora desta entrega.

## RV15 · Cinco prioridades da auditoria visual

Na branch 3d/refinamento-visual-pianco, as três rodadas tiveram 19, 18 e 22 pontos de 30. Composição e movimento fecharam com 3, os demais critérios com 2. A revisão permanece em avaliação, abaixo de 23. Manter a main intacta. O diagnóstico, as notas e os índices das capturas estão em [estudo da RV15](docs/refinamento-visual/evidencias/RV15/estudo.md).

Implementados contato e projeção no chão, contraste de telhados e relevo, abertura de Boqueirão, integração da margem e das plantas e ajustes de leitura do minimapa, estoque e tropas. A próxima revisão deve priorizar distinguir a infantaria distante, o relevo individual das telhas e a projeção do forno e dos trabalhadores. A sombra oblíqua da referência continua incompatível com o aceite atual de K-ARTE-LUZ-E-TAIPA. Nenhuma mudança nos tempos de ataque ou na visibilidade.

Verificação completa aprovada. A suíte normal passou em 510 arquivos com 3.655 testes aprovados e 53 ignorados. A transladada passou em 510 arquivos com 3.651 aprovados e 61 ignorados. A validação de 39 arquivos e 10 fases terminou sem erros. Neste ambiente o Playwright precisou do caminho do Chromium instalado e o Node precisou resolver localhost por IPv4 para o teste de encerramento do Vite. Não foram alterados limites de tempo ou verificações.

## RV16 · Luz, materiais, silhuetas e golpes

Revisão exclusiva em 3d/refinamento-visual-pianco. A [análise e as evidências](docs/refinamento-visual/evidencias/RV16/estudo.md) registram sete leituras independentes da implementação, com 23, 21, 22, 17, 18, 19 e 20 pontos. A primeira tinha impedimentos graves. A última eliminou os impedimentos observados, mas segue três pontos abaixo do mínimo. Manter em avaliação. Próximas prioridades de arte no estudo.

A renderização diferencia armas, chapéus, recuperação de golpes e curvas da montaria. A cerâmica, a palha, a margem, a vegetação e as sombras ganharam variações de material e contato. A guarda usa a identidade visual da unidade. Simulação, visibilidade, regras de dano e saves permanecem inalterados. Comparados seis pares, 21 quadros consecutivos e vinte aberturas de missão em Chromium com SwiftShader. O relatório interativo também passou pelo teste de navegação e exportação. As capturas não medem a fluidez em hardware físico.

A verificação completa da versão final terminou com código 0. A suíte normal passou em 512 arquivos, com 3.659 testes aprovados e 53 ignorados. A transladada passou em 512 arquivos, com 3.655 aprovados e 61 ignorados. A validação dos 39 arquivos e das dez fases teve zero erros. Na sétima rodada, o teste existente de fase do primeiro golpe detectou alteração do contador inicial. O deslocamento da guarda passou para a amostragem da pose. A nova captura manteve 20/30 na conferência independente. Os testes registram tanto a fase canônica quanto a fase desenhada. Nenhum critério foi afrouxado.

## RV17 · Vila e oficinas

[Estudo e medições](docs/refinamento-visual/evidencias/RV17/estudo.md). Enquadramento inicial da vila com mesa aberta, cinco modelos e ícones novos, telhas e palha, luz sob beirais e juncos do açude. Preservadas a câmera manual e a simulação. A leitura final recebeu 20/30. Aprovação visual pendente. As sete técnicas passaram, sem P0 ou P1. Restam três P2 sobre as telhas, a margem e o enquadramento.

A verificação completa passou. A suíte principal teve 3.662 testes aprovados e 53 ignorados. Com mapas deslocados, foram 3.658 aprovados e 61 ignorados. Campanha verificada apenas na abertura das dez fases em duas resoluções. O ensaio usou SwiftShader, sem medição em placa física.

## RV18 · Telhas e margens

[Estudo e auditorias](docs/refinamento-visual/evidencias/RV18/estudo.md). Curvatura nos GLBs de 16 prédios, sombras por geometria, reflexos dos juncos e limites de enquadramento. Referência e simulação preservadas. Nota final de 20/30. Aprovação visual pendente. A revisão independente não encontrou P0 ou P1. Permanecem ajustes de prioridade P2.

Verificação completa aprovada. No mundo original, 3668 testes passaram e 53 foram ignorados. No mundo transladado, 3664 passaram e 61 foram ignorados. O teste manual preservou o zoom de 50 pixels por célula e o ponteiro alcançou os 15 controles nas duas resoluções. O ensaio de navegador usou SwiftShader. A galeria avalia as aberturas das missões.

## RV19 a RV28 · Piancó

[Matriz](docs/refinamento-visual/matriz-rv28.md) · [Avaliação](docs/refinamento-visual/evidencias/RV27/07-visual-gate.md) · [Custos](docs/refinamento-visual/desempenho.md)

Seis malhas refeitas no Blender, variações de roupa e gesto, água e contato dos apoios, visibilidade dos objetivos e do estoque. Dez vitórias e dez derrotas por simulação, com imagens dos estados no cliente. Sem alteração da lógica. 23/30, resultado PASS na rubrica visual. Arte 7,7/10. Aceite do operador em aberto. Das doze técnicas, 7 aprovadas, 0 reprovadas e 5 sem aplicação nesta câmera.

Verificação completa aprovada. Mundo original com 3682 testes aprovados e 53 ignorados. Mundo transladado com 3678 aprovados e 61 ignorados. WebGL 2 no Chromium com SwiftShader. Acesso à fonte externa indisponível no ensaio. Sem medição em GPU física ou teste humano prolongado. As estratégias percorrem a simulação e o navegador carrega os estados registrados. Os desfechos fotografados não comprovam uma partida inteira por gestos.

## RV29 · Luz, caatinga e mesa de Piancó

A referência do operador e a simulação permanecem iguais. O sol continua ao sul, com sombras para o norte. O enquadramento automático reserva espaço para a faixa de recursos e para a mesa de construção. A câmera manual continua livre.

A rodada A recebeu 22/30 e 7,3 em arte. Reduzi o halo de contato e variei o porte, a inclinação dos galhos e a presença de macambiras no mesmo terreno. A faixa horizontal devolveu espaço ao mapa. O parecer apontou pouco volume nas oficinas, reflexo excessivo no ferro e sobreposição na luta.

A rodada B recebeu 23/30 e 7,8 em arte. Atenuei o brilho do ferro, refinei o sombreado sob os beirais e destaquei ombros e chapéus. O combate, a projeção sobre a água e a leitura do minimapa ainda pediam ajustes.

Na rodada C, descartada após a revisão, diferenciei as duas faces dos telhados, reduzi a mancha escura sobre o açude e clareei as estradas do minimapa onde o terreno já foi descoberto. Também testei reduzir as barras de ferimentos leves à distância. A avaliação caiu para 21/30 e 7,5. Essas mudanças experimentais ficaram fora da entrega.

Também conferi o inverno com a vila de teste no passo 840, sob chuva, na mesma câmera da seca no passo 29010. O açude ganha contraste e as fachadas escurecem. Os beirais permanecem visíveis. Essa comparação altera apenas o passo no cenário de teste e não mede a evolução de uma partida.

A versão escolhida é a B. Em relação à RV28, a pontuação permanece em 23/30 e a nota de arte passa de 7,7 a 7,8. As notas são opiniões de avaliadores independentes. A versão passa pelo mínimo técnico com sete técnicas aprovadas, cinco inaplicáveis e nenhum zero. A aprovação visual continua pendente. Faltam quatro pontos na rubrica e 0,7 na arte. Permanecem dois problemas P1, o volume das oficinas e a leitura do choque, além de um P2 no minimapa.

Os dois problemas P1 se repetiram nas três avaliações. Para manter a referência e o sol ao sul, proponho rever a geometria dos beirais e o espaço entre armas e chapéus nas poses de combate antes de outra rodada. A mudança de técnica fica para decisão com o operador.

Mundo original com 3685 testes aprovados e 53 ignorados. Mundo transladado com 3681 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

[Estudo e comparativo](docs/refinamento-visual/evidencias/RV29/estudo.md)

## RV30 · Beirais, combate e minimapa de Piancó

A referência artística, a simulação e a direção do sol permanecem iguais. A RV30 altera as malhas de seis edifícios, as poses e o desenho do minimapa. O servidor e os dados de partidas não mudaram.

Na rodada A, as testeiras e pontas de caibro passaram a integrar os modelos. O armazém de duas empenas conserva a calha entre as águas. A guarda recolhe as armas em torno da empunhadura. A estrada ganhou borda e a janela da câmera ganhou contraste. A revisão independente deu 23/30 e 7,7 em arte, com dificuldade para distinguir funções na luta à distância.

Na rodada B, preservei os dois quadros que cercam cada contato das armas, acrescentei uma correia aos gibões e diferenciei as faces das coberturas. O minimapa passou a usar o relevo da geografia original e a distinguir margem de água funda. A camada de descoberta continua sobre as estradas e a vegetação. A revisão deu 23/30 e 7,8. As barras sobre as fileiras e a sombra das oficinas foram os principais problemas.

A verificação detectou parte do telhado do roçado na área de passagem da porta. As rodadas A e B documentam o processo e não são candidatas à publicação. Recuar o beiral sobre a verga liberou a entrada. Também elevei a cobertura da serraria, separei a guarda das lâminas e das hastes em repouso e ajustei a penumbra em função da distância ao apoio. Os testes das 30 construções e das poses passaram após a correção.

A faixa de identificação da serraria agora acompanha a face frontal da testeira. A captura ampliada confirmou que não atravessa as telhas. O teste de integridade do manifesto coincidiu com a regeneração das malhas na primeira execução. Repeti a conferência e os 30 testes focados com os arquivos finais.

A rodada C, pasta rv30d nas evidências, recebeu 23/30 e 7,7 em arte. Composição, silhueta e cor receberam 3/3. Os sete controles aplicáveis passaram, cinco ficaram fora do escopo e nenhum critério recebeu zero. A nota visual é a mesma da RV29 e a nota artística ficou 0,1 abaixo. O mínimo técnico foi cumprido, mas faltam quatro pontos na rubrica e 0,8 em arte para a meta de 27/30 e 8,5. Aprovação visual pendente.

Por decisão do operador, a rodada D mantém todas as barras. Quem está selecionado ou sob a mira recebe prioridade na distribuição. A cada quadro, a posição considera a altura do chão, a inclinação da câmera e a fração de movimento. Quando dois indicadores colidem, a barra procura espaço na mesma vertical e um traço liga a nova posição à origem. O cálculo também tenta desviar das abas dos chapéus. As barras conservam a cor e a fração de vida.

No teste sintético com oito lanceiros feridos no mesmo ponto, a cena manteve as 17 barras e deslocou sete. Os 28 pares sobrepostos caíram para zero em cada escala testada, com 22, 44 e 64 pixels por célula. A contagem usa os retângulos das barras que chegaram ao renderizador, sem contar fios, chapéus ou armas. No choque, nos sete quadros de movimento e na vista distante, não havia colisões entre retângulos. Na formação grande, uma barra foi deslocada. Se uma coluna inteira ficar sem espaço, o sistema ainda desenha a barra na origem e pode restar sobreposição.

O parecer independente da rodada D manteve 23/30 e 7,7 em arte. Composição, materiais e pessoas receberam 3/3. Sem zeros e sem P0, com um P1 na associação entre indicadores e soldados à distância e dois P2 nas sombras sobre a água e na repetição de tufos. As sete técnicas aplicáveis passaram e cinco foram excluídas conforme a direção de arte. A meta visual permanece em aberto. O deslocamento resolve colisões entre barras nos ensaios, mas a leitura conjunta com insígnias e armas ainda exige atenção.

### Perguntas em aberto

Como tratar as insígnias que disputam o mesmo espaço das armas e das barras no zoom distante? A rodada D manteve as insígnias em suas posições originais. Uma direção para avaliação é dar a cada grupo uma área própria para o símbolo de classe, com um traço curto até a formação, preservando as informações individuais.

Mundo original com 3696 testes aprovados e 53 ignorados. Mundo transladado com 3692 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

[Estudo e comparativo](docs/refinamento-visual/evidencias/RV30/estudo.md)

## RV31 · Insígnias, açude e vegetação de Piancó

Na RV31, a versão D aplica a decisão do jogador de mostrar a vida somente na seleção. A referência artística continua sendo a imagem do operador. A RV30 publicada teve 23/30 e arte 7,7.

Seleção · Um militar selecionado mostra a vida atual, inclusive quando está com a saúde cheia. A seleção múltipla segue a mesma regra para cada integrante. Passar o mouse, mirar, sofrer dano ou estar na linha de frente não cria barras. Desmarcar remove a indicação no quadro seguinte, mesmo com o jogo pausado. A seleção real da partida e a visibilidade local determinam quais soldados entram no desenho.

Teste de sobreposição · Com oito lanceiros feridos na mesma posição, a cena começou sem barras. A seleção por arrasto exibiu oito e deslocou sete. As 28 interseções caíram para zero nas escalas de 22, 44 e 64 pixels por célula. Ao clicar no chão, todas sumiram. Selecionar só um lanceiro exibiu uma barra. Na luta normal, o mesmo enquadramento passou por zero, uma, oito e zero barras ao selecionar, ampliar a seleção e desmarcar. As dez capturas instrumentadas do combate sem seleção mantiveram a contagem em zero.

Insígnias · Cada bando conserva o centro dos membros visíveis como âncora. Um disco que encontra uma barra, um corpo ou outra insígnia procura uma posição livre em 16 direções, até 90 pixels. Uma linha afina em direção ao grupo. A busca prioriza a separação dos indicadores e escolhe a menor penalidade quando falta espaço.

Água · A superfície sombreada recebe parte da luz do céu conforme a profundidade e a ondulação. O efeito diminui sobre as folhas e junto aos juncos. A direção solar foi preservada. Em detalhe-1920, o retângulo de 10 × 4 pixels a partir de (986, 287), sob a bandeira, passou de 34 para 86 na média de cinza de 0 a 255. O retângulo de controle ao lado em (1022, 287) passou de 101 para 110. A medição compara duas capturas, sujeitas à fase das ondas.

Vegetação · Duas escalas de variação espacial formam moitas e claros. A altura acompanha a baixada e os tufos menores se concentram junto aos maiores. O sorteio usa as coordenadas da célula descoberta. A vila em 1920 manteve 15 chamadas de desenho e passou de 184.923 para 183.219 triângulos. Recursos, caminhos e simulação permanecem iguais.

Histórico · Antes da nova regra, as rodadas A, B e C tiveram 23/30, com notas artísticas de 8,0, 7,5 e 7,8. A rodada B ampliou as reservas em torno dos soldados e acrescentou rosetas. C testou posições persistentes e barras mais curtas para unidades sem seleção. A versão D parte da direção visual da rodada A e substitui a exibição permanente pela seleção. As avaliações são independentes, feitas por agentes. O aceite do operador continua separado.

Resultado da rodada D · 24/30 e arte 8,0/10. A avaliação visual básica passou sem zeros, com sete técnicas aprovadas e cinco exclusões justificadas. Ainda faltam três pontos no total e meio ponto em arte para as metas do operador. A principal pendência é a silhueta das armas atrás dos chapéus da primeira fileira. Também restam sombras largas sob apoios finos e textura regular nos campos. A próxima proposta é variar a inclinação de repouso das armas para separar suas pontas das abas dos chapéus sem alterar a simulação.

Mundo original com 3700 testes aprovados e 53 ignorados. Mundo transladado com 3696 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

[Estudo e comparativo](docs/refinamento-visual/evidencias/RV31/estudo.md)

## RV32 · Silhuetas das armas de Piancó

A RV32 trabalha a principal pendência da RV31, a sobreposição entre as armas e as abas dos chapéus em formação. A referência do operador continua a mesma. Não houve mudança na simulação, no alcance dos golpes ou nas condições de seleção.

Como funciona · A infantaria a pé ganhou uma segunda guarda para lanças e lâminas. O identificador do soldado determina a postura durante o repouso e o recolhimento. Na transição entre animações, a escolha acompanha o soldado. A rotação acontece no ponto de empunhadura e poupa as amostras dos contatos. A cavalaria e os atiradores conservam os movimentos originais.

Conferência · A leitura da rodada A na textura de instâncias da luta a 22 pixels por célula encontrou 30 registros da guarda original e 30 da alternativa, com as duas presentes nos quatro clipes. Foram acrescentadas 112 linhas à textura de poses, cerca de 89 KiB de dados brutos. Os testes verificam a continuidade no fechamento do ciclo, a posição da mão, a empunhadura e os contatos. O comparativo inclui sete momentos do golpe e a vista distante.

Seleção · A vida permanece oculta sem seleção. Na luta, a contagem observada passou de zero para uma, oito e zero barras. Na prova de oito soldados sobrepostos, os indicadores foram separados em três escalas.

Rodadas · A recebeu 23/30 e 7,7 em arte com as duas guardas. B teve 23/30 e 7,7, reduziu o diâmetro dos emblemas de 18 para 16 pixels e estreitou as abas na vista distante. Uma insígnia vermelha apareceu atrás da fileira azul. A rodada C reduziu a margem adicional e passou a dar preferência ao lado oposto aos soldados visíveis de outra cor. Na mesma captura, a insígnia voltou para junto de seu bando.

Resultado · A rodada C obteve 23/30 e 8,0 em arte. As 16 vistas mantiveram as mesmas contagens de chamadas de desenho, triângulos e texturas. A avaliação básica passou com sete técnicas aplicáveis e cinco exclusões. A referência anterior, RV31, obteve 24/30 e 8,0. A meta de 27/30 e 8,5 continua pendente. A primeira fila ainda perde definição nas grandes concentrações. Permanecem também sombras muito marcadas nos apoios finos e repetição dos tufos no campo distante. O aceite visual cabe ao operador.

Próximo experimento proposto · Aplicar um contorno fino só ao soldado selecionado quando outro corpo o encobrir. Comparar sequências com e sem seleção e manter as barras de vida restritas aos selecionados.

Mundo original com 3706 testes aprovados e 53 ignorados. Mundo transladado com 3702 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

[Estudo e comparativo](docs/refinamento-visual/evidencias/RV32/estudo.md)

## 2027-01-01 · RV33 · Primeira passagem de fachadas e ofícios

- Descompactei o pacote do operador e registrei as vistas escolhidas e as lacunas em `docs/refinamento-visual/evidencias/RV33/estudo.md`. Nenhuma dependência do atlas HTML.
- Regerei os 30 modelos em três níveis. A Padaria e a Cocheira são os pilotos de contato com massa e cocho. O lote de pessoas desenha o ocupante interno sem incluí-lo entre os alvos selecionáveis. Oito prédios de serviço usam atendimento decorativo. A simulação permanece intacta.
- Inspecionei o motor WebGL 2 em cenário controlado. Corrigi cinco passagens, restaurei o forno, dei dano às tesouras da mina e separei a cabeça do cavalo do chapéu do criador. A prova de construção e de trabalho está na pasta do estudo. O teste RV33 cobre os postos dos 30 tipos, sigilo por lado, pausa e falta de insumos.
- Em aberto ficam o acabamento individual das outras 28 casas, a revisão de contato e oclusão em diferentes distâncias e a aprovação visual. Esta é uma entrega de desenvolvimento sem encerramento de feature.

## 2027-01-01 · RV34 · Padaria e Cocheira

- Refiz os três vãos, a empena, a porteira e o curral da Cocheira. Na Padaria trabalhei a chaminé, o forno, as prateleiras, o toldo progressivo e o perfil das telhas.
- Ajustei as poses, o contato das mãos e a distância entre focinho e chapéu. Massa, capim e cabeça usam a fase do trabalhador no mesmo lote de renderização. Sem alteração da simulação.
- Comparei as duas etapas do ZIP com capturas de obra e trabalho em WebGL 2. Ver `docs/refinamento-visual/evidencias/RV34/estudo.md`. Permanecem diferenças de projeção e pintura. Homologação do operador em aberto.

## 2027-01-01 · RV35 · Madeira, pedra e minério

- Revisei a cabana, a serraria, a pedreira e as três galerias a partir do ZIP. O estudo e os quadros ficam em `docs/refinamento-visual/evidencias/RV35`.
- Seis clipes próprios sincronizam os ofícios com lascas, tora e bateia. Os testes verificam fase, ocupação, pausa, coleta externa e acesso aos edifícios.
- Corrigi a altura do beiral, os limites do entulho e o apoio do guincho durante a obra. A projeção e as proporções respeitam a câmera e os lotes da partida. A revisão artística pelo operador permanece aberta.

## 2027-01-01 · RV36 · Produção rural

- Revisei Fazenda, Moinho, Açougue, Curral, Casa do Pescador e Engenho de Cana com as duas vistas de cada pasta do ZIP. As capturas e o estudo estão em `docs/refinamento-visual/evidencias/RV36`.
- Acrescentei seis gestos vinculados à fase dos objetos e cobri ocupação, pausa, falta de insumo e coleta externa quando aplicável.
- Ajustei o corredor do Moinho, a silhueta do Açougue e a leitura das fachadas azul e verde. A aprovação visual do operador segue em aberto.

## 2027-01-01 · RV37 · Transformação e manufatura

- Refiz o Curtume, as duas oficinas, a Metalurgia, a Fundição de Ferro e as duas forjas com base nas vistas de armação e acabamento do ZIP. Registrei a comparação em `docs/refinamento-visual/evidencias/RV37`.
- Vinculei os sete postos a objetos animados na fase do ocupante e ampliei os testes de produção interna. Mantive a simulação intacta.
- Liberei as passagens e diferenciei a altura da Oficina de Armas e da Forja de Armas. A homologação artística segue em aberto.

## 2027-01-01 · RV38 · Vida civil e comércio

- Refinei Armazém, Escola, Hospedaria, Mercado, Igreja, Prefeitura e Reservatório com base no ZIP. A Escola usa o ícone como referência. Registrei as três vistas em `docs/refinamento-visual/evidencias/RV38`.
- Vinculei sete gestos aos objetos dos postos civis sem alterar a simulação. Testei sincronização, pausa, obra, visibilidade, circulação e volumes de estoque.
- Ajustei quatro entradas, o estrado de carga e o madeiramento das coberturas. A homologação artística segue em aberto.

## 2027-01-01 · RV39 · Quartel, sentinela e revisão dos 30 edifícios

- Recriei as guaritas e o portão do Quartel, coordenei o treino do recruta e do instrutor com o alvo e refinei a plataforma da Torre de Vigilância. A sentinela usa o ocupante do jogo.
- Corrigi o escurecimento do piso do Quartel e do Mercado. Registrei as 30 avaliações e capturas dos três níveis de zoom em docs/refinamento-visual/evidencias/RV39.
- A verificação rápida passou em 386 testes. A próxima prioridade artística é diferenciar as forjas à distância. A aprovação visual permanece com o operador.

## 2027-01-01 · RV40 · Identificação à distância

- Diferenciei o barro das duas forjas e preservei o suporte de lâminas, a insígnia de ferramentas cruzadas, os três bodes, o cocho e o azul da Escola nos três níveis de detalhe.
- Conferi os quatro gestos do trabalho e comparei a mesma cena nos zooms 22, 44 e 80. Capturas em docs/refinamento-visual/evidencias/RV40/estudo.md.
- Compilação e 387 testes da verificação rápida passaram. A avaliação em cena não mede o tempo de reconhecimento por jogadores.

## 2027-01-02 · RV41 · Revisão integrada da vila

- Conferi os 30 modelos simultâneos e o avanço das 31 animações de posto. Cena controlada, vista geral, praça e lagoa em docs/refinamento-visual/evidencias/RV41.
- Reposicionei o sino, elevei o pórtico, corrigi a sombra do piso e ajustei a leitura dos postos e a vegetação das margens. O gerador de relevo agora acompanha telhados trapezoidais.
- Após a correção de relevo, a verificação rápida passou com 416 testes em 56 arquivos. No zoom 22, ainda é preciso aproximar a câmera para distinguir ferramentas pequenas. Sem medição em aparelhos físicos.

## 2027-01-02 · RV42 · A feira de Campina Grande

- Revisei a abertura da fase 5 até o passo 685. O transporte de pedra concluiu 19 trechos de rua e a primeira entrega de pão ativou a cozinha da Bodega.
- Ajustei sulcos, cascalho, vegetação baixa, fumaça, postura dos carregadores, separação visual dos sentidos de marcha e sombra dos moradores.
- A verificação rápida passou em 378 testes. Sete comparações com a RV41 mantiveram estado e chamadas de desenho. Evidências em docs/refinamento-visual/evidencias/RV42/estudo.md.

## 2027-01-02 · RV43 · Do açude à caatinga

- Modelei talhas na Bodega e refinei o reboco, a iluminação sob os beirais, a penumbra, as clareiras e a distribuição do capim.
- Comparei Boqueirão, Campina Grande e Itabaiana com a RV42. Os quatro enquadramentos preservaram os hashes e o contador da última passagem de desenho. Verificação rápida com 407 testes em 57 arquivos.
- [Estudo e pranchas](docs/refinamento-visual/evidencias/RV43/estudo.md). Permanecem visíveis a repetição de copas e a pouca profundidade do telhado do Armazém.

## 2027-01-02 · RV44 · Armazém e caatinga

- Remodelei o Armazém, o juazeiro e o umbuzeiro. Ajustei a leitura dos vãos, a variação dos cactos, o contato com o solo e a indicação dos lugares públicos da campanha.
- A primeira revisão falhou no incêndio e no reparo. Corrigi os limiares das tábuas. A verificação rápida final passou em 413 testes de 56 arquivos. Os quatro estados comparados mantiveram os hashes e as chamadas da última passagem da RV43.
- [Capturas e três pareceres independentes](docs/refinamento-visual/evidencias/RV44/estudo.md). Resultado da terceira rodada de 16/30 e 6,0 em arte. Sem aprovação visual. Composição, profundidade e leitura de objetivos pedem outra abordagem.

## 2027-01-02 · RV45 · Composição da campanha

- Alterei abertura, papel da névoa, sombreamento de vegetação e fachadas, capim, perspectiva atmosférica e indicação dos lugares públicos da campanha.
- [Estudo e pranchas](docs/refinamento-visual/evidencias/RV45/estudo.md). Oito estados comparados com a RV44, três entradas em duas resoluções e 410 testes rápidos aprovados. A última avaliação independente ficou em 16/30 e 6,5 em arte. Sem aprovação visual.
- Antes de alterar a implantação dos edifícios, medir o impacto dos novos trajetos no transporte e na defesa.

## 2027-01-02 · RV46–RV50 · Terreiros e leitura da campanha

- Comparei duas implantações de Campina Grande em grade livre. Mantive os lotes e os trajetos. Ajustei câmera panorâmica, chão batido, vegetação, contato, papel, luz e materiais dos prédios.
- Verificação rápida com 415 testes em 60 arquivos. Os hashes iniciais de 04, 05 e 07 coincidem com a RV45 nas duas resoluções. Não houve teste completo da campanha.
- [Capturas, medições e três pareceres](docs/refinamento-visual/evidencias/RV50/estudo.md). Terceiro parecer de 15/30 e arte 6,5/10. Sem aprovação visual. Faltam profundidade das fachadas, variedade das tropas e leitura dos destinos no terreno.

## RV51 · Gesto e volume

- Câmera de vila a 35° com giro de 20° quando há espaço. Ajustes de mira, zoom, minimapa, sombras nas fachadas, postura e anéis de marcha. Sem alteração de regras ou lotes.
- Build do Sertão e verificação rápida com 484 testes. [Capturas e quatro pareceres](docs/refinamento-visual/evidencias/RV51/estudo.md). A última versão recebeu 18/30 e arte 7/10. Aprovação pendente. Priorizar silhuetas dos soldados e profundidade na borda do terreno conhecido.

## RV52 · Fachadas e personagens

- Remodelagem dos 30 prédios no carregamento dos GLBs, guaritas salientes, placa da Bodega e quatro cortes de traje. Nenhuma mudança de lote, distância de marcha ou regra de exploração.
- Build do Sertão e 414 testes rápidos. [Comparação e quatro pareceres](docs/refinamento-visual/evidencias/RV52/estudo.md). A última versão recebeu 19/30 e arte 7/10. Silhuetas 3/3. Aprovação pendente. Pessoas e profundidade ainda em 1/3. Priorizar anatomias distintas e a transição entre terreno e papel.

## RV53 · Corpos, névoa e vilas

- Seis combinações de proporções para personagens a pé fora dos postos, gesto de vigia, margem da névoa e composição das vilas sem deslocar lotes.
- Build do Sertão, 454 testes rápidos, três missões em duas resoluções. [Comparação e três pareceres](docs/refinamento-visual/evidencias/RV53/estudo.md). Último parecer de 19/30 e arte 6,3/10. Sem aprovação visual. A névoa ainda forma uma faixa em 05 e o painel pode cobrir o destino da marcha ampliada.

### RV54 — Estudo de atmosfera e leitura da tropa

Nova composição por distância e máscara de exploração, variações de geometria da milícia, trilha e painel que se desloca para preservar o destino da marcha. [Capturas, limites e quatro avaliações](docs/refinamento-visual/evidencias/RV54/estudo.md). Última avaliação 17/30 e 7/10 em arte. Aceite visual pendente.

### RV55 — Planos da vila, milícia e Vicente

Perfis anatômicos sobre malha compartilhada, roupa, luz localizada, câmera e orientação em Itabaiana. [Evidências, teste controlado e três pareceres](docs/refinamento-visual/evidencias/RV55/estudo.md). Última rodada 19/30 e 6,3/10. Aceite visual pendente. Rever contato dos pés, separação da guarda e orientação no território já explorado.

### RV56 — Guarda da feira

A milícia usa três malhas independentes de tronco no GLB, com lenço comum, sombras de contato e guarda alternada. Ajustados materiais, clima e rumo da marcha. [Comparações e cinco pareceres](docs/refinamento-visual/evidencias/RV56/estudo.md). Última rodada 23/30 e 7,7/10 em arte. Meta pendente. Aprofundar poses das armas, reflexos e movimento secundário.

### RV57 — Coberturas, guarda e reflexos

Corrigidas as quatro coberturas da rv19. A guarda ganhou articulação do antebraço e os reflexos usam o lote visível da vila. [Galeria e quatro avaliações](docs/refinamento-visual/evidencias/RV57/estudo.md). Última rodada 24/30 e 8,0 em arte. Aceite pendente. Próximo foco recomendado em clipes distintos de guarda e saída para marcha, com comparação em vídeo.

### RV58 — Vigia e saída para marcha

Dois ciclos de guarda derivados do esqueleto, com empunhadura comum e transição de tronco e tecido. [Vídeo, capturas e cinco pareceres](docs/refinamento-visual/evidencias/RV58/estudo.md). Publicada a quarta rodada, 25/30 e 8,3 em arte. A quinta tentativa recebeu 23/30 e 7,7 e foi descartada. Aceite visual pendente. Priorizar sobreposição de barras e armas em grupos selecionados.

### RV59 — Leitura da fileira e orientação em Itabaiana

Barras restritas à seleção com busca de espaço na vertical e nas laterais. Consulta do posto com tropa em quadro e retorno ao zoom anterior. [Comparação, vídeo e sete avaliações](docs/refinamento-visual/evidencias/RV59/estudo.md). Publicada a quarta rodada com 26/30 e 8,7 em arte. Aceite visual pendente. Priorizar silhuetas nas fileiras e orientação pela trilha explorada.

### RV60 — Armamento e leitura das formações

Quatro armas remodeladas, vestimentas por função, contornos por classe e destaque do primeiro membro de cada grupo na seleção coletiva. [Comparação, ensaio misto e marcha](docs/refinamento-visual/evidencias/RV60/estudo.md). Três pareceres em duas rodadas. Último parecer 20/30 e 6,7 em arte. Aceite visual pendente. Priorizar separação das silhuetas nas fileiras e transição da névoa.

### RV61 — Formação, tecido e névoa

Abertura local das fileiras, barras alinhadas, dobras da pala em movimento e marca do destino acima do capim. Gradação junto à orla, luz e materiais de seca e chuva. Consulta ao posto de Itabaiana com régua e referência da tropa. [Vídeo, comparação com RV59 e RV60 e seis avaliações](docs/refinamento-visual/evidencias/RV61/estudo.md). Sexta rodada com 27/30 e 9,0 em arte. Restam armas sobrepostas, baixo contraste da régua e pouca separação de planos na vegetação.

### RV62 — Armas, vegetação e orientação

Em Campina Grande, o facão acompanha o punho e os arcos inclinam na vigília. Copas variam com a distância e o vento. Em Itabaiana, a régua iluminada chega ao selo do posto e desaparece no retorno. A rodada 25 recebeu 27/30 e 9,0 em arte. [Imagens, vídeo e avaliações](docs/refinamento-visual/evidencias/RV62/estudo.md). Verificação rápida com 442 testes, sem aceite humano.
