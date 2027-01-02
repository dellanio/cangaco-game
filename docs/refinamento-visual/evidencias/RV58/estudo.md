# RV58 — Vigia e saída para a marcha

[Vídeo da tropa](guarda.mp4) · [Sequência em dez quadros](gestos.webp) · [Chuva e seca](clima.webp)

## O que mudou

A infantaria de lâmina usa duas sequências de 24 poses derivadas das matrizes de repouso ao montar a textura de animação. O esqueleto em vigia vira a cabeça antes de sinalizar com o braço livre. Em descanso, o soldado baixa o olhar e recolhe a mão junto ao cinto. As duas sequências compartilham a trajetória do punho direito. A inclinação do facão varia em torno da empunhadura.

A rotação extra do antebraço aplicada depois da mistura dos clipes saiu do shader. A inclinação de espera acompanha o peso e a fase do clipe anterior durante a partida. A dobra e o debrum da capa acompanham o tecido. A ponta traseira responde ao passo com atraso. Nenhuma alteração nas ordens ou no tempo de contato dos ataques.

## Reprodução e limites

Usar a campanha 05 em 1366 × 768. Aproximar a câmera seis vezes sobre a milícia perto de (835, 425). A sequência captura um quadro por passo do jogo, por 56 passos. Seleção de u17 a u24 por arrasto antes do passo 35, clique direito em (625, 528) antes do passo 37. O vídeo recorta a tela em 576 × 312 e reproduz os quadros a 10 Hz, sem interpolação ou áudio. Não é medição de desempenho em tempo real.

Comparação com as [fachadas da RV52](../RV52/fachadas.webp) e a [galeria da RV57](../RV57/estudo.md) disponíveis no repositório. Chromium com WebGL2 por software e fontes externas bloqueadas. Aberturas em 1366 × 768 e 1920 × 1080. As imagens vinculadas são da primeira resolução.

| Missão | Hash inicial nas duas resoluções |
|---|---|
| [Boqueirão](04.webp) | `b4ef730f8ef2c65d` |
| [Campina Grande](05.webp) | `55740358ac5be864` |
| [Itabaiana](07.webp) | `d3a9445fbca60bd3` |

O teste RV58 examina 48 amostras por ciclo e a mistura de saída em dois passos. A primeira tentativa separava as trajetórias do punho e falhou no teste da RV32. A versão final preserva a trajetória comum e testa os gestos distintos da mão livre. Os testes anteriores permanecem intactos.

## Pareceres independentes

Cada rodada foi avaliada por um revisor diferente. A primeira usou o início da sequência de guarda. As seguintes incluíram a saída para marcha. A galeria registra a versão final.

| Rodada | Visual | Arte | Observações |
|---|---:|---:|---|
| 1 | 22/30 | 7,3 | Apoio dos pés e composição claros. Sobreposição e pouca diferença entre couro e tecido. |
| 2 | 24/30 | 8,0 | Luz, pessoas, chão e composição com 3. Mantos rígidos e armas sobrepostas na marcha. |
| 3 | 24/30 | 8,0 | Pessoas, composição, luz e cor com 3. Mão direita compatível com RV32. Silhuetas se confundem na formação. |
| 4 | 25/30 | 8,3 | Pessoas, composição, luz, chão e cor com 3. A formação ainda girava em bloco nos quadros 36–38. |
| 5 | 23/30 | 7,7 | Experimento de velocidade inicial individual e desgaste da cal. A saída ainda parecia coletiva. Versão descartada. |

**Publicada a rodada 4, sem aceite visual.** A ponta traseira do lenço acompanha o passo e mistura as oscilações dos dois clipes. A lâmina alterna a borda fria e o brilho conforme sua orientação. Silhueta, leitura, materiais, profundidade e movimento ficaram em 2/3. Os demais critérios receberam 3/3. Como os avaliadores foram diferentes, as notas não isolam o efeito de cada ajuste.

A quinta rodada passou nos testes técnicos, inclusive o ensaio de oito velocidades de giro, mas não demonstrou ganho de leitura. A galeria e o código voltaram à quarta rodada. Recomenda-se comparar o mesmo grupo com e sem seleção e revisar a posição das barras que cobrem chapéus ou armas antes de outra rodada de poses. Manter as barras apenas na seleção.
