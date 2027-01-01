# RV32 · Silhuetas das armas de Piancó

A RV32 trabalha a principal pendência da RV31, a sobreposição entre as armas e as abas dos chapéus em formação. A referência do operador continua a mesma. Não houve mudança na simulação, no alcance dos golpes ou nas condições de seleção.

Como funciona · A infantaria a pé ganhou uma segunda guarda para lanças e lâminas. O identificador do soldado determina a postura durante o repouso e o recolhimento. Na transição entre animações, a escolha acompanha o soldado. A rotação acontece no ponto de empunhadura e poupa as amostras dos contatos. A cavalaria e os atiradores conservam os movimentos originais.

Conferência · A leitura da rodada A na textura de instâncias da luta a 22 pixels por célula encontrou 30 registros da guarda original e 30 da alternativa, com as duas presentes nos quatro clipes. Foram acrescentadas 112 linhas à textura de poses, cerca de 89 KiB de dados brutos. Os testes verificam a continuidade no fechamento do ciclo, a posição da mão, a empunhadura e os contatos. O comparativo inclui sete momentos do golpe e a vista distante.

Seleção · A vida permanece oculta sem seleção. Na luta, a contagem observada passou de zero para uma, oito e zero barras. Na prova de oito soldados sobrepostos, os indicadores foram separados em três escalas.

Rodadas · A recebeu 23/30 e 7,7 em arte com as duas guardas. B teve 23/30 e 7,7, reduziu o diâmetro dos emblemas de 18 para 16 pixels e estreitou as abas na vista distante. Uma insígnia vermelha apareceu atrás da fileira azul. A rodada C reduziu a margem adicional e passou a dar preferência ao lado oposto aos soldados visíveis de outra cor. Na mesma captura, a insígnia voltou para junto de seu bando.

Resultado · A rodada C obteve 23/30 e 8,0 em arte. As 16 vistas mantiveram as mesmas contagens de chamadas de desenho, triângulos e texturas. A avaliação básica passou com sete técnicas aplicáveis e cinco exclusões. A referência anterior, RV31, obteve 24/30 e 8,0. A meta de 27/30 e 8,5 continua pendente. A primeira fila ainda perde definição nas grandes concentrações. Permanecem também sombras muito marcadas nos apoios finos e repetição dos tufos no campo distante. O aceite visual cabe ao operador.

Próximo experimento proposto · Aplicar um contorno fino só ao soldado selecionado quando outro corpo o encobrir. Comparar sequências com e sem seleção e manter as barras de vida restritas aos selecionados.

Mundo original com 3706 testes aprovados e 53 ignorados. Mundo transladado com 3702 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

A referência original está em assets/base/hud-gibao/operador/partida.jpg. O comparativo usa a RV31 publicada em 87468ee e o perfil leve, com mesmo passo e semente. As 16 vistas mantêm câmera, inclinação e zoom. No combate, sete pares adicionais comparam o mesmo instante da ação. O perfil alto foi usado nos sete pares de técnicas. Em cada par, a restauração da técnica reproduziu a imagem de controle pixel a pixel.

| Vista e largura | Chamadas | Triângulos | Texturas |
|---|---:|---:|---:|
| vila · 1920 | 15 → 15 | 183219 → 183219 | 20 → 20 |
| vila · 1366 | 15 → 15 | 125013 → 125013 | 20 → 20 |
| centro · 1920 | 15 → 15 | 183218 → 183218 | 20 → 20 |
| centro · 1366 | 15 → 15 | 163642 → 163642 | 20 → 20 |
| fixa · 1920 | 15 → 15 | 182626 → 182626 | 20 → 20 |
| fixa · 1366 | 15 → 15 | 142594 → 142594 | 20 → 20 |
| detalhe · 1920 | 15 → 15 | 195962 → 195962 | 20 → 20 |
| detalhe · 1366 | 15 → 15 | 155526 → 155526 | 20 → 20 |
| panorama · 1920 | 15 → 15 | 176281 → 176281 | 20 → 20 |
| panorama · 1366 | 15 → 15 | 152247 → 152247 | 20 → 20 |
| choque · 1920 | 12 → 12 | 216680 → 216680 | 20 → 20 |
| choque · 1366 | 11 → 11 | 179010 → 179010 | 20 → 20 |
| grande · 1920 | 14 → 14 | 359998 → 359998 | 20 → 20 |
| grande · 1366 | 14 → 14 | 289232 → 289232 | 20 → 20 |
| longe · 1920 | 14 → 14 | 330228 → 330228 | 20 → 20 |
| longe · 1366 | 14 → 14 | 221532 → 221532 | 20 → 20 |

[Parecer independente](parecer.md) · [Verificação](07-visual-gate.md)
