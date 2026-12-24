p='BUILD_PLAN.md'
b=open(p,'rb').read(); crlf=b'\r\n' in b; t=b.decode('utf8').replace('\r\n','\n').rstrip('\n')+'\n'
t+='''
#### K-ENTREGA-CAMPANHA-PELA-INTERFACE — as dez fases jogadas de ponta a ponta com mouse e teclado
**De onde vem.** O aceite de B7 pede duas provas. Os alvos A a E são de `tools/jogar-campanha.js`, sem tela. Esta é a segunda: a campanha inteira no build
de `sertao.html`, num perfil novo, como uma pessoa joga.
**Aceite (escrito antes do código):**
1. **A mão só tem mouse e teclado.** `tools/sertao/campanha.mjs` lê o estado para decidir e aponta, clica, arrasta, rola e aperta tecla. As portas de
   ordem do diagnóstico (`enviar`, `substituir`, `avancar`) são trocadas, assim que a página abre, por uma que conta e recusa. A contagem termina em zero.
   O jogo corre no máximo a 3×, a velocidade dele, e pode ser pausado com `P`.
2. **Do menu ao desfecho.** O perfil começa vazio, com só a fase 1 aberta. Cada vitória abre a seguinte, e só ela. Depois da fase 3 a página é
   recarregada e a fase 4 continua aberta, com a 5 trancada. Numa fase, a partida é salva no meio, a página é recarregada, e a partida volta do
   mesmo passo. Depois da fase 10 aparece o desfecho.
3. **Uma derrota por fase, antes da vitória**, pelo jeito natural de perder nela. O registro guarda o motivo escrito na tela. O botão de tentar de novo recomeça
   a fase no passo zero, e a tropa volta a obedecer a uma ordem do mouse.
4. **O que se registra:** objetivos na tela, ação decisiva, passo e resultado de cada tentativa, ordens por tipo, recusas, gestos que não pegaram e capturas da
   abertura, do meio e do fecho. O prazo do robô esgotado é falha, nunca desfecho.
5. **A partida se repete sem a tela.** A gravação de cada vitória, reproduzida só pela simulação, chega ao mesmo passo, ao mesmo resultado e ao mesmo hash que a página mostrou.
6. **A vila que ele monta é de verdade.** Nas fases com economia, o jogador (`tests/helpers/jogador-da-vila.ts`) usa planta, rua, roça, escola, encomenda e quartel, com o estoque da fase.
   Um teste longo o faz vencer essas fases sem tela.
7. Pelo menos os cliques de painel acontecem com o jogo andando e o botão apertado por 150 ms (`CLAUDE.md` §8).
'''
open(p,'wb').write((t.replace('\n','\r\n') if crlf else t).encode('utf8'))
