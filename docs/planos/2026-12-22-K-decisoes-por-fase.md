# As dez fases antes de decorar: decisão, pista, pressão e reação (Fase K, bloco B7)

O B7 pede este registro antes da paisagem de cada mapa. Aqui está o que a fase cobra do jogador, onde ele aprende isso, quando a primeira pressão chega e o que ainda
dá para fazer depois dela. Os números vêm de `data/campanha/*.json`, já convertidos: um segundo do dado vale 6,67 passos na escala `combate`.
Os tempos de marcha saem de `node tools/sertao/tempos-da-campanha.mjs`, que usa o caminho da própria simulação e grava
`docs/propostas/evidencias/campanha/tempos.json`. Enquanto o arquivo não existir, tempo de marcha aqui é estimativa, e está escrito assim.

**Regra para a paisagem:** ela conta onde a decisão acontece. O que decora nunca tapa a rota crítica, a porta sul de um lote provável, a beira de um vau ou a boca de um portão, e
nunca muda a célula lógica. Se um enfeite parecer obstáculo e não for, sai.

## 1. Piancó — caatinga em volta da cacimba
- **Decisão:** crescer antes de atacar. Doze cabras não derrubam o acampamento de dezesseis; com oficina, quartel e uns vinte homens, derrubam.
- **Pista:** a fala de Severino na abertura, o objetivo com o andamento e o lajedo único ao lado da vila: pedra acaba.
- **Primeira pressão:** três cabras pelo leste no passo 2.800, com aviso no 2.400 ("gente vindo").
- **Reação:** 400 passos entre o aviso e a chegada ao mapa, mais a travessia inteira. A tropa inicial segura as três levas se ficar em casa.
- **Paisagem:** caatinga aberta, areia em manchas, juazeiro sozinho perto da casa, cacimba com junco como marco do centro.

## 2. Patos — o riacho seco
- **Decisão:** por qual vau atravessar, e quando. A terra boa fica deste lado; o entreposto, do outro.
- **Pista:** o leito de areia com poços corta o mapa e só abre em dois lugares; o prazo aparece desde o começo.
- **Primeira pressão:** a fala da proposta no passo 2.000 e o primeiro ataque de cinco homens a partir do 6.000.
- **Reação:** o prazo é 16.000. Os avisos vêm no 10.000 e no 14.000, com tempo de marcha até o entreposto.
- **Paisagem:** riacho de areia clara com margem rachada, poços rasos, carnaúba na beira. Os vaus têm pegada batida.

## 3. Soledade — o vale entre serras
- **Decisão:** guardar o carregador ou guardar a frente. Os vaqueiros não se caçam; se esperam.
- **Pista:** "poeira na serra", 400 passos antes, dita por quem vê o atalho do norte.
- **Primeira pressão:** três vaqueiros no passo 4.000.
- **Reação:** o atalho sai numa boca só. Lança ou facão parado ali resolve; correr atrás, não.
- **Paisagem:** duas serras de pedra cinza, vale pálido, os dois postos no estreito com a torre à vista de longe.

## 4. Boqueirão — o açude
- **Decisão:** dividir ou juntar a defesa entre três entradas.
- **Pista:** cada leva entra por um lado anunciado, e a serra só abre em três bocas.
- **Primeira pressão:** cinco cabras pelo sul no passo 2.000, avisados no 1.600.
- **Reação:** entre uma leva e outra há 1.600 passos: dá para voltar ao meio, comer e recompor a fileira. O açude ferido avisa aos 60%.
- **Paisagem:** espelho d'água grande com parede de pedra, vila apertada na margem, serra fechando em volta.

## 5. Campina Grande — a feira
- **Decisão:** ficar na feira e deixar a estrada, ou cobrir a estrada e chegar tarde na feira.
- **Pista:** a feira já nasce de pé, longe da vila, e o objetivo mostra o tempo segurado.
- **Primeira pressão:** dois cabras pelo norte no passo 1.600, avisados no 1.333.
- **Reação:** as levas alternam norte e leste a cada 867 passos. A feira ferida avisa aos 70%.
- **Paisagem:** planalto claro, caminhos batidos de todos os lados e feira de chão em volta do lote: esteira com louça e com fruta, rasteira, porque por ali se passa.

