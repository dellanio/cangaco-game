# RV46 a RV50 · Terreiros e leitura de campanha

**Aprovação visual pendente.** O terceiro parecer deu 15/30 e arte 6,5/10. O alvo é 27/30 e 8,5/10. A RV45 registrou 16/30 e 6,5/10. Os avaliadores e os trechos de movimento diferem. Esses números não provam ganho visual.

## O que mudou

- RV46 · Campina Grande. Em grade ortogonal livre, a soma das distâncias entre as origens dos quatro lotes consecutivos passa de 16 a 22 células ao recuar Escola e Quartel duas células. Do Quartel à primeira formação de milícia, de 16 a 18. É uma estimativa geométrica. Não mede a busca de caminhos, filas ou o tempo até o combate. Descartamos a mudança de lotes. A entrada panorâmica reserva as laterais conforme a resolução e mantém a feira distante acessível pelo botão. A câmera passa de 40 a 44 px/célula em 1920. Nenhuma mudança na simulação.
- RV47 · O eixo da rua recebe mais luz, a vala acompanha a curva e o saibro interrompe o capim perto das soleiras.
- RV48 · Umidade local e elevação modulam o porte de touceiras e o tom das copas. Mesmos pontos de plantio e mesmos limites de instâncias.
- RV49 · A folhagem filtra as sombras. A base das paredes recebe menos luz indireta. O ensaio com o sol a 47,5° excederia o limite de projeção de 0,65 da altura, por isso o resultado usa 57,5°. As hachuras no papel usam ruído e coordenadas, sem ler unidades ou terreno encobertos.
- RV50 · Ajustes de porosidade, reflexo e cor da telha, da madeira e do metal oxidado. Preservados os modelos, as cores de facção e a paleta de barro e madeira das referências do Quartel, da Bodega e do Armazém em buildings.zip.

## Capturas e comparação

[04 Boqueirão](04.webp) · [05 Campina Grande](05.webp) · [07 Itabaiana](07.webp) · [Recortes de 05 nos passos 0, 5, 10, 15 e 25](movimento.webp) · [RV45](../RV45/estudo.md)

Base 09bcbf5, branch 3d/refinamento-visual-pianco. Comando npm run build:sertao, 388 arquivos, 49 MiB. Entrada index.html com ?campanha=fase-04-boqueirao, fase-05-campina-grande e fase-07-itabaiana. Em cada aba, aguardar o diagnóstico de prontidão, fechar falas com Escape, pausar e capturar a câmera inicial. Sequência com avanço controlado. Capturas WebP no repositório em 1366 × 768. Ensaio adicional em 1920 × 1080. Three.js 0.180.0, Chromium 158, WebGL 2 no canvas do jogo via ANGLE/SwiftShader. Requisições HTTPS externas bloqueadas, incluindo fonte. Sem GPU física ou medição de FPS. Nenhum teste de jogabilidade completa ou de salvamentos.

| Missão | Hash no passo 0, igual à RV45 nas duas resoluções | Zoom em 1366 / 1920 |
|---|---|---|
| 04 | b4ef730f8ef2c65d | 25 / 40 |
| 05 | 55740358ac5be864 | 30 / 44 |
| 07 | d3a9445fbca60bd3 | 35 / 50 |

## Pareceres independentes

Cada avaliação recebeu as imagens da rodada e uma prancha das três referências originais. As duas primeiras não tinham amostras temporais. Não projetar seus subtotais para 30.

1. Campina Grande em 1366, 12/27 nos nove critérios estáticos e 6/10 em arte. A fileira ocupa uma faixa estreita. Aumentamos o zoom, reforçamos beirais e separamos reboco e madeira.
2. Três entradas em 1366. Boqueirão 12/27 e arte 5, Campina 14/27 e arte 6, Itabaiana 12/27 e arte 5. Persistiram fragmentação e poses repetidas. Reduzimos a intensidade das hachuras e o véu de poeira ao fundo. Restabelecemos o ângulo de sol da campanha.
3. Três entradas em 1366 e sequência curta de Campina Grande. A nota de movimento descreve espera. Não certifica marcha, luta ou fluidez.

| Critério | Nota | Evidência |
|---|---:|---|
| Composição | 1 | O papel separa açude, vila e quartel na 04. |
| Silhueta | 2 | Portão e vigas se distinguem. As casas frontais têm perfis parecidos. |
| Materiais | 2 | Telhas, pedra e madeira distintas, com pouco desgaste à distância. |
| Luz | 2 | Bases e beirais têm sombra. A estação depende do texto. |
| Pessoas | 1 | Corpos e poses repetidos na 07. |
| Solo | 2 | Boa escala de pedras e trilhas. Umidade pouco visível. |
| Profundidade | 1 | Névoa recorta as áreas e fachadas mostram pouco recuo. |
| Cor | 2 | Paleta coerente. Pouco contraste entre cal e vãos. |
| Movimento | 1 | Bandeiras e esperas sutis na sequência. |
| Legibilidade | 1 | A feira e o posto dependem de indicações fora do terreno. |

Continuam prioritários a integração das áreas conhecidas sem furar a névoa, o volume lateral das casas respeitando lotes e portas e a identificação dos destinos públicos. A variação corporal depende da passagem de personagens. As doze técnicas de realismo não tiveram testes A/B isolados. Auditoria parcial das três entradas, sem certificação global do jogo.
