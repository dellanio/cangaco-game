
## 2026-12-24 — As fases da campanha depois da quina fechada e do posto alcançável (Fase K, bloco B7), antes e depois

Três consertos da simulação mudaram a campanha: nenhum passo corta a quina fechada (K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA), o obreiro só escolhe posto aonde chega (K-OBRA-POSTO-ONDE-SE-CHEGA) e três soldados não se prendem mais em roda (K-MOVIMENTO-RODA-FECHADA). Seis fases erraram o
alvo ou deixaram de se vencer montando vila. Um lote só. Nenhuma regra de luta, custo ou tempo mudou; só tropa, estoque inicial, leva e reforço destas fases.

**Como se mediu, daqui em diante:** cada caso é jogado com oito sorteios de golpe (o mesmo começo, outra semente no RNG do estado), porque uma partida só engana. A primeira das partidas é a oficial, com a semente do dado.

| fase | número | antes | depois |
|---|---|---:|---:|
| 1 Piancó | moedas no começo | 10 | 18 |
| 1 Piancó | guarda do acampamento, em cabras | 6 + 7 | 8 + 8 |
| 1 Piancó | teto da sobra do inimigo | 4 | 0 (só repõe a guarda) |
| 2 Patos | moedas no começo; cabras do jogador | 15; 8 | 20; 10 |
| 2 Patos | guarda: cabras / bodoqueiros | 8 / 4 | 7 / 4 |
| 2 Patos | reforço: intervalo, teto da sobra | 140 s, 8 | 180 s, 5 |
| 2 Patos | segunda torre do inimigo, aos 1.000 s | sim | não |
| 4 Boqueirão | cabras do jogador; machados na última leva | 8; 3 | 10; 2 |
| 6 Areia | cabras da guarda de cima | 8 | 7 |
| 8 Santa Rita | obreiros do jogador | 0 | 3 |
| 8 Santa Rita | tábua / pedra no começo | 35 / 30 | 60 / 50 |
| 8 Santa Rita | lanças em cada um dos quatro lugares | 5 | 6 |
| 10 Cabedelo | ferrões na guarda da frente | 3 | 2 |

Vitórias em oito partidas ("—": a fase não usa essa estratégia como alvo):

| fase | ataca logo, antes → depois | com o reforço do roteiro, antes → depois | monta vila, antes → depois |
|---|---|---|---|
| 1 Piancó | 2 → 0 | 8 → 8 | 1 → 8 |
| 2 Patos | 0 → 1 | 2 → 6 | 1 → 8 |
| 4 Boqueirão | — | 2 → 8 | 8 → 8 |
| 6 Areia | 0 → 0 | 7 → 8 | 5 → 7 |
| 8 Santa Rita | 2 → 0 | 8 → 8 | não montava → 8 |
| 10 Cabedelo | 7 → 8 | — | — |

- **Santa Rita não se construía.** A fase é de construir, mas começava sem obreiro e sem rua: nada saía do chão, e o ouro não chegava à escola que formaria o obreiro. Com três obreiros, a pedra acabava nas primeiras ruas e a segunda obra
  esperava 1.500 passos. Com o estoque de Areia, duas oficinas ficam prontas a tempo, e a fase se decide como o texto dela pede: em que ordem derrubar e quem vai a cada lugar. O jogador automático manda a primeira turma pelo sul e, com os
  facões novos, uma segunda ao moinho do leste. O ritmo do inimigo não mudou.
- **O teto da sobra não pode ficar abaixo da investida.** Um ensaio com teto 4 em Patos deixava a investida de cinco homens impossível, e ninguém avisava. Agora um teste compara os dois números nas dez fases.
- **Patos** sai no passo 9.000, e não no 8.000: com a investida do inimigo já rebatida em casa, a vila vence oito de oito; saindo antes, seis.
- O jogador automático mudou em duas coisas, sem receber nada de graça: a folga da tropa "junta" cresce com o tamanho dela, e o plano pode dizer a ordem dos alvos, a passada longa e a segunda turma.

**Conferência das dez fases com os números finais** (264 partidas, oito sorteios por caso, na mesma árvore):

| fase | parado | ataca logo | reforço | monta vila ou plano da fase |
|---|---:|---:|---:|---:|
| 1 Piancó | 0 | 0 | 8 | 8 |
| 2 Patos | 0 | 1 | 6 | 8 |
| 3 Soledade | 0 | 1 | 8 | 6 |
| 4 Boqueirão | 0 | — | 8 | 8 |
| 5 Campina Grande | 0 | — | 8 | 8 |
| 6 Areia | 0 | 0 | 8 | 7 |
| 7 Itabaiana | 0 | 8 | — | 8 |
| 8 Santa Rita | 0 | 0 | 8 | 8 |
| 9 João Pessoa | 0 | 8 | — | — |
| 10 Cabedelo | 0 | 8 | — | — |

Parado, ninguém vence fase nenhuma. Nas fases 7, 9 e 10 atacar é a resposta certa, com o corte da rota, a espera do portão e os dois alvos.
