# Assets

Todo arquivo em `assets/` ou `public/assets/` aparece aqui (`pnpm assets:check` confere).
Ordem obrigatória (skill `fabrica-asset-catalog`): 1) **catálogo** (Quaternius, Kenney, KayKit CC0; Poly Pizza/itch.io com licença conferida), 2) adaptar no Blender do sponsor via MCP (script em `assets/src/<nome>.py`), 3) modelar do zero só assinatura/faltante (justificar na ASSET-STRATEGY), 4) IA só com OK do sponsor. Um pack inteiro pode ser registrado por diretório entre crases.

| Arquivo | Origem / URL | Autor | Licença | Data | Ferramenta + prompt (se gerado) |
|---|---|---|---|---|---|
| (sons) | procedural, jsfxr com seed fixa (`src/audio/audio.ts`) | — | procedural (MIT, jsfxr) | — | presets sfxr |
| `public/assets/icons/kenney/` (85 ícones de sistema, PNG branco 2x) | https://kenney.nl/assets/game-icons | Kenney | CC0 (license.txt na pasta) | 2026-10-03 | — |
| (procedural) `src/game/pianco/forge.ts` | método de CharacterMesh/RigKit do The Ninth Vigil (https://github.com/iamlukethedev/The-Ninth-Vigil, SHA 3355968b278d2e0544309344dfc7c54e0feaae32) | iamlukethedev | MIT — "Copyright (c) 2026 iamlukethedev"; só o método foi adaptado, nenhum código/asset copiado | 2026-10-20 | personagens, props e texturas gerados por código (D-016), sem GLB/catálogo/Blender |
| `public/models/cabra.glb` (Cabra de Gibão: malha, UV, atlas 1024², rig de 19 ossos e 5 ações) | modelo próprio, script em `repo/art/blender/cabra.py` (Blender 5.2, headless, reproduzível); formas guiadas por `20-spec/design/MATRIZ-SPRITE-3D.md` | fábrica (builder) | gerado — propriedade do projeto; sem terceiros | 2026-10-20 | `blender -b --factory-startup --python repo/art/blender/cabra.py` (D-030); rodado também com o módulo `bpy` 5.2.2 |
| `public/models/cupinzeiro.glb` (atlas 256²) | modelo próprio, script em `repo/art/blender/mini_cena.py` | fábrica (builder) | gerado — propriedade do projeto | 2026-10-20 | idem |
| `public/models/mandacaru.glb` (atlas 256²) | modelo próprio, script em `repo/art/blender/mini_cena.py` | fábrica (builder) | gerado — propriedade do projeto | 2026-10-20 | idem |
| `public/sprites/cabra-iso.png` + `cabra-iso.json` (sheet RGBA 2048², 8 direções × 4 estados, 168 quadros, perfil iso) | pré-render próprio do modelo da Cabra, script `repo/art/blender/cabra_sheet.py` (Blender 5.2 / bpy 5.2.2, Cycles CPU, material emissivo; HP-C, D-030/AD-V2-08) | fábrica (builder) | gerado — propriedade do projeto; sem terceiros | 2026-10-20 | `blender -b --factory-startup --python repo/art/blender/cabra_sheet.py -- --out repo/art/blender/out/sheet --profiles iso,pianco34` |
| `public/sprites/cabra-pianco34.png` + `cabra-pianco34.json` (idem, perfil pianco34) | idem | fábrica (builder) | gerado — propriedade do projeto | 2026-10-20 | idem |
