# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: olhar32b
Views: vila-1920.png, grande-1920.png, longe-1920.png, detalhe-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: 626656e03de4c56a225fd59429fdcecf521e9a3b31dd3abdf7805348f06d96ce

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 3 | vila-1920.png | Como na referência, a rua transversal une oficinas e roça em torno dos telhados duplos, com o açude acima e o catálogo inteiramente abaixo da vila. |
| silhouette | 2 | grande-1920.png | Cavaleiros e infantaria se distinguem pelo contorno, mas os chapéus e as armas da primeira fileira se sobrepõem mais que entre os moradores da referência. |
| materials | 3 | detalhe-1920.png | As fibras soltas nas beiradas da palha, as telhas de queima desigual e as juntas do forno à direita sustentam o detalhe da referência mesmo de perto. |
| lighting | 2 | detalhe-1920.png | A sombra das bandeiras cai ao norte e há luz sob os beirais, mas a sombra das bases e dos postes concentra mais preto que na referência. |
| people | 2 | choque-1920.png | Há variação de porte, postura e montaria, mas a repetição dos corpos e dos intervalos entre os azuis dá à fileira mais rigidez que ao grupo junto ao açude da referência. |
| ground | 2 | longe-1920.png | Trilhas, lajes e fendas têm escalas distintas, mas o capim entre a tropa e o açude da direita forma uma trama mais uniforme que a caatinga da referência. |
| depth | 2 | vila-1920.png | As oficinas do alto perdem contraste e os juncos separam a água da rua, mas a projeção curta ao norte das sombras dá menos volume aos prédios que na referência. |
| colour | 2 | vila-1920.png | O barro quente, a palha clara e o azul esverdeado da água recuperam a paleta de seca, mas falta a gradação luminosa entre a terra ao sol e as fachadas da referência. |
| motion | 3 | passo5-1920.png | Do passo 0 ao 5 os cavaleiros da direita viram em tempos diferentes, as caudas mudam de posição e projéteis e faíscas acompanham os golpes, acrescentando movimento secundário à cena estática de referência. |
| readability | 2 | longe-1920.png | O encontro dos bandos e a trilha de acesso se leem de imediato, mas à distância os sinais sobrepostos no centro exigem atenção extra em comparação com os avisos isolados da referência. |

Average: 2.30. Zeros: none.
Fix first: silhouette, lighting, people.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | A terra entre o paiol e o fim da estrada à direita ganha manchas irregulares de pó e barro em escala maior que as rachaduras, sem alterar a posição destas. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | Os canais entre telhas à esquerda do depósito de lanças ficam mais marcados e as tábuas ganham relevo sem inversão aparente nas quinas. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | O tampo e as três peças metálicas da oficina inferior esquerda ganham brilho localizado, enquanto o barro mantém reflexos largos e a palha vizinha continua fosca. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | Ganham sombra o encontro entre as águas do telhado e o vão da varanda a oeste do açude, sem criar borda clara. As manchas sob os postes já existiam antes. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | O contorno recortado sob a cerca de lanças e o paiol se suaviza e preserva os vãos. A penumbra ainda é larga nos apoios finos. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Aparecem cristas claras descontínuas entre o guincho e a bandeira do açude, sem clarear a margem nem apagar o reflexo dos juncos. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | AgX reduz o amarelo intenso de ACES na estrada e nos chapéus, preservando a divisão entre os tons de barro e as faces iluminadas. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
