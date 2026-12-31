# Piancó — sexta versão

## Avaliação das sete técnicas

Cada comparação parte de controles/ref.png, idêntico em RGB a ref.png na pasta desta revisão. O controle repetido ab0 tem diferença de no máximo um nível por canal em cerca de 0,001% dos pixels. Δ é a média das diferenças absolutas de RGB na tela inteira (0 a 255, com interface). A apreciação visual de cada técnica considera o recorte em escala nativa. As coordenadas entre parênteses dão x, y, largura e altura em pixels.

| Técnica e variante | Δ | Melhorou a imagem? | O que se vê |
| --- | ---: | --- | --- |
| Poeira procedural, ab1 | 3,342 | Sim | (1460,455,315,160) A variação de terra escura entre as rachaduras e o capim reduz a uniformidade da área à direita da plantação. A crosta parece menos pálida. |
| Normais, ab2 | 1,246 | Sim | (95,225,315,160) Sob as pedras à esquerda da cabana surge uma borda sombreada que explica o desnível. Sem normais quase só a cor diferencia os dois níveis. |
| Rugosidade variável, ab3 | 0,493 | Sim, sobretudo na telha | (320,680,315,160) A reflexão vertical descontínua dá forma às telhas próximas à chaminé. A variante fixa achata essa resposta. Não se distingue o efeito no couro à escala da vila. |
| Oclusão do material, ab4 | 1,224 | Sim | (1010,0,315,160) O interior do pátio ganha sombra sob a cobertura, melhorando a separação entre telha, pilares e fundo. Os cantos mais escuros perdem algum detalhe. |
| Sombra direcional e prolongamento de contato, ab7 | 0,709 | Sim, com ressalva | (990,340,345,180) A luz deixa mais claras as diferenças de altura entre beiral e parede. Em ab5, sem a sombra direcional (Δ 0,550), reaparece a madeira da mesa à esquerda da interrogação. Em ab6, sem prolongamento (Δ 0,150), a mesa permanece muito escura. O contato adicional é discreto. |
| Céu rasante, ab9 | 0,049 | Sim, apenas localmente | (870,220,315,160) Surgem marcas claras curtas no centro azul do açude. A variante é menos luminosa e mais lisa. Somente 0,44% da tela tem diferença média de pelo menos três níveis por pixel. |
| AgX comparado a ACES, aces | 13,400 | Sim | (700,390,315,160) AgX aproxima as telhas da terracota da referência e evita que a rua fique amarela como na variante. O telhado duplo conserva boa distinção em relação às bandeiras. |

O contrato exige sol ao sul, sombra norte de 0,50 a 0,65 da altura e componente leste–oeste nula. As retiradas mostram efeito de sombra, mas a altura em unidades do mundo, o norte e a projeção de cada eixo no chão não estão calibrados nas imagens. **Não há como certificar a razão e a direção exatas só pelas capturas.** A referência lateral orienta a leitura de volume, sem substituir o contrato.

## Dois segundos de combate

A câmera se mantém em (42,3 / 50,36 / 56) nos ticks consecutivos 57–77. Examinei passo0 a passo20 em ordem, a 100 ms por intervalo. A sequência permite comparar as ações pelo lugar e pelo traje, sem identificar entidades pelo código ou medir a taxa de quadros.

- Na linha vermelha em contato, acompanhei as lâminas dos espadachins junto a x≈1085 e x≈1140, y≈465. Elas aparecem altas em passo0–1, já baixas em passo2, cruzam em diagonal na recuperação em passo3–4 e voltam à guarda em passo6. A dupla termina a descida em passo8, passo14 e passo20. Em passo18–19 parte da preparação fica coberta pelos sinais de impacto. Há variações de inclinação e de impacto, mas a coincidência do ciclo de aproximadamente 600 ms domina a linha.
- No recorte (1150,335,235,152), dois cavaleiros cinza se separam até passo2. O da direita gira e passa para baixo do vizinho entre passo3 e passo7. A dupla permanece alinhada por alguns quadros e volta a se mover entre passo18 e passo20. A diferença de trajetória é legível. Os cavalos se sobrepõem nas viradas e a troca de direção é brusca.
- Na segunda linha vermelha, o grupo começa a se afastar em passo12–14 e dá lugar a arqueiros. Essa troca comunica uma manobra. As barras e os sinais de impacto acumulados na primeira linha dificultam ver os pés. O apoio não pode ser atestado para todos os personagens.

## Resultado e prioridades

**Reprovado, 19/30, média 1,90, sem zeros.** Na quinta versão o total era 18. Pessoas subiu a 2 pela maior variação de porte e guarda na segunda fila, visível ao comparar passo3. A sequência longa confirma que o movimento da primeira fila continua sincronizado. A distinção de facções em grande e choque, a separação dos planos em longe e a leitura da missão em fase-04-boqueirao são suficientes para jogar. Em panorama a vila cabe acima do menu. Na vista de comparação vila, a escala das casas se aproxima da referência mas a borda superior e o menu ainda as recortam. Ambas as vistas da vila mostram seca com contador em 2:39, contra 0:44 da referência. A mesma hora solar não está demonstrada.

- **P0** — Nenhum bloqueio visual demonstrado.
- **P1** — Quebrar o ciclo coletivo da frente de combate. Ajustar por personagem a antecipação, a postura de guarda e a recuperação sem deslocar o instante do dano. Testar os mesmos dois vizinhos por pelo menos três ciclos. Acompanhar também a separação das montarias na virada.
- **P2** — Reduzir a concorrência entre barras e impactos. Reservar área útil para as casas ao abrir o menu. Variar o perfil das oficinas de palha conforme sua função e concentrar o desgaste em beirais, soleiras e áreas de manuseio. Recuperar detalhe da mesa sob a sombra.

Faltam quatro pontos para o mínimo de 23. Levar movimento a 2 resolve apenas um. Uma rota para os outros três seria demonstrar em novas capturas composição sem cortes no zoom fixo, distinção das oficinas apenas pelo contorno e desgaste dos materiais tão específico quanto na referência. O benefício das sete técnicas isoladas não garante esses resultados.
