# RV29 · Luz, caatinga e mesa de Piancó

A referência do operador e a simulação permanecem iguais. O sol continua ao sul, com sombras para o norte. O enquadramento automático reserva espaço para a faixa de recursos e para a mesa de construção. A câmera manual continua livre.

A rodada A recebeu 22/30 e 7,3 em arte. Reduzi o halo de contato e variei o porte, a inclinação dos galhos e a presença de macambiras no mesmo terreno. A faixa horizontal devolveu espaço ao mapa. O parecer apontou pouco volume nas oficinas, reflexo excessivo no ferro e sobreposição na luta.

A rodada B recebeu 23/30 e 7,8 em arte. Atenuei o brilho do ferro, refinei o sombreado sob os beirais e destaquei ombros e chapéus. O combate, a projeção sobre a água e a leitura do minimapa ainda pediam ajustes.

Na rodada C, descartada após a revisão, diferenciei as duas faces dos telhados, reduzi a mancha escura sobre o açude e clareei as estradas do minimapa onde o terreno já foi descoberto. Também testei reduzir as barras de ferimentos leves à distância. A avaliação caiu para 21/30 e 7,5. Essas mudanças experimentais ficaram fora da entrega.

Também conferi o inverno com a vila de teste no passo 840, sob chuva, na mesma câmera da seca no passo 29010. O açude ganha contraste e as fachadas escurecem. Os beirais permanecem visíveis. Essa comparação altera apenas o passo no cenário de teste e não mede a evolução de uma partida.

A versão escolhida é a B. Em relação à RV28, a pontuação permanece em 23/30 e a nota de arte passa de 7,7 a 7,8. As notas são opiniões de avaliadores independentes. A versão passa pelo mínimo técnico com sete técnicas aprovadas, cinco inaplicáveis e nenhum zero. A aprovação visual continua pendente. Faltam quatro pontos na rubrica e 0,7 na arte. Permanecem dois problemas P1, o volume das oficinas e a leitura do choque, além de um P2 no minimapa.

Os dois problemas P1 se repetiram nas três avaliações. Para manter a referência e o sol ao sul, proponho rever a geometria dos beirais e o espaço entre armas e chapéus nas poses de combate antes de outra rodada. A mudança de técnica fica para decisão com o operador.

Mundo original com 3685 testes aprovados e 53 ignorados. Mundo transladado com 3681 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

A referência original está em assets/base/hud-gibao/operador/partida.jpg. O comparativo usa a RV28 publicada em f2287e3 e o perfil leve, com mesmo passo e semente. A vista da vila demonstra o ajuste automático ao abrir a mesa. As outras vistas mantêm câmera e zoom. O perfil alto foi usado nos sete pares de técnicas. Em cada par, a restauração da técnica reproduziu a imagem de controle pixel a pixel.

| Vista e largura | Chamadas | Triângulos | Texturas |
|---|---:|---:|---:|
| vila · 1920 | 15 → 15 | 183963 → 184683 | 20 → 20 |
| vila · 1366 | 15 → 15 | 122549 → 127689 | 20 → 20 |
| centro · 1920 | 15 → 15 | 183698 → 184418 | 20 → 20 |
| centro · 1366 | 15 → 15 | 163774 → 164386 | 20 → 20 |
| fixa · 1920 | 15 → 15 | 183778 → 184498 | 20 → 20 |
| fixa · 1366 | 15 → 15 | 143110 → 143506 | 20 → 20 |
| detalhe · 1920 | 15 → 15 | 196784 → 197642 | 20 → 20 |
| detalhe · 1366 | 15 → 15 | 155728 → 156586 | 20 → 20 |
| panorama · 1920 | 15 → 15 | 177301 → 178021 | 20 → 20 |
| panorama · 1366 | 15 → 15 | 152475 → 153087 | 20 → 20 |
| choque · 1920 | 13 → 13 | 217550 → 217550 | 20 → 20 |
| choque · 1366 | 12 → 12 | 180460 → 180460 | 20 → 20 |
| grande · 1920 | 14 → 14 | 360732 → 360732 | 20 → 20 |
| longe · 1920 | 14 → 14 | 331090 → 331090 | 20 → 20 |

[Parecer independente](parecer.md) · [Verificação](07-visual-gate.md)
