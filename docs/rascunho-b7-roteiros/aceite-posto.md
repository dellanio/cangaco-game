
#### K-OBRA-POSTO-ONDE-SE-CHEGA — o obreiro só escolhe posto aonde consegue chegar
Achado na prova sem tela do B7. Em Areia, uma bodega com rua pronta e material no armazém ficou 6.000 passos parada, com três obreiros ociosos ao lado. O obreiro trabalha num posto em volta da obra
(I-MOVIMENTO-OBREIRO-OCUPA-O-CANTEIRO), e o jogo pega o primeiro posto pisável na ordem de leitura, sem conferir se há caminho. O primeiro era um bolso entre juazeiros. O caminho falhava, a tarefa voltava ao quadro, e no
passo seguinte ele tentava o mesmo posto, para sempre. No KaM o lugar é sorteado a cada tentativa (`src/units/tasks/KM_UnitTaskBuild.pas:793` e `:858`), e um lugar ruim não trava a obra.
**Aceite (escrito antes do código), só simulação:**
1. Com o primeiro posto da ordem fechado num bolso de árvores, o obreiro vai a outro posto e a obra fica pronta. O mesmo teste reprova no código de antes.
2. Com a volta inteira fechada e só a porta livre, a porta serve de posto, primeiro fora da rua, e a obra fica pronta com a rua ligada ao armazém e o material passando.
3. Com todos os postos alcançáveis, a escolha é a de antes, na mesma ordem: as gravações e referências não mudam. A que mudar é explicada no `PROGRESS.md` antes de regravada.
4. Nenhum posto repetido entre obreiros, nenhum tile com dois civis fora, e as invariantes de tarefa e de máquina de estados valem em todo passo, nos dois casos.
