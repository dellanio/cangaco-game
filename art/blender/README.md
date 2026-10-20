# art/blender — pipeline HP-B (Blender → GLB próprio → Three.js)

Scripts reproduzíveis em Python; nada abre ou salva cena pessoal do sponsor, nada usa rede ou subprocess. Cada execução cria a própria cena (`--factory-startup`).

## Gerar (Blender 5.2 do host, headless)
```
"C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python repo/art/blender/cabra.py -- --out repo/art/blender/out --glb repo/public/models/cabra.glb
"C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python repo/art/blender/mini_cena.py -- --out repo/art/blender/out --models repo/public/models
```
Os scripts também rodam no módulo `bpy` 5.2.2 (mesma versão: `uv venv --python 3.13` + `uv pip install bpy==5.2.2 numpy`); foi assim que esta entrega foi gerada no sandbox (sem GPU nem janela).

## Arquivos
- `lib/blkit.py` — lofts/tubos, UV, AO por vértice (BVH), rasterizador do atlas (pintura por posição 3D), PNG, malha Blender.
- `lib/proj.py` — projeção ortográfica das câmeras de `golden-scene/camera.json` e silhueta de alfa (medidas a 73 px).
- `cabra_model.py` — geometria, pesos, paleta e pintores da Cabra; `PRM` guarda os parâmetros calibrados.
- `cabra.py` — atlas, armadura (19 ossos), ações `parado/andar/atacar/morrer/levar-golpe`, exportação GLB.
- `mini_cena.py` — cupinzeiro e mandacaru. `measure_cabra.py` — silhueta S/SE no pianco34.
- `out/` — `.blend`, atlas PNG e relatórios JSON de checagem.

## HP-C (V2-REF C1) — pré-render da Cabra
```
blender -b --factory-startup --python repo/art/blender/cabra_sheet.py -- --out repo/art/blender/out/sheet --profiles iso,pianco34
# depois: copiar out/sheet/<perfil>/cabra-<perfil>.{png,json} para repo/public/sprites/
python repo/art/blender/cabra_uvcheck.py -- --out <pasta>         # C04: albedo × final por máscara visível (u,v/ids)
blender -b --factory-startup --python repo/art/blender/mini_cena.py -- --only mandacaru   # só o cacto; o cupinzeiro é aceito e não é regerado
```
- `cabra_sheet.py` — pré-render Cycles CPU (emissivo, sem luz), camada de apresentação por vista `PRES`, sonda de extensão → ppu único/célula por (direção, estado) → atlas 2048².
- `cabra_uvcheck.py` — passes u/v/id; compara o atlas pintado com o render na mesma oclusão.
- Atenção: `cabra.py` gera o GLB HP-B com os parâmetros ATUAIS de `cabra_model.PRM` (já recalibrados para o HP-C); `public/models/cabra.glb` no repositório é o HP-B original (só fallback).
