# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: juizo_barras
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: 21a642f7821302885d3319e02a929538e9c83daa8150333f27458166076a1008

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 3 | vila-1920.png | O açude atrás do armazém de duas empenas, as roças abaixo e as oficinas nos flancos recompõem os três planos da referência em um núcleo mais compacto, sem perder as ruas. |
| silhouette | 2 | grande-1920.png | Os cavalos e as lanças se reconhecem pelo contorno, mas na esquerda da formação azul braços e montarias se fundem mais que os trabalhadores espaçados da referência. |
| materials | 3 | detalhe-1920.png | As telhas escurecidas junto às cristas, a palha em fiadas irregulares e a argila fissurada da fornalha sustentam a distinção e o desgaste da referência mesmo de perto. |
| lighting | 2 | detalhe-1920.png | O sol ao sul preserva o contato nos pés e projeta sombras ao norte, mas a vista frontal encurta a projeção visível atrás dos edifícios e reduz o volume lateral em relação à referência. |
| people | 3 | passo3-1920.png | À intenção dos trabalhadores nas ruas da referência somam-se ações reconhecíveis de combate, com lanceiros firmes, atiradores na retaguarda e cavaleiros contornando a linha à direita. |
| ground | 2 | vila-1920.png | As ruas claras, a terra gretada e a margem úmida têm escalas convincentes, mas as touceiras isoladas no alto à esquerda parecem mais uniformes que as manchas de capim da referência. |
| depth | 2 | longe-1920.png | O casario ao alto perde contraste em relação ao embate central, mas o degrau de terra à direita parece uma faixa escura, sem a separação entre planos que as sombras laterais dão à referência. |
| colour | 2 | vila-1920.png | Os ocres, o azul esverdeado da água e o vermelho queimado das telhas retomam a paleta da referência, com menos contraste entre áreas ensolaradas e fachadas à sombra. |
| motion | 2 | passo5-1920.png | De passo0 a passo5, os cavaleiros do flanco direito convergem enquanto os golpes e disparos se alternam no centro, sem movimento secundário de tecido claramente discernível nessa escala. |
| readability | 2 | longe-1920.png | A cor e os caminhos livres situam a frente de combate de imediato, mas símbolos de classe e barras se cruzam com as armas no centro, exigindo mais atenção que as figuras isoladas da referência. |

Average: 2.30. Zeros: none.
Fix first: silhouette, lighting, ground.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | O terreno à direita do paiol ganha manchas de terra mais escura entre as gretas e o fim da rua, sem repetir um ladrilho no trecho visível. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | Na oficina inferior esquerda, os sulcos das telhas ganham alternância de luz e sombra e a madeira sob a janela ganha relevo sem emenda visível. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | A chapa sobre a oficina inferior esquerda e as bordas dos três recipientes na frente ficam mais brilhantes, enquanto o barro reflete em filetes e a palha continua fosca. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | O vão sob o telhado à beira do açude e os encontros das águas do armazém escurecem localmente, mantendo visíveis a bancada e os pilares sem halo claro. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | No paiol à direita, o serrilhado sob a cobertura cede lugar a uma penumbra mais larga, com contato nos pés dos postes e chão ainda visível entre eles. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Aparecem brilhos descontínuos nas ondas à esquerda da bandeira e à direita do telhado, preservando a água turva e os reflexos dos juncos. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | Na passagem de ACES para AgX, as telhas perdem o vermelho excessivo e a palha deixa de parecer amarela incandescente, com contornos preservados no chapéu do trabalhador junto ao açude. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
