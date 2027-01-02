# RV43 · Do açude à caatinga

Cada prancha traz a RV42 (1f8c560) em cima e a RV43 embaixo. Capturas da campanha em Chromium com WebGL 2 por software, 1280 × 720, sem a fonte externa. Relógio de foto fixado em 100 ms por passo. Nenhuma unidade ou construção foi inserida para a foto. Foram avaliados trechos das fases, sem jogar até a vitória.

| Fase | Centro e zoom | Passo | Hash nas duas versões | Chamadas na última passagem, antes → depois |
|---|---|---:|---|---|
| 04 Boqueirão | 59,72 · 40 | 25 | a825f5761cc5bc6d | 11 → 11 |
| 05 Campina Grande | 23,61 · 49 | 650 | 0c89eb6748415a19 | 13 → 13 |
| 05 Feira | 63,63 · 52 | 650 | 0c89eb6748415a19 | 12 → 12 |
| 07 Itabaiana | 16,55 · 39 | 25 | 48c1733475f49b61 | 7 → 7 |

O contador de renderização é uma leitura pontual de renderer.info.render.calls. Não mede o custo total da GPU nem garante taxa de quadros. A Bodega passou de 4741/1041/102 para 4959/1149/102 triângulos, do modelo próximo ao distante.

## 04 · Boqueirão

O azul da Escola e a madeira do Armazém continuam distinguíveis entre as áreas encobertas. A luz quente refletida pelo chão abre os vãos sob os telhados. O desgaste perto do solo é discreto. O telhado do Armazém ainda parece plano perto das telhas da Bodega. A névoa limita a leitura da sombra atrás das construções.

![Açude e casario](04.webp)

## 05 · Campina Grande

Melhor resultado do conjunto. As duas talhas de alturas diferentes equilibram a bandeja do lado oposto e deixam o atendente visível. O barro mais claro contrasta com o rodapé escuro. O contato nos pilares permanece definido enquanto a borda projetada se espalha. A rua recebeu a ordem de construção de (14,61) a (29,61) e de (29,62) a (31,62) antes de avançar a partida. Os 19 trechos terminaram e a Bodega recebeu dois pães.

![Rua com trabalhadores e quartel](05.webp)

Na feira a palha ainda domina a composição. Os cestos laterais perdem cor na borda da visão. Preservar esse limite evita destacar objetos no escuro.

![Feira](feira.webp)

## 07 · Itabaiana

A alternância de terra quente, manchas verdes e clareiras ajuda a separar os soldados da mata. Os mandacarus se destacam, mas as copas à direita ainda repetem o mesmo contorno. A próxima melhoria artística seria variar a silhueta dessas copas e o acabamento das tábuas do Armazém.

![Formação e caatinga](07.webp)

## Verificação

Compilação de sertao e verificação rápida com 407 testes em 57 arquivos. Comparação de estado, gestos, postos, ruas e contador de desenho nos quatro enquadramentos. Avaliação visual do autor, sem aprovação externa ou ensaio de desempenho em GPU física.
