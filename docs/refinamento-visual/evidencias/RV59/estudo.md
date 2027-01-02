# RV59 — Leitura da fileira e orientação em Itabaiana

[Comparação com RV58](comparacao.webp) · [Vídeo](fileira.mp4) · [Sequência](gestos.webp) · [Consulta do posto](posto.webp)

## Leitura da tropa

Na comparação, a RV58 está em cima e a RV59 embaixo. As colunas mostram os quadros 34, 44 e 50. A posição das barras considera a área entre chapéu e pés, as outras barras e as bordas da tela. A busca testa a coluna original e três pares de posições laterais. Um fio aponta para a âncora original quando há deslocamento. As barras só aparecem na seleção. Em grupos densos a prioridade é separar as barras, por isso ainda pode haver contato com personagens e armas.

O vídeo reproduz 56 passos consecutivos a 10 Hz, sem interpolação nem áudio. Na missão 05 em 1366 × 768, aproximar seis vezes sobre (835, 425), selecionar u17 a u24 antes do passo 35 e ordenar marcha para (625, 528) antes do 37. Os hashes e as seleções de todos os passos coincidiram com a sequência publicada na RV58. O recorte de 576 × 312 não mede o desempenho em tempo real.

## Consulta da missão 07

O posto faz parte do roteiro público. A consulta de um posto distante enquadra o local e a tropa aliada mais próxima. A distância é em linha reta e não considera obstáculos. A posição de Vicente continua condicionada à visão local. O botão de retorno restaura o zoom e leva à tropa.

## Verificação visual

Referências disponíveis no repositório — [fachadas da RV52](../RV52/fachadas.webp) e [galeria da RV58](../RV58/estudo.md). Capturas do build do sertão em Chromium com WebGL2 por software e fontes externas bloqueadas. Os hashes iniciais coincidiram em 1366 × 768 e 1920 × 1080.

| Cena | Hash inicial |
|---|---|
| [Boqueirão](04.webp) | `b4ef730f8ef2c65d` |
| [Campina Grande](05.webp) | `55740358ac5be864` |
| [Itabaiana](07.webp) | `d3a9445fbca60bd3` |

[Chuva e seca](clima.webp) usam o controle de clima da captura. A sequência de marcha e as cenas 04 e 05 foram capturadas antes dos últimos ajustes exclusivos da consulta ao posto. O teste de retorno verificou os valores de zoom originais de 41 e 57 pixels por célula.

## Avaliações independentes

Cada versão teve um avaliador diferente. A primeira rodada examinou a abertura e a marcha. A partir da segunda, a análise inclui também a consulta do posto e o retorno.

| Rodada | Visual | Arte | Observações |
|---|---:|---:|---|
| 1 | 24/30 | 8,0 | Gestos distintos e boa composição. Armas cruzadas e pouca separação dos planos. |
| 2 | 19/30 | 6,3 | Ao consultar o posto, a câmera perdia de vista a tropa. |
| 3 | 24/30 | 8,0 | Tropa no enquadramento. O rótulo do corredor cobria o nome do posto. |
| 4 | 26/30 | 8,7 | Rótulos separados. Bússola dominante e ponto de partida pouco claro. |
| 5 | 25/30 | 8,3 | Marcada a tropa de partida. Mesmo menor, a bússola ainda competia com o destino. |
| 6 | 24/30 | 8,0 | Sem bússola, posto em destaque. Ficou muito espaço vazio entre o posto e a tropa. |
| 7 | 25/30 | 8,3 | Régua com a distância direta. A área não explorada ainda dominava a consulta. |

**Publicada a rodada 4.** Composição, iluminação, pessoas, chão, profundidade e cor receberam 3. Leitura, silhueta, materiais e movimento receberam 2. A nota artística de 8,7 superou 8,5, mas a nota visual de 26/30 ficou um ponto abaixo de 27/30. O aceite permanece pendente. As diferenças entre rodadas incluem variação de julgamento e não isolam o efeito de cada mudança.

O panorama escolhido mantém a bússola e separa a placa do posto das demais indicações. O próximo estudo deve testar uma referência de partida na trilha já explorada e comparar o movimento de tropas agrupadas em silhueta. O posto público não determina a localização de Vicente nem garante que o trajeto esteja livre.
