# RV30 · Beirais, combate e minimapa de Piancó

A referência artística, a simulação e a direção do sol permanecem iguais. A RV30 altera as malhas de seis edifícios, as poses e o desenho do minimapa. O servidor e os dados de partidas não mudaram.

Na rodada A, as testeiras e pontas de caibro passaram a integrar os modelos. O armazém de duas empenas conserva a calha entre as águas. A guarda recolhe as armas em torno da empunhadura. A estrada ganhou borda e a janela da câmera ganhou contraste. A revisão independente deu 23/30 e 7,7 em arte, com dificuldade para distinguir funções na luta à distância.

Na rodada B, preservei os dois quadros que cercam cada contato das armas, acrescentei uma correia aos gibões e diferenciei as faces das coberturas. O minimapa passou a usar o relevo da geografia original e a distinguir margem de água funda. A camada de descoberta continua sobre as estradas e a vegetação. A revisão deu 23/30 e 7,8. As barras sobre as fileiras e a sombra das oficinas foram os principais problemas.

A verificação detectou parte do telhado do roçado na área de passagem da porta. As rodadas A e B documentam o processo e não são candidatas à publicação. Recuar o beiral sobre a verga liberou a entrada. Também elevei a cobertura da serraria, separei a guarda das lâminas e das hastes em repouso e ajustei a penumbra em função da distância ao apoio. Os testes das 30 construções e das poses passaram após a correção.

A faixa de identificação da serraria agora acompanha a face frontal da testeira. A captura ampliada confirmou que não atravessa as telhas. O teste de integridade do manifesto coincidiu com a regeneração das malhas na primeira execução. Repeti a conferência e os 30 testes focados com os arquivos finais.

A rodada C, pasta rv30d nas evidências, recebeu 23/30 e 7,7 em arte. Composição, silhueta e cor receberam 3/3. Os sete controles aplicáveis passaram, cinco ficaram fora do escopo e nenhum critério recebeu zero. A nota visual é a mesma da RV29 e a nota artística ficou 0,1 abaixo. O mínimo técnico foi cumprido, mas faltam quatro pontos na rubrica e 0,8 em arte para a meta de 27/30 e 8,5. Aprovação visual pendente.

### Perguntas em aberto

A leitura dos combatentes continuou limitada nas três rodadas. No parecer final, a sobreposição das barras é P1. Deve-se deslocar as barras em colisão ou mostrar só selecionados, alvos e feridos graves nesses casos? A entrega conserva todas as indicações. As sombras de contato arredondadas sob os cavaletes e a repetição das roças permanecem P2.

Mundo original com 3694 testes aprovados e 53 ignorados. Mundo transladado com 3690 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

A referência original está em assets/base/hud-gibao/operador/partida.jpg. O comparativo usa a RV29 publicada em 4f71667 e o perfil leve, com mesmo passo e semente. As 16 vistas mantêm câmera, inclinação e zoom. No combate, sete pares adicionais comparam o mesmo instante da ação. O perfil alto foi usado nos sete pares de técnicas. Em cada par, a restauração da técnica reproduziu a imagem de controle pixel a pixel.

| Vista e largura | Chamadas | Triângulos | Texturas |
|---|---:|---:|---:|
| vila · 1920 | 15 → 15 | 184683 → 184923 | 20 → 20 |
| vila · 1366 | 15 → 15 | 127689 → 127689 | 20 → 20 |
| centro · 1920 | 15 → 15 | 184418 → 184658 | 20 → 20 |
| centro · 1366 | 15 → 15 | 164386 → 164626 | 20 → 20 |
| fixa · 1920 | 15 → 15 | 184498 → 184738 | 20 → 20 |
| fixa · 1366 | 15 → 15 | 143506 → 143746 | 20 → 20 |
| detalhe · 1920 | 15 → 15 | 197642 → 197882 | 20 → 20 |
| detalhe · 1366 | 15 → 15 | 156586 → 156786 | 20 → 20 |
| panorama · 1920 | 15 → 15 | 178021 → 178261 | 20 → 20 |
| panorama · 1366 | 15 → 15 | 153087 → 153327 | 20 → 20 |
| choque · 1920 | 13 → 13 | 217550 → 217614 | 20 → 20 |
| choque · 1366 | 12 → 12 | 180460 → 180460 | 20 → 20 |
| grande · 1920 | 14 → 14 | 360732 → 360732 | 20 → 20 |
| grande · 1366 | 14 → 14 | 290146 → 290146 | 20 → 20 |
| longe · 1920 | 14 → 14 | 331090 → 331090 | 20 → 20 |
| longe · 1366 | 14 → 14 | 222490 → 222490 | 20 → 20 |

[Parecer independente](parecer.md) · [Verificação](07-visual-gate.md)
