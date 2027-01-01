# Piancó · Ferro e Mandacaru

Autoria da cena — Equipe Piancó
Revisão independente — olhar31d

## Três prioridades

1. **P1 · Distinguir as armas na linha de contato.** Em `longe-1920.png`, a cor separa os bandos, mas a aba do chapéu do homem à frente encobre a lâmina do vizinho. Variar a inclinação de repouso das armas curtas e conferir o recorte à distância, mantendo as barras restritas à seleção.
2. **P2 · Reduzir a expansão da sombra junto aos apoios.** Em `detalhe-1920.png`, as pedras ao pé do guincho esquerdo viram manchas e a soleira da Casa do Coronel ganha uma borda larga. O par de sombras mostra onde estreitar a penumbra de contato. Preservar o sol ao sul e a projeção ao norte, visível atrás dos combatentes.
3. **P2 · Variar a superfície dos campos abertos.** Em `grande-1920.png`, à direita dos combatentes, o grão miúdo forma uma trama regular entre as trilhas. Quebrá-la com manchas maiores de solo exposto, deixando os caminhos livres.

## Resultado

**Nota artística independente de 8,0/10.** A rua recorta a vila e organiza a leitura das fachadas com a mesma clareza da referência. No combate, as posturas e as mudanças de direção dão intenção aos personagens. A luz menos expressiva nas fachadas e a perda de detalhes entre combatentes próximos pesaram na nota.

O teste visual passou com **24 de 30 pontos**, média de **2,40**, nenhum zero e sete controles aprovados. A execução de verificação confirmou o relatório gerado.

| Critério | Pontos | Captura | Observação |
|---|---:|---|---|
| Composição | 3 | vila-1920.png | Como na referência, a rua clara atravessa o quadro logo abaixo do armazém e da Casa do Coronel, com a roça à frente e o açude atrás, mesmo com mais oficinas na periferia. |
| Silhueta | 2 | grande-1920.png | O cavalo e as lanças se distinguem pelo perfil, mas os chapéus vizinhos escondem armas curtas nas fileiras vermelhas, mais cerradas que os passantes da referência. |
| Materiais | 3 | detalhe-1920.png | A palha desfia em faixas, o barro varia de uma fiada de telhas para outra e a pedra forma juntas irregulares no forno, com variedade comparável à referência. |
| Luz | 2 | passo2-1920.png | Os corpos projetam sombra ao norte e ainda se lê o tecido na sombra, mas as projeções curtas sob a tropa modelam menos o volume que as diagonais da referência. |
| Personagens | 3 | passo3-1920.png | A intenção é tão legível quanto a dos carregadores da referência, com homens de lâmina inclinados para o adversário e cavaleiros contornando a ponta direita. |
| Terreno | 2 | longe-1920.png | As trilhas e o barro exposto mudam de largura, mas há uma granulação em trama na campina à direita da batalha que a terra da referência não tem. |
| Profundidade | 2 | vila-1920.png | Os telhados de cima perdem contraste diante das empenas centrais, mas a sobreposição do galpão de palha à soleira do armazém encurta a distância entre quarteirões frente à referência. |
| Cor | 2 | detalhe-1920.png | O azul esverdeado do açude contrasta com o barro queimado e a palha como na referência, mas falta a passagem dourada de luz sobre as telhas. |
| Movimento | 3 | passo5-1920.png | Além das mudanças de guarda entre os passos 0 e 5, a cauda do cavalo à direita oscila e pequenas faíscas aparecem em tempos diferentes, movimentos que a referência estática não mostra. |
| Legibilidade | 2 | choque-1920.png | O encontro dos bandos, o avanço vermelho pelo flanco e as saídas laterais ficam visíveis de imediato, mas seguir um combatente no centro exige mais atenção que seguir os moradores da referência. |

Na campanha em `fases/fase-01-pianco-1366.png`, a ordem de derrubar o acampamento do Cabo Branco e o progresso de 0 de 2 prédios cabem no papel superior esquerdo. A estrada central e a formação à direita permanecem livres. O contorno escuro delimita o território conhecido. No modo livre, considerei a localização de oficinas, ruas e ameaças. As capturas principais têm seleção vazia, portanto não testam as barras de vida.

## Controles de imagem

| Técnica | Resultado | Evidência ou justificativa |
|---|---|---|
| proceduralNoise | Aprovada | No chão ao sul da rua do forno, o tom uniforme dá lugar a manchas terrosas de tamanhos diferentes, sem repetir o desenho do canteiro. |
| normalMapping | Aprovada | No beiral da Casa do Coronel e no telhado da margem, as canaletas ganham luz e sombra alternadas e as juntas das tábuas ficam mais nítidas. |
| roughnessMap | Aprovada | A chapa da oficina inferior esquerda passa de cinza escuro a um reflexo claro delimitado. As telhas ganham pontos de brilho e a palha mantém a luz difusa. |
| ambientOcclusion | Aprovada | A sombra preenche o vão da banca à beira do açude e aprofunda as portas do armazém. As manchas externas nos pés do guincho já existiam no quadro de controle. |
| softShadows | Aprovada | A borda dura cede a uma penumbra entre as estacas do paiol de palha ao sul. Os vãos permanecem abertos, embora a sombra se espalhe demais junto às pedras do guincho. |
| subsurfaceScattering | Não se aplica | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Não se aplica | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Não se aplica | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Aprovada | Faixas claras e estreitas aparecem nas cristas da água à esquerda da bandeira da banca. A diferença fica restrita ao açude e preserva os juncos. |
| volumetricFog | Não se aplica | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Não se aplica | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Aprovada | A passagem de ACES para AgX reduz o amarelo intenso da palha e dos chapéus, recupera gradações do barro e mantém os braços dos moradores distintos da rua. |

## Alcance da revisão

A arquitetura registrada em `arquitetura.json` indica Three.js 0.180.0 e somente WebGL2. Os metadados confirmam WebGL 2.0 em Chromium com ANGLE e SwiftShader, por software, sem troca de backend indicada. A análise usa as capturas da distribuição local em `rv31d`, sem inspeção direta do código do jogo. As cinco vistas e os passos 0 a 5 usam perfil leve em 1920 × 1080. A fase inicial usa 1366 × 768. Os sete pares usam perfil alto em 1920 × 1080, na mesma câmera de 42°, semente 20260920 e passo 29010. Cada par tem diferenças de pixels na região esperada. Os caminhos completos constam em `visual-gate.json`.

Os seis quadros de uma mesma sessão mostram os passos 57 a 62. Permitem comparar poses e efeitos em câmera fixa. Não medem fluidez em tempo real, estabilidade durante giro da câmera, resposta à perda de contexto ou desempenho em GPU física.
