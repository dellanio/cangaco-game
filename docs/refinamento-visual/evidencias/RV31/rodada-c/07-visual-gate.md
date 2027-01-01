# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: olhar31c
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: caff00cfbb396bfe2aa4e9ed8c977ba17a649e809421facb83740941eddca21b

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 3 | vila-1920.png | Como na referência, a faixa das roças conduz às duas fachadas centrais e ao açude ao fundo, com a vila inteira enquadrada entre os controles. |
| silhouette | 2 | grande-1920.png | Os cavaleiros dos flancos se distinguem a distância, mas na frente as armas se cruzam e os chapéus se fundem mais que os das figuras espaçadas da referência. |
| materials | 2 | detalhe-1920.png | A fibra da palha, o barro estriado e a pedra do forno se separam bem, embora o desgaste se repita em faixas nas telhas à beira do açude. |
| lighting | 2 | vila-1920.png | Os esteios do paiol tocam o chão e os vãos retêm detalhe, mas a sombra curta junto à base descreve menos a altura do que na referência. |
| people | 3 | passo3-1920.png | A intenção dos grupos é tão clara quanto a dos caminhantes da referência, com atiradores recuados, golpes na primeira linha e cavaleiros contornando pela direita. |
| ground | 2 | detalhe-1920.png | A terra rachada e os sulcos têm escala coerente, mas a rua abaixo do forno termina em uma faixa mais reta e uniforme que as trilhas da referência. |
| depth | 2 | vila-1920.png | As oficinas ao norte perdem contraste em relação ao armazém, embora o relevo entre os edifícios se leia menos pela projeção de sombra que na referência. |
| colour | 2 | choque-1920.png | O azul e o vermelho continuam distintos contra a estação verde, mas a luz sobre o capim tem menos variação quente e fria que na imagem da seca. |
| motion | 3 | passo5-1920.png | Do passo 0 ao 5 os golpes alternam com recuos, projéteis e centelhas de impacto em tempos distintos, dando ação secundária à escala de miniaturas da referência. |
| readability | 2 | longe-1920.png | Localizam-se os dois bandos e os flancos abertos de imediato, mas barras e símbolos disputam espaço com as unidades no encontro à esquerda. |

Average: 2.30. Zeros: none.
Fix first: silhouette, materials, lighting.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | No lado direito da vila surgem manchas de barro em várias escalas, sem grade visível e sem apagar a rua do forno. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | Os canais das telhas junto ao açude ganham luz e sombra alternadas e a madeira abaixo conserva as juntas, sem inversão aparente. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | A chapa e os aros da oficina inferior esquerda clareiam de modo concentrado, o barro recebe brilhos estreitos e a palha permanece fosca. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | O fundo da varanda à beira da água e a área sob a palha escurecem sem halo novo na rua. A diferença junto ao alicerce é menor. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | A borda recortada sob os pilares do paiol ganha penumbra e preserva os pés separados. A projeção para o norte fica discreta vista do sul. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Reflexos claros aparecem em pequenas cristas nos dois lados do açude, preservando a água turva e o contorno dos juncos. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | Na troca de ACES por AgX, a rua perde o amarelo intenso e a palha recupera tons intermediários sem perder a separação das telhas. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
