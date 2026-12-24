- **K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA (nenhum passo atravessa a quina fechada), 2026-12-24. Só simulação.** Na prova sem tela do B7, um cabra que ia acudir outro em Piancó passou na diagonal entre duas árvores e caiu num bolso cercado. A
  marcha não corta quina, então nenhuma ordem o tirava de lá, e a tropa inteira esperou mais de 6.000 passos, até ele morrer de fome. O defeito é anterior ao B7.
  - **Causa:** só a rota do A* cumpria a regra da quina (F18e, a estrada em oito direções). Seis escolhas de passo fora dela testavam só a célula de chegada: o desvio militar, o "cercado por parados", o passo de lado do civil (e a busca do
    lugar livre), a investida, a troca de lugar da marcha e a emenda da rota nova do civil que termina um passo. O aceite previa cinco; a sexta apareceu na medida, com um carregador em Areia.
  - **Conserto:** uma pergunta só, `passoNovoAndavel` (`src/sim/pathfinding.ts`): a célula de chegada e, na diagonal, as duas quinas. Conferir passo já começado continua como era.
  - **Verificado, sem tela:** `tests/K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA.test.ts`, um caso por escolha e uma luta de 16 contra 16 entre árvores. Antes do código, cinco casos reprovavam e a luta tinha 37 travessias em 700 passos; agora são zero.
    Jogadas inteiras pelo jogador automático: Piancó e Areia por 9.000 passos e Boqueirão até o fim, também com zero.
  - **Por que as referências mudaram.** O ocioso que saía de lado cortando a quina do armazém ou da escola, e o cabra que contornava pela quina de uma árvore, param agora noutra célula, e a partida segue dali. Conferido desligando só esta
    regra: o código de hoje reproduz as referências antigas inteiras.
    - `gravacao-solo-referencia.hashes-atual.json`: muda a partir do passo 913, quando cinco cabras deixam de cortar a quina de árvores.
    - `…hashes-da-vila.json` (a partida sem a tropa): mudam 4 das 30 linhas (2.500, 2.700, 2.900 e 3.000); a primeira travessia de um civil era no 2.433. Até o 2.400 ela continua igual à gravada em `5f53e92a`.
    - `MIG-ciclo-referencia.json`: mudam 3 dos 10 estados (1.000, 1.600 e 2.400), a partir do passo 758, com um obreiro ocioso na quina do armazém. Os sete primeiros continuam os da captura do Phaser. As versões antigas ficam no git.
    - Números remedidos: atraso da primeira pedra em F15a (aceite da produção) de 5 para 2 passos; escoamento em F18d-1a (modo da rota) de 39 para 40; primeiras entregas de pedra e tábua em MIG-A (contratos da migração) de 1.853 e 2.019
      para 1.526 e 1.884, porque as obras mudam de ordem. O total entregue ali é o mesmo.
  - **Um teste de comportamento reprovou, e o defeito era da medida:** em K-IA-ATAQUE-EM-FORMACAO (a IA em formação), a largura da infantaria era lida com a tropa andando entre duas paradas. Um homem contornava uma árvore ao lado da
    cavalaria, e a cavalaria parecia estar dentro da fila. Agora aquele instante usa o lugar de cada um na formação, e entrou uma exigência nova: em todo passo com a tropa parada no lugar, onde cada um está de fato, a cavalaria fica de lado e
    não passa da linha da frente, e quem atira fica atrás. Com o flanco quebrado de propósito, o teste reprova.
  - **Consequência para o placar:** a simulação mudou, então as provas de B1 a B6 que dependem dela ficam antigas e são refeitas no B8, como o fechamento já exige.
