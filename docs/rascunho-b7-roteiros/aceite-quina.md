
#### K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA — nenhum passo atravessa a quina fechada
Achado na prova sem tela do B7: em Piancó, um cabra que ia acudir outro (`indo_lutar`) passou na diagonal entre duas árvores, de (31,23) para (32,22), e ficou num bolso cercado de juazeiros. A marcha não corta quina, então ele nunca
mais saiu: a tropa inteira esperou por ele mais de 6.000 passos, até ele morrer de fome. A rota do A* cumpre a regra da quina (F18e, a estrada em oito direções); quem não a cumpre são as cinco escolhas de passo fora do A*: o desvio de
quem está parado atrás de outro militar, o "cercado por parados", o passo de lado do civil, a investida e a troca de lugar da marcha. No KaM todo passo pergunta por `CanWalkDiagonally`, inclusive esses
(`src/units/actions/KM_UnitActionWalkTo.pas:587` e `:867`, `src/terrain/KM_Terrain.pas:3998` e `:4065`).
**Aceite (escrito antes do código), só simulação:**
1. Uma função só responde se um passo novo cabe: o `passoAndavel` de hoje e, na diagonal, as duas quinas livres de árvore, água, serra e prédio. As cinco escolhas passam por ela. Conferir se um passo já começado ainda vale continua com o
   `passoAndavel`, para ninguém voltar atrás no meio do passo.
2. Teste por escolha, com a quina fechada e com ela aberta: o soldado contorna pela volta, ou espera se não há volta; o civil empurrado não sai pela quina; a investida para diante dela; a troca de lugar não a atravessa.
3. Teste de invariante numa luta no meio das árvores: em todo passo do jogo, quem muda de célula na diagonal tem as duas quinas livres. O mesmo teste reprova no código de antes.
4. A partida de Piancó que achou o defeito, jogada de novo pelo jogador automático, não deixa ninguém preso.
5. As referências gravadas que mudarem são regravadas só depois de explicada a diferença no `PROGRESS.md`. O mesmo começo e os mesmos comandos continuam dando o mesmo estado.
