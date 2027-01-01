# RV33 · Estudo de construção e ofícios

Pacote buildings.zip do operador, SHA-256 `2f751bd9ebeb84a4ed200e4a7dcb0a6a24d530e8a0e04eb095e1230459b6a990`. Dos 529 arquivos extraídos, as pastas abaixo cobrem os 30 tipos do jogo. A seleção privilegia a vista de referência, depois a variante final e a armação correspondente. O açude usa a vista cheia. A Escola (Casa do Coronel) só tem ícone. O Lenhador e a Mina de Carvão não têm imagem separada de armação. Nesses três casos a transição é uma interpretação. Os demais arquivos incluem variantes e elementos de cenário.

## Leitura na câmera

O toldo listrado e a chaminé identificam a Padaria mesmo com a placa sem texto. A baia aberta da Cocheira permite ver o criador servir o cocho. O contraste entre telha e palha funciona melhor à distância que a diferença de matiz entre duas telhas. A vista frontal da partida expõe menos a lateral que os desenhos em três quartos. A revisão seguinte deve priorizar silhueta e profundidade das portas da Igreja, do Quartel e das oficinas de metal. A Torre exige avaliar a oclusão do vigia sob o beiral. A armação ainda precisa de travamento específico nos prédios grandes.

## Implementação inicial

Os 30 arquivos GLB recebem um ponto de trabalho, com leitura do progresso para exibir base, vigamento, paredes, cobertura e acabamentos. As geometrias reaproveitam a base anterior. Padaria e Cocheira receberam a primeira revisão detalhada e novos movimentos esqueléticos. Nas outras casas a revisão varia de modulação da cobertura até nova estrutura, balcão ou ornamento. Os 21 produtores só aparecem em trabalho interno. O vigia depende do recruta. Oito atendentes ilustrativos não participam da simulação. As ações compartilhadas ainda precisam de coreografia própria e ajuste de contato por profissão.

## Amostra do motor

Cenário de ensaio com Padaria e Cocheira colocadas lado a lado. Câmera de 42 graus e 80 pixels por célula. Progresso da construção acelerado em 15 quadros, seguido de 31 passos de trabalho a 10 Hz. Geometria e movimentos renderizados no jogo por WebGL 2. Os quadros de ensaio usam estados controlados. A aprovação artística permanece aberta.

![Armação](armacao.webp)
![Trabalho](trabalho.webp)

## Referências escolhidas

| Pasta | Final | Armação | Ocupação |
|---|---|---|---|
| armor_smithy | armor-reference.png | armor_smithy-D-20261002-madeira-master-2x.png | blacksmith |
| armory_workshop | armory-reference.png | armory_workshop-D-20261002-madeira-master-2x.png | carpenter |
| bakery | bakery-referencia.png | bakery-madeira-20261012-master-2x.png | baker |
| barracks | barracks-reference.png | barracks-D-20261002-madeira-master-2x.png | ambiental |
| butchers | butchers-reference.png | butchers-D-20261002-madeira-master-2x.png | butcher |
| church | church-reference.png | madeira-original.png | ambiental |
| coal_mine | coal-mine-reference.png | — | miner |
| farm | farm-corn-reference.png | farm-madeira-20261010-master-2x.png | farmer |
| fishermans | fishermans-D-blue-master-2x.png | fishermans-madeira-20261010-master-2x.png | fisherman |
| gold_mine | gold_mine-D-20261002-completo-master-2x.png | gold_mine-D-20261002-madeira-master-2x.png | miner |
| inn | inn-D-completo-plus50-master-2x.png | inn-D-madeira-master-2x.png | ambiental |
| iron_mine | iron_mine-D-20261002-completo-master-2x.png | iron_mine-D-20261002-madeira-master-2x.png | miner |
| iron_smithy | iron_smithy-D-20261002-completo-master-2x.png | iron_smithy-D-20261002-madeira-master-2x.png | metallurgist |
| marketplace | marketplace-D-20261002-completo-master-2x.png | marketplace-D-20261002-madeira-master-2x.png | ambiental |
| metallurgists | metallurgists-D-20261002-completo-master-2x.png | metallurgists-D-20261002-madeira-master-2x.png | metallurgist |
| mill | mill-D-plus15-master-2x.png | madeira-original-20261012.png | baker |
| quarry | quarry-D-master-2x.png | quarry-madeira-20261007-original.png | stonemason |
| reservoir | cheio-master-2x.png | madeira-master-2x.png | ambiental |
| sawmill | sawmill-D-master-2x.png | sawmill-D-madeira-master-2x.png | carpenter |
| schoolhouse | schoolhouse_menu_icon.png | — | ambiental |
| stables | stables-D-20261002-completo-master-2x.png | stables-D-20261002-madeira-master-2x.png | animal_breeder |
| storehouse | storehouse-D-roof-straight-plus20-master-2x.png | madeira-original-20261012.png | ambiental |
| swine_farm | swine_farm-D-20261002-completo-master-2x.png | swine_farm-D-20261002-madeira-master-2x.png | animal_breeder |
| tannery | tannery-D-20261002-completo-master-2x.png | tannery-D-20261002-madeira-master-2x.png | butcher |
| town_hall | town_hall-D-20261002-completo-master-2x.png | town_hall-D-20261002-madeira-master-2x.png | ambiental |
| watchtower | watchtower-D-20261002-completo-master-2x.png | watchtower-D-20261002-madeira-master-2x.png | recruit |
| weapon_smithy | weapon_smithy-D-20261002-completo-master-2x.png | weapon_smithy-D-20261002-madeira-master-2x.png | blacksmith |
| weapons_workshop | weapons_workshop-D-20261002-completo-master-2x.png | weapons_workshop-D-20261002-madeira-master-2x.png | carpenter |
| wineyard | wineyard-D-green-cane-tall10-master-2x.png | madeira-original-20261010.png | farmer |
| woodcutters | woodcutters-D-master-2x.png | — | woodcutter |
