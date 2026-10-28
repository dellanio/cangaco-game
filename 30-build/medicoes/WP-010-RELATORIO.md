# WP-010 — Relatório da rodada de correção do instrumento de escala

**Alvo:** `95-migracao-threejs/` · **Branch:** `pkg/wp-009-escala` · **Data:** 2026-10-28
**Executor:** @Builder · **Origem:** code review do @Revisor (`40-verificacao/reviews/WP-009.md`,
seção `REVISOR-ESC` de `20-spec/RISCOS.md`)
**Plano:** `30-build/planos/WP-010-HARNESS-ESCALA.md`

---

## 1. STATUS

**A rodada fecha os 7 itens delegates — REVISOR-01, -02, -03, -04, -07, -08, -09 — mais o
REVISOR-05 (consequência do 01) — numa passada só.** Nenhum item abriu card de
retrabalho; nenhuma nota de gate foi emitida; nenhuma rodada extra foi aberta.

| ID | Sev. | Situação | Onde |
|---|---|---|---|
| REVISOR-01 | alta | **Corrigido** — o instrumento mede a malha deformada | `src/three/escala-medida.ts` |
| REVISOR-02 | alta | **Corrigido** — contrato v2 no alvo e medição reemitida | `golden-scene/scale.json`, `golden-scene/camera.json` |
| REVISOR-03 | média | **Corrigido** — `vereditoPredio` julga C1 e C4 | `tools/MIG-runtime-escala.js` |
| REVISOR-04 | média | **Corrigido** — leitura única (relativa) | `tools/MIG-runtime-escala.js` |
| REVISOR-05 | média | **Corrigido** — as duas caixas são leituras independentes | `src/three/escala-medida.ts` |
| REVISOR-07 | alta | **Corrigido** — o artefato BUILDER-ESC-03 foi reescrito | `20-spec/RISCOS.md`, `30-build/medicoes/WP-009-LEITURA-DA-MEDICAO.md` |
| REVISOR-08 | média | **Corrigido** — a câmera abre no centroide da vila | `src/render/mapa.ts`, `src/three/game.ts` |
| REVISOR-09 | baixa | **Corrigido** — proveniência e dono único do artefato | `tools/MIG-runtime-escala.js` |

**O veredito do produto NÃO mudou:** os 4 prédios continuam reprovando, e continuam
reprovando por conta própria. Esta rodada corrigiu o **instrumento**, não o produto.

---

## 2. ARQUIVOS

### No repo do alvo (`95-migracao-threejs/`) — commits `5e84f44`, `d997652`, `26171e5`, `0f23881`

| Arquivo | Natureza |
|---|---|
| `src/three/escala-medida.ts` | **medida** — remedida sobre os vértices deformados; a leitura em cache fica registrada para medir o ponto cego |
| `tools/MIG-runtime-escala.js` | **medida** — vereditos contra o contrato v2 (C1–C5), tolerância de leitura única, proveniência, dono único do artefato |
| `golden-scene/scale.json` | **contrato** — v2 do @ArtDirector, cópia byte a byte da origem |
| `golden-scene/camera.json` | **contrato** — v2 (carry-over de 28/10 07:41, conferido byte a byte) |
| `src/render/mapa.ts` | **runtime** — novo `centroideDaVila` (export novo; o spawn não muda) |
| `src/three/game.ts` | **runtime** — a câmera do alvo abre no centroide (2 linhas: import + uso) |
| `30-build/medicoes/WP-009-LEITURA-DA-MEDICAO.md` | **doc** — §5 corrigido (REVISOR-07), §7 anotado como superado |
| `30-build/planos/WP-009-ESCALA.md` | **doc** — critério 2 atualizado (dono do artefato) |
| `30-build/planos/WP-010-HARNESS-ESCALA.md` | **doc** — plano desta rodada (novo) |
| `30-build/medicoes/WP-010-RELATORIO.md` | **doc** — este relatório (novo) |
| `30-build/medicoes/MEDICAO-ESCALA.json` | **artefato** — medição reemitida (dono único) |

### No produto (fora do repo do alvo)

| Arquivo | Natureza |
|---|---|
| `20-spec/RISCOS.md` | **registro** — BUILDER-ESC-03 reescrito + seção da rodada |
| `40-verificacao/migracao/escala/MEDICAO-ESCALA.json` | **ponteiro** — deixa de ser cópia e passa a apontar para o dono (com commit e SHA-256) |
| `40-verificacao/migracao/escala/WP-010-medir-escala-container.log` | **log** — saída da execução no container Linux |

