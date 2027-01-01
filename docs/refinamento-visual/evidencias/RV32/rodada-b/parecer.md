# Piancó · Parecer visual independente

Autoria da cena — Equipe Piancó
Revisão — olhar32b

## Três problemas prioritários

1. **P1 · Identificação no combate.** Em longe-1920.png e grande-1920.png, dá para localizar a frente de batalha, mas a sobreposição de armas, chapéus e sinais dificulta acompanhar um combatente. Priorizar os contornos das classes e espaçar os sinais de impacto. As imagens são sem seleção, portanto a ausência de barras de vida é esperada.
2. **P2 · Sombras em objetos pequenos.** Em detalhe-1920.png, os apoios do guincho e da cerca ganham manchas escuras quase do tamanho dos próprios objetos. Reduzir a largura da penumbra nesses apoios, preservando o sol ao sul e as sombras ao norte. O par softShadows mostra a expansão da mancha.
3. **P2 · Uniformidade do campo.** Em choque-1920.png, o capim entre a formação e a trilha a leste repete uma textura miúda e regular. Agrupar algumas touceiras e abrir clareiras de terra exposta para recuperar a irregularidade da referência.

## Resultado

**Nota artística de 7,7/10**, pela conversão de 23 pontos em 30. A média de 2,30/3 alcança o mínimo de aprovação. Nenhum zero. Os sete pares WebGL2 passam e as cinco exclusões seguem a direção de arte. A composição, os materiais e os movimentos secundários são os pontos mais próximos da referência.

### Campanha em 1366 × 768

Em fases/fase-01-pianco-1366.png, o objetivo de derrubar o acampamento do Cabo Branco, o progresso de 0 de 2 prédios e o botão Acampamento estão legíveis no alto à esquerda. O caminho entre o armazém e a Casa do Coronel segue visível até a tropa. A área explorada ocupa uma fração pequena do minimapa e exige atenção para ler os marcadores. A névoa de guerra preserva o sigilo. A comparação com a vila em modo livre leva em conta que ali não há missão de campanha.

### Critérios

| Critério | Nota | Captura | Evidência |
|---|---:|---|---|
| Composição | 3 | vila-1920.png | Como na referência, a rua transversal une oficinas e roça em torno dos telhados duplos, com o açude acima e o catálogo inteiramente abaixo da vila. |
| Silhueta | 2 | grande-1920.png | Cavaleiros e infantaria se distinguem pelo contorno, mas os chapéus e as armas da primeira fileira se sobrepõem mais que entre os moradores da referência. |
| Materiais | 3 | detalhe-1920.png | As fibras soltas nas beiradas da palha, as telhas de queima desigual e as juntas do forno à direita sustentam o detalhe da referência mesmo de perto. |
| Iluminação | 2 | detalhe-1920.png | A sombra das bandeiras cai ao norte e há luz sob os beirais, mas a sombra das bases e dos postes concentra mais preto que na referência. |
| Pessoas | 2 | choque-1920.png | Há variação de porte, postura e montaria, mas a repetição dos corpos e dos intervalos entre os azuis dá à fileira mais rigidez que ao grupo junto ao açude da referência. |
| Solo | 2 | longe-1920.png | Trilhas, lajes e fendas têm escalas distintas, mas o capim entre a tropa e o açude da direita forma uma trama mais uniforme que a caatinga da referência. |
| Profundidade | 2 | vila-1920.png | As oficinas do alto perdem contraste e os juncos separam a água da rua, mas a projeção curta ao norte das sombras dá menos volume aos prédios que na referência. |
| Cor | 2 | vila-1920.png | O barro quente, a palha clara e o azul esverdeado da água recuperam a paleta de seca, mas falta a gradação luminosa entre a terra ao sol e as fachadas da referência. |
| Movimento | 3 | passo5-1920.png | Do passo 0 ao 5 os cavaleiros da direita viram em tempos diferentes, as caudas mudam de posição e projéteis e faíscas acompanham os golpes, acrescentando movimento secundário à cena estática de referência. |
| Legibilidade | 2 | longe-1920.png | O encontro dos bandos e a trilha de acesso se leem de imediato, mas à distância os sinais sobrepostos no centro exigem atenção extra em comparação com os avisos isolados da referência. |

### Técnicas

| Técnica | Resultado | Observação |
|---|---|---|
| proceduralNoise | Passa | A terra entre o paiol e o fim da estrada à direita ganha manchas irregulares de pó e barro em escala maior que as rachaduras, sem alterar a posição destas. |
| normalMapping | Passa | Os canais entre telhas à esquerda do depósito de lanças ficam mais marcados e as tábuas ganham relevo sem inversão aparente nas quinas. |
| roughnessMap | Passa | O tampo e as três peças metálicas da oficina inferior esquerda ganham brilho localizado, enquanto o barro mantém reflexos largos e a palha vizinha continua fosca. |
| ambientOcclusion | Passa | Ganham sombra o encontro entre as águas do telhado e o vão da varanda a oeste do açude, sem criar borda clara. As manchas sob os postes já existiam antes. |
| softShadows | Passa | O contorno recortado sob a cerca de lanças e o paiol se suaviza e preserva os vãos. A penumbra ainda é larga nos apoios finos. |
| subsurfaceScattering | Não se aplica | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Não se aplica | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Não se aplica | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Passa | Aparecem cristas claras descontínuas entre o guincho e a bandeira do açude, sem clarear a margem nem apagar o reflexo dos juncos. |
| volumetricFog | Não se aplica | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Não se aplica | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Passa | AgX reduz o amarelo intenso de ACES na estrada e nos chapéus, preservando a divisão entre os tons de barro e as faces iluminadas. |

### Alcance da revisão

A comparação lado a lado usou referencia.jpg e a vila durante a seca. As cinco vistas de jogo e os seis quadros ordenados têm 1920 × 1080. A sequência de passo0 a passo5 mostra os instantes 57 a 62 da mesma sessão. Os metadados identificam Three.js 0.180.0 na arquitetura fornecida e WebGL2 em Chromium com ANGLE/SwiftShader nas capturas, único modo previsto. As variantes da vila usam perfil alto e a sequência usa perfil leve. Os pares isolam diferenças na câmera fixa. Eles não demonstram estabilidade em órbita ou em panorâmica contínua, recuperação do contexto, fluidez em hardware físico ou a exposição interna do renderizador. A direção de luz foi julgada pela projeção visível das sombras. A revisão não consultou o código do jogo.
