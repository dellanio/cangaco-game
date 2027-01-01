# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: rv29_final
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: 035f1f47e6593b024b1e8c236a3b22000d2bb691bddbe3e615eda8835febb0e6

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 2 | vila-1920.png | O açude e a rua enquadram o miolo da vila, mas o conjunto ficou mais compacto e a fileira de cima quase toca a barra de recursos. |
| silhouette | 3 | detalhe-1920.png | Como na referência, o telhado duplo, o frontão da varanda, o forno bojudo e o cavalete junto à palha identificam as funções mesmo sem ler cores. |
| materials | 2 | detalhe-1920.png | A palha fibrosa contrasta com as fiadas de barro e a pedra da varanda. As faixas escuras dos telhados e os anéis do forno parecem mais desenhados que na referência. |
| lighting | 2 | detalhe-1920.png | Os apoios têm contato e vê-se a madeira à sombra. Com sol ao sul, as sombras ao norte ficam em parte ocultas pelas próprias coberturas, reduzindo a sensação de altura. |
| people | 2 | passo3-1920.png | O cavaleiro claro atrás da primeira linha e os infantes de lança assumem poses distintas, mas os combatentes do flanco direito repetem o porte e o chapéu mais que os moradores da referência. |
| ground | 2 | detalhe-1920.png | O cascalho da rua, as rachaduras e os sulcos distinguem usos do chão. A margem junto ao cavalete tem quinas mais marcadas que a borda de lama da referência. |
| depth | 2 | longe-1920.png | As casas no alto perdem contraste em relação às tropas e a mata se sobrepõe ao caminho. Os barrancos ainda parecem faixas estreitas e oferecem pouca pista de desnível. |
| colour | 2 | vila-1920.png | A cerâmica avermelhada e a palha dourada enquadram a água azul-esverdeada como no alvo. Há menos diferença de temperatura entre áreas iluminadas e abrigadas. |
| motion | 2 | passo2-1920.png | De passo0 a passo5, as lanças giram à esquerda e a infantaria à direita recua em tempos diferentes sob os impactos. As montarias centrais ficam rígidas e há pouca reação secundária do traje. |
| readability | 2 | grande-1920.png | Os bandos e a abertura entre fileiras saltam aos olhos sem obstrução da interface. No contato em choque-1920.png, lanças e chapéus se confundem no lado esquerdo. |

Average: 2.10. Zeros: none.
Fix first: composition, materials, lighting.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | A rua junto ao cavalete e o barro à esquerda ganham manchas de poeira de tamanhos diferentes, sem grade evidente. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | Os canais das telhas acima do balcão junto ao açude ficam mais definidos, com relevo também nas tábuas sob a cumeeira dupla. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | A chapa à esquerda da roça clareia e os aros dos recipientes concentram brilhos estreitos, enquanto a palha vizinha segue fosca. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | O fundo sob o balcão do açude escurece bastante, os pilares permanecem visíveis e os degraus ganham contato sem halo claro. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | O vão sob a varanda e os pés do cavalete ganham sombra com penumbra. Na cerca de estacas a sombra se difunde cedo, mas o contato permanece. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Surgem reflexos claros descontínuos nas ondulações dos dois lados da bandeira, sem apagar a margem ou a silhueta dos juncos. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | Na passagem de ACES para AgX, o amarelo da estrada recua e a palha recupera meios-tons. O chapéu claro e o rosto junto ao cavalete preservam contornos. |

Realism: 7 passed, 5 excluded

Verdict: FAIL
Status: draft
