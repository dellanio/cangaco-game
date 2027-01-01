# Piancó · Parecer independente de arte

Arte da Equipe Piancó, revista por rv29_leitura em comparação com referencia.jpg.

## Três problemas prioritários

1. **P1 · Volume da vila.** Na vista usual, o sombreado curto em torno dos edifícios dá menos relevo ao conjunto que na referência. Reforçar a diferença entre beiral, parede e chão, conservando o sol ao sul e as sombras para o norte. A direção da referência não é o alvo.
2. **P1 · Leitura dentro das fileiras.** Em grande e choque os lados são claros, mas armas e bases se cruzam na linha de contato. Variar o recorte de ombros e chapéus entre funções e reduzir o peso das bases no zoom distante.
3. **P2 · Reflexo da oficina.** A chapa no quadrante inferior esquerdo atrai o olhar como um aviso branco. Ampliar a rugosidade local e verificar se o metal preserva variação sob o sol.

**Nota artística de 7,3/10** pela conversão linear de 22/30. A média de 2,2/3 fica abaixo do mínimo de 2,3. Nenhum critério recebeu zero. No modo livre, a leitura considera ações disponíveis, caminhos e ameaças. A ausência do objetivo de campanha não desconta pontos.

## Comparação visual

| Critério | Nota | Captura | Evidência |
|---|---:|---|---|
| Composição | 2 | vila-1920.png | As ruas enquadram o açude e as oficinas, mas o núcleo forma uma coluna mais estreita que na referência e a barra de recursos encosta no telhado superior. |
| Silhuetas | 3 | detalhe-1920.png | A cúpula do forno, os dois picos do armazém, os cavaletes e as cabanas de palha se distinguem pelo contorno, como na referência. |
| Materiais | 2 | vila-1920.png | Palha, barro e pedra têm relevos próprios, mas a chapa branca da oficina inferior esquerda perde quase toda a textura. |
| Iluminação | 2 | detalhe-1920.png | Pilares e barris assentam no chão, mas a pouca separação entre planos de telha e fachadas reduz o volume em comparação com a referência. |
| Pessoas | 2 | choque-1920.png | A cavalo e a pé, os combatentes variam armas e postura, mas os chapéus e ombros muito parecidos tornam a fileira mais uniforme que a rua da referência. |
| Chão | 3 | detalhe-1920.png | A terra pisada clareia nos caminhos, o barro escurece na margem dos juncos e os sulcos acompanham a lavoura, com transições tão convincentes quanto na referência. |
| Profundidade | 2 | longe-1920.png | O casario superior perde contraste e a tropa avança visualmente, mas a mata à esquerda parece uma ilha de contorno regular e relevo baixo. |
| Cor | 2 | vila-1920.png | A água azul-esverdeada contrapõe a telha vermelha como na referência, mas o ocre claro se estende também pelas sombras e aproxima a palha do pó. |
| Movimento | 2 | passo2-1920.png | De passo0 a passo5, lanças giram em tempos distintos, projéteis atravessam a linha e surgem impactos, com pouca mudança secundária visível nas montarias. |
| Leitura | 2 | grande-1920.png | Os bandos e o corredor entre eles aparecem de imediato, mas na massa azul inferior é preciso procurar cada combatente entre marcas de chão e armas. |

## Verificação das técnicas

Three.js 0.180.0, WebGL2 solicitado e observado em Chromium com ANGLE e SwiftShader, tela de 1920 × 1080. A arquitetura fornecida admite apenas WebGL2. Não há evidência de outros dispositivos, alternativa de renderização ou identificação da compilação.

As vistas e os seis quadros de combate usam o perfil leve, nos passos 57 a 62 da sequência. Os sete pares usam o perfil alto na mesma câmera de vila a 42°, passo 29010. O resultado de cada par vale para esse enquadramento. As imagens fixas não isolam variação angular do reflexo, deslocamento de câmera ou luz rasante móvel. A referência não traz hora e câmera numéricas para confirmar correspondência exata.

| Técnica | Resultado | Observação |
|---|---|---|
| proceduralNoise | Aprovada | À direita do paiol, manchas de barro quebram a faixa clara sem repetir os tufos ou deslocar rachaduras. |
| normalMapping | Aprovada | Ganham relevo os canais da telha à esquerda da chaminé clara e as ripas do abrigo junto à cerca. |
| roughnessMap | Aprovada | Reflexos se concentram nos recipientes e na chapa da oficina sudoeste, enquanto a palha permanece fosca. O brilho da chapa chega perto do branco puro. |
| ambientOcclusion | Aprovada | Sob a cobertura junto ao açude, a sombra interna se aprofunda entre os pilares sem contorno claro externo. |
| softShadows | Aprovada | A borda serrilhada junto ao tanque circular se suaviza e os apoios do galpão continuam separados por vãos claros. |
| subsurfaceScattering | Não se aplica | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Não se aplica | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Não se aplica | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Aprovada | Estrias claras surgem em trechos das ondas ao lado da bandeira na margem sul, sem branquear a superfície inteira. |
| volumetricFog | Não se aplica | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Não se aplica | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Aprovada | AgX reduz o amarelo intenso de ACES no chão e nos chapéus e recupera nuances de palha. A chapa permanece quase branca nos dois casos. |
