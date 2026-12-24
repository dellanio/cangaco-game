  - **K-ARTE-TRINTA-PREDIOS (trinta silhuetas).** Pranchas em contorno, chuva e seca, a 80, 44 e 22 px por célula, abertas e criticadas em
    `evidencias/casas/critica.md`, com o que separa cada um dos 18 pares mais parecidos.
    - **Medido:** o par mais apertado é Armazém × Casa do Coronel, com 0,877 da área em comum a 44 px, contra o teto de 0,88. É pouca folga, e está dito na crítica.
    - **O gerador não era reprodutível, desde o piloto do B3.** Duas rodadas do mesmo script davam 30 arquivos diferentes: `mathutils.noise.noise_vector`,
      que empena as paredes, sorteia o deslocamento a cada processo. Trocado por três leituras de `noise.noise` em pontos fixos (`malha.py`). **Verificado:**
      prédios, mercadorias, plantas e gente gerados duas vezes, 0 arquivo diferente. Nove modelos de outras famílias (padre, toco, sete mercadorias)
      estavam gravados por uma versão anterior dos scripts e foram refeitos.
  - **K-OBRA-ESTADOS-DO-PREDIO.** Sete estados na prancha: planta, nivelando, obra, pronto, avariado, em chamas e ruína. A chama nasce em três lugares do telhado,
    tirados do modelo, e nunca em água ou superfície lisa.
    - **A Mina de Ferro punha fogo no trilho.** O modelo refeito mudou os pontos sorteados, e dois focos caíram no chão, a 0,04 célula um do outro. Agora
      face mais baixa que 0,25 não pega fogo (`focos.ts`, `RENTE`).
  - **K-PRODUCAO-CICLO-VISIVEL.** Rua do moinho cortada em (40,31) no passo 128. No passo 747 ele ainda produz (3 milhos, 3 fubás). No 1510 está parado com 5
    fubás, causa `saida-cheia`, roda parada e placa de fubá. Religada a rua, no 1828 a saída está vazia e ele voltou a moer.
  - **K-TRANSPORTE-CADEIAS-FILMADAS (do insumo ao produto).** Uma partida só, jogada por ordens, faz as 28 mercadorias: 30.165 passos, 28 casas, 63 entradas, nenhuma
    recusa. A página joga a mesma partida e chega ao mesmo hash (`f4b8200bc7ed02e5`). De cada mercadoria se vê a mesma viagem: feita, levada nas costas e recebida
    na pilha. Doze tiras, 104 fotos, abertas.
    - **Verificado:** 1.711 pilhas conferidas durante a filmagem, nenhuma fora do lote nem na faixa da porta.
    - **O primeiro plano parou a vila.** Três obras de uma vez e uma pedra por célula de rua levaram a pedra a 0 no passo 2000, com a pedreira a uma pedra de ficar
      pronta; do passo 3000 ao 8000 nada mudou. Com a pedreira primeiro a vila anda, e o limite passa a ser a madeira: o lenhador aceitava um lugar com uma
      árvore só. O plano novo tem duas pedreiras, dois lenhadores (três árvores ao alcance) e duas obras por vez.
    - **O bacamarte não saía.** O jogador de teste repetia a encomenda sempre que ela baixava (36 gibões), e a forja gastava os 45 carvões do veio em ferro que
      sobrava. O roteiro passou a encomendar uma vez, uma peça de cada arma de ferro, e a pausar a forja em 7 ferros. É escolha do roteiro: nenhuma regra e nenhum
      critério mudaram. **Fica como observação de balanceamento:** com um veio só perto da vila, 45 carvões não bastam para ouro, ferro e todas as armas.
    - **Defeito que só a filmagem mostrou:** o roceiro voltava do canavial de mãos vazias, porque o feixe de cana (`grapes`), que não é mercadoria, não tinha modelo. Feito
      (392 triângulos), e o teste dos modelos agora exige modelo para toda colheita de `data/gesto-do-trabalho.json`.
  - **Custo:** 0 crédito do Meshy.
  - **O portão com a máquina ocupada.** Em 23/12, das 02:46 às 03:20, o portão levou 1.997 s e reprovou com 41 falhas, todas de tempo esgotado. **Medido:** os 13 núcleos que o
    `cpu-guard` deixa livres estavam a 100%, com até 83 tarefas na fila; um processo de outra sessão usava quase 8. `LoadPercentage`, que eu lia para esperar a calma, dizia 31%. O
    portão agora lê a ocupação dos núcleos e a fila, e repete a mesma corrida quando toda falha é de tempo. Nenhum prazo mudou. O teste do ciclo, novo e pesado, foi dividido em um caso por
    casa, com as mesmas afirmações.
