# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: parecer_d
Views: vila-1920.png, grande-1920.png, longe-1920.png, detalhe-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: 698a9fef3d152a2e6be848749dcf343e67c6add9fdedcde2931018df7a862040

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 2 | vila-1920.png | O açude e a rua em cruz orientam o olhar, mas o povoado se concentra no miolo e deixa faixas de chão mais extensas nos dois lados do que na referência. |
| silhouette | 2 | vila-1920.png | O telhado duplo ao centro, a roda embaixo e o forno à direita têm perfis próprios, mas as oficinas pequenas junto à água dependem de apetrechos e cor para se distinguir. |
| materials | 3 | detalhe-1920.png | À esquerda do armazém aparecem veios e emendas nas tábuas, no centro há sulcos e desgaste desigual nas telhas e à direita o forno tem camadas de barro, com mais aspereza que na ilustração. |
| lighting | 2 | vila-1920.png | As varandas ficam à sombra e os pilares tocam o chão, mas as manchas curtas e densas sob as casas e os trabalhadores substituem as projeções oblíquas e longas da referência. |
| people | 3 | passo5-1920.png | Os cavaleiros vermelhos flanqueiam pela direita, os lanceiros seguram a frente e os atiradores agem atrás deles, com intenções tão reconhecíveis quanto as tarefas dos moradores da referência. |
| ground | 2 | detalhe-1920.png | Os grãos finos da estrada, os sulcos abaixo e a margem úmida acima respeitam a escala, mas a rua termina em linha mais reta junto às rachaduras da direita que na ilustração. |
| depth | 2 | longe-1920.png | O açude e as casas no alto perdem contraste em relação às tropas, mas a borda pálida à direita e os degraus de terra dão menos volume ao relevo que as sobreposições da referência. |
| colour | 2 | choque-1920.png | O vermelho e o azul dos bandos se destacam no verde oliva da chuva e o couro da interface conserva o tom da referência, mas há menos contraste entre luz dourada e sombra fria. |
| motion | 3 | passo2-1920.png | Entre passo0 e passo5, os cavalos da direita giram em tempos distintos e rastros de tiro, clarões e faíscas de impacto se sucedem acima e no centro da linha de combate, ações sem equivalente temporal na imagem estática. |
| readability | 2 | grande-1920.png | A frente de batalha, o flanco direito e a rota para as casas acima estão livres, mas as unidades se fundem na retaguarda azul e o aviso superior direito é menos específico que o objetivo da referência. |

Average: 2.30. Zeros: none.
Fix first: composition, silhouette, lighting.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | À direita do paiol, a variante final escurece a terra em manchas irregulares e destaca as fissuras no fim da estrada, sem repetição evidente no trecho. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | Na oficina inferior esquerda, as canaletas de telha ganham faixas de luz mais estreitas e as juntas de madeira ficam nítidas sem inversão aparente. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | A chapa da oficina inferior esquerda passa de cinza a quase branca e os recipientes ganham reflexos pontuais, enquanto a telha mostra faixas largas e a palha permanece fosca. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | À frente do açude, o fundo azulado da varanda escurece entre as colunas, e a base da casa à direita ganha contato sem contorno luminoso. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | No paiol abaixo da rua central, os recortes duros viram penumbra contínua sob o beiral, mantendo os vãos e o contato de cada esteio. A sombra ainda se projeta pouco. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Na faixa de água acima da oficina central, surgem filetes claros sobre as ondulações à esquerda e à direita do telhado, sem clarear os juncos. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | Com AgX, a palha à direita troca o amarelo intenso do ACES por ocre e as telhas recuperam meios-tons. Os chapéus claros preservam contraste e a chapa à esquerda ainda se aproxima do branco. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
