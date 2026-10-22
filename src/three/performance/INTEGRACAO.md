# MIG-007-I — pontos de ligação (para o integrador, MIG-007-INT)

Base `9d9632c`. Os módulos novos (`src/three/performance/**`, `src/three/assets/loader.ts`) já estão comitados nesta branch.
A composição em `src/three/game.ts` **não** foi comitada (arquivo de composição); o diff exato, usado no A/B deste card, está em
`integracao.patch` (`git apply src/three/performance/integracao.patch` sobre `9d9632c`).

## O que ligar em `game.ts`
1. **Imports:** sai `GLTFLoader`/`GLTF`/`clone`; entram `createAssetLoader` (`./assets/loader`) e `createRenderPerformance` (`./performance`).
2. **Logo após configurar a luz:** `const runtimePerf=createRenderPerformance({renderer,scene,light,maxCasters:32});`
3. **Cache de assets:** o `cache`/`pending`/`disposeAssets`/`assets` inline viram
   `const assets=createAssetLoader({files,baseUrl:import.meta.env.BASE_URL,onLoaded:()=>{perf.modelos++;}});`
   e todos os `cache.has(...)` viram `assets.has(...)`.
4. **Remoção de visual:** `function remove(v){v.label?.remove();assets.release(v.obj,v.mixer);}` — para o mixer, `uncacheRoot`,
   **descarta o skeleton da unidade** (bone texture) e destaca o objeto. Geometria/material/textura continuam compartilhados.
5. **Frame:** `let shadowUnits=0` → `runtimePerf.begin()`; o teto de projetores vira
   `const cast=v.obj.visible&&onscreen&&runtimePerf.requestCaster(id);` (mesmo teto 32);
   imediatamente antes de `renderer.info.reset();renderer.render(...)`: `runtimePerf.beforeRender(camera);`.
6. **Invalidação:** `runtimePerf.invalidate()` no início de `update(s)` e no fim de `reiniciarApresentacao()`.
7. **Dispose:** `runtimePerf.dispose()` antes de `assets.dispose()`.

## Comportamento
- Padrão: sombra refeita a cada 2 frames ou quando a luz/câmera move, o conjunto de projetores muda ou a apresentação muda;
  árvores (InstancedMesh de asset da vegetação) desenhadas só se cruzam o frustum da câmera ou, nos frames que refazem a
  sombra, o frustum da luz.
- `three.html?...&perf=off` volta ao M3 (sombra todo frame, todas as instâncias). `perf=shadow` / `perf=cull` isolam cada
  política; `shadowEvery=N` (1–8) ajusta o intervalo.
- `window.__migPerf()` publica o estado (modo, atualizações de sombra, instâncias fonte/desenhadas, memória do renderer).

## Efeito colateral conhecido
- `__migRender.camadas()` passa a mostrar em `count` das árvores o número **desenhado** no frame (após culling), não o total
  descoberto. A contagem autoritativa continua `vegetation.stats()` (`__migRender.recursosVisiveis`).
- Com `shadowEvery=2` a sombra de unidade em movimento pode atrasar 1 frame (≈16 ms a 60 Hz).

## Testes
`npx vitest run -c src/three/performance/vitest.config.mts` (a suíte principal só inclui `tests/**`; o integrador pode
mover o arquivo para `tests/` se quiser que entre no `npm test`).
