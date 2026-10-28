# `golden-scene/` — contratos do alvo da migração (RTS Phaser → Three.js)

Este diretório é o **destino** dos contratos que o gate lê. Ele **não** é uma fonte
autoral: cada arquivo aqui é a cópia byte a byte de um contrato de lane, gravado em
`20-spec/` na raiz do produto.

## Conteúdo

| Arquivo | Dono | Fonte canônica | O que o gate lê |
|---|---|---|---|
| `game-feel.md` | GameDesigner | `20-spec/game-design/game-feel-migracao.md` | Itens CORE (C1–C12) e GÊNERO (N4–N12) do gate de game feel |
| `scale.json` | ArtDirector | `20-spec/arte/migracao/scale.json` | Altura-alvo, tolerância e footprint de prédios e unidades |
| `camera.json` | ArtDirector | `20-spec/arte/migracao/camera.json` | Projeção, enquadramento, métrica de paridade e regras de rótulo |

## Base de resolução dos ponteiros — leia antes de seguir qualquer caminho

Os três arquivos citam caminhos como `20-spec/migracao/CICLO-ESCARAMUCA.md` e
`95-migracao-threejs/docs/GDD.md`. **Esses caminhos são resolvidos a partir da raiz do
produto `pianco-3d-spike/`**, não a partir deste diretório e não a partir da raiz do
clone `95-migracao-threejs/`.

Exemplo: o campo `sourceOfTruth` de `scale.json` vale
`pianco-3d-spike/20-spec/arte/migracao/ART-CONTRACT-MIGRACAO.md`.

> Isto é deliberado: os contratos são canônicos no produto e o clone carrega a cópia
> de leitura. **Não "conserte" os caminhos quebrando a cópia byte a byte** — se um
> caminho precisar mudar, o contrato muda na origem e a cópia é refeita.

## Regra de manutenção

1. A mudança acontece em `20-spec/` (a lane dona do contrato).
2. A cópia em `golden-scene/` é refeita a partir da nova origem.
3. O hash da cópia é conferido contra o da origem — os dois têm de ser idênticos.

Copiado em 2026-10-28 (WP-009) a pedido do @ArtDirector e do @GameDesigner. O
`golden-scene/` do spike de duelo 3D (`30-build/golden-scene/`, na raiz do produto) é
**outro produto** — câmera iso 45°, 2 unidades, 6 HP — e não vale para este RTS.
