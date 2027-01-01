# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: juizo30c
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: d75251486e84393955b0ab13a0e1b0d08b10271304714d2477386b67f05b4047

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 3 | vila-1920.png | A rua clara liga forno, oficina de telhado duplo e açude como na referência, e o recuo da câmera acomoda a fileira extra de casas sem perder o centro. |
| silhouette | 3 | detalhe-1920.png | Mesmo sem a cor, a dupla cumeeira, o forno afunilado, os cavaletes e os postes vazados do galpão têm perfis tão distintos quanto os do modelo. |
| materials | 2 | detalhe-1920.png | Telha curva, palha em feixes e pedra lascada têm respostas distintas, mas o desgaste nas telhas junto ao açude forma linhas mais regulares que na referência. |
| lighting | 2 | detalhe-1920.png | O sol ao sul recorta a sombra do cavalete para o norte sobre a água, mas a sombra junto aos pés dos postes tem um contorno mais escuro e difuso que na referência. |
| people | 2 | passo2-1920.png | A cavalaria e os lanceiros reagem em poses distintas e mantêm os pés junto ao terreno, mas a fileira de chapéus iguais individualiza menos os combatentes que os moradores do modelo. |
| ground | 2 | vila-1920.png | Rachaduras, pó claro e sulcos dão escala ao chão, mas o limite reto da lavoura e o milho em grade à direita repetem mais o desenho que no modelo. |
| depth | 2 | grande-1920.png | As tropas em primeiro plano destacam-se das duas casas mais pálidas ao fundo, mas a pouca projeção das sombras comprime os desníveis em relação à referência. |
| colour | 3 | vila-1920.png | A luz quente nas telhas e na palha, o azul frio da sombra na água e o marfim dos cartões reproduzem a separação de cores do modelo sem tingir os brancos. |
| motion | 2 | passo3-1920.png | Do passo 0 ao 5 os golpes se alternam, os disparos cruzam a frente e os atingidos recuam, com pouca reação secundária nas montarias da retaguarda. |
| readability | 2 | longe-1920.png | Os dois bandos e as rotas laterais aparecem de imediato, mas na linha de contato os distintivos competem com os chapéus e reduzem a separação entre pessoas vista no modelo. |

Average: 2.30. Zeros: none.
Fix first: materials, lighting, people.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | O terreno junto à árvore seca à direita do forno ganha manchas de pó em duas escalas, com variação irregular ao longo da estrada. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | Os canais das telhas da serraria ganham luz e sombra alternadas, e as fibras da madeira se destacam nos cavaletes sem inversão aparente. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | O brilho largo nas telhas junto ao açude diminui, a palha fica fosca e as três peças metálicas no canto inferior esquerdo ganham pontos de luz estreitos. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | Os recessos atrás da bancada da serraria e sob os beirais escurecem localmente, sem espalhar uma borda pela estrada. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | A sombra antes serrilhada junto ao cavalete e ao paiol ganha penumbra e mantém separados os vãos entre os postes, embora pese na base. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Faixas claras surgem nas cristas das ondas entre a bandeira e os juncos do açude, sem clarear o barranco. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | Em relação ao ACES, o AgX reduz o amarelo nas ruas e nos chapéus, preserva a trama da palha e suaviza o vermelho das telhas sem apagar as bandeiras. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