### Diff verificado (base `52dd8e6` → HEAD)

```
30-build/medicoes/MEDICAO-ESCALA.json          | 646 +++++++++++++---
30-build/medicoes/WP-009-LEITURA-DA-MEDICAO.md |  51 +-
30-build/medicoes/WP-010-RELATORIO.md          |   (novo)
30-build/planos/WP-009-ESCALA.md               |  11 +-
30-build/planos/WP-010-HARNESS-ESCALA.md       | 108 +++++
golden-scene/camera.json                       |  34 +-
golden-scene/scale.json                        | 112 +++-
src/render/mapa.ts                             |  12 +
src/three/escala-medida.ts                     |  60 ++-
src/three/game.ts                              |   4 +-
tools/MIG-runtime-escala.js                    | 334 +++++++++--
```

**Intactos (0 arquivos alterados no diff):** `src/sim/**` · `src/render/scenes/**`
(cena do Phaser) · `src/render/ui/**` · `public/meshy/**` (assets 3D) ·
`assets/**` (arte pintada) · `data/**` · `src/three/modelo.ts` · `src/three/game.ts:111`
(o caminho de escala do runtime) · `src/three/assets/**`.

---

## 3. EVIDÊNCIA

### 3.1 — O ponto cego, antes e depois

**O que mudou no instrumento.** No three 0.180, `Box3.expandByObject` **reusa**
`object.boundingBox` quando ele já existe, e o motor **nunca** invalida esse cache.
O WP-009 media, portanto, a caixa que a normalização tinha medido (estado de bind),
em vez da malha posada — e lia **a mesma** caixa nas duas leituras (a assinatura do
REVISOR-05). Agora `src/three/escala-medida.ts` invalida o cache do `SkinnedMesh`
antes de cada remedida (`skeleton.update()` → `boundingBox = null` →
`computeBoundingBox()` → `applyMatrix4(matrixWorld)`), e a leitura antiga é mantida
**como dado** (`leituraComCacheU`) para que o ponto cego seja **medido**, não estimado.

**Antes e depois, medidos na mesma execução (commit vigente, árvore limpa):**

| | Instrumento anterior (caixa em cache) | Instrumento corrigido (malha deformada) | Razão |
|---|---:|---:|---:|
| Razão máxima (verdade ÷ instrumento) | **1,0476×** | **1,0000×** | — |
| Erro relativo máximo | **4,54 %** | **0,00 %** | — |
| Itens com a leitura divergindo da malha | **3** (serf, lenhador, pedreiro) | 0 | — |

Item a item, onde a leitura antiga escondia a malha de verdade:

| Item | Instrumento antigo | Malha deformada (verdade) | Razão |
|---|---:|---:|---:|
| serf | 0,8500 u | **0,8459 u** | 0,9952× |
| woodcutter (lenhador) | 0,8500 u | **0,8692 u** | 1,0226× |
| stonemason (pedreiro) | 0,8500 u | **0,8905 u** | 1,0476× |
| carpenter, militia, farmer, baker, bowman | 0,8500 u | 0,8500 u | 1,0000× |

Os **15 valores de malha deformada batem exatamente** com a medição independente do
@Verificador (`40-verificacao/mig-gate-v-head/evidencias/MEDICAO-DEFORMADA-HEAD.json`):
serf 0,8459 · lenhador 0,8692 · pedreiro 0,8905 · carpinteiro/militia/fazendeiro/padeiro/
arqueiro 0,8500 · laborer 0,7500 · árvore 1,8000 · armazém 2,9385 · escola 1,4738 ·
quartel 0,9852 · serraria 1,2091 · torre 1,0000 — **15/15**, e as razões
(0,9952 / 1,0226 / 1,0476 / 1,0000) também. O instrumento corrigido reproduz a
verdade que o gate mediu, por um caminho diferente do do @Verificador.

**A classe de defeito:** o ponto cego de **99,52×** (harness 0,8500 u contra malha
renderizando 84,5939 u) foi medido no commit do gate `ae19cd3` pelo @Revisor e
reproduzido pelo @Verificador. **No commit vigente ele não se manifesta** — o máximo
medido é **1,0476×**. O que a correção entrega não é um número melhor: é o
**instrumento que enxerga de novo**, e que passa a medir a mesma coisa que o
renderizador desenha.

### 3.2 — Pré-pose × pós-pose: o que é fato e o que seria mentira

