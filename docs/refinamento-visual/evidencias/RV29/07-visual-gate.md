# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: rv29_parecer
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: 23e7680b2d0864e7616b7622c4673f824f667de9cdf43eabd83daaad39816aed

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 2 | vila-1920.png | As ruas enquadram as oficinas e o açude, mas o núcleo ocupa menos largura que na referência e o chão desocupado nas laterais dispersa o olhar. |
| silhouette | 3 | detalhe-1920.png | Como na referência, o telhado duplo, a torre do forno, os cavaletes e as coberturas baixas de palha se reconhecem pelo contorno, mesmo sem as bandeiras. |
| materials | 2 | detalhe-1920.png | Fibras de palha, pedra e barro se distinguem, mas as mesmas faixas claras atravessam várias telhas e a madeira dos cavaletes parece nova em comparação com a referência. |
| lighting | 2 | detalhe-1920.png | Há sombra sob os beirais e projeção para o norte de acordo com o sol ao sul, mas a sombra da bandeira sobre a água é mais escura que a dos prédios e os volumes têm menos modelagem lateral que na referência. |
| people | 3 | passo2-1920.png | A intenção de cada grupo é visível mesmo na escala do RTS, com cavaleiros de reserva, lanceiros em estocada e combatentes recuando sob impacto, ampliando o repertório dos trabalhadores da referência. |
| ground | 3 | vila-1920.png | As estradas claras se desfazem em poeira nas bordas, o barro racha a leste e os sulcos escurecem a roça ao sul, com variação de escala comparável à referência. |
| depth | 2 | longe-1920.png | Os imóveis e a água ao norte perdem contraste em relação às tropas, mas os desníveis ao lado do bosque aparecem como faixas escuras, com pouco volume em comparação com a referência. |
| colour | 2 | vila-1920.png | O azul esverdeado do açude contrasta com o barro e a palha como na referência, embora as fachadas claras e o chão compartilhem mais o mesmo ocre. |
| motion | 2 | passo3-1920.png | Do passo 0 ao 5, as armas mudam de inclinação em fases distintas e os projéteis cruzam a frente, mas o movimento de roupa e arreios mal se percebe na escala dos personagens da referência. |
| readability | 2 | choque-1920.png | O contato entre vermelho e azul salta aos olhos, mas os marcadores e barras se misturam às lanças no centro, com menos espaço entre figuras que na vila de referência. |

Average: 2.30. Zeros: none.
Fix first: composition, materials, lighting.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | O terreno à direita do paiol ganha manchas maiores de pó e barro entre as fissuras e o mato, sem repetição regular evidente. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | O telhado junto ao forno branco a oeste ganha sulcos mais marcados e a madeira da oficina vizinha ganha relevo fino sem inversão aparente. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | A chapa e os aros dos três recipientes no sudoeste devolvem mais luz, enquanto a palha ao lado mantém brilho difuso. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | A faixa azul sob o beiral junto à água escurece na reentrância, sem escurecer a rua em volta ou apagar os pilares. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | Os quatro apoios do paiol a leste ganham contato e penumbra no barro. Os vãos ainda se distinguem e a sombra do cavalete ao norte fica mais suave. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Estrias claras recortam as ondas entre o cavalete e a bandeira e reaparecem à direita do telhado sem embranquecer toda a água. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | De ACES para AgX, a palha e os chapéus perdem o amarelo intenso, os caminhos recuperam meios-tons e as telhas preservam o vermelho do barro. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
