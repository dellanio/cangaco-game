# RV31 · Insígnias, açude e vegetação de Piancó

Na RV31, a versão D aplica a decisão do jogador de mostrar a vida somente na seleção. A referência artística continua sendo a imagem do operador. A RV30 publicada teve 23/30 e arte 7,7.

Seleção · Um militar selecionado mostra a vida atual, inclusive quando está com a saúde cheia. A seleção múltipla segue a mesma regra para cada integrante. Passar o mouse, mirar, sofrer dano ou estar na linha de frente não cria barras. Desmarcar remove a indicação no quadro seguinte, mesmo com o jogo pausado. A seleção real da partida e a visibilidade local determinam quais soldados entram no desenho.

Teste de sobreposição · Com oito lanceiros feridos na mesma posição, a cena começou sem barras. A seleção por arrasto exibiu oito e deslocou sete. As 28 interseções caíram para zero nas escalas de 22, 44 e 64 pixels por célula. Ao clicar no chão, todas sumiram. Selecionar só um lanceiro exibiu uma barra. Na luta normal, o mesmo enquadramento passou por zero, uma, oito e zero barras ao selecionar, ampliar a seleção e desmarcar. As dez capturas instrumentadas do combate sem seleção mantiveram a contagem em zero.

Insígnias · Cada bando conserva o centro dos membros visíveis como âncora. Um disco que encontra uma barra, um corpo ou outra insígnia procura uma posição livre em 16 direções, até 90 pixels. Uma linha afina em direção ao grupo. A busca prioriza a separação dos indicadores e escolhe a menor penalidade quando falta espaço.

Água · A superfície sombreada recebe parte da luz do céu conforme a profundidade e a ondulação. O efeito diminui sobre as folhas e junto aos juncos. A direção solar foi preservada. Em detalhe-1920, o retângulo de 10 × 4 pixels a partir de (986, 287), sob a bandeira, passou de 34 para 86 na média de cinza de 0 a 255. O retângulo de controle ao lado em (1022, 287) passou de 101 para 110. A medição compara duas capturas, sujeitas à fase das ondas.

Vegetação · Duas escalas de variação espacial formam moitas e claros. A altura acompanha a baixada e os tufos menores se concentram junto aos maiores. O sorteio usa as coordenadas da célula descoberta. A vila em 1920 manteve 15 chamadas de desenho e passou de 184.923 para 183.219 triângulos. Recursos, caminhos e simulação permanecem iguais.

Histórico · Antes da nova regra, as rodadas A, B e C tiveram 23/30, com notas artísticas de 8,0, 7,5 e 7,8. A rodada B ampliou as reservas em torno dos soldados e acrescentou rosetas. C testou posições persistentes e barras mais curtas para unidades sem seleção. A versão D parte da direção visual da rodada A e substitui a exibição permanente pela seleção. As avaliações são independentes, feitas por agentes. O aceite do operador continua separado.

Resultado da rodada D · 24/30 e arte 8,0/10. A avaliação visual básica passou sem zeros, com sete técnicas aprovadas e cinco exclusões justificadas. Ainda faltam três pontos no total e meio ponto em arte para as metas do operador. A principal pendência é a silhueta das armas atrás dos chapéus da primeira fileira. Também restam sombras largas sob apoios finos e textura regular nos campos. A próxima proposta é variar a inclinação de repouso das armas para separar suas pontas das abas dos chapéus sem alterar a simulação.

Mundo original com 3700 testes aprovados e 53 ignorados. Mundo transladado com 3696 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

A referência original está em assets/base/hud-gibao/operador/partida.jpg. O comparativo usa a RV30 publicada em 314e7ea e o perfil leve, com mesmo passo e semente. As 16 vistas mantêm câmera, inclinação e zoom. No combate, sete pares adicionais comparam o mesmo instante da ação. O perfil alto foi usado nos sete pares de técnicas. Em cada par, a restauração da técnica reproduziu a imagem de controle pixel a pixel.

| Vista e largura | Chamadas | Triângulos | Texturas |
|---|---:|---:|---:|
| vila · 1920 | 15 → 15 | 184923 → 183219 | 20 → 20 |
| vila · 1366 | 15 → 15 | 127689 → 125013 | 20 → 20 |
| centro · 1920 | 15 → 15 | 184658 → 183218 | 20 → 20 |
| centro · 1366 | 15 → 15 | 164626 → 163642 | 20 → 20 |
| fixa · 1920 | 15 → 15 | 184738 → 182626 | 20 → 20 |
| fixa · 1366 | 15 → 15 | 143746 → 142594 | 20 → 20 |
| detalhe · 1920 | 15 → 15 | 197882 → 195962 | 20 → 20 |
| detalhe · 1366 | 15 → 15 | 156786 → 155526 | 20 → 20 |
| panorama · 1920 | 15 → 15 | 178261 → 176281 | 20 → 20 |
| panorama · 1366 | 15 → 15 | 153327 → 152247 | 20 → 20 |
| choque · 1920 | 13 → 12 | 217614 → 216680 | 20 → 20 |
| choque · 1366 | 12 → 11 | 180460 → 179010 | 20 → 20 |
| grande · 1920 | 14 → 14 | 360732 → 359998 | 20 → 20 |
| grande · 1366 | 14 → 14 | 290146 → 289232 | 20 → 20 |
| longe · 1920 | 14 → 14 | 331090 → 330228 | 20 → 20 |
| longe · 1366 | 14 → 14 | 222490 → 221532 | 20 → 20 |

[Parecer independente](parecer.md) · [Verificação](07-visual-gate.md)
