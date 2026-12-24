- **K-OBRA-POSTO-ONDE-SE-CHEGA (o obreiro só escolhe posto aonde consegue chegar).** Achado na prova sem tela do B7: em Areia, uma bodega encomendada no começo, com rua pronta e material no armazém, ficava parada para sempre, com
  três obreiros ociosos ao lado.
  - **Causa, conferida passo a passo:** o obreiro trabalha num posto em volta da obra (I-MOVIMENTO-OBREIRO-OCUPA-O-CANTEIRO). O jogo pegava o primeiro posto pisável, na ordem de leitura, sem ver se havia caminho. O primeiro era um bolso
    entre juazeiros. A tarefa era pega, o caminho falhava, a tarefa voltava ao quadro, e no passo seguinte começava tudo de novo com o mesmo posto. A regra nova da quina não é a causa: com a antiga, a obra parava igual.
  - **Conserto:** só conta o posto que está na mesma área de caminhada do obreiro, pelo índice de alcance que já existia, sem busca de caminho. Se nenhum posto da volta serve, a porta serve, primeiro nos tiles fora da rua. Com todos os
    postos alcançáveis, a escolha é a de antes, na mesma ordem. No KaM o lugar é sorteado a cada tentativa (`src/units/tasks/KM_UnitTaskBuild.pas:793` e `:858`), por isso lá um lugar ruim não trava.
  - **Verificado, sem tela:** três casos no teste novo (bolso, volta toda fechada, volta aberta), com os postos, a colisão e as invariantes conferidos em todo passo, no mundo normal e no deslocado. Os dois primeiros reprovavam antes. A bodega
    de Areia fica pronta no passo 625; antes, não ficava em 6.000.
  - **Salas:** o protocolo continua 3. A versão 3 (regra da quina) ainda não saiu desta máquina, e esta regra vai junto com ela.
