# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: critica_c
Views: vila-1920.png, grande-1920.png, longe-1920.png, detalhe-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: 84195de23055b671a57e4ceb530326aea75960d2b2f49bd81bf695eba2e13e5c

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 3 | vila-1920.png | O açude por trás do miolo de barro e palha, a cruz de ruas e o catálogo na base sustentam a mesma hierarquia da referência, com o povoado mais compacto e os recursos no alto à esquerda. |
| silhouette | 2 | detalhe-1920.png | O forno arredondado à direita e o armazém de duas empenas no centro são inequívocos, mas as duas pequenas oficinas à esquerda do armazém têm contornos quase idênticos e as bandeiras perdem a haste no barro. |
| materials | 2 | detalhe-1920.png | Vê-se a fibra da palha à direita, a junta da pedra e a curvatura das telhas centrais, mas a cumeeira e as bordas das tábuas mantêm acabamento mais regular que o da referência. |
| lighting | 2 | vila-1920.png | Há contato sob os pés e os beirais e luz dentro do pátio superior direito, mas a sombra dos edifícios fica atrás deles e quase desaparece, enquanto na referência se estende pela rua à direita. |
| people | 2 | choque-1920.png | Cavaleiros e pedestres se voltam para o adversário em poses distintas, mas as fileiras azuis no centro repetem chapéu e largura de ombros com mais regularidade que os passantes da referência. |
| ground | 2 | vila-1920.png | O grão da estrada, os sulcos no terço inferior e o barro escuro junto à água distinguem usos e umidade, embora a rua termine em cortes mais retos e claros à direita do forno. |
| depth | 2 | grande-1920.png | As casas junto ao açude superior perdem contraste e a frente de batalha se destaca, mas as bordas escuras dos barrancos à direita parecem linhas sobre o campo e têm menos volume que o relevo da referência. |
| colour | 2 | vila-1920.png | A palha dourada e a telha ferrugem cercam o azul esverdeado do açude como na referência, mas há mais amarelo na terra e menos separação entre o lado iluminado e a sombra. |
| motion | 2 | passo2-1920.png | Nos passos 0 a 5 os dois cavaleiros vermelhos à direita se separam e convergem enquanto as lâminas giram e os disparos cruzam o centro em tempos distintos, sem movimento secundário claro nas roupas. |
| readability | 2 | longe-1920.png | Mesmo na vista distante a linha de choque aparece de imediato pelas duas cores e pelos marcadores de formas diferentes, mas a função dos combatentes no centro se perde na sobreposição e depende dos ícones. |

Average: 2.10. Zeros: none.
Fix first: silhouette, materials, lighting.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | À direita da rua do forno, surgem manchas avermelhadas de tamanhos diferentes entre as rachaduras e os postes, sem repetição regular perceptível no par fixo. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | No terço inferior esquerdo, as telhas ao lado da chapa clara ganham canais mais definidos e as tábuas da fachada mostram veios, sem inversão aparente. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | Na oficina inferior esquerda os três recipientes ganham reflexos pontuais sobre o cinza e a chapa fica quase branca, em contraste com a palha fosca e os brilhos largos da telha. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | No centro, o fundo da varanda junto ao açude e os vãos sob a fachada clara escurecem junto aos apoios, sem halo claro na rua. |
| softShadows | fail | softShadows_before-1920.png -> softShadows_after-1920.png | A transição suaviza junto aos passantes na rua do moinho, mas os 3.222 pixels modificados concentram-se nas pessoas e seus arredores. O beiral e os vãos do paiol à direita permanecem idênticos, sem comprovar a penumbra prevista. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Na faixa de água entre o guincho e o telhado baixo, as cristas claras passam a recortar o verde. A margem de terra conserva a cor. O ângulo único limita a avaliação da resposta em órbita. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | Ao passar de ACES a AgX, a estrada perde o amarelo intenso e os chapéus e braços recuperam tons de palha e pele, com menor contraste nas telhas do centro. |

Failed realism: softShadows

Verdict: FAIL
Status: draft
