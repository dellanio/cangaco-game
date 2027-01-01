# Piancó · Ferro e Mandacaru

Parecer independente de parecer_d sobre a obra da Equipe Piancó.

## Três prioridades

1. **P1 · Projeção das sombras.** Em vila, sob os trabalhadores da rua superior e o paiol da direita, o escuro se concentra nos pés e esteios. Na referência, a sombra se estende em diagonal e explica a altura de cada volume. Preservar o contato e alongar a projeção conforme o sol ao sul.
2. **P1 · Hierarquia da interface.** Na referência, a missão ocupa o canto superior esquerdo e os recursos seguem em faixa no alto. Nas vistas avaliadas, o estoque ocupa o lugar da missão e o aviso de combate fica no extremo oposto. Em grande, associar o aviso a um destino identificável no minimapa. Conferir em missão ativa, pois vila foi registrada em modo livre.
3. **P2 · Caatinga repetida.** No quarto inferior direito de vila, muitos troncos formam o mesmo Y, com pouco arbusto entre eles. Intercalar alturas, bifurcações e moitas baixas, preservando o corredor da rua.

## Avaliação artística de 7,7/10

O armazém de telhado duplo, o forno e a roda do moinho situam o jogador sem depender dos textos. A batalha continua legível com a câmera afastada. Perdem força o desenho do sol, a diversidade da vegetação e a moldura da mesa de cordel. O minimapa quadrado no canto inferior esquerdo tem menos informação de caminhos e ornamentos que o circular da referência.

A rubrica alcançou **2,30/3**, sem zeros, no limite de aprovação. Os sete controles exigidos passaram em WebGL 2. As cinco exclusões seguem a direção de arte. O relatório automático foi conferido com --verify.

| Critério | Nota | Captura | Comparação |
|---|---:|---|---|
| Composição | 2 | vila-1920.png | O açude e a rua em cruz orientam o olhar, mas o povoado se concentra no miolo e deixa faixas de chão mais extensas nos dois lados do que na referência. |
| Silhuetas | 2 | vila-1920.png | O telhado duplo ao centro, a roda embaixo e o forno à direita têm perfis próprios, mas as oficinas pequenas junto à água dependem de apetrechos e cor para se distinguir. |
| Materiais | 3 | detalhe-1920.png | À esquerda do armazém aparecem veios e emendas nas tábuas, no centro há sulcos e desgaste desigual nas telhas e à direita o forno tem camadas de barro, com mais aspereza que na ilustração. |
| Luz | 2 | vila-1920.png | As varandas ficam à sombra e os pilares tocam o chão, mas as manchas curtas e densas sob as casas e os trabalhadores substituem as projeções oblíquas e longas da referência. |
| Personagens | 3 | passo5-1920.png | Os cavaleiros vermelhos flanqueiam pela direita, os lanceiros seguram a frente e os atiradores agem atrás deles, com intenções tão reconhecíveis quanto as tarefas dos moradores da referência. |
| Terreno | 2 | detalhe-1920.png | Os grãos finos da estrada, os sulcos abaixo e a margem úmida acima respeitam a escala, mas a rua termina em linha mais reta junto às rachaduras da direita que na ilustração. |
| Profundidade | 2 | longe-1920.png | O açude e as casas no alto perdem contraste em relação às tropas, mas a borda pálida à direita e os degraus de terra dão menos volume ao relevo que as sobreposições da referência. |
| Cor | 2 | choque-1920.png | O vermelho e o azul dos bandos se destacam no verde oliva da chuva e o couro da interface conserva o tom da referência, mas há menos contraste entre luz dourada e sombra fria. |
| Movimento | 3 | passo2-1920.png | Entre passo0 e passo5, os cavalos da direita giram em tempos distintos e rastros de tiro, clarões e faíscas de impacto se sucedem acima e no centro da linha de combate, ações sem equivalente temporal na imagem estática. |
| Leitura | 2 | grande-1920.png | A frente de batalha, o flanco direito e a rota para as casas acima estão livres, mas as unidades se fundem na retaguarda azul e o aviso superior direito é menos específico que o objetivo da referência. |

## Controles de realismo

Cada par compara antes e depois na mesma câmera de 42°, com semente 20260920 e passo 29010. Em todos os sete pares houve mudança nos pixels. Os caminhos estão em visual-gate.json.

| Controle | Estado | Observação |
|---|---|---|
| proceduralNoise | Aprovado | À direita do paiol, a variante final escurece a terra em manchas irregulares e destaca as fissuras no fim da estrada, sem repetição evidente no trecho. |
| normalMapping | Aprovado | Na oficina inferior esquerda, as canaletas de telha ganham faixas de luz mais estreitas e as juntas de madeira ficam nítidas sem inversão aparente. |
| roughnessMap | Aprovado | A chapa da oficina inferior esquerda passa de cinza a quase branca e os recipientes ganham reflexos pontuais, enquanto a telha mostra faixas largas e a palha permanece fosca. |
| ambientOcclusion | Aprovado | À frente do açude, o fundo azulado da varanda escurece entre as colunas, e a base da casa à direita ganha contato sem contorno luminoso. |
| softShadows | Aprovado | No paiol abaixo da rua central, os recortes duros viram penumbra contínua sob o beiral, mantendo os vãos e o contato de cada esteio. A sombra ainda se projeta pouco. |
| subsurfaceScattering | Não se aplica | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Não se aplica | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Não se aplica | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Aprovado | Na faixa de água acima da oficina central, surgem filetes claros sobre as ondulações à esquerda e à direita do telhado, sem clarear os juncos. |
| volumetricFog | Não se aplica | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Não se aplica | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Aprovado | Com AgX, a palha à direita troca o amarelo intenso do ACES por ocre e as telhas recuperam meios-tons. Os chapéus claros preservam contraste e a chapa à esquerda ainda se aproxima do branco. |

## Escopo da prova

Comparei referencia.jpg com a tela inteira em 1920 × 1080 e revi detalhes na escala nativa. A ficha de arquitetura indica Three.js 0.180.0 e WebGL 2 como único modo. Os registros mostram WebGL 2 em Chromium com ANGLE e SwiftShader, por software. Os pares usam perfil alto e as cinco vistas e a sequência usam perfil leve. O resultado dos controles vale para o perfil ensaiado.

Os seis quadros passo0 a passo5 cobrem os passos 57 a 62 em uma só câmera. Mostram fases e ações secundárias, sem medir fluidez em tempo real. A referência não informa hora nem campo de visão numéricos. Os pares fixos permitem avaliar o efeito no ângulo apresentado. Não demonstram estabilidade em panorâmica, resposta durante órbita, variação da luz rasante ou transições de sombra em movimento. A exposição não consta separadamente nos registros. Não houve inspeção de código nem ensaio em hardware dedicado.
