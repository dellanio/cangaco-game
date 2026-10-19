---
name: pianco-spritecook-units
description: Gerar unidades do Piancó pintadas a mao no SpriteCook (base, 4 vistas, andar) e monta-las no atlas, com a receita e as medidas aprovadas no builder (laborer).
---

# Unidades pintadas no SpriteCook

Receita medida e aprovada pelo operador no `laborer` (2026-10-19, branch `teste-spritecook`). Vale para as demais unidades. Passa antes por `../pianco-sprite-director/SKILL.md`; contrato de luz em `../pianco-render-contract/SKILL.md`. Cada geracao gasta credito: diga o orcamento antes e registre o gasto no `registro.json`. Arte so quando o operador pede aquela unidade.

## 1. Referencia: a unidade em pixel art vale para proporcao, nao para estilo

- O estilo do jogo e **pintado a mao** (como os predios). Nunca `pixel=true` e nunca a pixel art como estilo.
- Descreva a unidade **do jeito que ela e na pixel art** (capacete, torso, tiras, bolsa, botas, ferramenta) e passe a pixel art so como `reference_asset_id`. Proporcao chibi: cabeca grande, ombros largos, braco grosso, perna curta.
- **Nao** passe outra unidade pintada como `style_asset_ids`: o modelo copia a roupa dela (o builder saiu igual ao serf, de chapeu de palha).
- Modelo `gpt-image-2`, `pixel=false`, fundo transparente, 9 creditos por imagem. Envie o PNG local por `create_asset_upload` + PUT + `finalize_asset_upload`.
- Ferramenta na mao: o operador pediu martelo para o builder (picareta nao). Conferir a ferramenta na imagem base antes de gerar as vistas.

## 2. Base e vistas

1. Base de frente (S). Aprovada pelo operador antes de gastar nas outras.
2. Quatro vistas com `edit_asset_id` = a base aprovada: N, SE, E (perfil), NE. O prompt de cada uma diz "mesmo personagem, roupa, cores, proporcao e ferramenta", a direcao, e **pede volume**: "espessura real do peito, braco de tras parcialmente escondido, nao chapado, nao recorte de papel".
3. Oeste, sudoeste e noroeste espelham E, SE e NE no render.
4. Guarde base e vistas em `assets/base/units/<id>-spritecook-pintado/` com `registro.json` (asset_id de cada uma). Descarte guardado com sufixo (`_v1_...`), nao apagado.

## 3. Andar

- `animate_game_art`, `frame-engine-v1.1`, `pixel=false`, `output_format=spritesheet`, 8 quadros, 20 creditos por direcao; folha 5120x640 (8 de 640).
- Fonte de cada direcao: a vista em pe dela (S parte da base).
- Prompt: passo "no lugar", mesmo tamanho, camera parada, laco. `negative_prompt`: fumaca, poeira, particulas, cabelo, rastro, zoom de camera, fundo, chao, sombra, texto.
- **De frente (S) e preciso pedir a passada**: pes juntos sob o corpo (nao abertos), uma perna sobe com o joelho dobrado enquanto a outra fica firme, as pernas se cruzam. Sem isso saiu com as pernas abertas e quase paradas. Negative: "wide stance, legs apart, standing still".
- Confira a direcao de **cada folha ao baixar** (os job ids saem na ordem de envio; ja trocamos N e E uma vez). Abra uma prancha dos 8 quadros antes de montar.
- Se uma direcao sair com manchas coladas (grumos), gere de novo com o `negative_prompt`.

## 4. Montagem no atlas

`tools/laborer-pintado.py` (copie e troque o id/caminhos para outra unidade):

- 5 direcoes (s, se, l, ne, n), andar 8 quadros e parado 4 (a vista em pe, o tronco sobe 1 px), quadro 64x96, pe em y=91, centro x=32. O JSON do atlas nao muda.
- **Nunca esticar no eixo x.** Esticar o perfil do serf o deixou "folha de papel". O volume vem do desenho; se faltar, regerar a vista.
- Escala por direcao = altura alvo x bonus / altura da uniao dos quadros do andar. Nitidez: `UnsharpMask(radius=0.8, percent=130, threshold=2)`.

## 5. Medidas aprovadas (laborer)

| Direcao | Altura (px) |
|---|---|
| S, N | 86 |
| SE, NE | 89 (bonus 1,04) |
| E (perfil) | 92 (bonus 1,07) |

- Base 86 = 5% acima do obreiro de antes (82), que o operador achou pequeno.
- Os bonus existem porque de lado o corpo e bem mais estreito (30-50 px contra 60 de frente) e a mesma altura parece menor. Sao ajuste de aparencia, aprovado a olho; para outra unidade, comece com os mesmos bonus e confira no jogo.
- A pixel art das outras unidades tem 70-75 px; o builder e mais alto (corpulento). **Em aberto:** a altura do serf e dos demais (o `serf` em `../pianco-units/SKILL.md` e H=73). Nao fixe por analogia: pergunte ao operador.

## 6. Conferir no jogo

`npm run shot -- T-SPRITECOOK-BUILDER` (adapte o roteiro): fila parada e grupo andando, com serf e predio ao lado. Abra as capturas com Read, pois e evidencia da feature. Rode pela trava de testes. `verify:rapido` pode reprovar testes que comparam com a arte antiga; registre, nao esconda.
