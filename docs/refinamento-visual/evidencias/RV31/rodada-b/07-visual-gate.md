# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: olhar31b
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: 139a4058081ad619311190222577e465cfb9b53d6825fbf914e6af26ac1bce1f

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 3 | vila-1920.png | As ruas claras emolduram o armazém e a Casa do Coronel sob o açude, tal como na referência, com a vila mais centralizada e o menu abaixo das últimas casas. |
| silhouette | 2 | grande-1920.png | A cavalgadura, a lança e o chapéu largo recortam funções diferentes, mas na primeira fila as armas atravessam o contorno do vizinho e os infantes pequenos dependem da cor. |
| materials | 3 | detalhe-1920.png | O desgaste segue as fiadas das telhas, as pontas da palha se desfazem junto ao beiral e as juntas de pedra quebram o brilho na fachada, com mais contraste que na referência. |
| lighting | 2 | detalhe-1920.png | O sol ao sul deixa as fachadas legíveis, mas as manchas densas nos pés dos cavaletes dominam a projeção ao norte e enfraquecem a sensação de hora do dia. |
| people | 3 | passo3-1920.png | Além dos moradores de chapéu vistos na referência, há soldados com intenção distinta em cena, da estocada no centro ao tiro da retaguarda e à manobra a cavalo na direita. |
| ground | 2 | longe-1920.png | O leito dos caminhos interrompe o capim e as áreas rachadas, mas se repetem manchas claras de pedra e tufos quase idênticos na faixa à direita da tropa. |
| depth | 2 | vila-1920.png | A fileira atrás do açude perde contraste e o cais se sobrepõe à água, mas o recorte escuro dos apoios na frente comprime a distância entre casas e chão. |
| colour | 2 | vila-1920.png | O barro vermelho, a palha dourada e a água azul-esverdeada recuperam a paleta da referência, embora o contraste frio se concentre na água e falte às áreas abertas de sombra. |
| motion | 2 | passo5-1920.png | De passo0 a passo5 os cavaleiros convergem pela direita e os golpes alternam com os disparos, mas os impactos em estrela se repetem sem uma reação secundária clara de tecido ou poeira. |
| readability | 2 | choque-1920.png | Os uniformes e as bases identificam os dois bandos na estrada aberta, mas é preciso conferir a qual soldado pertence cada barra na linha de contato. |

Average: 2.30. Zeros: none.
Fix first: silhouette, lighting, ground.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | O chão à direita do milharal ganha variações de pó e barro em manchas pequenas e largas sem apagar as fendas ou criar uma grade visível. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | Na bodega à esquerda da água, sulcos e lombadas das telhas ganham contraste e as traves mostram veios leves, sem inversão evidente nos encontros. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | Na oficina inferior esquerda a chapa sobre o telhado e os três recipientes metálicos ganham reflexos claros localizados, enquanto a palha vizinha continua fosca. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | Escurecem o fundo do vão do paiol e a junta da casa ao lado do forno, sem halo novo no terreno. O contorno externo escuro já existe na primeira imagem. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | O recorte serrilhado sob a palha dá lugar a uma penumbra contínua. Os vãos permanecem abertos e os pilares tocam o chão, ainda com manchas largas nos pés. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Faixas claras descontínuas surgem entre o cavalete e os juncos à direita no açude. A margem terrosa preserva sua cor. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | Na passagem de ACES para AgX, a palha perde o amarelo intenso e a estrada volta ao creme, com fibras e chapéus mais legíveis. Os rostos são pequenos demais para julgar nuances de pele. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
