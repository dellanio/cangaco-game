# Piancó · Parecer independente de direção de arte

**Autoria do jogo** — Equipe Piancó
**Revisão** — juizo_barras

## Três problemas prioritários

1. **P1 · Indicadores na linha de frente.** Em `longe-1920.png`, na metade esquerda do choque, há barras verdes entre pontas de lança, chapéus e insígnias circulares. É fácil identificar os dois bandos, mas custa associar uma barra ao combatente certo. Reservar espaço para a unidade selecionada e deslocar insígnias conflitantes no zoom distante.
2. **P2 · Sombras na margem.** Em `detalhe-1920.png`, a bandeira e a trave diante do açude deixam traços azul-escuros quase sólidos sobre a água. Atenuar o contraste dessas projeções sobre as ondas, preservando o sol ao sul e a sombra ao norte.
3. **P2 · Vegetação dispersa.** Em `vila-1920.png`, acima do barranco à esquerda, a repetição de tufos pequenos e isolados chama mais atenção que na referência. Alternar manchas densas com claros de terra e variar a altura junto às pedras.

Não encontrei P0 nas imagens avaliadas.

## Resultado

**Nota artística independente de 7,7/10.** O ponto forte é a vila, onde a forma dos telhados, a palha e a argila permitem reconhecer o ofício de cada conjunto antes de abrir os cartões. A perda de informação na batalha distante pesa mais na nota que as diferenças de acabamento.

**Aprovado no limite de 2,30/3**, com 23 de 30 pontos, nenhum zero, sete técnicas aprovadas e cinco exclusões justificadas. A avaliação foi feita pelas imagens, direção de arte e metadados, sem consultar o código do jogo ou notas anteriores.

| Critério | Nota | Captura | Comparação |
|---|---|---|---|
| Composição | 3 | vila-1920.png | O açude atrás do armazém de duas empenas, as roças abaixo e as oficinas nos flancos recompõem os três planos da referência em um núcleo mais compacto, sem perder as ruas. |
| Silhueta | 2 | grande-1920.png | Os cavalos e as lanças se reconhecem pelo contorno, mas na esquerda da formação azul braços e montarias se fundem mais que os trabalhadores espaçados da referência. |
| Materiais | 3 | detalhe-1920.png | As telhas escurecidas junto às cristas, a palha em fiadas irregulares e a argila fissurada da fornalha sustentam a distinção e o desgaste da referência mesmo de perto. |
| Luz | 2 | detalhe-1920.png | O sol ao sul preserva o contato nos pés e projeta sombras ao norte, mas a vista frontal encurta a projeção visível atrás dos edifícios e reduz o volume lateral em relação à referência. |
| Pessoas | 3 | passo3-1920.png | À intenção dos trabalhadores nas ruas da referência somam-se ações reconhecíveis de combate, com lanceiros firmes, atiradores na retaguarda e cavaleiros contornando a linha à direita. |
| Chão | 2 | vila-1920.png | As ruas claras, a terra gretada e a margem úmida têm escalas convincentes, mas as touceiras isoladas no alto à esquerda parecem mais uniformes que as manchas de capim da referência. |
| Profundidade | 2 | longe-1920.png | O casario ao alto perde contraste em relação ao embate central, mas o degrau de terra à direita parece uma faixa escura, sem a separação entre planos que as sombras laterais dão à referência. |
| Cor | 2 | vila-1920.png | Os ocres, o azul esverdeado da água e o vermelho queimado das telhas retomam a paleta da referência, com menos contraste entre áreas ensolaradas e fachadas à sombra. |
| Movimento | 2 | passo5-1920.png | De passo0 a passo5, os cavaleiros do flanco direito convergem enquanto os golpes e disparos se alternam no centro, sem movimento secundário de tecido claramente discernível nessa escala. |
| Leitura | 2 | longe-1920.png | A cor e os caminhos livres situam a frente de combate de imediato, mas símbolos de classe e barras se cruzam com as armas no centro, exigindo mais atenção que as figuras isoladas da referência. |

## Interface e ação

Na campanha em `fases/fase-01-pianco-1366.png`, o pergaminho informa o alvo e a contagem de 0 de 2 prédios no canto superior esquerdo. Os botões Acampamento e Reler permanecem inteiros. Os cadeados distinguem as quatro cartas indisponíveis. A área já revelada permite ler a trilha entre os trabalhadores e o grupo vermelho, sem expor a posição do alvo na área escura. Esta captura complementar de 1366 × 768 fica fora da média das imagens em 1920 × 1080. O modo livre dispensa o objetivo da campanha.

Em `choque-1920.png`, os dois lados ficam separados pela cor e pelo desenho das bases. O detalhe dos ataques fica mais claro de `passo0-1920.png` a `passo5-1920.png`. São seis instantes consecutivos da simulação, do 57 ao 62, na mesma sessão. Permitem avaliar as poses e o deslocamento, sem medir a fluidez em tempo real.

## Controles gráficos

A arquitetura registrada indica Three.js 0.180.0 e WebGL2 como único modo previsto. As capturas registram WebGL 2.0 no Chromium 158 via ANGLE e SwiftShader em software, sem indicação de troca de backend. A vista usual usa projeção ortográfica a 42° na seca. A referência em JPEG não informa os parâmetros exatos de câmera ou hora. A direção solar exigida pelo projeto prevalece sobre a direção oblíqua da referência.

As vistas de jogo usam o perfil leve. Os pares de controle usam o perfil alto, todos no instante 29010 com semente 20260920 e câmera da vila. Cada par manteve os parâmetros registrados, exceto a variante. O resultado técnico vale para esses pares. As imagens fixas não isolam a exposição numericamente nem comprovam estabilidade em órbita ou panorâmica.

| Técnica | Resultado | Evidência ou motivo da exclusão |
|---|---|---|
| proceduralNoise | Aprovada | O terreno à direita do paiol ganha manchas de terra mais escura entre as gretas e o fim da rua, sem repetir um ladrilho no trecho visível. |
| normalMapping | Aprovada | Na oficina inferior esquerda, os sulcos das telhas ganham alternância de luz e sombra e a madeira sob a janela ganha relevo sem emenda visível. |
| roughnessMap | Aprovada | A chapa sobre a oficina inferior esquerda e as bordas dos três recipientes na frente ficam mais brilhantes, enquanto o barro reflete em filetes e a palha continua fosca. |
| ambientOcclusion | Aprovada | O vão sob o telhado à beira do açude e os encontros das águas do armazém escurecem localmente, mantendo visíveis a bancada e os pilares sem halo claro. |
| softShadows | Aprovada | No paiol à direita, o serrilhado sob a cobertura cede lugar a uma penumbra mais larga, com contato nos pés dos postes e chão ainda visível entre eles. |
| subsurfaceScattering | Não se aplica | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Não se aplica | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Não se aplica | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Aprovada | Aparecem brilhos descontínuos nas ondas à esquerda da bandeira e à direita do telhado, preservando a água turva e os reflexos dos juncos. |
| volumetricFog | Não se aplica | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Não se aplica | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Aprovada | Na passagem de ACES para AgX, as telhas perdem o vermelho excessivo e a palha deixa de parecer amarela incandescente, com contornos preservados no chapéu do trabalhador junto ao açude. |

Os pares estão identificados em `visual-gate.json`. A geração e a verificação de `07-visual-gate.md` concluíram com êxito.