O aceite pedido era "a caixa pré-pose e pós-pose diferem nos 15 itens". **Isso não é
verdadeiro — e forçá-lo seria falsificar a medição.** A diferença entre as duas caixas
é uma propriedade do **asset**, não do instrumento: onde a pose de fato deforma a caixa,
as leituras diferem; onde não há deformação, elas são iguais porque a malha é a mesma.

| | Itens | Por quê |
|---|---:|---|
| Caixa de bind **≠** caixa posada | **3/15** — serf, lenhador, pedreiro | São os itens do caminho `unidade-normalizada`: o primeiro clip do GLB (a caminhada) em t=0 deforma a silhueta (0,0041 / 0,0192 / 0,0405 u). |
| Caixa de bind **=** caixa posada, com esqueleto e clip | **5/15** — carpinteiro, milícia, fazendeiro, padeiro, arqueiro | O clip ocioso (`Armature\|clip0\|baselayer`) em t=0 **não** altera a caixa envolvente: a silhueta cabe na caixa de bind. A igualdade aqui é **fato medido**, não cache. |
| Caixa de bind **=** caixa posada, sem esqueleto | **7/15** — laborer, árvore, armazém, escola, quartel, serraria, torre de vigia | Sem esqueleto e sem clip **não existe deformação possível**: não há o que diferir. |

O que a correção garante — e o que a medição prova — é que **as duas caixas são
leituras independentes** (sem cache) e que a divergência aparece **exatamente** onde
ela existe. O instrumento anterior reportava `alturaCaixaU == alturaPoseU` **nos 15
itens**, inclusive nos 3 em que há deformação real: era cego para a própria malha.

### 3.3 — Veredito de escala contra o contrato **v2**

Contrato medido: `golden-scene/scale.json` **v2**, SHA-256
`8B7D33069D750C540ACAD349C5FED5BBFF8C1A6A3DBD412294F74989B60B3082` (byte a byte igual
a `20-spec/arte/migracao/scale.json`).

| Item | Altura medida | Referência v2 | Desvio | Veredito |
|---|---:|---:|---:|---|
| serf | 0,8459 u | 0,85 u | −0,48 % | **CONFORME** (C1) |
| woodcutter | 0,8692 u | 0,85 u | +2,26 % | **CONFORME** (C1) |
| stonemason | 0,8905 u | 0,85 u | +4,76 % | **CONFORME** (C1) — dentro do piso de 0,80–0,90 u |
| carpenter | 0,8500 u | 0,85 u | 0,00 % | **CONFORME** (C1) |
| militia | 0,8500 u | 0,85 u | 0,00 % | **CONFORME** (C1) |
| farmer | 0,8500 u | 0,85 u | 0,00 % | **CONFORME** (C1) |
| baker | 0,8500 u | 0,85 u | 0,00 % | **CONFORME** (C1) |
| bowman | 0,8500 u | 0,85 u | 0,00 % | **CONFORME** (C1) |
| tree | 1,8000 u | 1,80 u | 0,00 % | **CONFORME** (C2) |
| **storehouse** (3×3) | **2,9385 u** | **3,3906 u** | **−13,33 %** | **REPROVADO** (C3 e C4) |
| schoolhouse (3×3) | 1,4738 u | 2,2755 u | −35,23 % | **REPROVADO** (C3 e C4) |
| barracks (4×4) | 0,9852 u | 1,5923 u | −38,13 % | **REPROVADO** (C3 e C4) |
| sawmill (4×2) | 1,2091 u | 1,8602 u | −35,00 % | **REPROVADO** (C3 e C4) |
| laborer (proxy) | 0,7500 u | 0,85 u | −11,76 % | **PENDENTE (proxy)** — veto do placeholder |
| watchtower (proxy) | 1,0000 u | 3,6 u | −72,22 % | **PENDENTE (proxy)** — veto do placeholder |

**C1 (footprint, critério duro ≤ 0,02 tile) — agora julgado, com veredito:**

| Prédio | Desvio de largura | Desvio de profundidade | C3 |
|---|---:|---:|---|
| storehouse | 0,4 tile | 0,9143 tile | **REPROVADO** (20× e 45× o limite) |
| schoolhouse | 1,0569 tile | 0,4 tile | **REPROVADO** |
| barracks | 1,5251 tile | 1,4 tile | **REPROVADO** |
| sawmill | 1,4 tile | 0,3032 tile | **REPROVADO** |

