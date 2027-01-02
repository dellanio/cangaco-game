# RV61 — Fileiras, tecido e névoa

[RV59, RV60 e RV61](comparacao.webp) · [Marcha](passos.webp) · [Seca e chuva](clima.webp)

A comparação mostra de cima para baixo as três versões. As colunas são guarda, seleção e marcha. As duas primeiras linhas vêm da [prancha RV60](../RV60/comparacao.webp). No recorte de marcha a rosa à esquerda indica o destino. O aro dourado identifica o primeiro membro do grupo selecionado.

## O que mudou

- A posição visual depende dos vizinhos visíveis do mesmo grupo nas nove células próximas. A linha abre nas pontas e se escalona em profundidade. Em deslocamento, o corpo incorpora 34% da correção restante por passo. Golpes, sustos e reações têm prioridade. O jogo mantém as ordens e as posições lógicas.
- O clique, as barras, os contornos e a poeira de marcha acompanham o deslocamento. Os arcos brancos dos demais soldados são mais finos e o pulso de confirmação é mais fraco. Vida continua exclusiva da seleção.
- A aba do tecido reage à passada com atraso e se dobra com o vento. A margem conhecida recebe luz difusa a partir da máscara de descoberta. O lado desconhecido continua opaco.

## Reprodução

Build do sertão em Chromium com WebGL2 por software e fontes externas bloqueadas. Abertura da missão 05 em 1366 × 768 e 1920 × 1080. Na menor resolução, seis aproximações sobre (835, 425), seleção por arrasto de u17 a u24 antes do passo 35 e clique direito em (625, 528). A sequência registra os passos 45 a 50, espaçados em 100 ms de jogo. Os quadros não medem desempenho em tempo real. A prancha de clima usa o controle de diagnóstico, com chuva no passo 5 e seca no 10.

| Cena | Hash inicial comum à RV59 |
| --- | --- |
| [Boqueirão](04.webp) | `b4ef730f8ef2c65d` |
| [Campina Grande](05.webp) | `55740358ac5be864` |
| [Itabaiana](07.webp) | `d3a9445fbca60bd3` |

## Avaliações independentes

A referência é a [galeria da RV59](../RV59/estudo.md). Cada rodada recebeu um parecer de um avaliador diferente. A coluna de arte usa a conversão proporcional do total para dez com uma decimal. A primeira rodada usou apenas Campina Grande. As demais incluem também as missões 04 e 07 e o clima.

| Rodada | Visual | Arte | Parecer |
| --- | ---: | ---: | --- |
| 1 | 23/30 | 7,7 | Pessoas e movimento receberam 3. Anéis fortes na marcha e pouca separação de braços e mantos. |
| 2 | 23/30 | 7,7 | Marcas reduzidas e vizinhança local. A névoa ainda atenuava o casario de Boqueirão. O avaliador arredondou a arte para 8. |
| 3 | 25/30 | 8,3 | Profundidade, luz e cor receberam 3. As dobras pareciam rígidas. A sombra excedeu o limite do teste e esta versão foi descartada. |
| 4 | 26/30 | 8,7 | Com o sol a 57,5°, movimento e chão receberam 3. O avaliador apontou a margem do açude, paredes uniformes e a dependência de indicações para achar o posto. |
| 5 | 26/30 | 8,7 | A margem do açude e a gradação da névoa melhoraram. Profundidade recebeu 3. Na consulta, a bússola dominava o enquadramento. |
| 6 | 27/30 | 9,0 | Bússola menor, identificação da tropa e régua de distância. Consulta e retorno verificados em 1366 × 768 e 1920 × 1080. |

O parecer da sexta rodada atribuiu 3 a composição, materiais, iluminação, pessoas, solo, cor e movimento. Receberam 2 a leitura da régua contra a névoa, a silhueta das armas junto aos vizinhos e a profundidade da vegetação ao retornar. Um avaliador examinou cada versão. A diferença entre notas inclui variação de julgamento e não mede isoladamente o efeito de cada edição.

[Vídeo da marcha](marcha.mp4) · [Consulta do posto](posto.webp)

O vídeo percorre os 16 passos consecutivos de 35 a 50 a 10 Hz. A rosa do destino passa sobre o capim. A bainha dobra em dois arcos e o forro acompanha a passada com atraso. A cor da sujeira nas perneiras varia com a umidade. A luz direta preserva a elevação de 57,5° da referência. A chuva diminui o contraste, escurece a base das paredes e deixa os reflexos das fachadas visíveis nas poças.

Em Itabaiana, a régua relaciona a unidade aliada mais próxima ao posto público. Indica distância em linha reta. A rota disponível e a posição atual de Vicente continuam sujeitas à exploração. O cenário e o combate permanecem inalterados. O panorama foi testado nas duas resoluções, incluindo o retorno à tropa. A última rodada mudou apenas a interface do panorama e reutilizou as demais capturas da quinta.