## 6. Areia — o brejo
- **Decisão:** ir pelo vale, contra a guarda, ou gastar tempo juntando gente para vencer pelo número.
- **Pista:** a guarda tem peixeira e bacamarte, que o jogador ainda não faz; o painel do quartel mostra isso trancado.
- **Primeira pressão:** "vem gente" no passo 3.200.
- **Reação:** não há prazo. Quem perde a tropa perde a fase, então recuar é uma jogada, e o vale deixa recuar.
- **Paisagem:** verde fechado, dois córregos, cana em mancha, serra escura a leste com o fumo da fundição como marco.

## 7. Itabaiana — o posto no morro
- **Decisão:** cortar a rota antes de aparecer na frente do posto.
- **Pista:** a abertura mostra o corredor do leste e o botão do lugar leva a câmera até ele. A rota é uma estrada visível.
- **Primeira pressão:** o susto, quando alguém chega a 12 células. Vicente leva 80 passos se aprontando, com fala no canto.
- **Reação:** quem já tem gente no corredor cerca. Quem não tem ainda pode correr com os vaqueiros: a pé ele leva 5 passos por célula, e montado, 3.
- **Paisagem:** morro com o posto em cima, corredor entre duas serras até a borda, poeira clara na estrada da fuga.

## 8. Santa Rita — o canavial
- **Decisão:** em que ordem derrubar quatro alvos longe um do outro, e quem vai a cada um. A tropa do começo sozinha não abre as quatro guardas. Os 14 facões do armazém armam a primeira leva, se houver gente formada a tempo; a seguinte depende da oficina, e custa prazo.
- **Pista:** os quatro lugares têm botão. A guarda é de lança: cavalo de frente morre.
- **Primeira pressão:** o prazo de 12.000, com avisos no 8.000 e no 10.400.
- **Reação:** a cavalaria escolhe o próximo alvo depois de cada queda; o facão a pé abre a guarda de lança.
- **Paisagem:** cana alta em quase tudo, com aceiros que mostram a passagem, bananeira na beira, rio ao sul e os moinhos altos por cima da cana.

## 9. João Pessoa — a capital murada
- **Decisão:** entrar pelo portão enquanto está aberto, com a tropa certa, e não tocar na casa grande.
- **Pista:** Januária avisa no passo 300, abre no 500, avisa de novo no 900 e fecha no 1.100.
- **Primeira pressão:** o portão que vai fechar.
- **Reação:** quem perde a hora ainda tem a passagem estreita do norte. A casa grande avisa aos 80% de vida.
- **Paisagem:** muro de pedra, quarteirões com beco, torre em cada canto, a casa grande de tijolo no meio, com um chão que diz "aqui não".

## 10. Cabedelo — o mar e o forte
- **Decisão:** qual dos dois objetivos primeiro, com a mesma tropa.
- **Pista:** o embarque é anunciado no começo, com lugar, prazo e andamento na tela.
- **Primeira pressão:** o embarque na metade, passo 5.000.
- **Reação:** mais dois avisos, no 8.000 e no 9.200, antes do prazo de 10.000.
- **Paisagem:** mar ocupando a borda leste, barra do rio, forte murado na ponta norte com boca para o oeste e para o sul, ancoradouro na areia ao sul com o trapiche, a barcaça e as sacas que diminuem com o prazo.

## O que conferir com número antes de fechar cada fase
1. Vitória passiva: o `passivo` de `tools/jogar-campanha.js` nunca vence fase de destruir ou capturar (alvo A).
2. Espera sem decisão: nenhum intervalo entre avisos, levas ou metas passa de 3.000 passos numa fase de construir sem que haja obra possível.
3. Derrota sem aviso: todo motivo de derrota tem uma fala ou um sinal antes, menos perder a própria tropa, que o jogador vê acontecer.
4. Iniciante e deliberada: a tentativa ingênua (`tests/helpers/planos-da-campanha.json`, `perder`) perde, e a deliberada (`vencer`) vence, as duas pela interface.
