# Multiplayer — especificação para construir (SDD)

Plano de origem e decisões do operador: `docs/planos/2026-10-18-multiplayer.md`. Aqui está o **como**, fase a fase,
pronto para um agente (Sonnet 5.5) construir sem precisar redescobrir o projeto.

## Como usar (para o agente)

1. **Uma spec por sessão.** Comece cada sessão nova lendo, nesta ordem: `CLAUDE.md`, este README, a spec da vez. Não
   leia o `PROGRESS.md` inteiro (o topo basta) nem faça varredura larga do código: a spec já diz arquivo e linha.
2. **A spec é o aceite.** Ela foi escrita e commitada antes do código (CLAUDE.md §6, item 10). Não reescreva aceite.
   Se um aceite se mostrar impossível ou errado, **pare**, escreva o motivo em `PROGRESS.md` (`## Perguntas em
   aberto`) e passe para a próxima tarefa que não dependa dele.
3. **Tarefas na ordem.** Cada tarefa tem "pronto quando". Faça TDD: o teste da tarefa primeiro, vermelho, depois o
   código. Um commit por tarefa ou por grupo pequeno, sempre com `npm run verify:rapido` verde **conferindo o código
   de saída** (nunca `npm run verify:rapido | tail && git commit`: o pipe esconde a falha).
4. **Fechamento da fase:** `npm run verify` (completo) uma vez no fim da fase, o item marcado no `BUILD_PLAN.md`, uma
   entrada curta no `PROGRESS.md` (o que foi feito, o que foi medido, o que ficou aberto).
5. **Testes rodam sob a trava** (`node tools/trava-de-testes.js npx vitest run <arquivo>`), nunca `npx vitest` direto.
6. **Nunca:** `Math.random`/`Date.now` em `src/sim/`; `phaser` em `src/sim/`; número de balanceamento em `.ts`;
   `git push --force`; deploy no servidor do operador sem ele pedir (é ação externa).

## Ordem e dependências

```
M0 gravação + hash ─┬─> M1 lado do comando ──> M3 dois jogadores sem rede ──> M4 sala e servidor ──> M5 robustez ──> M6 até quatro
                    └─> M2 determinismo entre navegadores ─────────────────────^
```

| Fase | Spec | Ids no BUILD_PLAN | Pode começar |
|---|---|---|---|
| M0 | `M0-gravacao-e-hash.md` | J-SAVE-GRAVACAO-E-HASH | já |
| M1 | `M1-lado-do-comando.md` | J-SAVE-LADO-DO-COMANDO | depois do M0 **e** de a branch `codex-unidades-pintadas` entrar na `main` (os dois mexem no `src/main.ts`) |
| M2 | `M2-determinismo-entre-navegadores.md` | J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES | depois do M0 (em paralelo ao M1) |
| M3 | `M3-dois-jogadores-sem-rede.md` | J-SAVE-DOIS-JOGADORES-SEM-REDE | depois do M1 e do M2 |
| M4 | `M4-sala-e-servidor.md` | J-ENTREGA-SERVIDOR-DE-SALA, J-TELA-SALA-POR-LINK, J-ENTREGA-SERVIDOR-NA-OCI | depois do M3 |
| M5 | `M5-robustez.md` | J-SAVE-JUIZ-NO-SERVIDOR, J-SAVE-VOLTAR-PARA-A-PARTIDA, J-TELA-PAUSA-E-DESISTENCIA | depois do M4 |
| M6 | `M6-ate-quatro-jogadores.md` | J-COMBATE-TIMES-E-QUATRO-LADOS, J-TERRENO-MAPAS-PARA-QUATRO | depois do M5 e da medida da tarefa 1 do M6 |

**Fase J** é a letra nova do multiplayer (`docs/siglas.md` vai até a I). Módulos usados, todos da lista fechada:
`SAVE` (determinismo, gravação, sincronia), `ENTREGA` (servidor, build e publicação), `TELA` (sala, mensagens),
`COMBATE` (vitória e times), `TERRENO` (mapas).

## Decisões fixas (do operador, 2026-10-18)

- Lockstep de comandos com servidor de **retransmissão próprio**, numa máquina dele na **OCI** (4 vCPU, 24 GB).
- **Atraso de entrada de 200 ms:** o comando dado no tick T vale no tick T+2.
- Cada vaga da sala é **humano ou IA**, à escolha de quem cria a sala.
- **Sala por link:** `https://<domínio>/sala/<CÓDIGO>`, para compartilhar com amigos.
- 1x1 primeiro; até 4 jogadores no M6. A campanha continua só para um jogador.

## Glossário

| Termo | Significado |
|---|---|
| lado | o dono de prédio e unidade na sim (`number`; `LADO_DO_JOGADOR = 0`, `LADO_DA_IA = 1`, `src/sim/state.ts:534,537`) |
| lado local | o lado que **esta** máquina controla; só tela, UI e sessão o conhecem, nunca a sim |
| turno | o pacote com os comandos de **todos** os lados para um tick, na ordem que o servidor fixou |
| checkpoint | um tick múltiplo de `hashACadaTicks` em que cada máquina calcula e manda o hash do estado |
| desync | duas máquinas com hash diferente no mesmo checkpoint |
| gravação | o estado inicial + a lista `(tick, comandos)`; reproduzir a gravação refaz a partida |
| juiz | a cópia da sim que o servidor roda por sala (M5) |
