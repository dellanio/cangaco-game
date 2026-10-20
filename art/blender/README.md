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
