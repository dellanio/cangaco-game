# Visual gate

Reference: referencia.jpg
Author: Implementação Piancó
Reviewer: leitura_publicacao
Views: ref.png, choque.png, longe.png
Motion: mov0.png, mov1.png, mov2.png, mov3.png, mov4.png, mov5.png
Evidence SHA-256: f70e8dd0294c3a248f1de2a7ae2e7b816f86cb701ef6a5feca5c0e187ae37474

| Criterion | Score | Capture | Evidence |
| --- | --- | --- | --- |
| composition | 2 | ref.png | Armazém e açude organizam a vila. A barra de recursos e a mesa cortam duas fileiras no recorte fixo. |
| silhouette | 2 | obra.png | Moinho, forno e galpão distinguíveis. As classes de infantaria se confundem à distância. |
| materials | 2 | ref.png | Palha, telha, barro e madeira reconhecíveis. O desgaste poderia marcar melhor bases e passagens. |
| lighting | 2 | ref.png | O contato existe sob os beirais. A sombra dos trabalhadores indica pouco a direção do sol. |
| people | 2 | mov5.png | Cavaleiros viram e soldados atacam em fases distintas. Corpos e chapéus da fileira se repetem. |
| ground | 2 | ref.png | Estrada, terra rachada, roça e margem legíveis. Reflexos parecem riscos soltos. |
| depth | 2 | grande.png | Relevo e sobreposição preservados. Os planos estão próximos em luminosidade. |
| colour | 2 | ref.png | Mantidas terracota e palha. O solo tende ao oliva e perde calor em relação à referência. |
| motion | 2 | mov3.png | Projéteis, giros, impactos e golpes independentes. A amostra não comprova fluidez nem movimento secundário convincente. |
| readability | 2 | choque.png | Cor e formato da base separam os exércitos. A sobreposição na massa dificulta reconhecer a arma. |

Average: 2.00. Zeros: none.
Fix first: composition, silhouette, materials.

## Realism

Primary: webgl2. Compare: false.

| Technique | Status | webgl2 | Evidence |
| --- | --- | --- | --- |
| proceduralNoise | pass | proceduralNoise-before.png -> proceduralNoise-after.png | Manchas irregulares variam o chão à direita da lavoura. |
| normalMapping | fail | normalMapping-before.png -> normalMapping-after.png | A mudança de relevo de telhas e palha no recorte é difícil de distinguir na tela inteira. |
| roughnessMap | pass | roughnessMap-before.png -> roughnessMap-after.png | Brilho desigual nas telhas inferiores à esquerda separa os dois planos do telhado. |
| ambientOcclusion | pass | ambientOcclusion-before.png -> ambientOcclusion-after.png | Escurecer o vão sob a cobertura perto do açude dá espessura à fachada. |
| softShadows | fail | softShadows-before.png -> softShadows-after.png | Pequenas sombras em beirais e bandeiras. A contribuição adicional no chão não convence. |
| subsurfaceScattering | na | - | No tamanho de jogo não há pele translúcida em primeiro plano. A arte da capa é estática. |
| planarReflection | na | - | A câmera ortográfica alta não mostra uma imagem especular de fachadas na água agitada. Um passe espelhado duplicaria o desenho da cena e exigiria outro recorte da visibilidade. |
| waterCaustics | na | - | Água turva com margem rasa. Não há fundo iluminado em profundidade nem cenário submerso. |
| fresnelRim | pass | fresnelRim-before.png -> fresnelRim-after.png | O reflexo claro destaca a superfície da água, mas as marcas continuam duras. |
| volumetricFog | na | - | A câmera aponta para o terreno, sem visão do horizonte. O escuro é sigilo da partida e luz volumétrica prejudicaria a leitura tática. |
| emissiveBloom | na | - | O impacto de arma dura 80 ms e as brasas são pequenas. Espalhar brilho além do objeto prejudicaria as cores de identificação. |
| acesToneMapping | pass | acesToneMapping-before.png -> acesToneMapping-after.png | AgX reduz o excesso de amarelo e vermelho e preserva a gradação em palha, terra e telhas. |

Failed realism: normalMapping, softShadows

Verdict: FAIL
Status: draft
