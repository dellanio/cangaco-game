# Piancó — revisão das imagens

## Problemas por prioridade

- **P0** — Nenhum bloqueio visual comprovado nas capturas.
- **P1** — Os infantes da frente repetem porte e postura. Entre passo1 e passo3, os braços da mesma fila mudam de posição quase juntos. Variar as poses de espera e a recuperação dos golpes sem alterar o instante do dano.
- **P1** — A profundidade perde força ao abrir o mapa. Em longe-1920.jpg, o conjunto de casas e o combate têm bordas de peso semelhante, e o terreno entre eles tem pouca variação de relevo aparente. Melhorar a leitura de desníveis e variar o agrupamento da vegetação, conservando o contraste das facções.
- **P2** — A margem do açude é suave, mas as faixas longas na água lembram pinceladas paralelas. Nas árvores secas a mancha de contato domina a projeção. Em panorama-1920.jpg há uma faixa escura na borda esquerda, junto ao limite do mapa.

## Sete comparações

Comparei controles/ref.png com cada variante a 1920 × 1080. O ref.png da pasta principal coincide com o controle em RGB. Em ab0, cerca de 0,001% dos pixels mudam em até um nível por canal. A coluna Δ indica a média absoluta das diferenças RGB na tela inteira, na escala de 0 a 255, incluindo a interface. Os recortes são dados em pixels a partir do canto superior esquerdo. A magnitude mede a extensão e intensidade da alteração, sem atribuir qualidade.

| Técnica e variante | Δ | Região (x, y, largura × altura) e leitura |
| --- | ---: | --- |
| Poeira procedural, ab1 | 3,342 | 1460, 455, 315 × 160. A terra à direita da lavoura ganha manchas mais escuras e transição irregular junto às fissuras. Sem a camada ainda há textura. Contribuição clara para a variação do solo. |
| Normais, ab2 | 1,247 | 95, 225, 315 × 160. O barranco abaixo das pedras perde a borda sombreada e parece pintado quando se removem as normais. Ganho visível de relevo. |
| Rugosidade variável, ab3 | 0,495 | 320, 680, 315 × 160. A fileira de telhas à esquerda perde reflexos verticais claros com valor fixo. Útil nas telhas, sutil na escala do panorama. Não comprova a resposta do couro. |
| Oclusão do material, ab4 | 1,225 | 1010, 0, 315 × 160. O piso sob o telhado interno do pátio e os encaixes da alvenaria clareiam na variante. A oclusão separa as peças, com perda de detalhe nos vãos mais escuros. |
| Sombra direcional e prolongamento de contato, ab7 | 0,711 | 1020, 340, 315 × 160. A sombra escura à esquerda da oficina com interrogação recua em ab7. As retiradas isoladas ab5 e ab6 dão Δ de 0,552 e 0,150. Sob as árvores secas em 1280, 580, 280 × 170, ainda sobra uma mancha mesmo em ab7. A contribuição é localizada. |
| Céu rasante, ab9 | 0,051 | 870, 220, 315 × 160. Retirar o céu escurece o açude, sobretudo as estrias claras. Só 0,41% da tela varia em pelo menos três níveis médios por pixel. O efeito é visível na água, discreto na vila inteira. |
| AgX frente a ACES, aces | 13,425 | 700, 390, 315 × 160. Com ACES o telhado duplo fica vermelho intenso e a areia mais amarela. AgX aproxima o barro e a terra da referência e preserva a separação entre telha e bandeira. Maior diferença global. |

## Limites da verificação

O contrato pede sol ao sul e projeção para o norte, sem componente leste–oeste e com comprimento de 0,50 a 0,65 da altura. As imagens não mostram desvio lateral sistemático inequívoco. A vista ortográfica encobre boa parte da projeção atrás dos próprios objetos. Sem altura conhecida, orientação e escala da projeção no chão, a direção exata e a razão permanecem **sem confirmação**. A referência artística tem sombras laterais e não foi usada como gabarito geométrico.

As seis imagens separam cinco intervalos de 100 ms em câmera fixa, nos ticks 57 a 62. Permitem avaliar a coordenação dos gestos, sem medir fluidez em tempo real. Em grande e choque a concentração das tropas é clara. Em fase-04-boqueirao o objetivo e os núcleos descobertos continuam visíveis. A área escura de exploração foi tratada como informação de jogo. Vila foi usada para escala e panorama para distribuição das mesmas construções. A referência mostra o contador da seca em 0:44 e vila em 2:39, portanto a estação coincide, mas a igualdade da hora solar não está demonstrada.
