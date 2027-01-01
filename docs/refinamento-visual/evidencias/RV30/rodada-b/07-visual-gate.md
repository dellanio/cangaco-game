# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: juizo30b
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: 3bf9f12d92596df6d64eeddf8246457b8ce432da33ce76af115653abd960cb42

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 2 | vila-1920.png | A estrada clara liga açude, oficinas e lavouras, mas a vila se comprime no centro e a cruz do andaime se sobrepõe à fachada do armazém, com menos respiro que na referência. |
| silhouette | 3 | detalhe-1920.png | Mesmo sem as cores, a cumeeira dupla, o forno bojudo, os cavaletes e as palhoças elevadas se distinguem pelo contorno tão bem quanto na referência. |
| materials | 3 | detalhe-1920.png | As diferenças entre fiadas de telha, palha desfiada, tábuas cinzas e anéis irregulares do forno sustentam o mesmo detalhe artesanal da referência. |
| lighting | 2 | vila-1920.png | Há contato sob os pilares e luz nas fachadas, mas as sombras curtas ao norte quase somem atrás dos telhados, dando menos volume que as projeções da referência. |
| people | 2 | choque-1920.png | Cavaleiros e lanceiros assumem poses diferentes, mas os chapéus e troncos repetidos na linha vermelha individualizam menos as figuras que os moradores da referência. |
| ground | 2 | longe-1920.png | Barro, borda de barranco e trilhas são claros, mas a trama diagonal nos pastos se repete com mais regularidade que as manchas da terra na referência. |
| depth | 2 | grande-1920.png | A mata sobrepõe a encosta e as casas ao fundo perdem contraste, mas o terreno entre os grupos tem menos relevo aparente que o da referência. |
| colour | 2 | vila-1920.png | O azul esverdeado do açude separa bem os ocres e o barro vermelho, mas a terra pálida e as sombras neutras reduzem o calor da referência. |
| motion | 3 | passo4-1920.png | Na sequência de seis quadros, os cavaleiros convergem pela direita enquanto as lâminas giram em fases distintas e rastros e faíscas marcam impactos individuais, dando vida à cena estática de referência. |
| readability | 2 | longe-1920.png | As duas cores e o corredor da direita localizam o confronto de imediato, mas a sobreposição da primeira fileira dificulta seguir indivíduos, mais espaçados na referência. |

Average: 2.30. Zeros: none.
Fix first: composition, lighting, people.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | O chão da rua em frente ao forno ganha variações de pó em manchas curtas e longas sem modular as telhas. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | As ranhuras das telhas acima do balcão junto ao açude e os veios das tábuas da fachada ficam mais definidos sem inverter a luz entre fiadas. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | Na oficina inferior esquerda a chapa e as bordas dos recipientes clareiam muito mais que a telha vizinha, enquanto a palha mantém brilho difuso. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | Sob o balcão à beira do açude e na união das paredes com os degraus, a sombra local aprofunda os vãos sem criar uma borda clara. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | A penumbra substitui o contorno serrilhado sob o paiol à direita. Os quatro apoios ainda fazem contato e deixam vãos entre si. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | As faixas claras aparecem nas ondulações à direita do cavalete do açude. A água entre as faixas continua turva, sem brilho na areia. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | Ao passar de ACES para AgX o amarelo da estrada e os vermelhos nos telhados perdem saturação. Os chapéus deixam de parecer brancos e as fachadas preservam detalhe nas sombras. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
