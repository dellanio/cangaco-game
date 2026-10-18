# Plano: modo multiplayer (1x1 primeiro, até 4 depois)

Pedido do operador (2026-10-18): "montar um planejamento para a construção do modo multiplayer. A ideia inicial é 1x1,
mas futuramente, se não pesar muito, permitir até 4 jogadores."

Este documento é **proposta**. Nada entra no `BUILD_PLAN.md` antes do sim do operador às decisões da seção 6.

## 1. O modelo: lockstep de comandos

Cada máquina roda a simulação inteira. Pela rede só passam os **comandos** dos jogadores, nunca o estado. Todos aplicam
os mesmos comandos no mesmo tick e chegam ao mesmo estado. É o modelo dos RTS clássicos (Age of Empires, StarCraft, o
KaM Remake) e o único que cabe num RTS com centenas de unidades: mandar o estado a cada tick custaria megabytes por
segundo; mandar comandos custa alguns bytes por clique.

**O projeto já nasceu para isso.** As três invariantes do CLAUDE.md §2 são exatamente o que o lockstep exige:

| O lockstep exige | O que já existe (conferido no código) |
|---|---|
| tick fixo | 10 Hz, `data/time.json`; acumulador em `src/laco.ts:81-104` |
| a entrada só por comando | 23 tipos em `src/sim/commands.ts`; todo clique passa por `sessao.enviar` (`src/main.ts:184`) e cai numa fila drenada por tick (`src/sessao.ts:43-60`) |
| aleatório igual em todas as máquinas | RNG semeado no próprio estado (`GameState.rng`, mulberry32); nada de `Math.random`/`Date.now` em `sim/` |
| a IA também determinística | `sistemaDaIA` roda dentro do `step` (`src/sim/tick.ts:245`), na ordem fixa dos lados |
| estado serializável | `src/sim/save.ts` |

## 2. O que falta (as lacunas, medidas)

1. **O comando não diz de quem é.** Nenhum dos 23 tipos carrega o lado do autor. `PlaceBlueprint` põe o prédio sempre
   no `LADO_DO_JOGADOR` (`src/sim/systems/build.ts:51`); `MoveUnits` não confere de quem é a tropa (quem filtra é a UI,
   `src/main.ts:256,287`). No multiplayer, o lado do autor entra no envelope do comando e **a sim** recusa mexer no que
   não é dele.
2. **"O jogador" é uma constante.** `LADO_DO_JOGADOR = 0` aparece ~55 vezes em `src/sim` (mais em `nevoa.ts`,
   `selectors.ts`, `systems/fase.ts`, `partida.ts`, `quartel.ts`). Ela vira duas coisas: dentro da sim, um parâmetro (o
   lado do comando, o lado da névoa); fora dela, o "lado local" de cada máquina, que só a tela e a UI usam.
3. **Matemática que pode divergir entre navegadores.** `Math.cos` e `Math.hypot` **não** têm resultado garantido igual
   entre motores (V8 no Chrome/Edge, SpiderMonkey no Firefox, JavaScriptCore no Safari); `Math.sqrt` tem (é IEEE,
   arredondamento exato). São só 5 chamadas, todas em combate e marcha (`src/sim/combate.ts:128,153,156`,
   `src/sim/systems/marcha.ts:56`), mas uma delas decide se o tiro acerta. Trocam-se por `sqrt` e por comparação sem
   trigonometria (ou tabela fixa). Diferença de um bit no acerto de uma flecha vira, 10 minutos depois, duas partidas
   diferentes.
4. **Não há hash do estado, nem gravação de comandos.** Existe hash só dos dados e do mapa. Sem hash periódico, uma
   divergência (desync) aparece como "a tropa dele está num lugar e a minha noutro", sem como achar o tick.
5. **A névoa e a vitória assumem um humano.** A névoa tem estrutura por lado, mas só o jogador ganha entrada
   (`src/sim/nevoa.ts:248,263`); a vitória é "o jogador caiu / todos os lados da IA caíram" (`src/sim/partida.ts:36-43`).
6. **Não há rede.** A única dependência é o Phaser.

## 3. As fases

Cada fase fecha sozinha, com aceite verificável sem humano olhando (como o resto do projeto). As fases M0 a M3 **não
precisam de rede** e já servem ao jogo solo.

### M0 — Gravação de partida e hash do estado (vale para o solo também)
- O laço grava `(tick, comandos)` de toda a partida; um `replay` roda a sim de novo a partir da semente e da gravação.
- Um hash do estado (FNV-1a sobre a serialização canônica) a cada N ticks.
- **Aceite:** uma partida jogada por roteiro, gravada e reproduzida, dá o mesmo hash em todo checkpoint; e a mudança de
  um comando gravado muda o hash (a guarda acusa).
- **Ganho imediato:** relato de bug vira um arquivo de replay, e o "não reproduzo" acaba.

