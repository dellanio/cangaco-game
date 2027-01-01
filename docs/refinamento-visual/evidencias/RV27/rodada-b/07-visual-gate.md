# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: critica_b
Views: vila-1920.png, grande-1920.png, longe-1920.png, detalhe-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: bbaba0dec5e9335ebc2a1ef9281963169e1c55b5dea9b13497426f682f1a9a1e

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 2 | vila-1920.png | O açude organiza o miolo e as ruas ligam os grupos, mas a vila ocupa uma faixa central mais estreita e a margem superior esquerda perdeu o painel de objetivo que equilibrava a referência. |
| silhouette | 2 | detalhe-1920.png | O telhado duplo no centro e o forno arredondado à direita têm contornos distintos, mas as oficinas retangulares junto ao açude dependem dos detalhes de fachada para se diferenciar. |
| materials | 2 | detalhe-1920.png | Palha fibrosa à direita, barro canelado no centro e tábuas da oficina se distinguem, embora o padrão escuro das telhas se repita até a cumeeira e as bases pareçam limpas demais. |
| lighting | 1 | vila-1920.png | Sob os galpões de palha à direita há uma faixa escura, mas os pilares e os imóveis quase não projetam sombra no terreiro, em contraste com as diagonais longas e nítidas da referência. |
| people | 2 | passo2-1920.png | Chapéus, armas, cavalos e poses de ataque variam entre indivíduos, embora os troncos dos combatentes no centro repitam proporções e a cadência visual das fileiras seja muito regular. |
| ground | 2 | detalhe-1920.png | As marcas de plantio abaixo da rua e as rachaduras do barro à direita têm escala convincente, mas a estrada clara termina abruptamente junto ao forno e a margem do açude forma degraus. |
| depth | 1 | vila-1920.png | A sobreposição dos telhados contra a água sugere distância, mas a oficina do alto e o moinho de baixo têm contraste muito próximo e faltam sombras projetadas para separar os planos. |
| colour | 2 | vila-1920.png | O ocre das ruas, o vermelho das telhas e o azul esverdeado do açude se aproximam da referência, mas a sombra quase da cor do chão reduz a separação entre luz quente e áreas frescas. |
| motion | 2 | passo2-1920.png | Nos passos 0 a 5 os cavaleiros da direita convergem em tempos diferentes e há golpes, projéteis e faíscas no centro, mas as montarias mudam de direção com pouca preparação visível. |
| readability | 2 | longe-1920.png | O confronto entre vermelho e azul e a trilha que chega por baixo são imediatos, mas as classes se confundem na linha de contato e o minimapa à esquerda mal mostra os percursos. |

Average: 1.80. Zeros: none.
Fix first: lighting, depth, composition.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | À direita do paiol e na base dos pilares surgem manchas de terra mais escuras e grãos finos, sem repetição evidente sobre o leito rachado. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | Ganham definição os canais das telhas junto ao forno e, em menor grau, os veios da madeira nas fachadas abaixo do açude, sem inversão evidente de relevo. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | Na oficina inferior esquerda a chapa cinza passa a refletir quase branco e as cubas ganham pontos claros, enquanto a palha segue fosca e o barro tem brilhos estreitos. A chapa perde detalhe. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | O fundo azulado sob o beiral junto ao açude escurece e o encontro dos pilares com o piso ganha contraste, sem halo claro aparente. O recesso fica quase preto. |
| softShadows | fail | softShadows_before-1920.png -> softShadows_after-1920.png | A sombra retangular anterior desaparece sob o paiol do centro inferior. Os vãos ficam livres, mas resta uma faixa preta sob o piso, quase sem penumbra projetada pelos pilares na terra. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | No lado direito do açude aparecem cristas claras descontínuas seguindo a superfície, com intervalos de água azul e borda dos juncos preservada neste ângulo. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | Na troca de ACES por AgX, a palha do alto perde o amarelo intenso, as paredes recuperam tons de cal e os rostos ficam menos alaranjados sem apagar o vermelho das bandeiras. |

Failed realism: softShadows

Verdict: FAIL
Status: draft
