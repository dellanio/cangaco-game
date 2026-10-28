# WP-009 — Contratos no alvo + medição de escala relativa

**Alvo:** `95-migracao-threejs/` (migração RTS Phaser → Three.js)
**Branch:** `pkg/wp-009-escala` (base `migracao/threejs-escaramuca` @ `14b344f`)
**Executor:** Builder · **Data:** 2026-10-28 · **Modo:** POC

## 1. Por que este pacote

O gate visual reprovou a escala relativa com **0,00/10** (MIG-V-01). O @ArtDirector
levantou a causa candidata em código (`src/three/game.ts:111` escolhe três caminhos de
escala) e escreveu o contrato (`20-spec/arte/migracao/`). O @GameDesigner escreveu o
contrato de feel (`20-spec/game-design/game-feel-migracao.md`).

**Dois problemas bloqueiam o gate do alvo:**

1. O alvo **não tem `golden-scene/` nem `tuning/`**. O gate de game feel lê os itens
   CORE/GÊNERO de `golden-scene/game-feel.md`; sem o arquivo, o gate não tem o que aferir.
   O único `golden-scene/` da fábrica (`30-build/golden-scene/`) é do **duelo 3D** e não
   serve para o RTS.
2. A **magnitude** da escala não conforma **não foi medida**. A hipótese do ArtDirector
   diz que `prepareM4Unit` "não normaliza a escala" — mas isso é uma afirmação sobre o
   *código*, não sobre o *resultado em tela*. Os manifestos dos lotes
   (`public/meshy/lots/m4/manifest.json`, `public/meshy/lots/mig-006-r/manifest.json`)
   declaram `"normalized_unit": true` e descrevem um wrapper
   `RuntimeNormalization_085tile_plusZ` **assado no asset**.

> **Regra deste pacote:** a medição decide a correção, não a hipótese. Nada de
> regenerar, retexturizar ou repintar arte (veto do contrato §9-f).

## 2. Escopo

### Dentro

- **T1** — Copiar os 3 contratos para `95-migracao-threejs/golden-scene/`:
  `game-feel.md`, `scale.json`, `camera.json`.
- **T2** — Harness de medição isolado que reproduz **exatamente** os caminhos de
  `game.ts:111` e a pose de `game.ts:113`, e mede a altura em mundo.
- **T3** — JSON de medição com a altura em mundo por item medido, confrontado com
  `golden-scene/scale.json` (tolerância 5 %).
- **T4** — Print da cena com 1 unidade de cada caminho ao lado do armazém, e print do
  armazém com a grade do footprint sobreposta (evidência visual do `scale.json`
  `acceptance.requiredEvidence`).

### Fora

- **A correção de escala** (normalizar o caminho `prepareM4Unit`, reconstruir o
  footprint dos prédios). Depende do resultado da medição e do card do ArtDirector.
- Centralizar no centroide da vila (MIG-V-02) e a anti-overlap de rótulos (MIG-V-03) —
  são AD-V-03/AD-V-04, cards próprios.
- `tuning/balance-targets.json` — lane do GameDesigner.
- Qualquer escrita em `D:/projetos/hermes-fabrica` (read-only) ou em `src/sim/**`
  (D-057: sim congelada byte a byte).

## 3. Spec curta (SDD)

**O que muda (comportamento visível):** nenhum. Este pacote **não muda o jogo**. Ele
traz os contratos para o alvo e mede a escala que o runtime produz hoje.

**Critérios de aceite (numerados, testáveis):**

1. `golden-scene/game-feel.md`, `golden-scene/scale.json` e `golden-scene/camera.json`
   existem no alvo e são **byte a byte** os arquivos de `20-spec/`.
2. `node tools/MIG-runtime-escala.js` produz o artefato de medição com, para
   **cada** item: `alturaCaixaU`, `alturaPoseU`, `larguraPoseU`, `profundidadePoseU`,
   `minYPose`, caminho de runtime e o veredito contra `golden-scene/scale.json`.
   **Dono único do arquivo (REVISOR-09, rodada WP-010):**
   `30-build/medicoes/MEDICAO-ESCALA.json` (dentro do repo, versionado com o
   código medido). O caminho `40-verificacao/migracao/escala/MEDICAO-ESCALA.json`
   passa a ser um **ponteiro** para o dono — não uma segunda cópia.
3. A unidade **serf** (caminho normalizado) mede `alturaCaixaU` = **0,85 ± 0,05**.
4. Toda unidade tem `minYPose` ≈ 0 (pé no chão) e `alturaPoseU` dentro de 0,80–0,90
   (faixa de veto do contrato §9-a).
5. O **storehouse** (3×3) e a **torre de vigia** (2×2) têm `larguraPoseU`/`profundidadePoseU`
   dentro do footprint do dado (`data/buildings.json`), com a altura por
   `buildingHeightFactors` de `scale.json`.
6. Os prints `cena-unidades-armazem.png` e `armazem-footprint.png` existem em
   `40-verificacao/migracao/escala/`.
