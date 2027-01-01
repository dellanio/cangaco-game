# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: olhar31a
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: 25033024a0e1fe0e06780f51c39d410ba108730db1f902f4be8c38f87abed76a

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 3 | vila-1920.png | O açude acima das oficinas, os telhados duplos no centro e os roçados embaixo organizam o olhar como na referência, mesmo com mais casas no eixo vertical. |
| silhouette | 2 | grande-1920.png | A montaria se distingue da infantaria pelo contorno, mas os braços com armas curtas se confundem nas fileiras mais densas. |
| materials | 3 | detalhe-1920.png | As telhas manchadas junto à água, as pontas soltas de palha e as fissuras no forno de barro sustentam o detalhe da referência mesmo na aproximação. |
| lighting | 2 | detalhe-1920.png | A sombra curta ao norte das bandeiras e dos pedestres acompanha a luz do sul, mas sob os beirais a faixa escura quase não indica a hora. |
| people | 2 | choque-1920.png | Chapéus, gestos e montarias variam entre os grupos, embora os combatentes com lâmina do centro à direita repitam o mesmo porte e inclinação. |
| ground | 2 | longe-1920.png | O caminho de terra corta a relva e muda de cor perto das pedras, mas os tufos de tamanho semelhante pontilham a área vazia mais regularmente que na referência. |
| depth | 2 | vila-1920.png | As oficinas do fundo perdem contraste e a vegetação passa à frente da água, mas postes e paredes pouco se separam do chão à sombra. |
| colour | 2 | vila-1920.png | O barro vermelho e o azul esverdeado do açude reproduzem a paleta, mas a palha e a estrada têm tons mais próximos entre si que no modelo. |
| motion | 3 | passo3-1920.png | Entre passo0 e passo5, cavaleiros à esquerda giram em momentos distintos, as lâminas avançam e recuam, e rastros, sombras dos projéteis e faíscas acompanham os golpes. |
| readability | 2 | longe-1920.png | A posição dos bandos e o acesso pelo flanco direito são imediatos, mas a sobreposição de barras e hastes exige procurar o portador de cada arma. |

Average: 2.30. Zeros: none.
Fix first: silhouette, lighting, people.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | Ao sul do milho e no fim da rua à direita, a terra ganha manchas irregulares de ocre sem apagar as fendas. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | As ondulações das telhas junto ao açude ficam mais nítidas e a fachada de madeira sob a cumeeira dupla ganha relevo discreto. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | A chapa e os três recipientes da oficina inferior esquerda passam de cinzentos a prateados, com brilho mais concentrado que na telha e na palha. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | A abertura sob o telhado vermelho à frente do açude e as portas do prédio duplo escurecem por dentro, preservando os pilares. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | A borda serrilhada cede a uma penumbra curta sob o paiol à direita do forno. Os vãos entre os apoios continuam abertos. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Aparecem traços claros descontínuos sobre as ondas dos dois lados do telhado central, limitados à água. A margem permanece fosca. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | Na passagem indicada de ACES para AgX, a rua perde o amarelo intenso e os chapéus recuperam tons de palha. Ainda se leem as telhas e bandeiras vermelhas. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
