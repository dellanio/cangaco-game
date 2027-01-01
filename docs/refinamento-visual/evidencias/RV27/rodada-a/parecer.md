# Piancó · Parecer independente de arte

**Nota artística de 7,0/10.** A vila tem identidade própria e o combate é fácil de acompanhar. A luz ainda achata parte do casario. O protocolo visual reprovou esta rodada com 2,10 de 3, sem zeros, abaixo dos 2,30 exigidos. Seis dos sete controles aplicáveis passaram. Cinco ficaram fora do escopo conforme a direção de arte.

## Três prioridades

1. **P1 · Falta contraste de brilho entre materiais.** No par de rugosidade, a telha muda claramente. Nas ferramentas penduradas da oficina de duas chaminés e nas pontas das lanças logo abaixo, nenhum canal RGB varia mais de dois níveis em 255 nas amostras de 42 × 15 e 37 × 21 pixels iniciadas em (730, 226) e (620, 300). O metal ocupa poucos pixels e não se vê uma mudança na largura do brilho. Reavaliar com uma faixa iluminada mais definida no metal e repetir o par na câmera usual.
2. **P1 · A massa do casario se perde à luz do dia.** Na vista da vila, a faixa de sombra ao lado dos galpões na referência quase some. Na aproximação, a bandeira faz uma marca escura na água, mas o grande armazém de empena dupla mal projeta sombra visível no terreno. Preservar o sol ao sul e trabalhar a luz sob os beirais e nas laterais. Evitar recuperar as manchas retangulares que fechavam os vãos do paiol.
3. **P2 · O minimapa perde a integração com a moldura.** No canto inferior esquerdo da vila, o mapa quadrado cobre parte do aro circular e as vias perdem a continuidade vista na referência. Ajustar o aro à área útil e recuperar o traçado das ruas já exploradas, mantendo o sigilo nas demais áreas.

Não identifiquei problema P0 que impedisse a leitura da partida.

## Leitura em tela inteira

Em vila, a rua, a água e os telhados guiam o olhar até as oficinas. Os recursos passam da faixa superior da referência para o canto esquerdo, e a instrução de trabalho fica à direita. Em detalhe, a textura da palha se distingue bem do barro, embora a repetição dos sulcos chame atenção. Em grande e longe, a cor dos bandos e os marcadores de formas distintas preservam a linha de confronto. Em choque, as armas se cruzam à esquerda do centro e é mais difícil seguir um combatente individual.

Entre passo0 e passo5, o cavaleiro vermelho isolado avança pela direita enquanto a primeira linha troca golpes e a retaguarda dispara em tempos diferentes. O comportamento comunica a função das unidades. O movimento de tecido e vegetação tem pouca presença. A sequência cobre seis passos consecutivos, de 57 a 62, e não permite medir a fluidez em tempo real.

## Escopo e controles

Equipe Piancó assina a cena e curadoria assina esta avaliação cega. Usei referencia.jpg, a direção de arte, o registro de arquitetura e as capturas com seus metadados. Three.js 0.180.0, WebGL 2 previsto e observado em Chromium com ANGLE e SwiftShader, tela de 1920 × 1080. As vistas e a sequência usam o perfil leve. Os sete pares usam o perfil alto na mesma câmera da vila e no passo 29010. A avaliação vale para essas imagens. Não houve inspeção do código, teste em GPU física ou verificação independente da compilação.

As comparações são estáticas. Não demonstram estabilidade durante panorâmica, transições de sombra, resposta à órbita ou à luz em movimento. A identificação de ACES e AgX e a exposição constante seguem o plano fornecido. O relatório 07-visual-gate.md registra as dez notas, os sete pares e os cinco motivos de exclusão.

| Controle | Resultado | Observação |
|---|---|---|
| proceduralNoise | Passou | À direita do paiol as manchas de barro ficam mais escuras em torno das rachaduras e se misturam ao grão fino da via, sem uma grade aparente. |
| normalMapping | Passou | No alto à esquerda, os canais das telhas da oficina de duas chaminés ganham contraste e as tábuas junto à porta ganham relevo sutil, sem inversão evidente. |
| roughnessMap | Falhou | O brilho se fragmenta nas telhas e muda pouco na palha. Nas lâminas penduradas junto à oficina e nas pontas de lança à esquerda, o brilho do metal continua indistinguível entre variantes na escala de jogo. |
| ambientOcclusion | Passou | No pátio em U ao alto à direita, as junções das paredes com o piso e os cantos sob os telhados escurecem sem uma franja clara no entorno. |
| softShadows | Passou | À direita do forno desaparece o retângulo escuro que cobria todo o chão do paiol. Os vãos clareiam e a sombra de borda suave junto ao trabalhador permanece ligada aos pés. |
| fresnelRim | Passou | O centro e a extremidade direita do açude ganham reflexos claros descontínuos nas cristas das ondas. A diferença fica restrita à água e os juncos continuam legíveis. |
| acesToneMapping | Passou | Ao passar de ACES para AgX, o brilho amarelo da estrada e da palha diminui, os chapéus claros mantêm detalhe e os rostos ficam menos alaranjados, embora pequenos. |
| subsurfaceScattering | Não se aplica | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Não se aplica | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Não se aplica | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| volumetricFog | Não se aplica | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Não se aplica | A referência diurna não apresenta emissores intensos com halos. |
