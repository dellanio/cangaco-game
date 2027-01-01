# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: curadoria
Views: vila-1920.png, grande-1920.png, longe-1920.png, detalhe-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: 39dcc1e2eaabf9cdecb0019b7bad569881e2933b47b971f39054648f5dd04a25

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 2 | vila-1920.png | A rua clara liga o forno à oficina e conduz ao açude, mas a vila ocupa um núcleo mais compacto e simétrico que a longa rua da referência, com menos espaço entre as fachadas. |
| silhouette | 2 | detalhe-1920.png | No centro, o armazém de duas empenas e o forno redondo à direita se distinguem pelo contorno, enquanto os casebres junto aos dois guinchos repetem quase o mesmo perfil. |
| materials | 2 | detalhe-1920.png | Na faixa central distinguem-se fiadas de palha, telha de barro e alvenaria, mas as faixas escuras regulares no telhado duplo e a madeira clara dos guinchos parecem menos gastas que na referência. |
| lighting | 2 | vila-1920.png | As sombras curtas tocam os pés e os pilares, mas sob o sol ao sul a projeção das casas fica quase toda atrás das fachadas, sem as grandes áreas de sombra lateral da referência. |
| people | 3 | passo3-1920.png | Os chapéus e trajes mantêm a escala de miniatura dos moradores da referência e cada função ganha um gesto próprio, com atiradores na retaguarda, lanças baixas no centro e cavaleiros contornando pela direita. |
| ground | 2 | detalhe-1920.png | Na metade inferior os sulcos se distinguem da estrada batida e da terra rachada, mas os cortes da palha têm comprimento uniforme e a margem do açude é mais lisa que a da referência. |
| depth | 2 | longe-1920.png | No alto à esquerda a casa e a vegetação perdem contraste atrás do combate, mas o campo entre a mata e o açude à direita tem menos volumes sobrepostos que a caatinga da referência. |
| colour | 2 | vila-1920.png | Os ocres da terra, o palha e o vermelho dos telhados recuperam a paleta seca, com o açude mais azul e as sombras menos quentes que na referência. |
| motion | 2 | passo5-1920.png | Do passo 0 ao 5, o cavaleiro isolado à direita se aproxima, as armas giram e os tiros partem em momentos diferentes, mas há pouco movimento secundário visível na roupa ou no capim, e a referência é estática. |
| readability | 2 | grande-1920.png | Mesmo em massa, os dois bandos e a frente de perigo são imediatos no centro, mas o aviso no alto à direita informa menos sobre o objetivo que a missão da referência e o minimapa mostra menos caminhos. |

Average: 2.10. Zeros: none.
Fix first: composition, silhouette, materials.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | À direita do paiol as manchas de barro ficam mais escuras em torno das rachaduras e se misturam ao grão fino da via, sem uma grade aparente. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | No alto à esquerda, os canais das telhas da oficina de duas chaminés ganham contraste e as tábuas junto à porta ganham relevo sutil, sem inversão evidente. |
| roughnessMap | fail | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | O brilho se fragmenta nas telhas e muda pouco na palha. Nas lâminas penduradas junto à oficina e nas pontas de lança à esquerda, o brilho do metal continua indistinguível entre variantes na escala de jogo. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | No pátio em U ao alto à direita, as junções das paredes com o piso e os cantos sob os telhados escurecem sem uma franja clara no entorno. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | À direita do forno desaparece o retângulo escuro que cobria todo o chão do paiol. Os vãos clareiam e a sombra de borda suave junto ao trabalhador permanece ligada aos pés. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | O centro e a extremidade direita do açude ganham reflexos claros descontínuos nas cristas das ondas. A diferença fica restrita à água e os juncos continuam legíveis. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | Ao passar de ACES para AgX, o brilho amarelo da estrada e da palha diminui, os chapéus claros mantêm detalhe e os rostos ficam menos alaranjados, embora pequenos. |

Failed realism: roughnessMap

Verdict: FAIL
Status: draft
