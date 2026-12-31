# HANDOFF — Piancó: Ferro e Mandacaru (cangaço-game)

> **Atualização de 2026-12-29.** A reconstrução em Three.js vive no ramo `3d/reconstrucao-sertao`. Para continuar esse trabalho, leia
> `docs/propostas/2026-12-29-pendencias-para-continuar.md`: o estado, o que falta, a ordem e as regras do operador. O texto abaixo é de outubro e descreve o jogo 2D.

Passagem do Claude Code para o ChatGPT/Codex, em 2026-10-17, no commit da `main` em que este arquivo entrou. Leia este
arquivo primeiro; ele aponta para o resto. **O `CLAUDE.md` continua sendo a lei do projeto**: as três invariantes, o
fluxo de sessão, a Definition of Done e as camadas de teste valem para qualquer agente.

## 1. O jogo em uma página

- RTS de vila e guerra no sertão da Paraíba, por volta de 1930, inspirado em *Knights and Merchants* (1998). Roda no
  browser. Projeção top-down 3/4 sobre grid **ortogonal** (não isométrico).
- O jogador **não controla civis**: põe planta de prédio, rua e roçado; os civis (serf carrega, obreiro constrói,
  ofícios produzem) trabalham sozinhos pelo JobBoard. Só militar recebe ordem direta.
- Modos: jogo livre (mapa `sertao-128`), escaramuça contra a IA e a campanha de 10 fases (`data/campanha/`).
- Ids neutros em inglês na sim (`serf`, `woodcutters`, `tree_trunk`); os nomes do jogador vêm de
  `data/theme-sertao.json` ("Carregador", "Casa do Lenhador", "Tora").

## 2. Arquitetura (o mínimo para não quebrar nada)

```text
src/sim/      simulação determinística, TypeScript puro (sem desenho, window, Math.random, Date.now)
  tick.ts       step(state, comandos) -> state: a única porta
  state.ts      o GameState inteiro, serializável em JSON
  commands.ts   os comandos do jogador (união discriminada)
  systems/      um arquivo por sistema (especialistas = ofícios, serfs, laborers, combate, ia, fase, ...)
  jobs.ts       JobBoard: tarefa, claim atômico, reserva e release
  rng.ts        RNG semeado (mulberry32): todo sorteio sai de state.rng
  data/         carregador de data/*.json: converte segundos em ticks UMA vez, no carregamento
src/three/sertao/  o desenho em Three.js: lê o estado e desenha; nunca escreve no GameState (página: index.html)
src/tela/     o que a tela usa fora do Three.js: diagnóstico, som, minimapa, medidores
src/ui/       HUD e painéis em HTML/CSS; emite comandos
src/input/    mouse e teclado -> comandos (não importa sim/state)
data/         todo número de jogo (custo, tempo, receita, alcance) e a config de tela
assets/       sprites (o que o jogo carrega), base/ (master e registro da geração), manifest.json
tests/        Vitest headless da sim e das regras puras de tela
tools/        roteiros de tela (tools/shots), geradores, travas e portões
```

- 10 Hz fixos; toda duração em ticks dentro da sim. Escala de tempo em `data/time.json` (economia 2,0).
- Feature que toca `src/sim/` e o desenho (`src/three/sertao/`, `src/tela/`) juntos precisa de nota "feature de integração" no item do `BUILD_PLAN.md`
  antes do código.
- ~42 mil linhas de TypeScript em `src/`. Dependência de runtime: `three`. O 2D em Phaser saiu em 31/12/2026 (tag `arquivo/jogo-phaser`).

## 3. Como trabalhar

```bash
npm run dev                 # jogo em http://localhost:5173 (use ?semNevoa, ?pausado, ?campanha=fase-01-pianco, ?livre)
npm run verify:rapido       # a cada commit e antes de todo push (typecheck, lint, dados, testes ligados ao que mudou)
npm run shot -- <roteiro>   # roteiro de tela em tools/shots/<roteiro>.js; capturas em screenshots/
npm run verify              # completo: só no fechamento de um bloco (~2,5 min)
npm run test:longo          # suíte longa, sozinha na máquina; grava o selo
npm run shot:todos          # todos os roteiros (~45 min); só no fechamento
```

Armadilhas já pagas:
- **Nunca** `npm run verify:rapido | tail && git commit`: o código de saída vira o do `tail` e o commit sai vermelho.
  Redirecione para arquivo e confira `$?`.
- Só um teste por vez na máquina: tudo passa por `tools/trava-de-testes.js` (`node tools/trava-de-testes.js npx vitest
  run <arquivo>` para teste avulso).
- O hook `pre-push` recusa push sem selo do HEAD (`.verify-rapido-ok`).
- Arquivos em CRLF: script de edição que procura texto com `\n` não acha a âncora.
- Testes lentos estouram o teto de 5 s sob carga (F24a, F17f, LOTE3): rode de novo isolado antes de concluir que quebrou.
- Pouca memória livre derruba roteiros de tela (erro de áudio do Chromium, falha antes do roteiro): rode um de cada vez.
- Regra de aceite: o critério entra no `BUILD_PLAN.md` num commit próprio, **antes** do código. Id novo pelo conteúdo,
  `<FASE>-<ÁREA>-<NOME-CURTO>` (ver `docs/siglas.md`).

