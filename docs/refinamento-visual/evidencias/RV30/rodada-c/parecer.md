# Piancó · Parecer visual independente

Autoria da cena — Equipe Piancó
Revisão — juizo30c · rv30d

## Três problemas prioritários

1. **P1 · Identificação na linha de frente.** Em longe-1920.png e passo2-1920.png, barras de vida e símbolos ficam sobre os chapéus da fileira vizinha. As cores separam os bandos, mas é difícil associar a barra a um único soldado. Priorizar os indicadores das unidades selecionadas quando houver sobreposição.
2. **P2 · Sombras nos apoios.** Em detalhe-1920.png, manchas escuras arredondadas sob os cavaletes competem com a sombra projetada. Reduzir a largura do contato junto aos pés, preservando o sol ao sul e as sombras ao norte. O contraste diagonal da referência não justifica girar o sol.
3. **P2 · Repetição nas roças.** Em vila-1920.png, à direita do forno, o milho repete altura e espaçamento até a borda exata do talhão. Variar levemente a inclinação das folhas e o desgaste das extremidades sem perder a grade de cultivo.

## Julgamento artístico

**7,7/10.** A vila tem identidade própria. O telhado duplo faz o olhar parar junto ao açude, e a estrada clara leva até o forno. Palha, barro e couro unem a paisagem ao menu de construção. O efeito de miniatura aparece sobretudo nas sombras curtas e nos padrões de plantio. No combate, as massas são mais convincentes que os indivíduos.

A avaliação por critérios alcança **2,30/3**, exatamente o mínimo, sem zeros. Os sete controles aplicáveis passaram. A verificação do relatório confirmou o resultado. A nota artística expressa julgamento independente.

| Critério | Nota | Captura | Observação |
| --- | --- | --- | --- |
| Composição | 3 | vila-1920.png | A rua clara liga forno, oficina de telhado duplo e açude como na referência, e o recuo da câmera acomoda a fileira extra de casas sem perder o centro. |
| Silhueta | 3 | detalhe-1920.png | Mesmo sem a cor, a dupla cumeeira, o forno afunilado, os cavaletes e os postes vazados do galpão têm perfis tão distintos quanto os do modelo. |
| Materiais | 2 | detalhe-1920.png | Telha curva, palha em feixes e pedra lascada têm respostas distintas, mas o desgaste nas telhas junto ao açude forma linhas mais regulares que na referência. |
| Iluminação | 2 | detalhe-1920.png | O sol ao sul recorta a sombra do cavalete para o norte sobre a água, mas a sombra junto aos pés dos postes tem um contorno mais escuro e difuso que na referência. |
| Pessoas | 2 | passo2-1920.png | A cavalaria e os lanceiros reagem em poses distintas e mantêm os pés junto ao terreno, mas a fileira de chapéus iguais individualiza menos os combatentes que os moradores do modelo. |
| Terreno | 2 | vila-1920.png | Rachaduras, pó claro e sulcos dão escala ao chão, mas o limite reto da lavoura e o milho em grade à direita repetem mais o desenho que no modelo. |
| Profundidade | 2 | grande-1920.png | As tropas em primeiro plano destacam-se das duas casas mais pálidas ao fundo, mas a pouca projeção das sombras comprime os desníveis em relação à referência. |
| Cor | 3 | vila-1920.png | A luz quente nas telhas e na palha, o azul frio da sombra na água e o marfim dos cartões reproduzem a separação de cores do modelo sem tingir os brancos. |
| Movimento | 2 | passo3-1920.png | Do passo 0 ao 5 os golpes se alternam, os disparos cruzam a frente e os atingidos recuam, com pouca reação secundária nas montarias da retaguarda. |
| Leitura | 2 | longe-1920.png | Os dois bandos e as rotas laterais aparecem de imediato, mas na linha de contato os distintivos competem com os chapéus e reduzem a separação entre pessoas vista no modelo. |

## Campanha e movimento

Em fases/fase-01-pianco-1366.png, o cartão à esquerda mostra o alvo Cabo Branco, o progresso de 0 de 2 prédios e os botões Acampamento e Reler. O menu inferior deixa livres o grupo e a trilha central. A névoa preserva o terreno desconhecido. A ausência do cartão na vila livre é coerente com esse modo. A imagem de 1366 × 768 é complementar e não entra no cálculo.

A sequência passo0 a passo5 cobre os passos 57 a 62 da mesma sessão. As primeiras faíscas e os deslocamentos entre as fileiras permitem distinguir ações simultâneas. O intervalo de captura inclui o tempo de renderização e não mede a fluidez em tempo real.

## Controles técnicos

A arquitetura declarada em arquitetura.json usa Three.js 0.180.0 com WebGL2 como único modo. Os registros das capturas em 1920 × 1080 confirmam WebGL 2.0 no Chromium 158 com ANGLE e SwiftShader por software. As vistas jogáveis usam o perfil leve. Os sete pares usam o perfil alto, inclinação de 42°, semente 20260920 e passo 29010. Cada controle alterou pixels na área esperada.

| Técnica | Resultado | Evidência ou motivo |
| --- | --- | --- |
| proceduralNoise | Passou | O terreno junto à árvore seca à direita do forno ganha manchas de pó em duas escalas, com variação irregular ao longo da estrada. |
| normalMapping | Passou | Os canais das telhas da serraria ganham luz e sombra alternadas, e as fibras da madeira se destacam nos cavaletes sem inversão aparente. |
| roughnessMap | Passou | O brilho largo nas telhas junto ao açude diminui, a palha fica fosca e as três peças metálicas no canto inferior esquerdo ganham pontos de luz estreitos. |
| ambientOcclusion | Passou | Os recessos atrás da bancada da serraria e sob os beirais escurecem localmente, sem espalhar uma borda pela estrada. |
| softShadows | Passou | A sombra antes serrilhada junto ao cavalete e ao paiol ganha penumbra e mantém separados os vãos entre os postes, embora pese na base. |
| subsurfaceScattering | Não se aplica | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Não se aplica | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Não se aplica | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Passou | Faixas claras surgem nas cristas das ondas entre a bandeira e os juncos do açude, sem clarear o barranco. |
| volumetricFog | Não se aplica | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Não se aplica | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Passou | Em relação ao ACES, o AgX reduz o amarelo nas ruas e nos chapéus, preserva a trama da palha e suaviza o vermelho das telhas sem apagar as bandeiras. |

Os pares constam de 07-visual-gate.md. Esta revisão cega se limita às imagens e aos metadados. A câmera fixa não demonstra estabilidade em órbita ou em panorâmica. A exposição e o vetor solar não aparecem como valores separados nos registros. As projeções do cavalete e da bandeira sobre o açude são compatíveis com a orientação exigida. Não houve teste de recuperação do contexto nem medição em GPU física nesta avaliação.
