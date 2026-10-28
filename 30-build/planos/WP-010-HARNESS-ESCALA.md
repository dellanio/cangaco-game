# WP-010 — Correção de 1 rodada do instrumento de escala (códigos REVISOR-01/02/03/04/07/08/09)

**Alvo:** `95-migracao-threejs/` · **Branch:** `pkg/wp-009-escala` · **Data:** 2026-10-28
**Executor:** @Builder · **Origem:** code review do @Revisor (`40-verificacao/reviews/WP-009.md`,
seção `REVISOR-ESC` de `20-spec/RISCOS.md`) · **Modo:** POC

## 1. Por que este pacote

O @Revisor aprovou o pacote WP-009 (o produto não está bloqueado), mas o **WP-009
não pode ser aceito como instrumento de aceite de escala** enquanto REVISOR-01 e
REVISOR-02 estiverem abertos:

- O instrumento media a **caixa em cache**, não a malha que o renderizador desenha.
  No commit do gate (`ae19cd3`) ele reportou **0,8500 u / CONFORME** com a malha
  renderizando **84,5939 u** — **99,52× de ponto cego**. O WP-009 teria dado
  **falso verde** exatamente no defeito que reprovou o gate.
- O alvo carregava o contrato **v1**, e o dono do contrato já tinha publicado o
  **v2** (28/10). O instrumento julgava contra uma tabela que a medição já refutou.

Esta rodada é **uma passada**: os 4 itens de harness (REVISOR-01/02/03/04) e os
pontuais REVISOR-07/08/09, mais o REVISOR-05 (consequência do 01). Nenhum item
abre card de retrabalho.

## 2. Escopo

### Dentro

| ID | Sev. | O que muda |
|---|---|---|
| REVISOR-01 | alta | `src/three/escala-medida.ts` mede a **malha deformada**: o cache de `boundingBox` do `SkinnedMesh` é invalidado antes de cada remedida (o three 0.180 nunca invalida). |
| REVISOR-05 | média | Consequência do 01: a caixa de bind e a caixa posada passam a ser leituras independentes. Onde a pose deforma a caixa, a diferença **aparece**. |
| REVISOR-02 | alta | Contrato **v2** no alvo: `golden-scene/scale.json` v2 (copia byte a byte de `20-spec/arte/migracao/scale.json`) e `golden-scene/camera.json` v2; a medição é reemitida contra o v2. |
| REVISOR-03 | média | `vereditoPredio` **julga C1** (footprint ≤ 0,02 tile) e C4 (altura). O JSON ganha **campo de veredito** por item. |
| REVISOR-04 | média | Leitura **única** da tolerância (relativa, ≤ 5 % do alvo). A leitura absoluta saiu do JSON. As faixas vêm do contrato (`unitHeightBandU`, `buildingHeightBandU`), não de constantes no código. |
| REVISOR-07 | alta | Correção do artefato **BUILDER-ESC-03** (`20-spec/RISCOS.md` e `30-build/medicoes/WP-009-LEITURA-DA-MEDICAO.md` §5). |
| REVISOR-08 | média | A câmera do alvo centraliza no **centroide da vila (33,0; 31,5)** (`golden-scene/camera.json` v2, `framing.villageCentreTiles`), como o Phaser faz. |
| REVISOR-09 | baixa | **Proveniência**: commit, versão e SHA-256 do contrato no JSON; **um dono só** do artefato (o repo), sem cópia duplicada. |

### Fora (e por quê)

- **`src/sim/**`, a UI original do Phaser e os assets** — não tocados (D-057 e o
  veto (f) do contrato).
- **A correção da escala dos prédios (AD-ESC-02)** — é defeito **do produto**,
  aberto e independente; este pacote corrige o **instrumento**, não o produto.
  `normalizarModelo(obj, 2,6, false)` continua como está.
- **Nota de gate visual** — não é do Builder; exige os dois avaliadores cegos de
  família oposta (assinatura não liberada).
- **Rodada extra de code review** — nenhuma aberta aqui.
- **O review do @Revisor** — é dele; não foi reescrito.
- **`D:/projetos/hermes-fabrica`** — somente leitura (D-08).

