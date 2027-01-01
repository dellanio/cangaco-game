# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: juizo30a
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: c47c159b64ee6b361c6bdd3e47d7a46b6819e6bca727e1c85063a8b3a3881fcd

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 3 | vila-1920.png | Como no modelo, o açude enquadra por trás a dupla de telhados centrais e as roças fecham o primeiro plano, com a rua ainda inteira acima das cartas. |
| silhouette | 2 | longe-1920.png | Ao longe ainda separam-se cavalos e infantaria pelo contorno, mas as armas finas se misturam às abas dos chapéus na linha de contato. |
| materials | 3 | detalhe-1920.png | Fileiras de barro escurecidas no beiral, fibras soltas da palha e juntas irregulares do forno dão à vila variedade de desgaste comparável à referência. |
| lighting | 2 | detalhe-1920.png | O sol ao sul deixa a sombra das bandeiras ao norte e há contato sob os postes, mas as sombras de base quase circulares modelam menos o volume que na ilustração. |
| people | 2 | passo2-1920.png | Os cavaleiros viram e os soldados recuam em tempos distintos, embora as fileiras de chapéus e troncos repitam mais proporções que os moradores da referência. |
| ground | 3 | detalhe-1920.png | Como na referência, a poeira rareia na margem úmida, os sulcos deixam palha aparente e as manchas de solo rachado variam sem formar ladrilhos. |
| depth | 2 | grande-1920.png | As casas ao fundo perdem contraste e o bosque se destaca do terreno, mas os degraus do relevo parecem riscos escuros com pouco desnível. |
| colour | 2 | vila-1920.png | O açude frio separa telha e ocre como no modelo, mas as sombras têm quase o mesmo castanho do chão ao sol. |
| motion | 2 | passo5-1920.png | Entre os passos 0 e 5, a dupla montada à direita gira enquanto os atiradores alternam disparos e a frente reage, com pouca oscilação visível do vestuário. |
| readability | 2 | choque-1920.png | A faixa de contato entre vermelho e azul e o desvio à direita se leem de imediato, mas a distinção entre alvos depende da cor e das marcas sob os pés. |

Average: 2.30. Zeros: none.
Fix first: silhouette, lighting, people.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | A terra ao sul do galpão direito ganha manchas e grão fino entre as fendas e o tronco seco, sem padrão regular evidente. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | As canaletas das telhas à esquerda da tina escura ficam mais marcadas e as tábuas sob o alpendre ganham estrias sutis, sem inversão aparente. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | O trio de recipientes sob a chaminé inferior esquerda ganha pontos claros estreitos nos aros, enquanto o brilho das telhas se espalha e a palha permanece fosca. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | A sombra sob a varanda à esquerda do açude se aprofunda e as bases das chaminés ficam mais assentadas, sem faixa clara externa. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | A sombra serrilhada da paliçada à esquerda se suaviza. Os pés do guincho continuam separados e a abertura escura sob o telhado de duas águas permanece definida. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Surgem traços claros curtos em ambos os lados da cobertura central do açude. A margem e os juncos continuam visíveis. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | A troca de ACES por AgX reduz o amarelo intenso da estrada e recupera a trama dos chapéus claros sem apagar o vermelho dos estandartes. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
