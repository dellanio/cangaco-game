- **O portão do B5.** Uma corrida só cobriu a árvore inteira dos quatro commits do B5 (`50c4298b` a `7a7250ea`): 2.921 passaram, 74 pulados de propósito, 601 s, código 0.
- **Duas correções de regra achadas ao jogar a campanha.** Aceites em `BUILD_PLAN.md`, commit próprio, antes deste código. Só simulação.
  - **K-OBRA-CADA-VILA-COM-SEU-OBREIRO (a rua e a roça são de quem as marcou).** Na fase 1, os três obreiros do inimigo largavam a vila deles no passo 32 e
    atravessavam o mapa para assentar a rua do jogador. A C7 (o lado no quadro de tarefas) conferia só o lado do prédio que a tarefa toca, e o comentário dizia que rua e roça
    não tinham lado no estado. Depois o `donoDoTile` passou a existir, e a conferência não voltou ali.
    - **Conserto:** `src/sim/jobs.ts`, na recusa do claim e na lista do obreiro (que assim também deixa de procurar caminho até a roça alheia). No KaM a lista é de
      cada lado (`src/hands/KM_HandConstructions.pas:177`).
  - **K-MOVIMENTO-PLANTA-NO-MEIO-DO-PASSO (o civil congelado).** Plantar uma casa na célula para onde alguém já dava o passo o congelava para sempre. A FSM refazia o caminho a
    cada passo, e `comPassoComecadoTerminado` (`src/sim/colisao.ts`) devolvia o passo antigo, que não cabia mais. Valia para carregador com carga e obreiro **do jogador**, no jogo livre.
  - **Verificado, sem tela:** os sete casos novos falhavam antes do conserto, cada um pelo motivo dito, e passam depois. Com os arquivos vizinhos (o quadro por lado, a fila de civis com o caos do F09, a
    posse dos comandos), 129 de 129.
  - **Verificado na campanha:** com o mesmo plano, a vila automática da fase 1 perdia toda a tropa até o passo 11000, com 18 facões parados no armazém. Com o conserto vence no passo 9641.
  - **Nenhuma referência mudou.** `medir-sim.mjs` antes e depois, nos cenários de 120 a 1.000 unidades e nas duas gravações de `tests/fixtures/`: 93 hashes iguais, 0 diferentes, metas
    do B1 cumpridas. Muda só a partida em que um obreiro alheio trabalhava ou em que alguém congelava.