## 4. Onde está cada coisa escrita

| Arquivo | Para quê | Tamanho |
|---|---|---|
| `CLAUDE.md` | regras do projeto | 560 linhas, ler inteiro |
| `docs/GDD.md` | mecânicas | 1 000 linhas |
| `BUILD_PLAN.md` | a fila e o aceite de cada item; o fim do arquivo é o mais recente | 11 mil linhas: leia a partir de `I-TELA-ANIMACAO-FORA-DE-SINCRONIA` |
| `PROGRESS.md` | os contratos vigentes, o estado e as perguntas abertas; cada sessão acrescenta no fim | ~470 linhas, ler inteiro |
| `docs/historico/PROGRESS-2026-09-a-2026-10-17.md` | o diário antigo (22 mil linhas) | consultar por busca |
| `BUGS.md`, `BALANCE_LOG.md`, `IDEIAS.md` | bugs abertos, números a girar, ideias congeladas | curtos |
| `docs/REVISAO-DOS-TESTES.md` | a revisão dos testes; as propostas 1 e 2 já entraram | — |
| `docs/REVISAO-DA-ARQUITETURA.md` | a sujeira do último mês: o que foi limpo e o que espera decisão | — |
| `docs/specs/multiplayer/` | o multiplayer (fase J) especificado fase a fase, pronto para construir; comece pelo README de lá | — |
| `skills/pianco-*` | o contrato de arte: perspectiva, luz, proporção, prompts | ler antes de gerar arte |
| `assets/base/<id>/geracao.json` ou `registro.json` | prompt e ferramenta de cada arte | — |

## 5. O estado em 2026-10-17

Entregue hoje (tudo com teste, roteiro e captura; detalhe no fim do diário antigo, `docs/historico/`):
- o botão **Desfazer** apaga rua e também obra não terminada;
- roça de milho, canavial, moinho e padaria liberados desde a fase 1 em toda a campanha; o pescador na 4;
- a fase 1 começa com 12 cabras (e 18 pães);
- o lenhador só corta **juazeiro verde**: nunca cacto, e nunca árvore seca (no pico da seca, nada); a espécie e a seca
  viraram regra da sim (`src/sim/caatinga.ts`), e a tela lê as mesmas funções;
- o lenhador **planta em chão limpo sorteado** ao alcance (grama ou areia, sem nada, longe de prédio e rua), até 20
  juazeiros por casa, e nunca a 10 tiles ou menos de um armazém, a vila (`data/resources.json: tipos.tree.reposicao.chaoLimpo`);
- quatro enfeites novos só na fase 1 (cupinzeiro, galhada seca, potes de barro, caveira de boi no mourão);
- o militar andando olha para onde vai;
- a IA defende o prédio atacado mesmo longe das posições;
- o **visual premium** (barra da tropa embaixo, sombras de contato, gradação de cor) é o padrão no jogo e nas campanhas;
  `?semPremium` desliga;
- a respiração do serf ficou sutil (tronco 1 px, 1,5 fps), sem geração;
- o trabalho dos ofícios aparece no próprio prédio nos 18 prédios de ofício.

## 6. O que está aberto

Esperando decisão do operador (perguntas em aberto no `PROGRESS.md`):
1. O **umbuzeiro** conta como árvore cortável? Hoje não (`tipos.tree.especies.cortaveis`).
2. A **madeira** caiu bastante (só juazeiro, nada na seca): pode pedir giro de números, em lote, no `BALANCE_LOG.md`.
3. Homologar: os quatro enfeites novos, a árvore caída e o maciço com veios (arte do Codex), o chão natural da fase 1, a
   respiração sutil do serf.
4. As propostas 3 e 4 da `docs/REVISAO-DOS-TESTES.md` e a lista "Para decidir" da `docs/REVISAO-DA-ARQUITETURA.md`.

Fila que ficou para trás (do pedido do operador de 2026-10-17):
- respiração sutil nas outras 28 unidades: o script `tools/respiracao-sutil.mjs` já faz sem geração, se aprovada; com os
  civis pintados chegando (abaixo), talvez não valha mais;
- o serf carregando com a pose nova; a obra subindo em ordem nas outras casas (hoje só a cabana do lenhador,
  `data/obra-revelacao.json: ordemDeConstrucao`); variações de rosto.

Fechamento do bloco: **não rodou** (`verify` completo, `test:longo`, `shot:todos`). Faça antes de marcar qualquer chave
em `test-results.json` ou de criar a tag de teste para o operador jogar.

## 7. Branches e worktrees

- `main`: tudo entregue, limpa.
- `codex-unidades-pintadas` (worktree `../cangaco-game-codex-unidades-pintadas`): o piloto dos civis pintados pelo
  ChatGPT (serf e obreiro), com prévia opt-in no jogo. É o trabalho em curso do ChatGPT.
- worktree `../cangaco-game-verifica-base-pintados` (HEAD destacado na `main`): criado na mesma frente; não é do Claude.
- `cangaco-game-3d`: o piloto 3D (Blender) que o operador revogou; fica só como registro, não mesclar.
- Antes de remover uma worktree, confira se o `node_modules` dela é junção para o da `main`: remover sem desfazer a
  junção apaga o `node_modules` do projeto.
