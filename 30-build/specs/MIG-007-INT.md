# MIG-007-INT — Integração dos ajustes de desempenho medidos

**Base:** `9d9632c` (M3, MIG-004-INT) + fast-forward de `migracao/mig-007-i` (`eecfd75`, `c10ae9b`, `247f943`) + composição de `game.ts` pelo `src/three/performance/integracao.patch` (revisado, sem reset).

## O que muda
- `game.ts` passa a usar `createAssetLoader` (cache compartilhado; `release` descarta skeleton/mixer da unidade no reset) e `createRenderPerformance` (sombra refeita a cada 2 frames ou quando luz/câmera/projetores/apresentação mudam; árvores instanciadas fora do frustum não são desenhadas; mesmo teto de 32 projetores, mapa 1024²).
- `three.html?...&perf=off` volta ao comportamento M3; `perf=shadow`/`perf=cull` isolam cada política; `shadowEvery=N` (1–8).
- `window.__migPerf()` publica modo/atualizações de sombra/instâncias.

## Critérios de aceite
1. `typecheck`, `lint`, `validate:data`, `build`, `build:three` exit 0; testes da MIG-007-I (`vitest -c src/three/performance/vitest.config.mts`) exit 0.
2. sim/data byte-iguais (tree `adba1600…`); UI/input/render/main/inicio/index/public/tests/lock sem diff vs `9d9632c`. Única adição fora de `src/three`: `tools/MIG-profile-load.cjs` (ferramenta nova, sem alterar existentes).
3. Smoke do candidato (replay M2 + escaramuça, 48 checks, 0 erros) no `dist-three` deste HEAD.
4. Parâmetros de perf e baseline A/B da MIG-007-I registrados no `candidate.json`.
5. `npm test` nativo ≥ 3573 passando / 84 skips / 0 falhas.

## Arquivos
`src/three/game.ts`, `30-build/ULTIMO-BUILD.json` (raiz do projeto). `debug.ts`, `catalog.ts`, `BUDGET.json` sem mudança necessária.

## Fora de escopo
FPS de GPU (MIG-007-G), LOD do serf skinned (precisa aceite visual), merge com arte (MIG-008-INT).