**A referência do armazém mudou** de 3,0 u (tabela v1, refutada) para **3,3906 u**
(referência medida da v2, AD-ESC-03): o desvio passou de "2,05 %, passa" para
**13,33 %, reprova** — em altura **e** em C1.

**A tolerância tem uma leitura só.** O JSON de saída não tem mais `conformeAbsoluto`:
a leitura é a **relativa** (`unitHeightToleranceMode: "relativa"`, ≤ 5 % do alvo), que é
a que o dono do contrato fixou. Se o contrato mudar de modo, o instrumento **falha**
em vez de escolher leitura.

**Proxies fora do veredito de paridade (C5):** `laborer` e `watchtower` recebem
**PENDENTE (proxy)**, nunca "conforme" nem "reprovado", e o veto próprio do
placeholder fica registrado (0,75 u abaixo do piso de 0,80 u; 1,00 u que não lê como
torre).

### 3.4 — A execução

**Comando:** `npm run medir:escala` (→ `node tools/MIG-runtime-escala.js`).
**Ambiente:** container Linux (`node:24-bookworm-slim` + Chromium do Playwright,
`npm ci` limpo), com o repo montado e o `node_modules` Linux em volume.
**Log:** `40-verificacao/migracao/escala/WP-010-medir-escala-container.log` — o commit
está no log:

```
contrato: golden-scene/scale.json v2 (sha256 8B7D33069D750C540ACAD349C5FED5BBFF8C1A6A3DBD412294F74989B60B3082)
camera:   golden-scene/camera.json v2 (sha256 DEA963E94657C8A90A93FD1FB34442B2F4CBE70EFDAFEF748DD96540D36E55DD)
commit:   67eecee83f4e355d47c6af70309161619a8c3c25 (67eecee) [arvore limpa]
tolerancia: relativa (fracao 0.05 do alvo) — leitura unica
```

**Determinismo:** 15/15 valores **idênticos** em **4 execuções** — 1 no host Windows e
3 no container Linux (em commits diferentes: `d997652`, `26171e5` e `67eecee`). O único
campo que muda entre execuções é `medido_em` (e `ambiente`/`argsDoNavegador` quando
muda o container).

**Proveniência gravada no artefato:** commit completo, commit curto, estado da árvore
(vazia), versão e SHA-256 do contrato de escala **e** do contrato de câmera, modo da
tolerância, ambiente e argumentos do navegador.

### 3.5 — Checagens

| Checagem | Resultado |
|---|---|
| `tsc --noEmit` | **exit 0** |
| `eslint` nos arquivos tocados | **exit 0** |
| `vite build -c vite.three.config.mts` (container) | **exit 0** — `✓ built in 17.97s` |
| Contratos v2 byte a byte (SHA-256 origem ↔ cópia) | **idênticos**, 0 CRLF |
| `src/sim/**`, UI Phaser, assets | **0 arquivos alterados** |

### 3.6 — REVISOR-08 em detalhe

O card pedia a troca em `src/render/mapa.ts:18`. **Feita ao pé da letra, ela quebraria
a proibição de tocar a UI original do Phaser**: `centroDaVilaInicial` tem **dois**
consumidores — a câmera do Three (`src/three/game.ts:52`) **e** o enfeite do Phaser
(`src/render/scenes/WorldScene.ts:264`). Trocar a constante moveria o enfeite da
referência Phaser.

O contrato de câmera v2 resolve a ambiguidade: *"correção **SÓ** de câmera: o spawn
continua em (30; 34) no mundo"*. Então o valor entrou como **export novo**
(`centroideDaVila` = 33,0; 31,5, de `framing.villageCentreTiles`) e **só a câmera do
Three** passou a usá-lo. `centroDaVilaInicial` continua sendo o spawn e continua
alimentando o Phaser, **byte a byte igual**. O spawn no mundo não mudou.

---

## 4. O QUE FICOU DE FORA

