# Reconstrução visual do RTS em Three.js

**Auditoria e projeto técnico-artístico · 22 de dezembro de 2026 · revisão 816c3f2 · proposta para aprovação**

## 1. Diagnóstico & Alinhamento com o GDD

**[Certo] Um forno aceso pode mentir sobre a produção.** Uma oficina pode continuar marcada como “trabalhando” quando está pausada. Um prédio sem estrada pode produzir até encher a saída. Fumaça permanente ou um moinho que gira só porque há vento enganariam o jogador. [A regra de produção](../../src/sim/systems/especialistas.ts#L573) e [a escolha de encomenda](../../src/sim/systems/especialistas.ts#L668) tornam essa diferença observável.

**[Certo] Direção escolhida pelo operador.** Sertão paraibano por volta de 1930. As referências medievais orientam leitura e acabamento. Os §§9 e 13 do GDD descrevem um mundo fictício, atemporal, em registro de cordel, e excluem o medieval europeu. O [handoff](../HANDOFF.md#L9) aproxima a ambientação de 1930. Adotar a década como referência material para roupa, ferramenta, construção e luz preserva os bandos fictícios. A abertura do CLAUDE.md ainda diz “medieval isométrico”, mas a especificação de projeção nesse arquivo e o GDD pedem grade ortogonal e vista em três quartos.

**[Provável] Critério central.** Do alto, um jogador deve acompanhar o milho da roça ao moinho, o fubá à padaria e o cuscuz à bodega. Ele deve distinguir uma fila de carregadores, um forno sem insumo e uma rua interrompida antes de abrir qualquer painel. O projeto já separa a simulação do desenho. A reconstrução substitui integralmente a apresentação e cria uma fronteira de dados mais estreita.

**[Certo] Como ler este documento.** Os achados abaixo vêm dos arquivos e das capturas indicados. As seções 2 a 5 especificam propostas e critérios futuros sob a marca [Provável]. Nenhum orçamento ou resultado perceptivo da reconstrução foi medido. Não há código, arte produzida, migração, compra de assets ou autorização de execução nesta entrega.

### O que o jogador precisa enxergar

| Evidência verificada [Certo] | Consequência para o desenho [Provável] |
|---|---|
| O jogador posiciona a planta e liga a rua. O JobBoard reserva mercadoria e destino. Civis trabalham autonomamente. Só tropas recebem ordens diretas. | A prévia da planta responde no mesmo quadro local, com custo e motivo da recusa. A fila, a falta de material e a entrega precisam ser observáveis sem ordens a civis. |
| Terreno, passagem, ocupação e recurso são conceitos distintos. A entrada abrange a linha imediatamente ao sul da base inteira. A rede implementa oito direções com restrições nas quinas, embora o §5.4 ainda cite quatro. | Preservar a faixa de entrada. Exibir uma ligação diagonal exclusivamente quando a rede a reconhece. Um toco, um veio esgotado e um terreno intransponível têm leituras distintas. |
| O passo é fixo a 10 Hz. O estado é serializável. Há pausa, aceleração, substituição de partida, replay e lados com visão eventualmente compartilhada. | Interpolar apresentações consecutivas. Uma troca de mundo invalida poses, partículas e conhecimento da visão anterior, mesmo se tick e IDs se repetirem. |
| Há 30 tipos de prédio, 14 civis, 9 militares regulares, 6 entradas em mercenários incluindo o padre e 28 mercadorias estocáveis. Também existe a cultura `grapes`. | Cobrir os 30 perfis de telhado, os 29 perfis de unidade e a leitura de carga das 28 mercadorias. Reservar o sinal de `grapes` para o campo e a cadeia correspondente. |
| O jogo livre usa 128² células. Há dez fases de campanha, com Santa Rita em 192², e salas de 144² e 160². A missão inicial libera apenas milícia entre as tropas treináveis. | Testar a vila na campanha real. Usar uma cena controlada à parte para misturar armas e cavalos sem alterar desbloqueios. O limite de 1.000 unidades é uma carga de teste. |

**[Certo] Fontes primárias.** [GDD §§0–2](../GDD.md#L24), [§§4–6](../GDD.md#L184), [§§9–10](../GDD.md#L684), [§13](../GDD.md#L995), [regras de projeto](../../CLAUDE.md#L73), [prédios](../../data/buildings.json#L5), [unidades](../../data/units.json#L26), [mercadorias](../../data/economy.json#L38), [receitas](../../data/production.json#L6), [tema](../../data/theme-sertao.json#L100), [base e porta](../../src/sim/footprint.ts#L32), [diagonais](../../src/sim/estradas.ts#L82), [mapa livre](../../data/maps/sertao-128.json#L23), [Piancó](../../data/campanha/fase-01-pianco.json#L13), [Santa Rita](../../data/campanha/fase-08-santa-rita.json#L208), [Triângulo](../../data/salas/triangulo.json#L14) e [Quatro Cantos](../../data/salas/quatro-cantos.json#L15).

### Auditoria das imagens e da estrutura

**[Certo] Evidência visual.** Abri capturas arquivadas de diferentes revisões. Elas documentam os enquadramentos abaixo. Não constituem uma nova execução do HEAD. A pasta de evidências é [40-verificacao/claude-igreja](../../../../40-verificacao/claude-igreja/). As imagens servem somente ao diagnóstico.

| Observação direta [Certo] | Causa ou limite verificado [Certo] | Correção proposta [Provável] |
|---|---|---|
| [Armazém](../../../../40-verificacao/claude-igreja/rotulos-predios.png) e [multijogador](../../../../40-verificacao/claude-igreja/multiplayer-3d-3d-A.png) mostram cinco linhas de saída sobre o percurso dos trabalhadores e parte do campo. O controle de câmera cobre um telhado. | [cargo.ts, linhas 63–123](../../src/three/layers/cargo.ts#L63) monta blocos e rótulos por pilha, avançando para fora da fachada. Os nomes dos prédios já foram retirados no caso normal. | Baías físicas laterais internas, volumes graduados e números no painel contextual. Delimitar a área útil da câmera pelo HUD. |
| Os talhões se destacam como retângulos quase pretos. Na [água de inverno](../../../../40-verificacao/claude-igreja/v8-agua-veg/agua-inverno.png), os cardumes formam fileiras regulares. Na [mata seca](../../../../40-verificacao/claude-igreja/v8-agua-veg/mata-seca.png), o contorno do solo revela degraus. | [terrain.ts](../../src/three/layers/terrain.ts#L130) estima profundidade por amostras vizinhas e usa um plano para o mapa inteiro. Em 192², com duas subdivisões por eixo, são 294.912 triângulos antes dos demais objetos. O [plano da névoa](../../src/three/layers/fog.ts#L10) acrescenta 73.728, sem descarte por frustum. | Sulcos que atravessam células adjacentes, peixes em pequenos grupos dentro das áreas válidas, mapa de alturas próprio, terreno por setores e névoa composta por máscara. |
| Na [prancha de unidades](../../../../40-verificacao/claude-igreja/v18-unidades/todas.png), várias figuras têm massa semelhante de ombros e tronco. As montarias aparecem como volumes retangulares. | [Vinte tipos usam substitutos](../../src/three/assets/unit-variants.ts#L3). A [camada de combate](../../src/three/layers/combat.ts#L21) lista ataque e morte como clipes ausentes. [game.ts](../../src/three/game.ts#L145) cria um mixer por modelo animado. | Novo cavalo articulado, cavaleiro preso à sela, armas que rompem o contorno do corpo e animação coletiva na GPU. |
| A obra precisa comunicar o que falta para a entrega seguinte. | O [corpo principal](../../src/three/game.ts#L202) reduz o modelo da obra a 35% da escala, além dos indicadores. O [estado](../../src/sim/state.ts#L782) separa nivelamento, material pendente e HP martelado. | Marcar a área final desde o primeiro instante. Montar fundação, estrutura, parede e cobertura em ordem física. |
| A escala do mapa influencia trabalho mesmo fora do enquadramento. | [O pavimento](../../src/three/layers/terrain.ts#L242) reserva sete matrizes por célula, 258.048 em 192², equivalentes a 15,75 MiB só de matrizes. O [descarte de instâncias](../../src/three/performance/instance-culling.ts#L56) percorre o lote e cria listas. [O quadro](../../src/three/game.ts#L206) percorre unidades e projeta até rótulos ocultos. | Pavimento no material do terreno, descarte por região antes da instância, listas compactas e rótulos somente sob demanda. |
| A separação da simulação já existe, mas as camadas visuais ainda conhecem o estado bruto. | [O contrato atual](../../src/three/layers/contracts.ts#L21) entrega GameState a cada camada. [O terreno](../../src/three/layers/terrain.ts#L12) importa funções da apresentação 2D. [A composição](../../src/three/realism.ts#L74) usa GTAO com 12 amostras e exceção para câmera com plano próximo negativo. | Uma única ponte de leitura, dados filtrados por observador e um conjunto pequeno de passes. Sombra local de contato como base. |

**[Certo] Desempenho histórico.** O [registro local](../../../../40-verificacao/claude-igreja/perf-three.json) da carga 300 informa **41,8 FPS, CPU p95 de 24,3 ms, 609 chamadas, 3.032.172 triângulos, 346 unidades no estado e 391 MiB de heap JS**. Os contadores de geometria são do quadro amostrado. O [roteiro disponível](../../../../40-verificacao/claude-igreja/perf-three.cjs) usa 1600 × 900, aquece por 7 s, observa 8 s, remove `descoberto` e insere unidades ociosas. A contagem em tela e o tempo de GPU não foram registrados. [O diário](../../PROGRESS.md#L2878) relata 31,3, 36,0 e 41,8 FPS após otimização, em Radeon integrada, e tick de 15,9 ms em outra medição no Node. Não se pode atribuir a perda a uma única causa. O valor antigo de 7 FPS precede essa otimização.

**[Certo] Contexto histórico consultado no Second Brain.** [40-Projects/Jogo Piancó.md](file:///D:/projetos-pessoal/second-brain/40-Projects/Jogo%20Pianc%C3%B3.md) registra o experimento 3D isolado e decisões anteriores de arte. [40-Projects/Cangaço Game.md](file:///D:/projetos-pessoal/second-brain/40-Projects/Canga%C3%A7o%20Game.md) registra a progressão de recursos. As contagens e os contratos acima vêm do checkout. Os limites do piloto antigo não homologam a nova meta.

## 2. Bíblia de Direção de Arte (Look-Dev)

**[Provável] A cena que deve vender o jogo.** Fim da manhã depois de uma chuva curta no sertão de 1930. Uma rua clara sai do armazém, contorna o roçado de milho e passa pelo terreiro da padaria. Um carregador cruza a sombra do moinho com um saco de fubá. Na porta do forno, um segundo trabalhador espera. Quando o fubá entra e o ciclo avança, sobe o primeiro fio de fumaça. Na rua oposta, uma fileira de aguilhadas muda de frente. Mesmo sem o HUD, deve ser possível dizer de onde veio o fubá, qual casa voltou a trabalhar e para onde a tropa está olhando.

**[Provável] Hierarquia.** Primeiro, ordem do jogador, tropa e perigo. Depois, carga, entrada e caminho. Em seguida, telhado e atividade econômica. Por último, solo, folhagem e clima. A referência de Knights and Merchants orienta a causalidade visível, Manor Lords orienta matéria e luz, e Age of Empires IV orienta silhueta e direção. Cada desenho nasce do zero. As referências ficam restritas a esses princípios.

### Paleta e materiais novos

| Uso proposto [Provável] | Amostras sRGB | Regra de leitura |
|---|---|---|
| Terra, lama, areia e capim | `#927552` · `#675745` · `#BCAB89` · `#81845D` | Manchas amplas de 6 a 18 células. Contraste local baixo. Suprimir cascalho fino no afastamento. |
| Estrada e borda úmida | `#C4B497` · `#837359` | Centro mais luminoso que as margens. A linha deve continuar legível em sombra e chuva. |
| Madeira, cal, pedra e sombra fria | `#654631` · `#DAC9A7` · `#908D80` · `#515D64` | Estrutura escura, massa intermediária, reboco quente. Veios e juntas desaparecem antes da silhueta. |
| Palha, telha e milho maduro | `#B89155` · `#A45039` · `#D9AE4C` | Milho mais claro e vertical que a palha de cobertura. Telha com variação por pano de telhado. |
| Algodão, couro, metal e carga | `#F1DFB9` · `#54392C` · `#87939A` · `#E7C580` | Valor claro nos ombros e nas sacas. Contorno escuro por oclusão e borda seletiva. |
| Água rasa, profunda e espuma | `#769E88` · `#264553` · `#CDD6BE` | Reflexo moderado. A espuma se interrompe antes de virar uma linha branca em toda a margem. |
| Lados 0 a 3 | `#C43938` · `#2468C0` · `#207747` · `#E9BB27` | Faixa reta, divisa em V, faixa dupla e losango. Repetir em lenço, ombro, manta e bandeira. |
| Seleção, válido, recusado e alerta | `#F0FCFF` · `#77DA9B` · `#FA705C` · `#FFB54A` | Seleção em anel de borda dupla. Válido recebe marca contínua, recusa recebe hachura e motivo. Cor sempre acompanhada de forma. |

**[Provável] Materialidade.** Esteios de madeira irregular, taipa aparecendo em pequenas falhas da caiação e embasamento de pedra seca de fiadas largas. Telha colonial em meias-canas só perto, palha espessa de borda quebrada nas cobertas de serviço. Portas de tábua desbotadas e telhas de reposição pontuais. Os dois bandos partilham a cultura material da região. Evitar um cenário de ruína generalizada. Rugosidade inicial de 0,70–0,95 para cal, palha e terra, 0,50–0,80 para madeira, 0,25–0,45 para aço gasto. Metalicidade zero em materiais orgânicos. Sem luz pintada no albedo. Variar desgaste, umidade e tom por ID estável em até 5% de luminosidade, preservando a faixa de equipe.

**[Provável] Luz.** Sol alto vindo levemente do sul, sem componente leste-oeste, sombras curtas para o norte. Altura solar inicial de 58°, luz direta em torno de 5.200 K e céu difuso mais frio. A chuva reduz contraste especular e escurece o solo molhado, mantendo a separação dos lados. Exposição fixa entre zooms. A atmosfera atua no fundo e nas elevações. O plano de jogo ocupa o quadro inteiro, sem exigir uma linha de horizonte.

### Projeção e escala

- **[Provável] Câmera ortográfica inédita.** Norte para cima, sul voltado ao jogador, azimute inicial fixo. Inclinação de 52° acima da horizontal, ajuste entre 45° e 60°, sem rotação livre na primeira homologação. Pan por borda, arrasto ou teclado. Zoom ancorado no cursor com limites calculados pela área útil depois do HUD. Ao enquadrar uma seleção, manter seu centro e a entrada do edifício fora dos painéis.
- **[Provável] Escala de referência.** Uma unidade de mundo por célula no plano XZ. Civil de 0,95 célula de altura, vão de porta de 1,10, ombros de 0,38, cumeeira residencial de 1,9–2,4. Cavaleiro montado até 1,45. A ponta da lança rompe o corpo, mas o pé continua no centro lógico. Conter a projeção de beirais e objetos dentro do lote onde possam ocultar acessos.
- **[Provável] Limites a 1080p.** Aproximação a 80 px por célula na horizontal, jogo a 44 px e afastamento máximo a 22 px. A 52°, a altura vertical projetada de um civil no macro é apenas 0,95 × 22 × cos(52°) ≈ 13 px. Propor um impostor de 16–18 px com arma e padrão de equipe preservados. A 60° a perda é maior, por isso o nível de detalhe usa pixels projetados. Em telas menores, reduzir a extensão do mapa exibido antes de reduzir esse piso. A visão global pertence ao minimapa.
- **[Provável] Oclusão.** Copa ou telhado que encobre unidade selecionada recebe recorte pontilhado local, restrito à área já visível. O contorno de seleção permanece nítido. O teste de identificação sem HUD também precisa passar sem esse auxílio.

### Catálogo de silhuetas

| Grupo [Provável] | Marca persistente mesmo parado e sem cor | Movimento condicionado ao estado |
|---|---|---|
| Serraria 4×2 | Nave alongada e aberta com cavalete dentado em uma ponta, rampa de toras na outra | Serra alternada, tora avança e tábuas saem em feixe |
| Padaria 3×3 | Forno abaulado lateral, chaminé grossa baixa, telhado assimétrico | Pá entra no forno, brilho âmbar e fio de fumaça durante o ciclo |
| Quartel 4×4 | Duas alas em U, portão central, dois mastros externos e campo de treino vazio | Soldados saem pela faixa sul. O aprendiz alistado fica representado no painel |
| Moinho 3×3 | Casa de moagem com empena alta, roda de transmissão lateral sob telheiro e tremonha destacada | Roda para com o ciclo e a saída recebe sacas claras de fubá |
| Roçado de Milho 4×3 | Alpendre baixo comprido, paiol de ripas e espigas penduradas | Muda, haste, espiga verde e madura nos campos válidos |
| Armazém, Casa do Coronel, Bodega, Feira, Mercenários | Galpão de cumeeira dupla, casarão com platibanda, telhado em L com varanda e mesas, quatro toldos abertos, pátio de arreios com mastro inclinado | Fila e carga, treino, refeições, troca e contratação respectivamente |
| Igreja, Açude, Torre de Pedra | Nave com campanário, bacia com dique, torre quadrada com plataforma | Sino, linha d’água, guarnição e arremesso |
| Lenhador, pedreira, pescador, canavial | Cobertura de uma água com cepo, guincho triangular, redes altas em V, moenda de rolos e feixe alto de cana | Corte e replantio, içamento, pesca e moagem |
| Minas de ouro, carvão e ferro | Boca estreita com roldana, fosso de pilha baixa escura, travessa alta com carrinho lateral | Diferenciar extração, espera e esgotamento |
| Curral, Cocheira, Casa de Carne, Curtume | Cercado de bodes, baias em pente, varal de carne de sol, tanques com cavaletes | Animais, alimentação, peças em cura e peles estendidas |
| Casa de Armas de Madeira, Casa do Gibão, Fundição, Forja, Ferraria, Casa do Ferro | Feixe de aguilhadas, gibões em armações, cúpula de cadinho, forno alto único, chaminés gêmeas desiguais, coberta escalonada com exaustor largo | Ferramentas, fole e faíscas nos ciclos correspondentes |

| Função tática [Provável] | Silhueta regional, inclusive no afastamento máximo |
|---|---|
| Milícia, infantaria de proteção leve e pesada | Cabra com facão curto afastado do corpo. Cabra de Gibão com abas altas e mangas largas. Valente com peitoral quadrado e peixeira longa. |
| Arqueiros e besteiros em termos de função | Bodoqueiro com arma em Y e braço lateral estendido. Cabra de Fogo com bacamarte transversal e boca alargada. Evitar arco, aljava e besta europeus. |
| Lanceiro e piqueiro | Aguilhadeiro com vara oblíqua esguia. Ferrão com haste mais comprida, ponta destacada e apoio de duas mãos. |
| Cavalaria | Vaqueiro de perfil leve, abas altas e sela curta. Capitão do Bando com peitoral largo e manta recortada. Cavalo com pescoço, peito e pernas separados no contorno. |
| Contratados e padre | Retirante com vara curta e trouxa, Emboscador com funda em arco, Andarilho em montaria de carga, Bruto do Mato com porrete alto, Jagunço com ombros largos e cartucheiras cruzadas, Padre em batina com cruz. |

**[Provável] Ofícios e cargas.** Palha de aba larga para civis, couro de aba virada para militares. Carregador inclinado sob o peso, obreiro com marreta acima do ombro e especialista com ferramenta larga de ofício. Tora cilíndrica atravessada, tábuas amarradas e paralelas, pedra angular em cesto baixo, espigas em balaio, fubá em saco de boca escura, cuscuz em cesto coberto por pano claro. O mesmo desenho aparece na mão, na pilha e no painel, em três escalas. O carregador que retorna conserva o objeto até a devolução.

**[Certo] Tradução temática em vigor.** `corn → flour → loaves` significa milho → fubá → cuscuz. `grapes → wine` significa cana → cachaça. O [tema](../../data/theme-sertao.json#L286) mapeia funções militares, armas e equipamentos. O lenhador só corta juazeiro verde elegível. Trigo europeu, enxaimel, ardósia, flechas medievais e escudos heráldicos cedem suas funções visuais ao milho, à taipa, à telha colonial, aos projéteis locais e à frente de gibões. A ordem regional vermelho, azul, verde e amarelo vem da [identidade dos bandos](../../data/theme-sertao.json#L696). A paleta foi especificada de novo.

**[Provável] Interface nova.** Comandos, quantidades e consequências em português regional. Cordel em alto contraste para títulos e pictogramas, fonte simples para texto pequeno. Barra superior compacta com reservas, painel contextual recolhível com custo, estoques e motivo da espera, minimapa com visão autorizada e alertas clicáveis. A área de interação desconta os painéis. A gravura fica na moldura da interface. No chão, o sombreado acompanha o volume.

### Prova perceptiva

**[Provável] Teste de 500 ms.** Após familiarização com um catálogo separado, mostrar uma cena inédita por meio segundo, mascará-la e então pedir identificação. Sem texto, ícones de classe ou anel durante a exposição. Dez participantes, duas amostras por tipo em cada condição principal, ordem aleatória, resposta “não sei” disponível. Registrar acertos por tipo, confusões e condição, sem confundir tempo de exposição com tempo de resposta. Aprovar com pelo menos 18 de 20 acertos por prédio e classe militar no macro, 19 de 20 para lado e 17 de 20 para famílias de carga no zoom de jogo. Repetir pares problemáticos em escala de cinza, chuva, contraluz e com deficiência de visão de cores simulada. Se o erro desaparecer apenas com rótulo, revisar massa e silhueta antes de detalhar texturas.

## 3. Arquitetura Técnica do Novo Renderer

**[Provável] Fronteira de reconstrução.** Usar Three.js r180 sobre WebGL2 como base verificável no navegador. Conservar o núcleo puro, os dados de jogo e a semântica de comandos, sessão, gravações e saves. Todo o resto da apresentação nasce em um diretório novo sob o limite de motor do projeto. A simulação atual continua organizada em coleções e sistemas. A ponte gera colunas de dados para o renderer, sem introduzir outra simulação ou exigir conversão do jogo para ECS.

**[Provável] Regra de isolamento.** A entrada de teste terá um grafo de imports próprio, sem referências aos módulos visuais existentes de Phaser ou Three, ao HUD antigo ou aos diretórios de arte legados. Não importar malhas, imagens, mapas de relevo, câmera, shaders, iluminação, catálogo, estrutura de camadas ou presets antigos. Tampouco converter ou usar esses arquivos como base de geração. [O relevo anterior](../../data/maps/fase-08-santa-rita.relevo.json#L3) se declara exclusivamente visual. Instalar uma verificação de dependências e de URLs carregadas com lista permitida. Preservar as entradas anteriores durante a validação para não destruir a partida funcional. Remoção física ou troca do padrão requer decisão de lançamento.

### Diagrama textual de módulos propostos

```text
Comandos do jogador → sessão → step puro a 10 Hz → estado e eventos de cada tick
       ↑                                             ↓
Intenções da nova interface                 Ponte de leitura por observador
       ↑                                             ↓
Retorno de seleção e célula ← câmera nova ← instantâneos filtrados + fila de eventos
                                                     ↓
                                   setores visíveis → lotes → GPU → tela

src/three/sertao/
  lab/           cenas controladas, câmera de referência, caderno de luz
  bridge/        leitura da sim, visibilidade, instantâneos, eventos e reinício
  core/          contexto WebGL2, dispositivos, recursos, passes e contadores
  view/          projeção ortográfica, navegação, seleção e coordenadas de chão
  spatial/       grid, limites de volume, LOD e compactação de índices
  content/       catálogo novo, carregamento, memória e recuperação do contexto
  land/          alturas, terreno, estrada, água e névoa de guerra
  biome/         caatinga, clima, roçados e vento
  village/       arquitetura, canteiro, produção, danos e pilhas
  crowd/         animação instanciada, ferramentas, cargas e montarias
  tactics/       ordens, formação, seleção e combate
  light/         sol, ambiente e mapa de sombras
  effects/       partículas, atmosfera e pós-processamento
  interface/     HUD de cordel, painéis, minimapa e acessibilidade
  metrics/       telemetria por passe, replays de carga e relatório
public/sertao-novo/     apenas derivados novos e manifesto de entrega
tests/sertao/           contratos, contagens, visibilidade e equivalência da sim
tools/sertao/           preparação de arte, capturas e perfis reprodutíveis
```

**[Provável] Portabilidade.** O módulo de dispositivo expõe criação de buffers, texturas, programas e execução dos passes. A primeira implementação usará GLSL ES 3.0. Uma implementação futura pode usar WebGPU e TSL, com os mesmos instantâneos e imagens de controle. Não orçar ganhos hipotéticos de compute, nem manter dois caminhos de shader antes de estabilizar o primeiro. A [versão instalada](../../package.json) inclui Three.js e meshoptimizer. O pacote externo `postprocessing` é candidato apenas se reduzir custo ou complexidade medidos, com justificativa registrada antes da inclusão.

### Contrato da ponte

| Saída proposta [Provável] | Quem fornece e quando | Invariantes |
|---|---|---|
| Identidade do mundo | Geração da sessão, ID do mapa, dimensões, lado observado, aliança, política de visão, tick, pausa e velocidade | ID de entidade vale dentro da geração. Novo mundo, troca de observador ou retorno de replay invalidam buffers, cache de descoberta visual e VFX. |
| Geografia e mudanças | Mapa semântico no carregamento. Depois, lotes de células alteradas de rua, plano, plantio, recurso, estação e ocupação | Somente o adaptador lê dados de jogo. O renderer recebe categoria, conexão válida e estado permitido. Agrupar regiões sujas e incluir vizinhos nas bordas. |
| Unidades | ID, tipo, lado, posição fracionária, direção, movimento, ação observável, carga, condição e HP quando autorizado | Usar [posição da sim](../../src/sim/selectors.ts#L859) uma vez por tick. Não reconstruir caminho ou avançar passo pelo relógio gráfico. Civil dentro de prédio sai da rua. Um recruta em estoque não ganha corpo extra. |
| Prédios | ID, lado, retângulo, porta, obra, progresso, entrega, vida, pausa, reparo, nível do açude e resumo autorizado de estoques e atividade | União [obra ou completo](../../src/sim/state.ts#L517). Nenhuma leitura indevida da gaveta de inimigo. Troca de tipo ou dono atualiza o perfil no mesmo tick. |
| Visão | Máscaras compactas descoberto e visível, escopo de observador, lista de IDs autorizados, recortes de efeitos | Copiar a cada notificação relevante. A [visão incremental](../../src/sim/nevoa.ts#L7) pode atualizar o cache anterior no lugar. Respeitar [times e névoa separada](../../src/sim/times.ts#L22). |
| Eventos e projéteis | Geração, tick, índice no tick, tipo, posições permitidas, entidade e resultado. Voo em curso a partir de [Projetil](../../src/sim/state.ts#L1759) | Drenar cada tick ordenado, inclusive vários antes do quadro. Desduplicar por geração, tick e índice. Sem repetição de impacto em pausa ou carregamento. |
| Entrada do jogador | Célula, ID autorizado sob o cursor, conjunto de seleção, gesto e direção pretendida | O renderer retorna a intenção do jogador. A camada de comando envia ações existentes à sessão, que pode recusá-las. Com ferramenta ativa, o clique direito primeiro cancela. |

**[Provável] Tempo e memória.** Na thread principal, dois instantâneos em arrays tipados de colunas, IDs numéricos locais com geração de slot, fila circular separada para eventos. Iterar coleções em `ordem`. Escrever o novo instantâneo no espaço inativo e publicar somente ao final. Interpolar as duas últimas posições consecutivas com fração limitada a 0–1. Em pausa congelar pose e relógio dos efeitos, permitindo navegar. Em troca de mapa, salto, nascimento ou reaparição, inicializar ambas as poses com a atual. Na perda de visão, remover imediatamente. Atraso prolongado dispara ressincronização e descarte de efeitos cosméticos vencidos. Uma ordem ou evento de jogo jamais depende de vaga na fila visual.

**[Provável] Escala de CPU.** Medir o jogo completo desde o começo. Se os picos de `step` competirem com a janela do quadro, ensaiar, sob aceite de integração próprio, a sessão autoritativa em um Web Worker, com a mesma ordem de comandos, cópia de saída filtrada e três buffers transferíveis com devolução explícita. Isso exige equivalência de replay e compatibilidade com a sala. A renderização não pode contar ticks gráficos como simulação concluída. Sem alterar `src/sim`, o RNG, o relógio ou os números de balanceamento.

### Submissão e gestão dos assets

**[Certo] Ferramentas autorizadas pelo operador.** Conforme o [prompt de reconstrução](prompt-reconstrucao-visual-three.md), o agente pode usar a qualquer momento o **Codex** ou o **`agy`** da máquina para gerar imagens inéditas, o **Meshy** para gerar os modelos 3D das unidades que faltarem no catálogo novo e o **Blender** local para modelar do zero ou complementar o trabalho. Pode combinar as ferramentas sem nova autorização por imagem, modelo ou família. Registrar origem, licença e eventuais créditos consumidos. A aprovação da Fase 0 permanece separada.

1. **[Provável] Visibilidade antes de custo.** Grid externo de setores de 16×16 células, com 12×12 setores em Santa Rita. Aplicar visão autorizada, testar caixas dos setores no frustum da câmera e no volume dos emissores de sombra. Só examinar instâncias nas células candidatas. Ampliar caixas por vento, lança e deslocamento entre ticks. Compactar índices em listas globais por família, material, nível e passe. Um setor é unidade de descarte e atualização, sem obrigar uma chamada de desenho por setor.
2. **[Provável] Lotes.** `THREE.InstancedMesh` para tufos, copas, troncos, adereços, pedras, munição, portas repetidas, corpos por esqueleto e marcadores. `THREE.BatchedMesh` para módulos arquitetônicos diferentes de formato de vértice compatível e um material comum. Filtrar no grid, evitando ordenação duplicada de opacos. No [WebGLRenderer r180](../../node_modules/three/src/renderers/WebGLRenderer.js#L1224) a ausência de `WEBGL_multi_draw` pode causar uma emissão por subobjeto. Nesse caminho, pré-agrupar módulos estáticos em páginas de geometria por material e intervalo visível, com kits repetidos instanciados e reconstrução fora do quadro. Contar chamadas reais e subdesenhos nos dois caminhos.
3. **[Provável] LOD por tamanho projetado.** Usar altura no quadro, com histerese de 12% e variação estável por instância. Acima de 36 px, corpo detalhado. Entre 18 e 36, malha simplificada. Abaixo, impostor direcional de oito vistas com máscara de equipe e perfil de arma. Prédios trocam em 150 e 72 px de largura, árvores em 64 e 24 px. Manter volume da porta, contorno da ferramenta, estágio de planta, carga e cor do lado em todas as variantes. Com câmera ortográfica o zoom altera a escala da cena inteira. Distância ao centro sozinha não decide detalhe.
4. **[Provável] Orçamento de geometria por asset.** Pessoa a pé até 1.800/320/4 triângulos, conjunto montado até 3.200/560/8, casa até 5.000/1.200/180, árvore até 520/80/8. Valores por nível, próximos primeiro. O total por passe prevalece sobre o teto individual. Um milhar de modelos de 320 triângulos ultrapassaria os 300 mil reservados aos corpos. No quadro denso, misturar LODs e impostores antes de exceder o teto, sem ocultar entidades. A variante de sombra usa invólucro simplificado.
5. **[Provável] Zero alocação no caminho quente.** Reservar fora do desenho matrizes, vetores, listas de índices, tabelas de transformação, buffers de partículas e temporizadores. Atualizar por faixas modificadas. Nenhum vetor novo, clonagem, concatenação, ordenação com cópias, criação de material ou alteração de DOM por ator em `render()`. Crescimento de capacidade em fronteira de sincronização, com reserva e telemetria. Aquecer programas e medir alocações por pilha de chamada durante movimento, combate e câmera. Separar renderer próprio, Three, navegador e simulação no perfil.
6. **[Provável] Pipeline original.** Manter fonte editável, base visual inédita, origem, licença e chave neutra. Exportar GLB com pivô nos pés ou base, eixo Y vertical, frente para sul, encaixes nomeados, normais, tangentes e LODs pré-calculados. Validar escala, lotes e custo antes do empacotamento. `BufferGeometry` compartilhada e materiais por família. Atlas com bordas dilatadas em cada mip para objetos pequenos. Camadas de dimensões iguais em `DataArrayTexture` ou matriz comprimida compatível. KTX2/Basis com ETC1S para albedo tolerante e UASTC para normais/máscaras críticas. Transcodificar conforme o dispositivo. Contabilizar o formato efetivo, inclusive descompressão.
7. **[Provável] Residência.** Carregar primeiro geometria tática leve de todas as famílias permitidas, depois detalhe do campo visível e vizinhos. Substituição atômica do recurso pronto sem remontar a vila. Manter referência compartilhada, fila com limite de uploads, cancelamento por geração, descarte de itens sem uso e recuperação de contexto pelo catálogo novo. Validar carregamento frio, desconexão de asset e memória após dez trocas de mapa. Falha probatória recebe marcador de diagnóstico fora da partida homologada.

### Engenharia das cinco camadas

#### 1 · Terreno, mapa, água e conhecimento do jogador

**[Provável] Altura e entrada.** Derivar uma superfície inédita da geografia semântica. Água define leito, rocha e montanha formam encostas, terrenos transitáveis recebem ondulação rasa. Costurar as bordas com amostras globais e uma faixa extra para normais. Indexar malhas regulares por nível, com índices de transição entre resoluções. Usar uma única função de altura por triângulo para chão, rodapés, pés, sombras de contato e indicadores. Não introduzir inclinação como custo ou veto de construção. A área lógica é sempre a célula do mapa.

**[Provável] Seleção sobre relevo.** Converter pixel CSS relativo à área útil em raio ortográfico. Intersectar a superfície nova no setor selecionado, resolver XZ e consultar a célula lógica. Testar com diferentes DPR, limites do mapa, terrenos inclinados e portas. A malha do telhado nunca determina a célula de uma rua. Este ajuste à regra anterior de plano Y=0 precisa constar no aceite do novo adaptador. Se for obrigatório manter integralmente o plano, compensar a projeção do relevo na apresentação e provar equivalência célula por célula antes de liberar a ferramenta.

**[Provável] Solo.** Dois mapas de pesos RGBA lineares por setor, inicialmente quatro amostras por célula. Distribuir capim, terra batida, lama, pedra, areia e calçamento de pedra irregular. Reservar canais para roçado e exclusão de vegetação. Usar altura local dos materiais para favorecer pedrisco sobre barro e torrões sobre areia. Remover pesos nulos, selecionar as duas contribuições dominantes e uma terceira só em transições próximas, recortar em torno da maior altura ponderada e renormalizar. Preservar o material dominante em caso de soma zero. Ruído macro quebra manchas, variação estocástica de UV reduz repetição de perto e triplanar fica limitado às escarpas. Mips estabilizam o afastamento.

**[Provável] Rua e cultivo.** Gerar máscara da rede válida com acostamento e junções. Plano recebe marca tracejada, obra mostra material entregue, rua pronta recebe calçamento. Contabilizar apenas entradas efetivas de carregadores visíveis em nova célula. Desgaste clareia o eixo e reduz capim, com saturação e decaimento visual por tick. Nunca expor tráfego oculto. Ao carregar uma partida sem histórico, reiniciar a pátina. Unir sulcos de campos contíguos e manter o centro selecionável de cada lote. Borda orgânica restrita à própria área.

**[Provável] Água PBR estilizada.** Superfície e leito separados. A profundidade local é a diferença positiva entre nível da lâmina e altura do fundo. Absorção exponencial atenua o leito claro, com transparência verde na beira e água azul-petróleo em profundidade. Faixa irregular de espuma por profundidade e ruído, duas normais rolando em escalas e direções distintas, Fresnel sobre reflexo pré-filtrado do céu. Priorizar composição com fundo já desenhado, sem espelho planar ou outra câmera de cena. Distribuir peixes em grupos com deslocamento limitado às células de cardume autorizado. O [açude](../../src/sim/systems/acude.ts#L22) é um prédio com água armazenada. Seu nível altera apenas a bacia interna.

**[Provável] Névoa de guerra.** Um par de canais de dados RG8 sem correção de cor guarda descoberta e visibilidade. Atualizar retângulos alterados ou enviar o pequeno mapa completo quando for mais barato. A ponte testa a autorização discreta antes de qualquer lote, inclusive sombras, brilho, partículas, som posicional derivado, minimapa, painel e hit test. Uma unidade usa sua célula atual. Um prédio inimigo aparece quando [alguma célula da base está visível](../../src/sim/nevoa.ts#L346). A suavização afeta só a composição de ambiente. Área visível mantém cor plena. Área explorada recebe azul-cinza desaturado e último terreno conhecido. Área desconhecida recebe nuvem de tinta escura com fibra de papel, opaca no interior e sem revelar costa ou relevo. Filtrar a borda para dentro da região já revelada. Remover inimigos na primeira atualização de perda de visão. Após carga sem memória de objetos, usar geografia estática descoberta e omitir mudanças dinâmicas ocultas. Ausência de `descoberto` conserva a [semântica da sessão sem névoa](../../src/sim/state.ts#L1749).

#### 2 · Vegetação e bioma

**[Provável] Caatinga funcional.** Juazeiro com copa baixa em massas assimétricas, umbuzeiro mais aberto, galhada seca vazada, mandacaru com braços erguidos e xique-xique em conjunto basal. Espécie, seca, maturidade e corte vêm de [caatinga.ts](../../src/sim/caatinga.ts#L1) e [recursos.ts](../../src/sim/recursos.ts#L248). A silhueta de um juazeiro verde apto não se confunde com arbusto decorativo. Muda, árvore adulta, derrubada e toco representam situações diferentes. Manter visível a diferença de veio na montanha e carvão no chão.

**[Provável] Folhagem.** Transferir normais esferoidais por massa de copa e somar transmissão suave pela luz de trás, aproximando espalhamento subsuperficial. Folhas por recorte alfa com cobertura conservada nos mips, poucas camadas sobrepostas. Instanciar tufos com densidade estável por célula. A amostra de splat e a máscara de ocupação excluem rua, canteiro, base, água e faixa da porta. Reduzir densidade com transição pontilhada antes do nível macro. Usar sombras de volume para copas e contato simples para tufos.

**[Provável] Vento único.** Um uniforme global contém vetor XZ, força, fase e rajada. O vertex shader ancora troncos, base das hastes e amarração de bandeiras. Amplitude por espécie, peso por vértice e atraso por posição dão ritmos distintos a capim, milho, cana, copa, pano e fumaça. Chuva inclina na mesma direção. O passe de sombra usa a deformação correspondente. A maturidade deriva da semeadura, estação e irrigação informadas pela ponte. Nenhum vento faz uma planta crescer.

#### 3 · Arquitetura, assentamento e estados

**[Provável] Kit regional.** Definir módulos de alicerce, esteio, taipa, janela, alpendre, águas de telhado, forno, cocho e mureta. Combinar módulos em perfis exclusivos por tipo. Agrupar partes estáticas no preparo offline. Portas, foles, moendas e pilhas ficam independentes para animação. Variar reparos, pano, reboco e telha, mantendo o marco principal. A fachada sul e o estoque lateral precisam continuar visíveis no nível médio.

**[Provável] Aterramento.** Amostrar perímetro e cantos do lote. Fixar o piso horizontal em cota que evite interseção do interior. Fechar vãos com saia de pedra ajustada à altura por vértice, criar rampa curta dentro do lote e projetar contato suave aderente ao chão. Em ladeiras maiores, escalonar o embasamento, mantendo o telhado nivelado. Validar perpendicularmente à entrada e nos dois extremos de inclinação da câmera.

| Sinal recebido [Certo] | Tradução visual proposta [Provável] |
|---|---|
| Planta sob o cursor e motivo da validação | Contorno do lote e faixa sul inteira, custo, verde com marca ou vermelho com hachura e texto. Só fixar canteiro após confirmação da sessão. |
| `obra.nivelamento`, `obra.faltam` e HP martelado | Piquetes, terra aplainada e fundação. Madeira e pedra entregues aparecem no terreno. A armação e os andaimes sobem com HP, seguidos por vedação e teto. Não aumentar progresso por tempo de tela. |
| `building-completed` | Remover andaime, liberar leitura da fachada, pancada final e poeira curta. Fumaça de ofício só depois do primeiro ciclo real. |
| Progresso de ciclo, pausa, saída e `goods-produced` | Acionar forno, serra ou roda quando o ciclo efetivamente avança. Considerar virada de ciclo, retomar sem duplicar e parar com pausa, espera ou bloqueio. Depósito tardio só anima a saída. Cada máquina tem um emissor único mesmo com dois produtos. |
| Estoques de entrada e saída | Posições fixas internas, com área separada para insumo e produto. Zero esvazia a baía. Pequeno, médio e cheio por capacidade, ou faixas de quantidade para armazém sem limite. Tora, tábuas, pedra e sacaria são legíveis. Restante agregado por família. Painel revela a quantidade exata. |
| HP em prédio completo e reparo | Telhas deslocadas e reboco caído conforme dano. Ataque recente e dano grave permitem chama localizada temporária. Reparo elimina o desgaste em ordem inversa. Obra com pouco HP jamais recebe sinal de incêndio por isso. |
| `building-attacked` com HP zero e `building-demolished` no mesmo tick | Colapso e ruína transitória na última base visível. Demolição voluntária usa desmontagem limpa. Cancelar resíduo ao reocupar. A célula fica livre conforme a sim. |

**[Certo]** [Os estados persistidos](../../src/sim/state.ts#L517) são obra e completo. [A queda em combate](../../src/sim/systems/cerco.ts#L222) remove o prédio. Chama, ruína, desgaste e andaime são convenções visuais propostas, sem propagação, dano extra, população ou bloqueio.

#### 4 · Unidades, animação e ordens

**[Provável] Skinning instanciado na GPU.** Escolher paletas de ossos amostradas em textura em vez de VAT por vértice para corpos, roupas e ferramentas intercambiáveis. Preparar clipes offline em dois esqueletos-base, humano e cavalo. Cada osso ocupa três texels RGBA16F por amostra em matrizes afins 3×4. Com 40 ossos, 12 clipes e 48 amostras por clipe, o custo bruto é 552.960 bytes por esqueleto antes de alinhamento, encaixes e variações. Reutilizar a textura entre todas as instâncias compatíveis. Sem `SkinnedMesh`, hierarquia de ossos ou `AnimationMixer` individual na CPU da partida.

**[Provável] Movimento.** Dados por instância incluem transformação, clipe, fase, velocidade, variação, estado da mão, equipe e dano. Interpolar amostras na GPU, com até quatro pesos por vértice perto e dois no nível médio. Movimentar o corpo pela trajetória autorizada e casar passada com distância efetiva. Manter os pés apoiados durante espera. A sela, os punhos e o encaixe da carga têm trilhas pré-amostradas. Cavalo e cavaleiro compartilham fase de contato, com balanço de tronco independente. Incluir repouso, andar, levar, devolver, erguer, martelar, colher, galopar, golpear, disparar, reagir e cair. Acerto e morte só acompanham eventos confirmados. O material de profundidade repete a mesma pose da cor.

**[Provável] Cor e comando.** `InstancedBufferAttribute` leva índice de lado e padrão. A máscara linear de tecido delimita o recolorido em lenço, ombros, mantas e bandeiras. Conversão troca a cor imediatamente, mesmo que o ID permaneça. Anel, seta e destino usam fitas subdivididas e amostragem da mesma altura, pequeno afastamento normal e núcleo de espessura mínima em tela. Recortar nas áreas permitidas. Sobreposição tática após o tratamento de imagem mantém bordas limpas e respeita profundidade. Caixas de seleção filtram tropas autorizadas. Civis continuam inspecionáveis sem comando direto.

**[Provável] Formação.** Para [MoveUnits](../../src/sim/commands.ts#L235), respeitar líder, colunas e frente em oito direções. Uma prévia autorizada corresponde a [tilesDaFormacao](../../src/sim/systems/marcha.ts#L73) onde há informação suficiente. Em área desconhecida mostrar direção pretendida sem sondar bloqueios ocultos. Exibir fileiras, frente e flancos pela distância entre pés e orientação das armas. A função visual de uma parede de escudos é a frente contínua de gibões e peitorais, sem criar comando ou bônus defensivo. Mostrar o setor frontal dos atiradores na inspeção, usando os parâmetros de combate. Carga e abastecimento de tropa têm sinais distintos.

**[Provável] Disparo e impacto.** O ID lógico `flecha` conserva a chegada à célula, mesmo que o alvo ande. O disparo do bodoque recebe um risco curto, o do bacamarte recebe clarão e fumaça breve, a funda tem arco próprio. A pedra da torre acompanha o alvo enquanto autorizado. Derivar voo de duração e tempo restante. Um golpe errado recebe desvio ou poeira, um acerto recebe reação e um abate recebe queda. Não resolver colisão no shader nem revelar o atirador oculto por trajetória, partícula ou brilho.

#### 5 · Luz, atmosfera, VFX e pós-processamento

**[Provável] Cor.** Iluminação em Linear-sRGB. Marcar albedo e emissivo de cor como sRGB. Normais, altura, rugosidade, metalicidade, dados de animação, máscaras e visibilidade são dados lineares. Criar um ambiente original de céu difuso e terra clara, pré-filtrado com `PMREMGenerator` no carregamento. Usar um único sol direcional e exposição calibrada por cartão cinza, cal, couro, sombra e lenços. Validar `THREE.AgXToneMapping` aplicado uma única vez na saída HDR, seguido pela transferência sRGB. HUD composto no espaço de exibição.

**[Provável] Sombra estável.** Um frustum ortográfico do sol limitado à área útil mais margem para emissores externos. Projetar os cantos e os extremos de altura no espaço da luz. Quantizar a extensão em níveis e arredondar o centro pelo tamanho de um texel no mundo. Mapa de 2.048² com PCF, ajuste de viés por inclinação e proxies de silhueta. Orçar 1.024² no perfil reduzido. Recalcular somente quando luz, recorte ou emissores mudarem. O movimento dos atores pode exigir atualização a cada quadro. Decals de contato complementam a base. Tochas e fornos usam emissivo e halo projetado em lote. Não há luz pontual nem cubemap de sombra por fogo.

**[Provável] VFX.** Um emissor compacto escreve origem, instante, vida, velocidade, tipo, semente e lado em anel pré-alocado. Atualização analítica na GPU a partir da idade. Usar atlas de quads para chaminé, poeira de passo e galope, fagulha, lasca, respingo de obra, chuva e impacto. Fitas curtas para projéteis, pássaros com batida de asa por vértice. Limite inicial de 4.096 partículas simultâneas com até 512 reservadas a impactos e ordens. Priorizar ataque e trabalho sobre pássaros e poeira ambiente. Reduzir partículas pela área coberta em pixels e evitar sobreposição de fumaça sobre seleção. Vento e profundidade suavizam o encontro com o chão.

**[Provável] Ordem de composição.** Descarte por visão → sombras → opacos HDR e contato → água → transparências e VFX → névoa atmosférica por altura e distância → composição da descoberta → brilho seletivo em resolução reduzida → gradação sutil e AgX → antisserrilhamento → sinalização tática e interface. A máscara de brilho usa emissivos e realces de metal autorizados no passe principal. Limitar vazamento nas bordas da guerra antes e depois da filtragem. SMAA no perfil base, FXAA no reduzido. Evitar redesenhar a cena inteira para extrair brilho. Sem profundidade de campo, borrão de movimento, exposição pulsante ou vinheta que apague as bordas.

### Budgets de performance

**[Provável] Perfil de homologação proposto.** Desktop com Ryzen 5 5600 ou equivalente, GTX 1660 Super 6 GB e segunda validação em RX 6600, navegador Chromium WebGL2, 1920 × 1080 reais, DPR de render 1, sem resolução dinâmica. Identificar driver e backend. O diagnóstico em Radeon integrada a 1600 × 900 fica como comparação separada. Os valores são metas a provar em GPU física.

| Categoria [Provável] | Quadro típico · chamadas | Quadro denso · chamadas | Teto de triângulos submetidos no quadro denso |
|---|---:|---:|---:|
| Solo e ruas | 6 | 8 | 75.000 |
| Água e composição de visão | 3 | 4 | 12.000 |
| Caatinga, roçados e tufos | 9 | 12 | 200.000 |
| Casas, obra e módulos | 16 | 23 | 240.000 |
| Corpos, montarias e armas | 20 | 25 | 300.000 |
| Pilhas, cargas e objetos | 5 | 7 | 40.000 |
| Sinais táticos e minimapa | 4 | 6 | 18.000 |
| Projéteis, clima e efeitos | 6 | 9 | 15.000 |
| Sombras adicionais ao passe de cor | 20 | 24 | 280.000 |
| Pós-processamento | 7 | 10 | até 100 |
| **Total alocado** | **96** | **128** | **1.180.100** |

| Métrica proposta [Provável] | Limite de aceite |
|---|---|
| Chamadas WebGL de todos os passes | Até 96 na vila típica, até 128 no cenário denso. Investigar qualquer pico acima do teto do cenário. Limite absoluto de 144 mesmo em transições de zoom. |
| Triângulos | Até 900 mil no mundo e sinais, até 1,20 milhão com repetição de sombra e pós. Registrar geometria efetivamente submetida, incluindo instâncias. |
| Texturas residentes e mips | Até 256 MiB. Solo e água 48, vegetação 32, edifícios 72, personagens e cargas 40, animação e impostores 32, efeitos e HUD 16, ambiente e mapas dinâmicos 16 MiB. |
| Outras reservas de GPU | Alvos HDR, profundidade, sombra e pós até 96 MiB. Geometria, índices e buffers até 96 MiB. Total controlado até 448 MiB, sem pretensão de medir toda a memória do driver. |
| Trabalho CPU principal p95 | Até 5,5 ms para apresentação, incluindo ponte, descarte, envio e HUD. No jogo integrado, até 8 ms de trabalho na thread principal, incluindo eventual tick concorrente. |
| GPU p95 | Até 11,5 ms. Sombra 1,7 ms, terreno e água 2,0 ms, vila e bioma 2,5 ms, tropa 2,6 ms, VFX e visão 1,2 ms, pós e sinais 1,5 ms. |
| Quadro e entrega | Alvo de 60 FPS sustentados. Trabalho crítico p95 abaixo de 16,6 ms, p99 até 22 ms. Em monitor de 60 Hz, cadência nominal de 16,67 ms com até 1% de apresentações perdidas. Analisar fila e espera de sincronização separadamente. |
| Memória temporária | Zero criação de objetos ou vetores no caminho próprio de `render()` em regime estável. Sem crescimento persistente de recursos após dez ciclos de partida, carregamento e descarte. |
| Fidelidade da partida | 10 ticks por segundo simulado. Em 1×, 2× e 3×, verificar avanço correspondente, atraso de entrada, fila de ticks e hashes do replay. Publicar os limites reais de cada velocidade. |

**[Provável] Leitura das medições.** CPU e GPU podem trabalhar sobrepostas. Medir o caminho crítico, sem somar percentis independentes. Contar chamadas antes do primeiro passe até depois do último, com `renderer.info.autoReset` desligado e auditoria de uma captura WebGL, inclusive subdesenhos de multi-draw. Cronometrar GPU com `EXT_disjoint_timer_query_webgl2` assíncrono, descartar amostras inválidas e registrar indisponibilidade quando necessário. Medir cadência pelo número de quadros realmente desenhados e apresentados, com rastreio do navegador. Estimar bytes residentes por formato, nível, camada, amostras e cópias. Heap JS e tamanho do download não medem VRAM.

## 4. Roadmap de Reconstrução em Fases Executáveis

**[Provável] Seis fases, numeradas de 0 a 5.** Unir terreno, água e vegetação na fase 2 permite provar as máscaras de ocupação e o vento no mesmo recorte. Os caminhos abaixo são arquivos futuros, relativos a `src/three/sertao/` quando não trazem outra raiz. A lista orienta divisão de trabalho. Cada fase contém entregas menores com aceite separado. Se um critério falhar, corrigir o problema e repetir o mesmo cenário antes de avançar.

### Fase 0 · Vertical Slice de Look-Dev

- **[Provável] Entra.** Um recorte controlado de 24×18 células, sem integrar à campanha. Uma rua com bifurcação, roçado, armazém, moinho, padaria, juazeiro, mandacaru, faixa de água e uma obra. Três cargas físicas, duas fileiras de tropas e uma montaria. A prancha complementar traz serraria, quartel e os perfis militares prioritários. Enquadrar o trecho da entrega a 80 px por célula e o conjunto a 44 e 22 px, com margem de solo fora do recorte. Escolher livremente as ferramentas autorizadas para produzir os elementos inéditos do recorte. Preparar três momentos idênticos de câmera, com forno parado, entrega de fubá e forno em operação. A cena controlada reproduz dados de leitura previamente definidos. O ponto de parada é a aprovação humana do recorte, antes de investir na produção do restante do catálogo.
- **[Provável] Arquivos.** `lab/recorte.ts`, `lab/momentos.json`, `lab/luz.ts`, `lab/escalas.json`, `lab/limites.ts`, `public/sertao-novo/manifesto.json`, `tools/sertao/capturar-recorte.mjs` e `tests/sertao/isolamento.test.ts`. Entrada experimental isolada e descarte do laboratório após a validação das premissas.
- **[Provável] Aprovação visual.** Três zooms, duas condições de clima e passada em tons de cinza. O operador encontra a porta do armazém, aponta o carregador e explica por que a padaria está parada. Acerto mínimo de 90% no teste de 500 ms para os cinco edifícios e quatro famílias militares prioritárias. Nenhuma legenda permanente.
- **[Provável] Performance.** Até 48 chamadas, 180 mil triângulos, 64 MiB de texturas e 5 ms de GPU p95 no recorte. Uma prova separada com 1.000 silhuetas animadas simples verifica a estratégia de lote, até 8 chamadas adicionais. Esse teste não homologa o jogo.

### Fase 1 · Ponte, câmera, luz e orçamento

- **[Provável] Entra.** Adaptador de sessão, isolação por observador, fila por tick, gestão de recursos, grid, câmera ortográfica nova, navegação, tela de calibração, PMREM, sombra estabilizada e contadores. Gerar cenas de estresse com formas temporárias originais. Comparar render isolado, simulação sem render e sessão completa desde aqui.
- **[Provável] Arquivos.** `bridge/leitor.ts`, `bridge/visao.ts`, `bridge/eventos.ts`, `core/dispositivo.ts`, `content/residencia.ts`, `spatial/setores.ts`, `view/camera.ts`, `view/selecao.ts`, `light/sol.ts`, `metrics/quadro.ts`, `tests/sertao/ponte.test.ts`.
- **[Provável] Aprovação visual.** Mover e aproximar sem tremulação de sombra, salto da seleção ou deriva sob o cursor. Pausar, mudar de lado e carregar outro estado com os mesmos IDs. Nenhum rastro da partida anterior. Confirmar o centro e os quatro cantos das células com marcadores.
- **[Provável] Performance.** 1.000 atores, 150 volumes de casa e 2.000 objetos provisórios. CPU de apresentação p95 até 2,5 ms, GPU p95 até 4 ms, até 32 chamadas incluindo sombra, nenhuma alocação no desenho próprio após aquecimento. Hash de replay idêntico com a ponte ligada e desligada. Registrar capacidade da simulação 1× e 3× sem gráficos.

### Fase 2 · Terreno, água, visão, caatinga e vento

- **[Provável] Entra.** Altimetria e normais novas, seis materiais de solo, rua e desgaste, campos, água, ciclos de chuva e seca, cobertura vegetal, árvores e máscaras de exploração. Testar cardume, toco, muda, fruto do plantio, maciço, minério e acesso à mina.
- **[Provável] Arquivos.** `land/alturas.ts`, `land/setores.ts`, `land/solo.glsl`, `land/ruas.ts`, `land/agua.glsl`, `land/nevoa.ts`, `biome/caatinga.ts`, `biome/rocados.ts`, `biome/vento.glsl`, `tests/sertao/relevo-visao.test.ts`.
- **[Provável] Aprovação visual.** Areia com mata densa, Santa Rita em movimento e sala de quatro lados. Verificar uma margem atravessando setor, diagonal bloqueada, trilha usada, porta livre, chuva e seca. Sem emenda no solo, grama no calçamento, cardume em grade ou sombra de inimigo oculto. Comparar duas partidas que só diferem no que o observador desconhece.
- **[Provável] Performance.** Até 24 chamadas no conjunto solo, água, visão e vegetação antes das sombras, 287 mil triângulos e 4 ms de GPU p95 nesses passes. Exercitar 2.000 objetos visíveis e medir também o mapa de Areia, independentemente de quantas árvores estejam no enquadramento. Não percorrer os 192² tiles em cada quadro.

### Fase 3 · Construções, produção e cadeia logística

- **[Provável] Entra.** Iniciar por armazém, roçado, moinho, padaria e bodega. Depois, madeira e pedra, energia e metal, defesa e serviços até cobrir os 30 tipos. Kit de construção, apoio na encosta, estoques, reservatório, dano, reparo, ruína e emissores de atividade. Usar um carregador de prova até a fase 4.
- **[Provável] Arquivos.** `village/catalogo.json`, `village/kit.ts`, `village/alicerces.ts`, `village/obra.ts`, `village/ciclos.ts`, `village/pilhas.ts`, `village/danos.ts`, `tools/sertao/validar-modelos.mjs`, `tests/sertao/economia-visual.test.ts`.
- **[Provável] Aprovação visual.** Ver uma entrega e uma devolução, falta de material, produção desconectada até lotar, pausa e retomada, dano e reconstrução no mesmo local. A porta sul continua desimpedida. Sem rodapé suspenso ou fumaça de trabalho parado. Aplicar o teste de silhueta a todos os edifícios.
- **[Provável] Performance.** 150 casas no enquadramento. Até 23 chamadas e 240 mil triângulos de construção, mais até 7 chamadas e 40 mil triângulos compartilhados por pilhas, cargas e objetos. Máximo de 72 MiB de texturas arquitetônicas. Alterar um estoque não recompõe as demais construções.

### Fase 4 · Multidões, formações e interface de comando

- **[Provável] Entra.** 29 perfis de unidade com animação GPU, 28 assinaturas de mercadoria, ferramentas, conversão, combatentes montados, alimentação em campo e resposta a ordens. Seleção individual e em caixa, direção, colunas, giro, carga, disparo, recuperação da marcha e morte. Nova interface com custo, estado, alertas, ferramentas e minimapa.
- **[Provável] Arquivos.** `crowd/paletas.ts`, `crowd/pele.glsl`, `crowd/encaixes.ts`, `crowd/impostores.ts`, `tactics/formacao.ts`, `tactics/projeteis.ts`, `interface/painel.ts`, `interface/minimapa.ts`, `tools/sertao/preparar-clipes.mjs`, `tests/sertao/tropas.test.ts`.
- **[Provável] Aprovação visual.** No macro, identificar tipo, lado e frente em oito direções. De perto, pés apoiados, mão em contato com saca e sela, projétil no destino correto, reação ao acerto e distinção de erro. Comandar ao lado de uma encosta e verificar células de chegada. Ocultar ataque e seleção quando o adversário sai de vista. Testar painéis com partida rodando.
- **[Provável] Performance.** 300, 600 e 1.000 atores visíveis em movimento. Até 25 chamadas e 300 mil triângulos de corpos, montarias e armas. Até 6 chamadas de sinais. GPU da tropa até 2,6 ms p95 e CPU de apresentação completa até 5,5 ms p95. Medir os custos com quatro lados sem multiplicar materiais.

### Fase 5 · VFX, pós-processamento e homologação

- **[Provável] Entra.** Emissores definitivos, pássaros, poeira, chuva, brilho seletivo, gradação, antisserrilhamento, predefinições de qualidade e revisão cruzada de todos os cenários. Registrar o custo de cada passe ao ser desligado individualmente nas execuções diagnósticas.
- **[Provável] Arquivos.** `effects/emissores.ts`, `effects/particulas.glsl`, `effects/composicao.ts`, `core/qualidade.ts`, `metrics/relatorio.ts`, `tools/sertao/perfil.mjs`, `tests/sertao/limites.test.ts` e `tests/sertao/privacidade.test.ts`.
- **[Provável] Aprovação visual.** Mostrar exatamente o mesmo recorte da fase 0, agora em partida, e a versão com a tela lotada. Preservar a leitura de lado, fila, carga e ataque em chuva, seca, sombra e aglomeração. Sem brilho de alvo oculto, transparências cortadas ou sombras que tremem ao arrastar. Homologação humana do acabamento e das tarefas de leitura.
- **[Provável] Performance.** Até 9 chamadas para VFX, projéteis e clima, até 10 para pós. Obedecer à tabela completa da seção 3 com os efeitos ativos. Medir também o perfil reduzido com seu próprio nome, sem confundir os relatórios.

### Protocolo para fechar cada fase

**[Provável] Três bancos de prova.** Fixar mapa, comandos, lado, semente, câmera e resolução. Fazer cinco execuções de 60 s após 15 s de aquecimento e salvar séries brutas, mediana, p95, p99, pior quadro e quedas. Abrir uma partida a frio separadamente e manter uma sessão de 60 minutos para observar vazamentos. Registrar hardware, versão, configurações e capturas. Os testes visuais e os de custo usam os mesmos momentos.

| Banco [Provável] | Cenário e diagnóstico |
|---|---|
| Renderer isolado | Instantâneos reproduzíveis com 300, 600, 1.000 e 1.200 atores, 150 a 180 casas e 2.000 a 2.500 árvores e objetos. Contar quantos estão autorizados, quantos entram no frustum, quantos são desenhados e qual LOD. A aprovação exige pelo menos uma cena em que 1.000, 150 e 2.000 estejam simultaneamente em tela. 1.200 é ensaio de saturação. |
| Simulação isolada | Replays válidos com marcha, fila, entrega e combate. Medir taxa de avanço, tempo por tick e identidade dos estados. Se a sim não sustentar a velocidade, registrar o teto mesmo com o renderer desligado. |
| Jogo completo | Repetir o combate com câmera estacionária e depois atravessar setores em movimento. Exercitar Piancó, Areia, Santa Rita, Cabedelo e Quatro Cantos, depois as dez fases para regressão. Validar com e sem névoa quando a sessão permitir. Exigir carga legítima de 1.000 em partida para declarar o alvo integrado. Se só o ensaio isolado passar, registrar essa diferença. |

**[Certo] Processo do repositório.** Esta proposta não substitui o aceite. Depois de autorização, uma entrega por vez. Registrar o critério no `BUILD_PLAN.md` em commit próprio anterior ao código. Identificar qualquer integração necessária. Rodar `npm run verify:rapido` verde antes de cada commit e push. Cobrir invariantes, contagens de chamadas, identidade, filas e visibilidade por testes permanentes. Tempos de relógio são evidência da sessão, nunca asserções frágeis. Usar a trava do projeto para roteiros e testes. Abrir as capturas. Registrar o que foi verificado no `PROGRESS.md`. No fechamento, executar `npm run verify`, apresentar sua saída e respeitar o protocolo de suíte longa, capturas e determinismo do projeto. A marcação em `test-results.json` pertence ao operador.

## 5. Riscos Técnicos & Mitigações

| Prioridade e risco [Provável] | Como identificar | Ação de contenção |
|---|---|---|
| Crítico · O renderer isolado alcança 60 FPS, mas a sessão atrasa | Fila de ticks cresce, a sim avança menos do que deveria ou a entrada demora mesmo com GPU folgada | Separar custos, perfilar o tick e avaliar o Worker sob aceite específico. Sem descartar ticks ou alterar regras para maquiar FPS. |
| Crítico · Vazamento de visão por efeito indireto | Duas execuções com informação pública idêntica produzem sombra, trilha, minimapa, ID selecionável ou brilho diferente | Remover entidades não autorizadas antes da GPU, limpar histórico na troca de lado e testar nevoeiro separado, aliado e desativado. |
| Crítico · A arte promete trabalho que está parado | Forno fumega em pausa, árvore seca parece cortável, rua pintada não conecta ou entulho parece obstáculo | Tabela de estados testada com eventos reais. Reprovar e corrigir a tradução visual antes de adicionar efeitos. |
| Alto · Redução de chamadas depende da extensão do navegador | Captura mostra centenas de subdesenhos ou emissões no caminho sem multi-draw | Ensaiar sem extensão desde a fase 1. Reduzir grupos de material, consolidar arquitetura estática e manter peças repetidas em instâncias. |
| Alto · Fragmentos e transparência consomem a GPU | Reduzir resolução recupera mais tempo que reduzir triângulos. Fumaça e folhagem dominam o perfil | Limitar área de partículas, recortar folhas, reduzir tufos e restringir a terceira camada do solo. Desligar detalhes invisíveis no macro. |
| Alto · Animação GPU derrapa, muda de pose na sombra ou solta a carga | O pé desliza parado, a arma atravessa o tronco, a sela pulsa ou a sombra tem outra silhueta | Sincronizar por distância, compartilhar amostra de pose em todos os passes e conferir uma passada, um disparo e uma entrega quadro a quadro. |
| Alto · Relevo desvia cliques e anéis | A célula sob o cursor muda entre os zooms ou a fundação deixa luz atravessar | Testes de ida e volta superfície → tela → célula, bordas em diferentes DPR, mesma triangulação para terreno e decal. |
| Alto · O catálogo completo estoura a memória | Cresce a residência após troca de fase, transcodificação ou restauração de contexto | Medir bytes efetivos, manter impostores disponíveis, cancelar uploads vencidos, descarregar detalhe fora de uso e provar dez ciclos estáveis. |
| Alto · Reconhecimento falha mesmo com bons modelos | Erros concentrados em moinho e padaria, aguilhada e ferrão, aliado e inimigo | Revisar massa, direção, recorte da arma, contraste e piso de pixels. Repetir teste cego antes de investir em materiais finais. |
| Médio · Pós destrói a leitura | Cal estoura, terra alaranjada engole o vermelho, amarelo some no capim, sombra pisca | Cartão de referência fixo, moldura escura nas cores claras, sombra alinhada ao texel e comparação sob chuva e seca sem alterar a exposição. |

**[Provável] Ordem de redução quando faltar margem.** Cortar pássaros e poeira decorativa, reduzir densidade de capim, brilho e reflexos, depois resolução da sombra e custo de AA. Preservar todas as unidades autorizadas, carga, direção, indicadores, visão, comandos e passo de simulação. Qualquer redução necessária para atingir a meta cria um resultado de perfil reduzido. A prova em qualidade base permanece pendente.

**[Certo] Decisão que encerra esta etapa.** O tema de 1930 foi escolhido. A implementação ainda depende de aprovação do operador. A autorização solicitada cobre somente a **Fase 0 · Vertical Slice de Look-Dev**. A escolha de câmera, o equipamento de referência e os limites de custo são propostas para validação. Esta proposta termina antes da implementação.