### M1 — O comando com autor, e o lado como parâmetro (sim)
- Envelope `{ lado, comando }`. A sim confere a posse: tropa, prédio e distribuição só do próprio lado.
- `LADO_DO_JOGADOR` sai das regras da sim (fica como padrão do jogo solo). A névoa ganha entrada por lado humano.
- **Aceite:** num `step` com dois lados humanos, cada um constrói, treina e marcha só o que é seu; o comando com lado
  alheio é recusado; o jogo solo dá o mesmo hash de antes (o replay do M0 é a prova de não-regressão).

### M2 — Determinismo entre navegadores
- Troca das 5 chamadas de `Math`; revisão das ordenações (`sort` de string sem comparador é estável e igual em todos
  os motores, mas a revisão confirma) e da ordem de iteração.
- **Aceite:** o mesmo replay roda no Chromium, no Firefox e no WebKit (os três vêm com o Playwright, que o projeto já
  usa) e o hash bate em todos os checkpoints, numa partida de 20 min de jogo com combate.

### M3 — Dois jogadores no mesmo processo (sem rede)
- Um transporte "de mentira" liga duas sessões na mesma página: cada uma manda seus comandos para a outra, com atraso
  de entrada (os comandos do tick T valem no tick T+2, ou seja, 200 ms, que num RTS não se sente).
- **Aceite:** duas sessões, cada uma com seu lado, jogam 10 min por roteiro e terminam com o mesmo hash; com um atraso
  artificial de rede, o jogo espera em vez de divergir.

### M4 — Rede e sala (o 1x1 jogável)
- Um servidor pequeno de **retransmissão** (Node + WebSocket): ele não roda a sim, só ordena e repassa os comandos e
  marca o tick. Sala com código ("entre na sala 4F2K"), escolha de facção e de mapa, botão "pronto".
- Hospedagem barata (Fly.io, Render ou um Durable Object da Cloudflare); custo de banda desprezível.
- **Aceite:** dois navegadores em máquinas diferentes jogam uma escaramuça 1x1 até a vitória, sem desync, com os
  hashes conferidos pelo servidor.

### M5 — Robustez
- Desync detectado: o servidor compara os hashes e, se divergirem, para a partida e salva os dois replays para análise.
- Queda de conexão: o jogador volta e recebe o save + os comandos desde então (o M0 dá isso de graça).
- Pausa por pedido, velocidade combinada (1x/2x/3x igual para todos), desistência.

### M6 — Até 4 jogadores
- Mapas para 3–4 vilas, times (2x2) ou todos contra todos, vagas de IA para completar a sala.
- **O peso:** no lockstep, a rede não cresce com o número de unidades, só com o de cliques. O que pesa é a sim, que
  cada máquina roda inteira: 4 vilas são ~2x a carga de hoje (jogador + IA). Antes de abrir o M6, mede-se o tempo de
  tick com 4 vilas cheias na máquina mais fraca que se quer suportar. A máquina mais lenta dita o ritmo de todos.

## 4. Riscos

| Risco | Tamanho | Mitigação |
|---|---|---|
| Desync por algo não previsto (float, ordem de iteração, código novo que esquece a regra) | o maior | hash por checkpoint desde o M0; o teste dos três navegadores fica no `verify` |
| Código novo voltar a usar `LADO_DO_JOGADOR` dentro da sim | médio | guarda automática, como as que proíbem `Math.random` em `sim/` |
| Máquina lenta segurando a partida | médio | medir no M6; limitar o tamanho do mapa para 4 |
| Trapaça | baixo para jogo entre amigos | no lockstep cada máquina tem o estado inteiro: dá para revelar o mapa. Proteção séria pede servidor autoritativo, que é outro projeto; não recomendo agora |
| A campanha | — | fica solo; multiplayer é escaramuça |

## 5. Tamanho estimado

Em sessões de trabalho de agente, no ritmo deste projeto (hipótese, não medida):

| Fase | Estimativa |
|---|---|
| M0 gravação + hash | 1–2 |
| M1 autor + lado como parâmetro | 3–5 (a maior: mexe na sim inteira) |
| M2 determinismo entre navegadores | 1–2 |
| M3 dois jogadores sem rede | 2 |
| M4 rede + sala | 3–4 |
| M5 robustez | 2–3 |
| **1x1 completo** | **~12–18** |
| M6 até 4 jogadores | 3–5, mais os mapas |

## 6. Decisões do operador (antes de abrir o M0)

1. **Rede:** servidor de retransmissão (recomendado: funciona atrás de qualquer roteador, e o mesmo serve para 4) ou
   ponto a ponto por WebRTC (sem servidor de jogo, mas ainda precisa de um servidor para apresentar os dois, e falha em
   algumas redes)?
2. **Hospedagem** do servidor: onde, e quem paga (o custo esperado é perto de zero para poucas salas).
3. **Atraso de entrada:** 200 ms (recomendado) ou 300 ms (mais folga para internet ruim)?
4. **No 1x1 entra IA?** Só humano contra humano, ou também 1 humano + 1 IA contra outro humano?
5. **Ordem com o resto da fila:** o M1 mexe na sim inteira. Vale fazê-lo antes de outras features grandes de sim, para
   não refazer; as de arte e tela não conflitam.
