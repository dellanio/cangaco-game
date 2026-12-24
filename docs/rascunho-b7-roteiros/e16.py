import sys; sys.path.insert(0,'..')
from ed import ed
ACEITE = '''#### K-ARTE-PAISAGEM-DAS-DEZ-FASES — cada fase num lugar que se reconhece (só tela e dado de tela; a muralha de Cabedelo é dado de mapa, em commit próprio)
**De onde vem.** O B7 pede uma paisagem por fase. A decisão, a pista e a pressão de cada uma estão em `docs/planos/2026-12-22-K-decisoes-por-fase.md`, e a paisagem conta onde a decisão acontece.
**Aceite (escrito antes do código):**
1. **A paisagem é dado da tela.** `data/paisagem-da-campanha.json` diz, por fase, as plantas do lugar, os caminhos batidos, os muros, o casario e as peças soltas. A sim não o lê, e o validador
   recusa fase, peça, planta e tipo de terreno que não existem, ponto fora do mapa e árvore de corte trocada: o juazeiro, que o lenhador corta, é o mesmo nas dez fases.
2. **Nada engana.** Peça alta só fica em célula que não se pisa (rocha, água). Peça rasteira pode ficar onde se anda, nunca na faixa da porta de um prédio da fase, e some debaixo de rua, roça,
   obra e casa. A paisagem não muda célula nenhuma: o estado e o hash são os mesmos com ela e sem ela.
3. **João Pessoa (9)** tem muro caiado com guarita nas quinas, casario em todos os quarteirões, sem célula de rocha nua dentro da cidade e sem casa fora da rocha. O portão é uma porta de duas folhas que
   abre e fecha com o portão da fase, como o lado local o viu por último. A casa grande tem um cordão de pedra caiada em volta.
4. **Cabedelo (10)** tem o mar a leste, o forte murado na barra e, no ancoradouro, o trapiche com a barcaça e as sacas, que diminuem com o prazo do embarque. A muralha é rocha no mapa, com duas bocas largas:
   o forte continua alcançável a pé pelo oeste e pelo sul, e os alvos da campanha continuam valendo.
5. **As outras:** caatinga aberta em Piancó; carnaúba na beira do riacho seco e vau pisado em Patos; cacto de serra e o caminho do vale em Soledade; o açude em Boqueirão; caminhos de todos os lados e feira de
   chão em Campina Grande; bananeira e embaúba em Areia; a estrada da fuga, igual à rota do dado, em Itabaiana; o canavial com a bananeira na beira em Santa Rita.
6. **Sigilo.** Peça em célula que o lado local não descobriu não é desenhada.
7. **Custo.** As peças entram no lote das casas: nenhuma chamada de desenho a mais. Só as da janela são enviadas, e o quadro mais denso da cidade fica no orçamento do §6.
8. Uma captura por fase, na abertura e no lugar da decisão, com o que se reconhece escrito na crítica.

'''
ed('BUILD_PLAN.md', [('#### K-TELA-ROTEIRO-DA-CAMPANHA — abertura, falas, objetivos, motivo da derrota e desfecho\n', ACEITE + '#### K-TELA-ROTEIRO-DA-CAMPANHA — abertura, falas, objetivos, motivo da derrota e desfecho\n')])
ed('docs/planos/2026-12-22-K-decisoes-por-fase.md', [
 ('cana alta em quase tudo, com aceiros que mostram a passagem, rio ao sul, chaminé de engenho em cada moinho.', 'cana alta em quase tudo, com aceiros que mostram a passagem, bananeira na beira, rio ao sul e os moinhos altos por cima da cana.'),
 ('mar ocupando a borda leste, barra do rio, forte na ponta norte, ancoradouro na areia ao sul com o barco e as sacas que diminuem no chão.', 'mar ocupando a borda leste, barra do rio, forte murado na ponta norte com boca para o oeste e para o sul, ancoradouro na areia ao sul com o trapiche, a barcaça e as sacas que diminuem com o prazo.'),
 ('planalto claro, caminhos batidos de todos os lados, barracas e mourões em volta da feira, fora do lote.', 'planalto claro, caminhos batidos de todos os lados e feira de chão em volta do lote: esteira com louça e com fruta, rasteira, porque por ali se passa.'),
])
