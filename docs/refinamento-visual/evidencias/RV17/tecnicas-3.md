# Piancó · avaliação independente C

## Oficina junto ao açude

O fundo do vão continua quase preto à esquerda. A arte de referência também apresenta uma faixa quase preta entre a beira das telhas e a madeira. O ponto decisivo é distinguir o pilar, as tábuas inferiores e a bancada dessa faixa. A rodada C preserva a sombra e permite ver melhor esses elementos.

| Região | Referência | B | C |
|---|---:|---:|---:|
| Vão esquerdo | 5,3 | 0,0 | 0,9 |
| Madeira abaixo do vão | 100,6 | 88,8 | 101,1 |
| Pilar | 39,7 | 45,3 | 55,6 |

Média aproximada de cinza de 0 a 255, com recortes em resolução nativa. Em `ref.png` das rodadas B e C foram usados (1051,411) 20×8, (1049,421) 23×5 e (1072,411) 3×14. Em `referencia.jpg` os trechos correspondentes foram (1137,401) 30×8, (1137,414) 29×5 e (1171,402) 4×12. Como a escala difere, esses valores dão contexto à inspeção visual. Não medem a iluminação física da cena.

## Sete comparações na seca

O quadro completo em `controles/ref.png` usa 45° e 37 pixels por célula. A área indica a fração do quadro em que ao menos um canal RGB variou mais de cinco níveis em 255. A repetição `ab0.png` produziu os mesmos pixels. O veredito individual depende de um ganho visível no elemento afetado.

| Técnica | Parecer | Controle | Área | Evidência |
|---|---|---|---:|---|
| Poeira | Aprovada | ab1.png | 43,33% | Ao lado da roça à direita do forno, o ocre escurece a terra e separa a faixa de passagem clara. As rachaduras permanecem legíveis. |
| Normais | Aprovada | ab2.png | 6,30% | Entre o mapa e o painel, em (320,960), o terreno ganha um degrau de relevo onde a alternativa mostra uma mancha pálida. |
| Rugosidade variável | Aprovada | ab3.png | 1,64% | Perto do forno, em (1240,440), faixas de luz distinguem a cerâmica do telhado da superfície mais fosca da parede. Ganho pequeno. |
| Oclusão do material | Aprovada | ab4.png | 7,05% | A abertura sob as telhas do açude ganha profundidade. Sem oclusão, o fundo azulado se destaca além da referência. |
| Sombra do mapa e prolongamento | Aprovada | ab7.png | 2,99% | Nos pilares do estábulo e da oficina, a faixa escura separa o beiral das tábuas. Sem as duas sombras, o fundo da oficina fica tão claro quanto a frente. |
| Reflexo do céu rasante | Aprovada | ab9.png | 0,17% | No trecho de água à direita da bandeira, riscos claros distinguem a superfície do leito azul. Efeito discreto restrito ao açude. |
| AgX | Aprovada | aces.png | 79,56% | A palha preserva tons de bege diferentes do ocre do solo. Com ACES o amarelo da cobertura ao sul se intensifica e as bandeiras ficam vermelhas demais. |

Em `ab5.png` a retirada da sombra do mapa afeta 2,56% do quadro e clareia o vão da oficina de forma excessiva. Em `ab6.png` a retirada do prolongamento afeta 0,54% e altera o chão junto à estrutura de madeira em (560,560), quase sem efeito no vão. Manter a direção norte.

## Silhuetas e movimento

Em `perfis.png` as traves do primeiro perfil e a cobertura junto à rede no segundo melhoram o contorno. No primeiro e terceiro a identificação ainda depende de objetos laterais. Na série de `passo0-1920.jpg` a `passo20-1920.jpg` o cavalo claro entra na frente de combate enquanto a infantaria golpeia e reage em instantes distintos. A amostra de dois segundos em intervalos de 100 ms a 52° no inverno confirma fases independentes, sem medir a fluidez em tempo real.

## Prioridades

- **P0** · Nenhum bloqueio crítico identificado nas capturas.
- **P1** · Nenhum problema grave confirmado na rodada C. Encerro o P1 da madeira. Tanto em `centro-1920.jpg` quanto em `vila-1920.jpg`, distinguem-se os apoios verticais, a madeira horizontal e a bancada contra a faixa escura. A rua da casa com roda continua livre com a mesa aberta.
- **P2** · As telhas mostram faixas pintadas com menos relevo que as peças curvas da referência. Reforçar as bordas inferiores das fileiras, preservando a cor do barro.
- **P2** · A margem ganhou intervalos de terra e folhagem de tamanhos diferentes. Ainda faltam as pequenas sombras e os reflexos dos juncos junto à água.
- **P2** · A abertura deixa espaço dos dois lados da vila. Ao aproximar em `centro-1920.jpg`, parte das oficinas no limite superior sai da tela. Ajustar o centro vertical quando o painel abrir, sem encobrir a rua sul.

Em `grande-1920.jpg` e `longe-1920.jpg` os bandos continuam legíveis, embora seja difícil distinguir armas no centro das formações. Em `fase-04-boqueirao-1920.jpg`, a instrução de ligação e o objetivo de resistir às investidas ficam nos cantos, fora do terreno revelado. A parte encoberta pela névoa de guerra impede julgar a continuidade do caminho.
