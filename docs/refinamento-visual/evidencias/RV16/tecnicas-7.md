# Piancó — validação visual após a correção da sétima rodada

## Sete comparações na nova captura

O arquivo controles/ref.png coincide em RGB com ref.png. Na repetição ab0, cerca de 0,001% dos pixels variam em até um nível por canal. Cada Δ é a média das diferenças absolutas em RGB entre a imagem completa e a variante indicada, calculada na tela inteira de 1920 × 1080, com interface e escala de 0 a 255. A conclusão considera a leitura visual dos recortes, identificados por x, y, largura e altura.

| Técnica e variante | Δ | Melhorou a imagem? | Evidência na escala nativa |
| --- | ---: | --- | --- |
| Poeira procedural, ab1 | 3,342 | Sim | (1460,455,315,160) A variação escura no solo junto às fissuras e sob as pequenas moitas reduz a aparência lisa da terra seca. |
| Normais, ab2 | 1,245 | Sim | (95,225,315,160) A borda sombreada sob as pedras forma um desnível. Na variante, o barranco quase se confunde com o terreno mais baixo. |
| Rugosidade variável, ab3 | 0,494 | Sim, nas telhas | (320,680,315,160) Os reflexos estreitos na cobertura junto à chaminé dão forma ao barro. Com rugosidade fixa a luz fica uniforme. O couro é pequeno demais para afirmar o mesmo. |
| Oclusão do material, ab4 | 1,225 | Sim | (1010,0,315,160) Os pilares se separam do fundo escuro sob o telhado do pátio. Sem oclusão, o interior clareia e perde volume. |
| Sombra direcional e prolongamento de contato, ab7 | 0,709 | Sim, com ressalva | (990,340,345,180) A sombra separa as paredes dos beirais, mas deixa a mesa ao lado da interrogação quase preta. O tampo clareia em ab5, sem sombra direcional (Δ 0,550). Em ab6, sem prolongamento (Δ 0,150), a mancha persiste. |
| Céu rasante, ab9 | 0,048 | Sim, no açude | (870,220,315,160) Os reflexos curtos clareiam o centro azul do açude e quebram a uniformidade da superfície. Em 0,449% da tela a diferença média por pixel alcança pelo menos três níveis. |
| AgX frente a ACES, aces | 13,402 | Sim | (700,390,315,160) Com ACES o telhado duplo fica vermelho vivo e a rua amarela. AgX aproxima o barro da referência, preservando a diferença entre telha e bandeira. |

As sombras são perceptíveis. O contrato pede sol ao sul e sombra norte sem componente leste–oeste, medindo de 0,50 a 0,65 da altura. Faltam orientação calibrada dos eixos do terreno e altura conhecida para certificar essa geometria somente pelas imagens. As sombras laterais da referência artística não substituem o contrato.

## Equivalência da dupla após a mudança de pose

A trajetória observada é equivalente à da captura anterior. Comparei as 21 imagens corrigidas com os mesmos passos da sétima rodada, de passo0 a passo20, câmera constante e ticks 57 a 77, a cada 100 ms. A diferença absoluta média de RGB entre as duas sequências foi de 0,387 em toda a tela e 0,224 no recorte de 128 × 83 pixels iniciado em (1052,422). A maior média desse recorte em um único quadro foi 0,358 em passo3. Há diferenças de pixels entre arquivos. A equivalência se refere às posições, trajetórias e ao ritmo que se veem nos quadros.

| Fase | Espadachim vermelho à esquerda, x≈1085 | Vizinho à direita, x≈1140 |
| --- | --- | --- |
| Preparação em passo0–1, 6–7, 12–13 e 18–19 | A espada cruza abaixo do corpo, ponta à direita. | A ponta se eleva à esquerda do ombro. |
| Contato em passo2, 8, 14 e 20 | A lâmina escura passa embaixo à esquerda, com o braço parcialmente oculto nos dois últimos contatos. | A lâmina chega embaixo à esquerda a partir da guarda alta. |
| Recuperação em passo3–4, 9–10 e 15–16 | A ponta sobe à esquerda do chapéu e o corpo se apruma. | A lâmina passa em diagonal baixa à direita. |

Os contatos simultâneos respeitam a exigência visual. O último contato encerra a sequência, portanto só há três recuperações completas. As capturas não mostram o contador interno da simulação e não constituem teste do contrato de contagem. As diferenças entre os dois gestos, a aproximação dos arqueiros e as viradas dos cavaleiros à direita sustentam movimento 2. A repetição por personagem a cada 600 ms e a sobreposição dos cavalos ainda limitam a naturalidade.

## Veredito e prioridades

**Equivalência visual sustentada. A avaliação geral continua reprovada com 20/30, média 2,00 e nenhum zero.** A correção preserva os dez critérios. Faltam três pontos para a aprovação.

A comparação das novas vistas com as anteriores produziu diferenças médias de RGB de 0,242 em grande, 0,288 em longe, 0,247 em choque, 0,185 em Boqueirão, 0,328 em panorama e 0,536 em vila. Os bandos ainda se distinguem na frente de contato, as casas perdem contraste ao longe e a missão permanece legível na área explorada. A referência e a vila estão na seca, com contadores de 0:44 e 2:39. A igualdade de hora solar não está demonstrada.

- **P0** — Nenhum bloqueio visual observado.
- **P1** — Nenhuma regressão grave observada.
- **P2** — Para buscar os três pontos, priorizar o enquadramento da vila no zoom fixo com menu aberto, os contornos próprios das oficinas de palha e o desgaste localizado conforme o uso de cada material. Também convém reduzir a sombra sobre a mesa e a sobreposição das barras com os sinais de impacto, sem alterar o instante do contato.
