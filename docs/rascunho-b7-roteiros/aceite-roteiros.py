import sys
p='BUILD_PLAN.md'
b=open(p,'rb').read(); crlf=b'\r\n' in b; t=b.decode('utf8').replace('\r\n','\n')
a='### Bloco B5 — os 30 prédios e a economia à vista\n'
assert t.count(a)==1
novo='''#### K-ENTREGA-ROTEIROS-DA-BATALHA — os quatro roteiros que o primeiro fechamento de B2 reprovou
O `shot:todos` do fechamento de `bbaec47f` saiu 1, com 4 falhas em 113. Medido, roteiro a roteiro: nenhuma é do jogo.
`I-TELA-SELECAO-NO-PE` (por `arquivo/F26b.js`) falha sempre: a barra da tropa agora aparece na hora da seleção, mesmo com o jogo
pausado, e o clique do destino caía nela. `I-ARTE-UNIDADES-PIXELLAB-V2` falha sempre: a cabra que ele põe no save, sem bando e a
quatro células da tropa, entra nela como recruta (K-COMBATE-GRUPO-PERMANENTE, aceite 3) e sai andando antes de respirar.
`I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA` e `I-TELA-MENU-DA-CAMPANHA` passam sozinhos: a máquina estava carregada por outro trabalho meu, e
os dois dependem de prazo de relógio.
**Aceite (escrito antes do código):**
1. Nenhuma asserção sai nem afrouxa, e `src/` fica intocada.
2. `F26b`: a câmera mostra o destino antes do clique, e o roteiro confere que o ponto é o mapa, dizendo o que o cobre quando não é.
3. `PIXELLAB-V2`: a cabra tem o bando dela no save, e o roteiro confere que ela não saiu do lugar.
4. `MILITAR-VIRA`: a espera fixa de 2 s vira espera pela condição, com limite; a afirmação final continua a mesma, nas 27 cabras.
5. A abertura da página em `tools/shot.js` tem o limite de travar em 90 s, como o de J-SAVE-VOLTAR-PARA-A-PARTIDA.
6. Os quatro saem 0 um a um, e o fechamento de B2 é refeito inteiro, sem outro trabalho pesado na máquina.

'''
t=t.replace(a,novo+a)
open(p,'wb').write((t.replace('\n','\r\n') if crlf else t).encode('utf8'))
