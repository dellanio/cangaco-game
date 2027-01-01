# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: rv29_leitura
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: e7cbd3756f26b0bb81c22f6bf01ac1a1fdd13fa5ac2e190fc32894bd2e6c7230

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 2 | vila-1920.png | As ruas enquadram o açude e as oficinas, mas o núcleo forma uma coluna mais estreita que na referência e a barra de recursos encosta no telhado superior. |
| silhouette | 3 | detalhe-1920.png | A cúpula do forno, os dois picos do armazém, os cavaletes e as cabanas de palha se distinguem pelo contorno, como na referência. |
| materials | 2 | vila-1920.png | Palha, barro e pedra têm relevos próprios, mas a chapa branca da oficina inferior esquerda perde quase toda a textura. |
| lighting | 2 | detalhe-1920.png | Pilares e barris assentam no chão, mas a pouca separação entre planos de telha e fachadas reduz o volume em comparação com a referência. |
| people | 2 | choque-1920.png | A cavalo e a pé, os combatentes variam armas e postura, mas os chapéus e ombros muito parecidos tornam a fileira mais uniforme que a rua da referência. |
| ground | 3 | detalhe-1920.png | A terra pisada clareia nos caminhos, o barro escurece na margem dos juncos e os sulcos acompanham a lavoura, com transições tão convincentes quanto na referência. |
| depth | 2 | longe-1920.png | O casario superior perde contraste e a tropa avança visualmente, mas a mata à esquerda parece uma ilha de contorno regular e relevo baixo. |
| colour | 2 | vila-1920.png | A água azul-esverdeada contrapõe a telha vermelha como na referência, mas o ocre claro se estende também pelas sombras e aproxima a palha do pó. |
| motion | 2 | passo2-1920.png | De passo0 a passo5, lanças giram em tempos distintos, projéteis atravessam a linha e surgem impactos, com pouca mudança secundária visível nas montarias. |
| readability | 2 | grande-1920.png | Os bandos e o corredor entre eles aparecem de imediato, mas na massa azul inferior é preciso procurar cada combatente entre marcas de chão e armas. |

Average: 2.20. Zeros: none.
Fix first: composition, materials, lighting.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | À direita do paiol, manchas de barro quebram a faixa clara sem repetir os tufos ou deslocar rachaduras. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | Ganham relevo os canais da telha à esquerda da chaminé clara e as ripas do abrigo junto à cerca. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | Reflexos se concentram nos recipientes e na chapa da oficina sudoeste, enquanto a palha permanece fosca. O brilho da chapa chega perto do branco puro. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | Sob a cobertura junto ao açude, a sombra interna se aprofunda entre os pilares sem contorno claro externo. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | A borda serrilhada junto ao tanque circular se suaviza e os apoios do galpão continuam separados por vãos claros. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Estrias claras surgem em trechos das ondas ao lado da bandeira na margem sul, sem branquear a superfície inteira. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | AgX reduz o amarelo intenso de ACES no chão e nos chapéus e recupera nuances de palha. A chapa permanece quase branca nos dois casos. |

Realism: 7 passed, 5 excluded

Verdict: FAIL
Status: draft
