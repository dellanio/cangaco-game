# RV41 · Os 30 edifícios de Piancó

Usei o cliente WebGL 2 com uma [cena de teste](vila.json) derivada da vila das cadeias de produção. A cena foi montada para comparar os edifícios no mesmo terreno e na mesma luz, com os postos ocupados e as ruas livres. Ela não é uma partida para continuar nem substitui o mapa da campanha.

## Vista geral, 30 pixels por célula

[Antes da revisão](base.webp) · [Após a revisão](depois.webp) · [Vista distante, 22 pixels por célula](distante.webp)

![Os 30 edifícios na RV41](depois.webp)

| Fileira | Da esquerda para a direita |
|---|---|
| Extração | Minas de carvão, ferro e ouro, Pedreira, Lenhador e Serraria |
| Manufatura | Metalurgia, Ferraria, Forja de Armas, Forja de Armaduras, Oficina de Armas e Oficina de Armaduras |
| Praça | Torre de Vigilância, Quartel, Igreja, Prefeitura, Escola e Armazém |
| Comércio | Estábulo, Bodega, Mercado, Padaria, Açougue e Curtume |
| Produção rural | Curral, Fazenda, Moinho, Engenho de Cana, Reservatório e Casa do Pescador |

## Praça, 72 pixels por célula

A primeira linha mostra a RV40 e a segunda mostra a RV41. O sino avançou para o vão frontal e a cruz ganhou o acabamento claro da referência. Elevei a galeria da Prefeitura e trouxe o arco de pedra para o plano dos pilares. Reduzi a variação aleatória do barro entre lotes para preservar a cor de cada tipo de telhado.

![Igreja e Prefeitura antes e depois](praca.webp)

## Entorno da lagoa, 44 pixels por célula

O piso do Mercado passou a ocupar menos terreno. O piso de areia rente ao chão deixou de projetar uma sombra retangular. A sombra do telhado perdeu intensidade sob sol forte e os apoios conservaram a sombra de contato. Nas bordas de terra batida, os tufos ficam mais baixos e a variação de cor acompanha o viço do terreno.

![Comércio e produção rural](lagoa.webp)

## Trabalhadores

O teste integrado confere 30 prédios e o avanço das animações de 31 figuras, pois o Quartel tem dois postos. O material dos personagens nos postos recebe mais luz indireta e um pequeno reforço de espessura à distância. A mudança preserva os pivôs, o tamanho dos lotes e a lógica de ocupação.

A 22 pixels por célula, os movimentos indicam atividade. Distinguir ferramentas pequenas, a corda do sino e o gesto de escrever ainda pede aproximação. As capturas usam o enquadramento do jogo sem a interface, com recortes da área analisada. A comparação não mede desempenho em dispositivos físicos.

## Reprodução

Após a exportação no Blender, executar `node tools/sertao/curvar-telhas.mjs` e depois `node tools/sertao/manifesto.mjs`. O relevo acompanha a convergência das quatro águas na Escola, na Torre e na Prefeitura. As duas forjas e a Igreja também receberam a passagem de relevo. A malha distante é preservada pelo gerador.

No cliente de desenvolvimento com `?livre&pausado`, carregar o campo `estado` de vila.json por `window.__sertao.substituir`. As capturas usam tela de 1664 × 886. O centro geral é (31,3 e 22), com inclinação de 52°. Para a praça, usar (31,3 e 18,3) a 42°. Para a lagoa, (31,3 e 29) a 52°.
