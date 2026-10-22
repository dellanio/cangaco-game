# MIG-007-I — Otimizar o gargalo medido (SDD curta)

**Base:** `9d9632c` (candidato M3 do `candidate.json` da MIG-004-INT). **Branch:** `migracao/mig-007-i`.
**Baseline:** MIG-007-B (AMD real, build `1f21491`): pior linha batalha/marcha zoom 0,5 cold, p50 18 ms, 1.668.462 tris p95, calls ≤ 90. Calls não crescem com tris: **não é draw-call bound**.

## Gargalo medido (perfil `tools/MIG-profile-load.cjs`, candidato M3, mesmas cenas de 100 unidades)
Contagens por passe (tela × mapa de sombra) e por asset (contagem de índices do GLB), determinísticas e independentes da GPU:
- batalha zoom 0,5: 1.533.188 tris/frame, 189 calls. **Serf skinned (31.079 tris) = 746 k na tela** (24 instâncias) + 124 k na sombra; **árvore (16.475 tris, InstancedMesh com `frustumCulled=false`) = 330 k na tela + 330 k na sombra** (as 20 árvores descobertas entram nos dois passes, mesmo fora da vista). Proxies/terreno/overlays < 4 k.
- O mapa de sombra (1024², ≤ 32 unidades projetoras) é refeito em **todo** frame.
- Reset (`substituir`) remove unidades com `stopAllAction/uncacheRoot`, mas não descarta o `Skeleton` clonado de cada unidade (bone texture).

## O que muda (só o gargalo, sem mudar arte)
1. **Throttle de sombra medido** (`performance/shadow-policy.ts`): `shadowMap.autoUpdate=false`; o mapa é refeito quando a luz/câmera move, quando o conjunto de projetores muda, após sync/reset e a cada `N` frames (padrão 2). Resolução 1024² e teto de 32 unidades projetoras mantidos.
2. **Culling por instância** (`performance/instance-culling.ts`): para InstancedMesh de asset (árvores), só as instâncias cuja esfera (com margem para a sombra) cruza o frustum da câmera ou da luz são desenhadas; a ordem e as matrizes vêm do snapshot da última reconstrução da camada (a camada continua dona dos dados). Nada some na tela: fora do frustum não é visível.
3. **Cache/dispose** (`assets/loader.ts`): AssetProvider com cache único por tipo (load deduplicado), geometria/material/textura compartilhados, skeleton próprio por unidade (`SkeletonUtils.clone`), `release()` que para o mixer, descarta o skeleton e remove o objeto; `dispose()` libera tudo uma vez.
4. Tudo reversível por URL: `three.html?perf=off` volta ao comportamento do M3 (A/B no mesmo build).

## Não muda
Arte, GLBs, texturas, resolução de sombra, materiais, toon, LOD (só recomendado em cópia com aceite visual, fora deste card), sim/data, UI/DOM, Phaser padrão. Compressão de download não é prometida como FPS.

## Pontos de ligação
Entregues em `src/three/performance/INTEGRACAO.md` (+ `integracao.patch` sobre `game.ts`), para o integrador (MIG-007-INT). O card não comita arquivos de composição.

## Aceite
1. A/B no mesmo build: tris/calls por passe antes/depois nas 4 linhas (cena × zoom); sombra média por frame cai sem mudar a resolução nem o teto de projetores.
2. Ciclos de reset: objetos GL vivos (textures/buffers/programs) não crescem após o 1º ciclo.
3. typecheck, lint, build, build:three exit 0; testes unitários dos módulos novos; smoke com 0 erros de página.
4. Medida de GPU final: MIG-007-G no host (SwiftShader não é FPS).
