# PIANCÓ 3D — spike (clareira da caatinga)

Cena 3D procedural (Three.js + Vite + TypeScript) com **Cabra de Gibão** (`axe_fighter`) e **Retirante** (`rebel`), câmera ortográfica iso 45°/35,26° e preset `pianco34` (tecla **C** ou `?cam=34`).
Sem GLB, catálogo, Blender nem asset baixado (D-016): personagens (CharacterSpec → esqueleto → SkinnedMesh), props e terreno são gerados por código, guiados por `../20-spec/design/MATRIZ-SPRITE-3D.md`.

## Rodar
```
pnpm install
pnpm dev            # http://127.0.0.1:5173  (?target=mobile força o alvo mobile; ?perf=1 mostra métricas)
pnpm build && pnpm preview   # http://127.0.0.1:4173
```
Entrada: esquerdo seleciona · direito move/ataca · toque = tap contextual · botões Marchar/Atacar/Pausar · P pausa · R reinicia.

## Verificação
```
pnpm test && pnpm sim && pnpm build && pnpm test:e2e
pnpm visual                          # 5 estados × desktop/mobile × iso/pianco34 (reports/visual/)
node scripts/compare-sprite-3d.mjs   # pranchas sprite × 3D (precisa do preview)
```
Lab de comparação: `?lab=axe_fighter|rebel&dir=s|se` (fundo transparente, pianco34, pose parada).

Atribuição do método de forja: The Ninth Vigil (MIT) — ver `ASSETS.md`.