7. `npm run typecheck` verde.

**Arquivos afetados:** `golden-scene/**` (novo), `src/three/medir-escala.ts` (novo),
`src/three/medir-cena-escala.ts` (novo), `tools/MIG-escala.html` (novo),
`tools/MIG-cena-escala.html` (novo), `tools/MIG-runtime-escala.js` (novo),
`30-build/planos/WP-009-ESCALA.md` (novo).

**Fora de escopo:** qualquer arquivo de `src/sim/**`, `data/*.json`, `src/three/game.ts`,
`src/three/modelo.ts`, `src/three/assets/**` — os caminhos medidos **não** podem mudar
durante a medição, senão a medição mede outra coisa.

## 4. Como a medição é feita

O harness **reproduz o runtime**, não o reimplementa:

| Item | Origem do caminho |
|---|---|
| `normalizarModelo(obj, 0.85, true)` | `src/three/modelo.ts:3` — idêntico por import |
| `prepareM4Unit(obj)` | `src/three/assets/m4.ts:5` — idêntico por import |
| `normalizarModelo(obj, 2.6, false)` | `src/three/game.ts:111` (prédio) |
| `obj.scale.setScalar(1)` | `src/three/game.ts:153` (prédio completo) |
| proxy de unidade `BoxGeometry(1,1,1)` escala `(0,35; 0,75; 0,35)` | `src/three/game.ts:114` |
| proxy de prédio escala `(w, 1, d)` | `src/three/game.ts:153` |
| pose de parada (idle em t=0) | `src/three/apresentacao.ts:4` — idêntico por import |

**Duas caixas por item:**

- `alturaCaixaU` — `Box3.setFromObject()` **antes** da pose. É a base da normalização
  (é exatamente o que `normalizarModelo` mede) e vale para o item no estado de bind.
- `alturaPoseU` — `Box3.setFromObject()` **depois** da pose de parada. É o que o
  jogador vê. A diferença entre as duas mede a **estabilidade da normalização entre
  idle e walk** (regra R2 do contrato).

Sem GPU: a medição é `Box3`, não rasterização — o harness não cria `WebGLRenderer`.
O navegador é Chromium headless do Playwright, um contexto por GLB.

## 5. Risco aceito

O `skeleton.update()` depende de `mixer.update(0)`. Se o rig de um asset não tiver
`Armature|clip0|baselayer`, a pose medida é a de bind — isso é **anotado no JSON**
(`clipIdle: null`), nunca escondido.

## 6. Resultado (2026-10-28)

| # | Critério | Veredito |
|---|---|---|
| 1 | Os 3 contratos no alvo, byte a byte | **OK** — SHA-256 conferido; `.gitattributes` com `eol=lf` para o checkout Windows não reescrever |
| 2 | `npm run medir:escala` produz o JSON por item, com veredito contra `scale.json` | **OK** — 15 itens, 3 execuções idênticas (determinístico) |
| 3 | serf mede 0,85 ± 0,05 | **OK** — 0,8500 u exatos |
| 4 | Toda unidade com pé no chão e entre 0,80 e 0,90 u | **REPROVADO no produto** — as 8 unidades com asset 3D passam; `laborer` (proxy) mede **0,7500 u**, abaixo do piso. Defeito encontrado, não corrigido aqui |
| 5 | storehouse 3×3 e watchtower 2×2 ocupam o footprint, com a altura do contrato | **REPROVADO no produto** — `watchtower` ocupa 100 % do footprint mas mede 1,0 u (alvo 2,6); `storehouse` ocupa 87 % e mede 2,9385 u (alvo 3,0); quartel 4×4 ocupa 62 % e mede 0,9852 u (alvo 4,0). Defeito encontrado, não corrigido aqui |
| 6 | Os prints existem | **OK** — `cena-unidades-armazem.png`, `armazem-footprint.png`, `quartel-footprint.png` |
| 7 | `npm run typecheck` verde | **OK** — `tsc --noEmit` exit 0; `eslint` exit 0 nos arquivos novos |

**O que a medição mudou:** a hipótese da AD-V-01 (o caminho `prepareM4Unit` seria a
causa do 0,00 em escala relativa) está **refutada** — as 8 unidades com asset 3D
medem 0,8500 u exatas. O defeito real é o caminho dos **prédios**. Leitura completa em
`30-build/medicoes/WP-009-LEITURA-DA-MEDICAO.md`.

**Validação do build (modo POC):** `npm run typecheck` e `eslint` verdes; a medição e
os prints rodaram de ponta a ponta. O `npm run build` do clone não foi executado
neste pacote: o alvo não teve mudança de runtime, e o clone só voltou a ter bundler
funcional depois do reparo do binding nativo descrito na §9 da leitura.

**Commits:** `3201276` (contratos), `0a37378` (gitattributes), `e1a30f8` (harness e
medição) — branch `pkg/wp-009-escala`, base `14b344f`. Integração é do @DevOps.
