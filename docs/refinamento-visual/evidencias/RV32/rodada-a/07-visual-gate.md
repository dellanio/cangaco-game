# Visual gate

Reference: referencia.jpg
Author: Equipe Piancó
Reviewer: olhar32
Views: vila-1920.png, detalhe-1920.png, longe-1920.png, grande-1920.png, choque-1920.png
Motion: passo0-1920.png, passo1-1920.png, passo2-1920.png, passo3-1920.png, passo4-1920.png, passo5-1920.png
Evidence SHA-256: e58bc19ce6783f7272ee1057ad0751d471c653beb96cb74035a49ea2cc7b60c4

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 2 | vila-1920.png | O açude atrás do armazém e as ruas claras organizam a vila, mas o núcleo ocupa menos largura que na referência e deixa faixas de chão livre nas laterais. |
| silhouette | 2 | detalhe-1920.png | O forno, a armação de madeira e o armazém de duas empenas se distinguem pelo contorno, mas parte das oficinas baixas depende de adereços para se diferenciar. |
| materials | 3 | detalhe-1920.png | O barro escurece de forma irregular entre telhas e junto às cumeeiras, as fibras da palha se sobrepõem e as juntas do forno seguem a curva como na ilustração. |
| lighting | 2 | passo2-1920.png | Na fileira vermelha as sombras se estendem dos pés para o norte, coerentes com sol ao sul, mas oferecem menos modelagem lateral que a luz da referência. |
| people | 3 | passo5-1920.png | Enquanto os cavaleiros à direita convergem, os homens do centro se inclinam para golpear ou recuam sob o impacto, com intenções tão claras quanto as dos trabalhadores da referência. |
| ground | 2 | vila-1920.png | A terra rachada ao lado do milho, os sulcos e a poeira fina das ruas têm escala convincente, embora os tufos nas áreas abertas sejam mais uniformes que no modelo. |
| depth | 2 | grande-1920.png | As casas altas no quadro perdem contraste em relação à tropa e a borda do barranco separa os planos, mas as copas à esquerda se fundem numa faixa mais rasa que a mata de referência. |
| colour | 2 | vila-1920.png | Palha dourada, telha queimada e água azul-esverdeada retomam a paleta, mas o cinza escuro dos apoios contrasta mais com o ocre que as sombras terrosas do modelo. |
| motion | 3 | passo3-1920.png | Nos passos 0 a 5, lâminas mudam de ângulo em tempos distintos, os cavalos giram e os projéteis deixam rastros seguidos por faíscas, ação secundária ausente da referência estática. |
| readability | 2 | longe-1920.png | As cores opostas e o caminho descoberto à direita situam o combate de imediato, mas os emblemas e a sobreposição de chapéus dificultam isolar homens no encontro das fileiras. |

Average: 2.30. Zeros: none.
Fix first: composition, silhouette, lighting.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise_before-1920.png -> proceduralNoise_after-1920.png | À direita do paiol, pequenas manchas quebram as áreas lisas entre os tufos e as rachaduras sem quadricular a estrada. A câmera fixa não testa deslocamento de textura em panorâmica. |
| normalMapping | pass | normalMapping_before-1920.png -> normalMapping_after-1920.png | Sobre os três recipientes metálicos da oficina inferior esquerda, os canais das telhas ganham contraste alternado e as tábuas mantêm veios contínuos. |
| roughnessMap | pass | roughnessMap_before-1920.png -> roughnessMap_after-1920.png | A chapa e os três recipientes na oficina inferior esquerda clareiam bem mais que a palha ao lado, enquanto aparecem reflexos estreitos nas telhas. |
| ambientOcclusion | pass | ambientOcclusion_before-1920.png -> ambientOcclusion_after-1920.png | Sob o beiral junto ao açude e no recuo da porta dupla central, o interior escurece sem contorno claro externo. As manchas sob as estacas já existem no controle. |
| softShadows | pass | softShadows_before-1920.png -> softShadows_after-1920.png | As bordas duras sob os pilares do paiol à direita ficam suaves e os vãos continuam visíveis. A penumbra ainda pesa nos pés do cavalete à esquerda do armazém. |
| subsurfaceScattering | na | - | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | - | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | - | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | pass | fresnelRim_before-1920.png -> fresnelRim_after-1920.png | Surgem reflexos claros descontínuos entre a armação e a bandeira e na margem direita do açude. Os juncos seguem recortados. O par só mostra uma inclinação. |
| volumetricFog | na | - | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | - | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | pass | acesToneMapping_before-1920.png -> acesToneMapping_after-1920.png | De ACES para AgX, cai o amarelo intenso da rua e dos chapéus, o rosto do trabalhador à esquerda do açude conserva tom quente e as telhas recuperam meios-tons. |

Realism: 7 passed, 5 excluded

Verdict: PASS
Status: draft
