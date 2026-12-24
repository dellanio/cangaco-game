
### Correções de regra achadas ao jogar a campanha (antes do B6)

Achadas pela vila automática da fase 1: o quartel nunca recebia facão, porque a última célula da rua dele não se assentava. São duas regras de simulação, cada
uma com seu teste, num commit só de simulação. Aceite escrito antes do código entrar na linha principal.

#### K-OBRA-CADA-VILA-COM-SEU-OBREIRO — a rua e a roça são de quem as marcou
**Referência:** no KaM a lista de canteiros é de cada lado (`src/hands/KM_HandConstructions.pas:177`). A C7 (o lado no quadro de tarefas) filtrou só a tarefa que toca prédio.
**Aceite:**
1. Tarefa de rua ou de roça só é oferecida e reclamada por obreiro do lado dono da célula (`donoDoTile`), nos dois sentidos, mesmo com o alheio mais perto.
2. Na fase 1, com a primeira rua do jogador marcada, os obreiros inimigos continuam na vila deles por 300 passos.
3. Nas gravações e nos cenários de medida, a partida em que nenhum obreiro alheio trabalhava fica igual, hash a hash. A que muda é listada em `PROGRESS.md` com a causa.

#### K-MOVIMENTO-PLANTA-NO-MEIO-DO-PASSO — plantar uma casa na frente de um civil não o congela
**Aceite:**
1. Carregador e obreiro no meio do passo para a célula onde se planta uma casa: refazem o caminho e seguem. Em 80 passos, nenhum fica 30 parado com caminho a andar.
2. A regra da fila continua: um civil por célula, no teste de caos e na vila inteira.
3. O mesmo item 3 acima.