| Item | Por quê |
|---|---|
| **A escala/footprint dos prédios (AD-ESC-02)** | É defeito **do produto**, aberto e independente. `normalizarModelo(obj, 2,6, false)` continua como está. Os 4 prédios **continuam reprovando** — a correção foi do instrumento. |
| **A nota do gate visual** | Não é do Builder: exige os dois avaliadores cegos de família oposta (assinatura não liberada). O 1,42/10 segue **histórico** de `ae19cd3`. |
| **A segunda família (`claude -p` / `codex exec`)** | Assinatura não liberada pelo sponsor. Pendência registrada, não bloqueio. |
| **MIG-V-02 (enquadramento) fechado** | A câmera agora **abre** no centroide; a **paridade de pixel** contra o Phaser (o gate mede 1522 ± 32 px) é medição do gate, não desta rodada. |
| **MIG-V-03 (rótulos), MIG-V-04, MIG-V-05** | Cards próprios, não tocados. |
| **A correção da AD-V-03 no mundo** | O spawn continua (30; 34) por contrato. |
| **Qualquer escrita em `D:/projetos/hermes-fabrica`** | D-08: somente leitura. |
| **O review do @Revisor** | É dele: `40-verificacao/reviews/WP-009.md` e a seção `REVISOR-ESC` não foram reescritos. |
| **Rodada extra de code review** | Nenhuma aberta. |

---

## 5. RISCOS

| Sev. | Risco | Situação |
|---|---|---|
| **Média** | **Achado novo — o pé do pedreiro afunda 0,0323 u** (≈ 2,07 px a 64 px/tile). O instrumento antigo reportava `minYPose = 0` ( lia o cache); o corrigido mostra o pé do **pedreiro** abaixo do plano do chão no primeiro frame da caminhada. O serf fica 0,0137 u **acima** do chão e o lenhador 0,0090 u abaixo. | **Reportado, não corrigido** (regra da rodada: defeito novo é reportar, não corrigir). É achado de **medição**, não de arte — o asset não muda. |
| **Média** | **O pedreiro passou a 4,76 % do alvo** (0,8905 u contra 0,85 u) — dentro dos 5 %, mas a **0,24 %** do limite, e a 0,0095 u do piso do veto (0,90 u). | Registrado no artefato por item. A margem estreita é o que a medição correta mostra; antes ela nem aparecia. |
| **Média** | **O `prepareM4Unit` do quadril mede 1 e-8 u de diferença** entre a caixa em cache e a malha deformada (ruído de ponto flutuante). | Isolado por limiar de 1e-6 u no JSON (`itensComDivergenciaAcimaDoRuido` × `itensEmQueALeituraEmCacheDivergente`). |
| **Baixa** | **`MIG_ESCALA_CHROMIUM_ARGS` e `MIG_ESCALA_POINTER`** são entradas de ambiente novas. | Default = comportamento do WP-009 (nenhum argumento; ponteiro ao lado do repo). O JSON grava os argumentos usados. |
| **Baixa** | O clone Windows **não tem shims `.cmd`/`.ps1`** em `node_modules/.bin` → `npm run build`/`dev` continuam quebrando nele (PIA-V-01). | Não é defeito de produto; medição e gate rodam em container Linux ou com `npm ci` no Windows. O harness **não** depende dos shims (chama `node_modules/vite/bin/vite.js` direto). |
| **Baixa** | O artefato é medido no commit `67eecee` (árvore **limpa**) e é carregado pelo commit seguinte, que **só acrescenta o arquivo de medição e este relatório** (2 arquivos de dado/doc, **zero código de runtime**). | Declarado no JSON (`commit` + `arvore: []`) e neste relatório. Determinismo reconferido: **15/15 idênticos** em 4 execuções (1 Windows + 3 Linux). O SHA medido é nomeado ao lado do veredito — nenhum veredito aqui depende de leitura herdada. |
| **Informativo** | A **nota do gate** não foi reemitida e o gate não foi remedido nesta rodada. | A remedição do gate é do @Verificador, em commit vigente. |

---

## 6. PRÓXIMO

1. **@Verificador** — remedir o gate visual em commit vigente (o 1,42/10 é histórico de
   `ae19cd3`) e conferir o enquadramento com a câmera agora no centroide: o critério
   do contrato é `vistaDoGrid().x = 1522 ± 32 px`. **A nota é do gate, não do Builder.**
2. **@ArtDirector** — o defeito de **C1/C4 dos prédios (AD-ESC-02)** segue aberto, com
   a referência medida do v2 e o veredito agora no JSON. Continua sendo decisão de
   arte/transform, não de instrumento.
3. **@Chief / @Diretor** — os **2 achados novos** (pé do pedreiro 0,0323 u abaixo do
   chão; pedreiro a 4,76 % do alvo) vão para quem decide o card de correção. Não abriram
   card nesta rodada.
4. **@Chief** — segunda família (`claude -p` / `codex exec`) segue **não liberada**;
   é a checagem que falta para fechar o card do WP-009.
5. **@Builder** — nada pendente nesta rodada.
