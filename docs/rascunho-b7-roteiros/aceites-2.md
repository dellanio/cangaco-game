
#### K-ENTREGA-ROTEIROS-HERDADOS — os roteiros que já falhavam antes da reconstrução
A base de B0 (`2af05d4a`, clone limpo) mostrou roteiros de `shot:todos` em falha por cinco causas, todas do roteiro e não do
jogo: o módulo `F-SPR` mudou para `tools/shots/arquivo/`; o "controle normal" da arte pintada ficou velho quando ela virou o
padrão (`I-TELA-VISUAL-PINTADO-PADRAO`), e o caminho de voltar à antiga é `arte=antiga`; o Obreiro pintado passou a ser o do
SpriteCook; a página de ciclos dele não é versionada e ninguém a gerava; os manifestos JSON da jazida e da mina valem no jogo
normal.
**Aceite (escrito antes do código):**
1. Cada roteiro que falhou na base sai 0, rodado sob a trava, e `npm run shot:todos` sai 0 no fechamento de B2.
2. Nenhuma asserção sai nem afrouxa: muda só o endereço aberto, o caminho do módulo, a origem declarada do atlas ou a
   preparação do arquivo que o roteiro lê. Fonte do jogo (`src/`) fica intocada.

#### K-TERRENO-MUNDO-DESLOCADO — a suíte transladada volta a ficar verde
A mesma base mostrou 24 falhas, todas na suíte transladada (o mundo deslocado K = 32): o sorteio da espécie da caatinga usa a
coordenada absoluta do tile, e o mundo deslocado sorteia outra mata, com outras árvores cortáveis.
**Aceite (escrito antes do código):**
1. `especies.origem` (opcional em `data/resources.json`) é o tile a partir do qual o sorteio conta. Ausente vale `[0, 0]`: o mapa
   do jogo fica igual tile a tile, e os hashes das gravações de `tests/fixtures/` não mudam.
2. `tools/transladar-mundo.js` declara a origem deslocada, e um teste afirma que a espécie de cada árvore do mundo deslocado é a
   do tile correspondente do mundo original.
3. `npm run test:transladado` sai 0, sem `skip` novo e sem tirar arquivo da suíte. Teste com tile literal passa a deslocá-lo pelo
   ajudante comum.

#### K-COMIDA-REFEICAO-GARANTIDA — o cenário longo da refeição volta ao que promete
`tests/BUG-Y-refeicao-garantida.longo.test.ts`, aceite 4, já falhava na base: 34 refeições contra o mínimo de 37.
**Aceite (escrito antes do código):** a causa é encontrada por `git bisect` ou por medida, e escrita no `PROGRESS.md`. Se é defeito do
jogo, conserta-se o jogo; se um commit posterior mudou o cenário de propósito, o cenário volta a exercitar o caso, com o número
mínimo recalculado pela regra e não pelo resultado. `npm run test:longo` sai 0 no fechamento de B2.
