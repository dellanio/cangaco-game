# RV42 · A feira de Campina Grande

Fase 5 da campanha, semente 101005, cliente WebGL 2 a 1280 × 720. A partida começou no estado original da fase. O comando PlaceRoad ligou as portas do Armazém, da Escola e da Bodega ao Quartel. A ordem pediu a linha de (14, 61) a (29, 61), seguida de (29, 62) a (31, 62), inclusive. Os próprios habitantes transportaram a pedra e assentaram a rua.

[Entrega das pedras](obra.webp) · [Vista geral](geral.webp) · [Bodega abastecida](bodega.webp)

## Comparação no mesmo instante

A imagem superior mostra a RV41 e a inferior, a RV42. Recorte do quadro no passo 600, centro (23, 62), zoom 46 e inclinação de 46°. Os sulcos acompanham a curva, e as margens recebem pequenas macambiras e cascalho. Os carregadores inclinam o tronco e usam lados opostos quando se cruzam. A sombra dos pés acompanha o desvio. Os destinos continuam os mesmos.

![Armazém, Escola, Bodega e Quartel](rua.webp)

## Controle da simulação

A partida avançou em passos controlados pelo cliente, sem substituir o estado. As duas execuções coincidiram nos sete pontos quanto ao hash da simulação, às posições lógicas e gestos civis, aos postos, à quantidade de ruas e ao número de chamadas de desenho.

| Passo | Trechos prontos | Em obra | Chamadas | Hash em ambas as versões |
|---:|---:|---:|---:|---|
| 0 | 0 | 0 | 10 | `55740358ac5be864` |
| 10 | 0 | 19 | 11 | `aae009c05410d5e4` |
| 60 | 0 | 19 | 13 | `769e10033d72457b` |
| 120 | 0 | 19 | 13 | `d1e9bce70f7bb1ec` |
| 240 | 2 | 17 | 13 | `7a891021c52ece47` |
| 480 | 16 | 3 | 11 | `ba3e4f0288b00313` |
| 600 | 19 | 0 | 12 | `d20a9a1f1766c972` |

## Circulação e cozinha

No passo 600 a rua estava pronta e a despensa da Bodega ainda vazia. A primeira entrega de pão apareceu no passo 639. Ao fim da observação, no passo 685, o estoque continha dois pães e uma linguiça. A fumaça ganha largura ao subir e se dispersa com a brisa. Com a chuva ela fica mais tênue. Pausar o estabelecimento interrompe a emissão, sem apagar imediatamente a fumaça anterior.

![Bodega em atividade na chuva](bodega.webp)

O trecho em movimento foi capturado de 636 a 685, um quadro por passo de 100 ms, zoom 60, centro (23 e 59,6). O desenho usa a mesma fase para a inclinação do carregador e da mercadoria. O desvio lateral máximo nas ruas é de 0,185 célula por sentido. Em cruzamentos e portas ainda pode haver sobreposição.

A revisão cobre a abertura da fase em navegador com renderização por software. A contagem de chamadas não mede a taxa de quadros em aparelhos físicos. A fonte externa do menu ficou indisponível durante a captura.
