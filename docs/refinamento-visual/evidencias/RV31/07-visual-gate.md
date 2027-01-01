# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: olhar31d
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: f6d2976f57ee07e9a270fdd7e8eb39d468cb150c35a8b0265c66227c30445f64

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 3 | vila-1920.png | Como na referência, a rua clara atravessa o quadro logo abaixo do armazém e da Casa do Coronel, com a roça à frente e o açude atrás, mesmo com mais oficinas na periferia. |
| silhouette | 2 | grande-1920.png | O cavalo e as lanças se distinguem pelo perfil, mas os chapéus vizinhos escondem armas curtas nas fileiras vermelhas, mais cerradas que os passantes da referência. |
| materials | 3 | detalhe-1920.png | A palha desfia em faixas, o barro varia de uma fiada de telhas para outra e a pedra forma juntas irregulares no forno, com variedade comparável à referência. |
| lighting | 2 | passo2-1920.png | Os corpos projetam sombra ao norte e ainda se lê o tecido na sombra, mas as projeções curtas sob a tropa modelam menos o volume que as diagonais da referência. |
| people | 3 | passo3-1920.png | A intenção é tão legível quanto a dos carregadores da referência, com homens de lâmina inclinados para o adversário e cavaleiros contornando a ponta direita. |
| ground | 2 | longe-1920.png | As trilhas e o barro exposto mudam de largura, mas há uma granulação em trama na campina à direita da batalha que a terra da referência não tem. |
| depth | 2 | vila-1920.png | Os telhados de cima perdem contraste diante das empenas centrais, mas a sobreposição do galpão de palha à soleira do armazém encurta a distância entre quarteirões frente à referência. |
| colour | 2 | detalhe-1920.png | O azul esverdeado do açude contrasta com o barro queimado e a palha como na referência, mas falta a passagem dourada de luz sobre as telhas. |
| motion | 3 | passo5-1920.png | Além das mudanças de guarda entre os passos 0 e 5, a cauda do cavalo à direita oscila e pequenas faíscas aparecem em tempos diferentes, movimentos que a referência estática não mostra. |
| readability | 2 | choque-1920.png | O encontro dos bandos, o avanço vermelho pelo flanco e as saídas laterais ficam visíveis de imediato, mas seguir um combatente no centro exige mais atenção que seguir os moradores da referência. |

Average: 2.40. Zeros: none.
Fix first: silhouette, lighting, ground.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | No chão ao sul da rua do forno, o tom uniforme dá lugar a manchas terrosas de tamanhos diferentes, sem repetir o desenho do canteiro. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | No beiral da Casa do Coronel e no telhado da margem, as canaletas ganham luz e sombra alternadas e as juntas das tábuas ficam mais nítidas. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | A chapa da oficina inferior esquerda passa de cinza escuro a um reflexo claro delimitado. As telhas ganham pontos de brilho e a palha mantém a luz difusa. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | A sombra preenche o vão da banca à beira do açude e aprofunda as portas do armazém. As manchas externas nos pés do guincho já existiam no quadro de controle. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | A borda dura cede a uma penumbra entre as estacas do paiol de palha ao sul. Os vãos permanecem abertos, embora a sombra se espalhe demais junto às pedras do guincho. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Faixas claras e estreitas aparecem nas cristas da água à esquerda da bandeira da banca. A diferença fica restrita ao açude e preserva os juncos. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | A passagem de ACES para AgX reduz o amarelo intenso da palha e dos chapéus, recupera gradações do barro e mantém os braços dos moradores distintos da rua. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
