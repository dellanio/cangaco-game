# Regras para agentes neste repositório de jogo

- Leia `README.md`, `docs/GAME-API.md`, `golden-scene/README.md`, o `GDD.md` e a `ART-BIBLE.md` do projeto antes de codar.
- Simulação (`src/sim/`, `src/game/<jogo>/index.ts`) NÃO importa three.js nem DOM — precisa rodar em Node (`pnpm sim`).
- Visual (`render.ts`) só usa `material(<papel>)` / `materialType(<tipo>, <cor da paleta>)` e as alturas de `golden-scene/scale.json`. Cor solta no código = reprovação no gate visual.
- **Proibido começar modelando**: assets do catálogo (skill `fabrica-asset-catalog`), Blender para adaptar, Asset Harmonizer em todos. Sombra de contato (`contactShadow`) em props apoiados.
- Implemente `keyAreas()` (trilha, pads, objetivo) — o `pnpm visual` depende dele.
- Todo número de gameplay em `tuning/game.json`. Toda aleatoriedade com `world.rng`.
- Não mude o contrato `window.__game` sem subir a versão e atualizar `docs/GAME-API.md` e os testes.
- Asset novo → `ASSETS.md` (origem, autor, licença, data; se gerado: ferramenta + prompt) e otimizado (`npx @gltf-transform/cli`: resize 1024 → meshopt; nunca `optimize`/simplify sem olhar).
- Antes de concluir um pacote: `pnpm test && pnpm sim && pnpm build && pnpm test:e2e` verdes; card visual: `pnpm visual` verde.

## Exceção deste projeto (pianco-3d-spike — decisões D-015..D-017 em ../30-build/DECISOES.md)
- **Não use catálogo, Blender, GLB nem assets baixados.** Personagens, rigs, materiais e props são procedurais por código, guiados por `../20-spec/design/MATRIZ-SPRITE-3D.md` e pelos sprites em `../20-spec/design/sprite-reference/`. Peças que o sprite não mostra levam `inferred: true`.
- Regras de jogo: `../20-spec/GDD-SPIKE.md` + `tuning/game.json` têm precedência sobre a SPEC (IA sentinela, revida ao contato).
- Orçamento: p95 ≤ 20 ms; desktop ≤ 80 draw calls / 40 mil tris; mobile ≤ 55 / 25 mil.
