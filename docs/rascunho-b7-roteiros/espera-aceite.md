
#### K-ENTREGA-ESPERA-PELO-PASSO — os roteiros da sala esperam pelo passo do jogo, e não por segundos
O terceiro fechamento de B6 (`82dd5715`) reprovou em `J-SAVE-VOLTAR-PARA-A-PARTIDA`: o roteiro espera 12 s fixos depois do F5 e exige mais de 60 passos nesse tempo. Isso é medida de relógio usada como exigência, que o §8 do `CLAUDE.md`
proíbe. Com a máquina calma a folga já era de 13 passos (230 → 303 em 22/12). `J-TELA-PAUSA-E-DESISTENCIA` passou por 1 passo (116 → 127, com mínimo de 127), e `J-TERRENO-MAPAS-PARA-QUATRO` tem a mesma forma.
**Aceite (escrito antes do código):**
1. Os três roteiros esperam a página chegar a um passo do jogo. O prazo de 90 s só existe para acusar página travada, e a mensagem diz o passo esperado e o alcançado.
2. Nenhuma exigência sai nem muda de número: mais de 60 passos depois do F5, as duas páginas a menos de 40 passos uma da outra, 60 passos em comum, zero hashes diferentes, mais de 100 passos nos quatro cantos, mais de 10 depois da
   pausa e nenhum erro de console. O tempo que cada espera levou vai para a evidência, como número da corrida.
3. Teste automático da espera, sem navegador: a página que anda devolve o passo; a página parada reprova dentro do prazo e diz onde parou.
4. Os três roteiros saem 0, sob a trava, e o fechamento de B6 recomeça do início no commit novo. Fonte do jogo (`src/`) fica intocada.
