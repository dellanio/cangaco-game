# WP-009 — Leitura da medição de escala relativa

**Alvo:** `95-migracao-threejs/` · **Branch:** `pkg/wp-009-escala` · **Data:** 2026-10-28
**Medição:** `40-verificacao/migracao/escala/MEDICAO-ESCALA.json`
**Prints:** `40-verificacao/migracao/escala/*.png` · **Comando:** `npm run medir:escala` · `npm run cena:escala`

> Esta é a **leitura do Builder sobre dados medidos**, não uma decisão de correção.
> A correção pertence ao card do @ArtDirector/@Revisor, agora com número em vez
> de hipótese.
>
> **Atualizado em 28/10 (rodada WP-010):** esta leitura foi medida contra o
> contrato **v1**. O contrato vigente é o **v2** (`20-spec/arte/migracao/scale.json`
> v2, copiado para `golden-scene/scale.json`), e o instrumento foi corrigido
> (mede a **malha deformada**, julga C1, leitura única da tolerância).
> A remedição está em `30-build/medicoes/WP-010-RELATORIO.md` e no artefato
> `30-build/medicoes/MEDICAO-ESCALA.json`. O **capítulo 5 foi corrigido**
> (REVISOR-07) e o **capítulo 7 foi superado** pelo contrato v2 (tolerância
> relativa, leitura única).

## 1. Como foi medido

O harness reproduz o runtime, não o reimplementa: `src/three/escala-medida.ts` importa
`normalizarModelo` (`src/three/modelo.ts`), `prepareM4Unit` (`src/three/assets/m4.ts`) e
`iniciarPoseParada` (`src/three/apresentacao.ts`) **e os chama exatamente como
`src/three/game.ts:111` chama**. Duas caixas por item:

- `alturaCaixaU` — `Box3` **antes** da pose: é a base da normalização.
- `alturaPoseU` — `Box3` **depois** da pose de parada (idle em t=0): é o que o jogador vê.

Nenhum estado de partida foi lido; nenhum asset foi alterado.

## 2. Resultado

| Item | Caminho de runtime | Altura medida | Alvo do contrato | Desvio | Veredito |
|---|---|---:|---:|---:|---|
| serf | `normalizarModelo(0,85)` | **0,8500 u** | 0,85 | 0 % | conforme |
| woodcutter | `normalizarModelo(0,85)` | **0,8500 u** | 0,85 | 0 % | conforme |
| stonemason | `normalizarModelo(0,85)` | **0,8500 u** | 0,85 | 0 % | conforme |
| carpenter | `prepareM4Unit` | **0,8500 u** | 0,85 | 0 % | conforme |
| militia | `prepareM4Unit` | **0,8500 u** | 0,85 | 0 % | conforme |
| farmer | `prepareM4Unit` | **0,8500 u** | 0,85 | 0 % | conforme |
| baker | `prepareM4Unit` | **0,8500 u** | 0,85 | 0 % | conforme |
| bowman | `prepareM4Unit` | **0,8500 u** | 0,85 | 0 % | conforme |
| **laborer** | proxy (sem asset 3D) | **0,7500 u** | 0,85 | −11,8 % | **reprovado** (abaixo do piso de veto 0,80) |
| tree | `normalizarModelo(1,8)` | 1,8000 u | 1,80 | 0 % | conforme |
| **storehouse** 3×3 | `normalizarModelo(2,6)` | 2,9385 u | 3,0 | −2,05 % / −0,0615 u | depende da leitura da tolerância |
| **schoolhouse** 3×3 | `normalizarModelo(2,6)` | **1,4738 u** | 3,0 | −50,9 % | **reprovado** |
| **barracks** 4×4 | `normalizarModelo(2,6)` | **0,9852 u** | 4,0 | −75,4 % | **reprovado** |
| **sawmill** 4×2 | `normalizarModelo(2,6)` | **1,2091 u** | 3,0 | −59,7 % | **reprovado** |
| **watchtower** 2×2 | proxy (sem asset 3D) | **1,0000 u** | 2,6 | −61,5 % | **reprovado** |

Cobertura do footprint (largura medida ÷ footprint do dado): storehouse 87 %,
schoolhouse 65 %, barracks 62 %, sawmill 65 %, watchtower 100 %.

## 3. O que a medição **refuta**

**AD-V-01 (a hipótese do ArtDirector) — a causa candidata do 0,00 em escala relativa
está errada.** O caminho `prepareM4Unit` "só embrulha em pivô, não normaliza" é
verdade **no código** — mas o resultado em tela é **0,8500 u exatos**, igual ao do
caminho normalizado. A razão está nos manifestos dos lotes: `public/meshy/lots/m4/manifest.json`
e `public/meshy/lots/mig-006-r/manifest.json` declaram `"normalized_unit": true` e
descrevem o wrapper `RuntimeNormalization_085tile_plusZ` **assado no asset**, com
grounding no canal Y. O asset já chega em 0,85 tile.

As **8 unidades com asset 3D estão todas em 0,85 u**, com o pé no chão (`minYPose` = 0).
**Não há o que corrigir no caminho das unidades.** O print `cena-unidades-armazem.png`
mostra serf, carpenter e farmer lado a lado: alturas idênticas.

> Consequência: o card de correção **não deve mexer no caminho das unidades** — mexer
> ali seria normalizar duas vezes e risco de estragar o que está certo.

## 4. O que a medição **confirma** (e agrava)

**AD-V-02 — o defeito real é o prédio.** `normalizarModelo(obj, 2,6, false)` normaliza o
**maior lado horizontal** para 2,6 u, ignorando o footprint do dado. O pior caso medido
é pior do que a estimativa do contrato:

