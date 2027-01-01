# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: olhar32c
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: 605c1a401f6505e22ae28a1bf15c877da8d128e10027e6196cb78bba1719cda8

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 3 | vila-1920.png | Como na referência, o açude atrás da fileira de oficinas, as ruas claras e a roça na frente organizam a vila em três planos dentro da moldura de couro. |
| silhouette | 2 | grande-1920.png | O cavalo e a lança projetam perfis distintos, mas os infantes no flanco esquerdo se fundem em massa onde a referência deixa chão entre os corpos. |
| materials | 3 | detalhe-1920.png | As bordas desfiadas da palha, a argila escurecida entre telhas e os aros do forno junto à roça sustentam a mesma variedade de superfícies da referência. |
| lighting | 2 | passo0-1920.png | Os cavaleiros projetam sombra para o norte e a roupa na sombra conserva cor, mas o volume recebe menos luz lateral que na referência e a hora é ambígua. |
| people | 2 | choque-1920.png | Cavaleiros contornam a frente e lanceiros se inclinam em direção ao adversário, mas a repetição de corpos nas fileiras azuis contrasta com as figuras isoladas da referência. |
| ground | 3 | detalhe-1920.png | À direita do forno, a terra racha fora da rua batida e os sulcos escurecem entre talos, com a mesma mudança de textura que diferencia estrada, margem e cultivo na referência. |
| depth | 2 | vila-1920.png | A margem oculta parte da água e o terreno periférico perde contraste, mas o contorno escuro nos pés das oficinas achata a distância entre fileiras em relação à referência. |
| colour | 2 | vila-1920.png | A telha avermelhada e a palha dourada se destacam contra a água fria como na referência, embora os ocres mais uniformes reduzam a diferença de temperatura entre sol e sombra. |
| motion | 2 | passo2-1920.png | Nos passos 0 a 5, lanças baixam, braços recuam e projéteis atravessam a linha em tempos diferentes, sem movimento secundário claro de tecido na escala dos personagens da referência. |
| readability | 2 | longe-1920.png | Os dois bandos e a passagem ao lado da mata se veem de imediato, mas os símbolos de armas competem com os soldados pequenos, mais espaçados na referência. |

Average: 2.30. Zeros: none.
Fix first: silhouette, lighting, people.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | O solo à direita do paiol ganha grão e manchas entre rachaduras e tufos sem repetir uma grade perceptível. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | A luz separa os canais das telhas na oficina à esquerda da paliçada e ressalta a madeira do alpendre sem inversão evidente. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | O reflexo da chapa na parte inferior esquerda fica claro e concentrado, enquanto palha e telhas vizinhas conservam brilho difuso. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | Na oficina das duas chaminés, a junção do beiral com a fachada e as laterais dos vãos escurecem sem invadir a rua. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | Sob o paiol junto ao milho, o corte duro dá lugar à penumbra e ainda se veem os postes, os intervalos e o contato dos pés. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Traços claros recortam ondas no centro do açude entre o guincho e os juncos, mantendo o fundo verde-azulado. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | De ACES para AgX, a palha perde o amarelo intenso, as dobras do chapéu do trabalhador junto ao açude reaparecem e o vermelho da telha se mantém. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