## 3. Critérios de aceite

1. `npm run medir:escala` roda os 15 itens contra o **contrato v2** e produz
   `30-build/medicoes/MEDICAO-ESCALA.json` com **commit**, **versão do contrato**
   e **SHA-256 do contrato**.
2. O JSON traz, por item, o **status** (`CONFORME` / `REPROVADO` /
   `PENDENTE (proxy)`) e os **critérios** do contrato v2 (C1 unidade, C2 árvore,
   C3 footprint, C4 altura de prédio, C5 proxy).
3. O `vereditoPredio` **julga C1**: o armazém reprova com 0,4 e 0,9143 tile de
   desvio contra o limite duro de 0,02 tile.
4. O **armazém** é julgado contra a referência **medida** do v2 (**3,3906 u**),
   e não contra a tabela herdada do v1 (3,0 u).
5. A tolerância tem **uma** leitura (relativa). `conformeAbsoluto` não aparece
   mais no JSON.
6. Proxies (`laborer`, `watchtower`) recebem status **PENDENTE (proxy)** — nunca
   "conforme" nem "reprovado" — e o veto próprio sobre o placeholder é reportado.
7. O instrumento mede a **malha deformada** e o JSON registra o **ponto cego**
   do instrumento anterior, medido (não estimado), por item.
8. A câmera do alvo abre no **centroide (33,0; 31,5)**; o spawn continua em
   (30; 34) e o Phaser **não** muda.
9. `npm run typecheck` e `eslint` verdes nos arquivos tocados.
10. `src/sim/**`, a UI original do Phaser e os assets **intactos** (diff vazio).

## 4. Como a medição passa a ser feita

O instrumento continua reproduzindo o runtime (importa `normalizarModelo`,
`prepareM4Unit` e `iniciarPoseParada` e os chama como `game.ts:111`/`113`).
A diferença é **como a caixa é medida**:

| | Antes (WP-009) | Agora (WP-010) |
|---|---|---|
| Caixa | `Box3.setFromObject()` — **reusa** `object.boundingBox` | `Box3.setFromObject()` **depois** de invalidar o cache do `SkinnedMesh` |
| O que mede | a caixa que a normalização mediu (bind), reada como se fosse a posada | os **vértices deformados** — o que o renderizador desenha |
| Ponto cego | invisível (o motor nunca invalida o cache) | **medido** por item (`pontoCego` no JSON) |

Ordem da remedida (a receita já provada pelo @Verificador em
`40-verificacao/mig-gate-v-head/instrumento/medir-deformada.ts`):
`skeleton.update()` → `boundingBox = null` → `computeBoundingBox()` →
`applyMatrix4(matrixWorld)`.

## 5. Arquivos afetados

| Arquivo | Mudança |
|---|---|
| `src/three/escala-medida.ts` | remedida sobre a malha deformada; leitura com cache registrada para medir o ponto cego |
| `tools/MIG-runtime-escala.js` | vereditos contra o contrato v2 (C1..C5), leitura única, proveniência, dono único do artefato |
| `golden-scene/scale.json` | **v2** (cópia byte a byte da origem) |
| `golden-scene/camera.json` | **v2** (carry-over de 28/10 07:41, conferido byte a byte) |
| `src/render/mapa.ts` | novo `centroideDaVila` (33,0; 31,5) — o spawn continua no Phaser |
| `src/three/game.ts` | a câmera do alvo abre no centroide |
| `30-build/medicoes/WP-009-LEITURA-DA-MEDICAO.md` | §5 corrigido (REVISOR-07) |
| `30-build/medicoes/MEDICAO-ESCALA.json` | artefato reemitido (dono único) |
| `30-build/planos/WP-009-ESCALA.md` | critério 2 atualizado (dono do artefato) |
| `30-build/planos/WP-010-HARNESS-ESCALA.md` | este plano |

`20-spec/RISCOS.md` (§BUILDER-ESC-03) fica fora do repo do alvo — é o registro do
produto, e a correção do artefato do @Builder vive lá.
