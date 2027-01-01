# Piancó · Ferro e Mandacaru

Imagem do operador em referencia.jpg. RTS ortográfico, luz do sertão paraibano de 1930, oficinas e caatinga, couro e palha. Preservar a cor dos bandos, o sigilo da névoa de guerra, o sol ao sul e a legibilidade da mesa de cordel. A vila é a vista usual, grande é a concentração de tropas e longe é a prova de leitura distante. A sequência é da luta em aproximação, com um passo da simulação por imagem. Usar tela inteira.

| Técnica | Decisão | Motivo |
|---|---|---|
| proceduralNoise | required | Pó de estrada e barro em escalas diversas no chão e na base dos imóveis. |
| normalMapping | required | Relevo das telhas e da madeira na vila. |
| roughnessMap | required | Diferenciar o brilho do barro, palha e metal. |
| ambientOcclusion | required | Verificar reentrâncias sob os telhados e alicerces. |
| softShadows | required | Verificar contato, penumbra e abertura de vãos no paiol. |
| subsurfaceScattering | na | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | na | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | na | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | required | A vista inclinada recorta o céu nas ondas do açude. |
| volumetricFog | na | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | na | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | required | Comparar ACES antes e AgX depois sem alterar a exposição. |
