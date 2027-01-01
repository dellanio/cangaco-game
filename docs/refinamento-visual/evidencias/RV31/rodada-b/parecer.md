# Piancó · Parecer independente de direção de arte

Autoria da cena por Equipe Piancó. Revisão cega por olhar31b.

## Três prioridades

1. **P1 · Leitura no corpo a corpo.** Em choque e longe, as barras verdes ficam entre chapéus de fileiras diferentes. As pontas das lanças cruzam esses sinais. Priorizar as barras das unidades selecionadas e feridas quando duas se aproximarem. Conferir se ainda se reconhece o alvo de cada golpe em passo3.
2. **P2 · Peso das sombras.** Em detalhe, o chão sob os cavaletes ganha manchas quase tão largas quanto as pedras. O par de sombras confirma que o filtro amplia o contato. Reduzir o raio junto ao pé dos apoios finos e preservar a penumbra ao fundo. Manter o sol ao sul e a sombra ao norte, mesmo onde a referência projeta em diagonal.
3. **P2 · Repetição na caatinga.** Em longe, à direita do confronto, as ilhas de pedra rachada e o capim se repetem no descampado. Variar a borda dos afloramentos e agrupar o capim conforme o relevo, mantendo as trilhas livres.

## Resultado

**Nota artística de 7,5/10.** A vila tem identidade própria. O armazém de duas cumeeiras, o forno e a palha contam para que servem as construções antes de se ler o menu. A principal perda em relação a referencia.jpg é o volume da luz no chão. A luta mantém a distinção entre os bandos, mas exige mais atenção para acompanhar indivíduos.

**Aprovado no limite de 2,30/3**, com 23 pontos em 30, sem zeros. Sete técnicas passaram e cinco ficaram fora do plano por motivos individuais. A geração e a verificação de 07-visual-gate.md retornaram código 0.

| Critério | Nota | Captura | Observação |
|---|---:|---|---|
| Composição | 3 | vila-1920.png | As ruas claras emolduram o armazém e a Casa do Coronel sob o açude, tal como na referência, com a vila mais centralizada e o menu abaixo das últimas casas. |
| Silhueta | 2 | grande-1920.png | A cavalgadura, a lança e o chapéu largo recortam funções diferentes, mas na primeira fila as armas atravessam o contorno do vizinho e os infantes pequenos dependem da cor. |
| Materiais | 3 | detalhe-1920.png | O desgaste segue as fiadas das telhas, as pontas da palha se desfazem junto ao beiral e as juntas de pedra quebram o brilho na fachada, com mais contraste que na referência. |
| Iluminação | 2 | detalhe-1920.png | O sol ao sul deixa as fachadas legíveis, mas as manchas densas nos pés dos cavaletes dominam a projeção ao norte e enfraquecem a sensação de hora do dia. |
| Pessoas | 3 | passo3-1920.png | Além dos moradores de chapéu vistos na referência, há soldados com intenção distinta em cena, da estocada no centro ao tiro da retaguarda e à manobra a cavalo na direita. |
| Terreno | 2 | longe-1920.png | O leito dos caminhos interrompe o capim e as áreas rachadas, mas se repetem manchas claras de pedra e tufos quase idênticos na faixa à direita da tropa. |
| Profundidade | 2 | vila-1920.png | A fileira atrás do açude perde contraste e o cais se sobrepõe à água, mas o recorte escuro dos apoios na frente comprime a distância entre casas e chão. |
| Cor | 2 | vila-1920.png | O barro vermelho, a palha dourada e a água azul-esverdeada recuperam a paleta da referência, embora o contraste frio se concentre na água e falte às áreas abertas de sombra. |
| Movimento | 2 | passo5-1920.png | De passo0 a passo5 os cavaleiros convergem pela direita e os golpes alternam com os disparos, mas os impactos em estrela se repetem sem uma reação secundária clara de tecido ou poeira. |
| Legibilidade | 2 | choque-1920.png | Os uniformes e as bases identificam os dois bandos na estrada aberta, mas é preciso conferir a qual soldado pertence cada barra na linha de contato. |

## Campanha em 1366 × 768

Em fases/fase-01-pianco-1366.png, a ordem de derrubar o acampamento do Cabo Branco e o progresso de 0 de 2 prédios cabem no pergaminho. Acampamento e Reler estão separados. A estrada entre as casas e a tropa fica livre. Os cadeados distinguem as opções bloqueadas, com contraste baixo nos custos dessas cartas. A névoa encobre o território desconhecido. O modo livre foi avaliado sem exigir objetivos de campanha.

## Controles WebGL2

Cada linha aplicável compara as variantes antes e depois da mesma técnica no perfil alto, na vila a 42°, semente 20260920 e passo 29010. Os nomes dos pares estão em visual-gate.json.

| Técnica | Resultado | Evidência ou justificativa |
|---|---|---|
| proceduralNoise | Passou | O chão à direita do milharal ganha variações de pó e barro em manchas pequenas e largas sem apagar as fendas ou criar uma grade visível. |
| normalMapping | Passou | Na bodega à esquerda da água, sulcos e lombadas das telhas ganham contraste e as traves mostram veios leves, sem inversão evidente nos encontros. |
| roughnessMap | Passou | Na oficina inferior esquerda a chapa sobre o telhado e os três recipientes metálicos ganham reflexos claros localizados, enquanto a palha vizinha continua fosca. |
| ambientOcclusion | Passou | Escurecem o fundo do vão do paiol e a junta da casa ao lado do forno, sem halo novo no terreno. O contorno externo escuro já existe na primeira imagem. |
| softShadows | Passou | O recorte serrilhado sob a palha dá lugar a uma penumbra contínua. Os vãos permanecem abertos e os pilares tocam o chão, ainda com manchas largas nos pés. |
| subsurfaceScattering | Excluída | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Excluída | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Excluída | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Passou | Faixas claras descontínuas surgem entre o cavalete e os juncos à direita no açude. A margem terrosa preserva sua cor. |
| volumetricFog | Excluída | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Excluída | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Passou | Na passagem de ACES para AgX, a palha perde o amarelo intenso e a estrada volta ao creme, com fibras e chapéus mais legíveis. Os rostos são pequenos demais para julgar nuances de pele. |

## Alcance

A arquitetura indica Three.js 0.180.0 e somente WebGL2. O build registra b7a8857e1abc7d04715e73b804c3f5346f5903d6 com alterações locais. Os metadados confirmam WebGL 2.0 em Chromium 158 via ANGLE e SwiftShader por software, sem troca de API observada. As vistas e a sequência usam o perfil leve em 1920 × 1080. A campanha menor é uma verificação complementar.

Os seis quadros mostram os passos 57 a 62 da mesma sessão. Permitem avaliar as poses e a ordem das ações. Não medem fluidez em hardware real. Os controles fixos também não demonstram estabilidade durante uma órbita completa, transições de sombra em movimento ou recuperação de contexto. A orientação é compatível com a sombra acima dos soldados vermelhos em passo0. A imagem isolada não mede a posição exata da fonte.
