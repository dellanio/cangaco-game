# Revisão da arquitetura: a sujeira do último mês (2026-10-17)

Pedido do operador: "faça uma revisão geral da arquitetura do projeto com relação a sujeiras deixadas por nós durante
esse último mês". Varredura de `src/`, `data/`, `assets/`, `tools/`, `tests/` e `docs/`, com evidência por `grep` e
`git ls-files`.

**A arquitetura em si está sã.** A simulação continua pura e determinística (guardas automatizadas: `sim/` sem
`phaser`, sem `Math.random`, sem `Date.now`), o render não escreve no estado, os números vivem em `data/`, e as
fronteiras `input/` e `render/` contra a sim são verificadas por teste (F04, F06, F07). A sujeira é de acúmulo, não
de desenho.

## Limpo nesta sessão (commit `chore: limpeza`)

| O quê | Onde | Evidência |
|---|---|---|
| Regras de CSS repetidas | `src/ui/estilo.css` | as quatro imagens das abas estavam 3 vezes (linhas 281, 788, 850) e a do botão desabilitado 2 vezes; ficou a última cópia de cada, a que vale |
| Código sem uso | `troncosACaminho` (render/corte-da-arvore), `temComidaNaBodega` (sim/bodega), `predioPausado` (sim/pausa), `ehPrefeituraCompleta` (sim/prefeitura), o tipo `CampoDoRelato` (relato) | 0 leitores em `src/`, `tests/` e `tools/` |
| Contadores de medição esquecidos na sim | `sim/colisao.ts`: o objeto `porta` e `estatisticasDaPorta`/`zerarEstatisticasDaPorta` | escritos a cada tick, lidos por ninguém (sonda da D-MOVIMENTO-01c) |
| Comentários do premium | `main.ts`, `WorldScene.ts`, `visual-premium.ts`, `estilo.css` | diziam "só com `?premium`"; desde `ba8ed667` é o padrão |
| Arquivos soltos na raiz | `payload.json` (um payload de hook de 2026-09-19), `README-PACOTE.md` (o guia de instalação original, que cita o `scripts/verify.sh`, que não existe) | — |
| `.gitignore` | `STEER.md` duas vezes; `/tmp/` inteiro (antes só `/tmp/blender/`, e há 11 MB ali); `/.codex-remote-attachments/` | — |
| Sondas locais | `screenshots/zz-sonda-*`, `test-output/*sonda*`, `docs/evidencias/` vazia | só no disco (ignoradas) |
| O diário | `PROGRESS.md` de 22 mil linhas | foi para `docs/historico/`; o novo tem ~470 |

## Para decidir (os itens 1 e 2 já foram feitos)

Em ordem de ganho.

1. **Feito (2026-10-17, a pedido do operador).** A arte sem referência (os atlas antigos `unit-atlas-a/b/c`,
   `unit-atlas-mercenaries`, `building-atlas-b`, `resource-atlas`, `rocks-atlas`; o vídeo da capa revogada;
   `output/imagegen/`; os 5 `.blend` de `assets/source/` e os 17 scripts de `tools/blender/`, cerca de 21 MB) saiu do
   repositório para `D:/projetos-pessoal/cangaco-game-candidatos/sem-uso-2026-10-17/`. As três músicas **não** eram
   cópias: `assets/base/trilha/` é a base (registro, fora do bundle) e `assets/sons/trilha/` o derivado que o jogo
   carrega (CLAUDE.md §9); ficaram.
2. **Feito (2026-10-17).** Os 16 scripts de arte sem citação nenhuma foram para `tools/arte-feita/` (ver o LEIAME de lá).
   Os 6 citados como origem de um asset ficam onde estão: `limpar-icones-do-menu`, `limpar-igreja`,
   `limpar-relogio-do-sol`, `derivar-fontes-naturais`, `trabalho-dentro.py` e `respiracao-sutil`.
3. **Dados que só a esteira de arte lê:** `data/piloto-conjunto.json`, os seis `*-obra-arte.json`,
   `corn-crescimento-arte.json`, `acude-arte.json`, `caatinga-arte.json`. O jogo nunca os carrega. Sugestão: para
   junto da arte, em `assets/base/<id>/`.
4. **Chaves de dado sem leitor:** `buildings.json` (`regraHP`, `regraMarteladas`), `economy.json`
   (`storehouse.bloqueioPorItem`, `marketplace.taxaFixa`), `terrain.json` (`pathfinding.cachePorParOrigemDestino`,
   `pathfinding.algoritmo`), `delivery.json` (`reserva.naOrigem`), `theme-sertao.json` (`tema.idioma`, quatro cores
   da `paleta`, `facoes.*.corLenco` e `corBandeira`, `audio.instrumentos`, `ui.glossarioObrigatorio`,
   `menuBuild.cartaoVazio`). Algumas documentam regra; sugestão: virar `_doc` ou sair, conferindo o
   `tools/data-schema.js`.
5. **Documentos:** `BUILD_PLAN.md` com 11 mil linhas, quase tudo item fechado (sugestão: o mesmo que o PROGRESS, os
   fechados para `docs/historico/`); `docs/planos/` com 176 planos, quase todos de features entregues;
   `SKILL_BUILDER_PROGRESS.md` e `pianco-campanha-10-missoes.md` na raiz (o primeiro é citado pela skill de arte, o
   segundo pelo gerador de fases: mover pede corrigir as citações).
6. **Código só exportado à toa:** 243 exportações usadas só dentro do próprio arquivo. Inofensivo; tirar o `export` é
   refatoração ampla (CLAUDE.md §10), só se o operador pedir.
7. **CSS em camadas:** `#abas button` tem 4 regras e `#minimapa` 3, cada uma sobrescrevendo a anterior (perto das linhas
   268, 780, 838 e 1125 do `estilo.css`): sinal de redesenhos empilhados. Juntar exige conferir as telas com roteiro.
8. **Testes:** ver `docs/REVISAO-DOS-TESTES.md`. As propostas 1 e 2 entraram nesta sessão (I-ENTREGA-SUITE-MAIS-RAPIDA).
