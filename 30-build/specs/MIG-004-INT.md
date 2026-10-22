# MIG-004-INT — Composição guerra/névoa/terreno (candidato M3)

**Base:** `d47efea` (M2) + cherry-picks de MIG-004-B (`8fb51dd`,`50ad057`), MIG-004-A (`c5bc4fb`,`7d5cf1b`), MIG-003-C (`dfab956`,`4277431`).

## O que muda (visível)
- Uma única máscara solo (`createVisibilityMask(ladoLocal)`) criada em `partida.ts` e compartilhada: chão, recursos, ruas/campos, construção, economia, carga, combate, projéteis, mortes, rótulos, picking, painel e harness.
- Chão legado (InstancedMesh com escurecimento 0.08/0.4) sai; entram `terrain` (cores do tema) + `fog` (overlay único). Sem névoa dupla.
- Recursos legados (caixas + árvores instanciadas + rótulos) saem; entra `vegetation` com a mesma GLB de árvore normalizada (1.8) para `tree` em pé e proxies rotulados para o resto.
- Anel de seleção legado (`rings`) sai; fica o anel de `combat`. Rótulo legado da unidade só aparece quando falta asset (o de HP/condição é do `combat`).
- `weather` por último (véu/chuva/calor globais, sem máscara).

## Critérios de aceite
1. Máscara sincroniza 1× por notificação, antes de visuais e camadas; reset/load limpa permissões antes da nova notificação.
2. Unidades/prédios inimigos fora da vista: objeto, rótulo, `cabeca()`, `unidadesNoPonto`, `unidadesNaCaixa` e painel não os expõem.
3. Cada camada registrada uma vez (`__migRender.camadas()` sem nomes repetidos); nenhum chão/recurso/anel duplicado.
4. `typecheck`, `lint`, `validate:data`, `build`, `build:three` exit 0; sim/data byte-iguais (tree `adba1600…`); UI/input/render/tests/lock sem diff.
5. Replay M2 (smoke da MIG-003-INT) íntegro; `npm test` nativo ≥ 3573/84/0.

## Arquivos
`src/three/game.ts`, `src/three/partida.ts`, `src/three/debug.ts`, `30-build/ULTIMO-BUILD.json`.

## Fora de escopo
Clips attack/death (lacuna D-065), arte de água/terreno 3D, chuva-suave, ajuste interno de `cargo.ts` (usa `vision.visible` no tile do portador próprio — equivalente na prática; registrado como risco), nota estética/FPS GPU.