| Prédio | Footprint | Altura medida | Altura-alvo | Quanto do footprint cobre |
|---|---|---:|---:|---:|
| Quartel | 4×4 | **0,9852 u** | 4,0 | 62 % |
| Serraria | 4×2 | 1,2091 u | 3,0 | 65 % |
| Escola | 3×3 | 1,4738 u | 3,0 | 65 % |
| Armazém | 3×3 | 2,9385 u | 3,0 | 87 % |
| Torre de vigia | 2×2 | 1,0000 u | 2,6 | 100 % (proxy) |

O quartel é o caso extremo: **0,9852 u de altura** — o GLB autoral é largo e baixo, e
achatar o maior lado em 2,6 u colapsa a altura. O print `quartel-footprint.png` mostra
o quartel achatado dentro da grade 4×4, com uma figura humana ao lado para escala.

## 5. CORRIGIDO (28/10/2026, REVISOR-07): MIG-V-01 **não** é sintoma do prédio

> **O que este capítulo afirmava (WP-009, 28/10) e foi retirado:**
> *"MIG-V-01 («unidades renderizadas gigantes ocultam a vila») é sintoma da altura
> esmagada dos prédios, não de unidades infladas. Uma pessoa mede 0,85 u. O quartel
> mede 0,9852 u — 1,16× uma pessoa. Uma tropa de 0,85 u ao lado de um quartel de
> 0,99 u parece enorme, e o quartel parece um galpão."*

**Por que a afirmação estava errada.** O defeito do prédio é **real** (AD-ESC-02:
`normalizarModelo(obj, 2,6, false)` ignora o footprint) e **segue aberto**, mas é
**causa distinta**: prédio e unidade são defeitos separados, e o do prédio produz
um **galpão achatado** — não o **fragmento de bota com uma ordem de grandeza de
erro** que o gate viu. No commit do gate (`ae19cd3`) a **unidade sozinha**
renderizava **85 u** (o "pé gigante"); o prédio não produz esse sintoma.

**Consequências que continuam valendo:**

1. **Corrigir o prédio NÃO fecha MIG-V-01** — e o quartel continua reprovando por
   conta própria (footprint e altura).
2. **A AD-V-01 continua refutada, mas pela razão correta:** o caminho pivô
   (`prepareM4Unit`) não tem o que corrigir **porque o asset já chega
   normalizado** (`manifest.json`, `normalized_unit: true`), e **não** "porque a
   causa é o prédio".
3. Quem for corrigir a escala pela direção da unidade não vai "quebrar o que está
   certo" — mas também não vai fechar o MIG-V-01 por essa via.

**Onde está a correção:** `20-spec/RISCOS.md` §BUILDER-ESC (BUILDER-ESC-03
reescrito) e §REVISOR-ESC (REVISOR-07). O texto do @Revisor não foi tocado:
`40-verificacao/reviews/WP-009.md` e a seção REVISOR-ESC são dele.

## 6. Duas correções pontuais que a medição isolou

1. **`laborer` (proxy sem asset 3D) = 0,7500 u**, abaixo do piso de veto de 0,80 u.
   O proxy de unidade sai de `game.ts:114` com escala `(0,35; 0,75; 0,35)` — a altura
   0,75 u está **hard-coded**, não herdada do asset. Correção de uma constante.
2. **`watchtower` (proxy) = 1,0000 u** contra 2,6 u do contrato, porque o proxy de
   prédio (`game.ts:114` + `game.ts:153`) é uma caixa 1×1×1 escalada no footprint, com
   altura fixa em 1 u. Todo prédio sem asset 3D fica com 1 u de altura.

## 7. Ambiguidade do contrato que a medição expõe

A tolerância do contrato aparece como `unitHeightTolerance: 0,05` ao lado de
`unitHeightU: 0,85` (leitura: **0,05 u absoluta**), e a ART-CONTRACT §4.2 R6 fala em
"**≤ 5 %**" (leitura: **relativa**). São critérios diferentes e mudam o veredito do
armazém: desvio de 0,0615 u / 2,05 % — **passa na leitura relativa, falha na absoluta**.
O JSON reporta as duas (`conformeRelativo` e `conformeAbsoluto`) e o veredito final
fica com o gate. Todos os outros reprovados reprovam nas duas leituras.

> **Resolvido em 28/10 (contrato v2 do @ArtDirector).** A leitura é **única e
> relativa** (`unitHeightToleranceMode: "relativa"`, ≤ 5 % do alvo). O instrumento
> do WP-010 **removeu a leitura absoluta** do JSON de saída: o dono do contrato
> fixou a leitura, e o instrumento não escolhe leitura. Nota: contra a referência
> **medida** do v2 (armazém **3,3906 u**) o desvio é **13,33 %** — o armazém
> reprova por altura **e** por C1 (footprint), que não tem faixa.

## 8. O que a medição **não** decide

- A correção: é card do @ArtDirector/@Revisor, agora com número.
- A nota de fidelidade e o gate visual: @Designer + @Revisor.
- O enquadramento (AD-V-03) e os rótulos (AD-V-04): cards próprios, não tocados aqui.
- `tuning/balance-targets.json`: lane do @GameDesigner.

## 9. Ambiente: o clone não tinha bundler funcional

`npm run dev`, `npm run build` e `npm run shot` **falhavam** neste clone:
`node_modules` foi instalado no Linux (`@rolldown/binding-linux-x64-gnu`) e copiado
para o Windows, e o binding nativo do Windows não existia — o Vite 8 morre com
`Cannot find native binding`. Corrigido localmente com o binding oficial
`@rolldown/binding-win32-x64-msvc@1.2.9` (a versão que o `rolldown@1.2.9` exige),
extraído só para `node_modules/@rolldown/binding-win32-x64-msvc`. **O `package-lock.json`
não foi tocado.** Clone novo, instalado no Windows, nasce certo.
