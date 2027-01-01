# Piancó · Ferro e Mandacaru

Arte da Equipe Piancó · Avaliação independente de rv29_final

**Nota artística de 7,5/10.** A vila tem identidade própria e se reconhece de imediato pelo desenho das oficinas. Perde para a referência sobretudo na sensação de volume e no comportamento dos grupos. A média da rubrica ficou em **2,10/3**, abaixo dos 2,30 exigidos, sem zeros. As sete técnicas aplicáveis passaram na comparação visual.

## Três maiores problemas

1. **P1 — A vila parece mais plana.** Em detalhe-1920.png, o barril, o forno e a varanda quase não projetam sombra visível além da base. A referência separa os volumes com sombras laterais largas. Manter o sol ao sul e a projeção ao norte. Experimentar mais contraste entre os planos dos telhados e aprofundar a sombra sob os beirais, preservando a leitura dos vãos.
2. **P1 — Perde-se a ação individual no choque.** À esquerda em choque-1920.png, as lanças se cruzam sobre os chapéus. De passo0 a passo5, os cavalos centrais quase não acompanham o gesto dos cavaleiros. Variar a posição de repouso das armas e o apoio das montarias e conferir se o primeiro ataque se distingue à distância.
3. **P2 — O solo denuncia a geometria.** A margem junto ao cavalete forma uma ponta em detalhe-1920.png. Em longe-1920.png os barrancos têm bordas de espessura parecida. Interromper a linha com barro úmido, erosão e pequenos tufos nos pontos de transição.

## Leitura da mesa

Em vila-1920.png o açude ocupa o centro de uma malha mais densa que a da referência. O mapa quadrado mantém a orientação e as categorias deixam a rua principal livre. A ausência de missão no modo livre é coerente. Em fases/fase-01-pianco-1366.png, a meta do Cabo Branco, a contagem e o botão de localização aparecem juntos. As cartas bloqueadas tomam parte considerável do rodapé, sem cobrir a tropa ou o caminho central. A névoa escura delimita o território desconhecido. Uma captura estática não comprova o sigilo durante deslocamentos.

## Notas por critério

| Critério | Nota | Imagem | Comparação |
|---|---:|---|---|
| Composição | 2 | vila-1920.png | O açude e a rua enquadram o miolo da vila, mas o conjunto ficou mais compacto e a fileira de cima quase toca a barra de recursos. |
| Silhueta | 3 | detalhe-1920.png | Como na referência, o telhado duplo, o frontão da varanda, o forno bojudo e o cavalete junto à palha identificam as funções mesmo sem ler cores. |
| Materiais | 2 | detalhe-1920.png | A palha fibrosa contrasta com as fiadas de barro e a pedra da varanda. As faixas escuras dos telhados e os anéis do forno parecem mais desenhados que na referência. |
| Luz | 2 | detalhe-1920.png | Os apoios têm contato e vê-se a madeira à sombra. Com sol ao sul, as sombras ao norte ficam em parte ocultas pelas próprias coberturas, reduzindo a sensação de altura. |
| Pessoas | 2 | detalhe-1920.png | O cascalho da rua, as rachaduras e os sulcos distinguem usos do chão. A margem junto ao cavalete tem quinas mais marcadas que a borda de lama da referência. |
| Chão | 2 | passo3-1920.png | O cavaleiro claro atrás da primeira linha e os infantes de lança assumem poses distintas, mas os combatentes do flanco direito repetem o porte e o chapéu mais que os moradores da referência. |
| Profundidade | 2 | longe-1920.png | As casas no alto perdem contraste em relação às tropas e a mata se sobrepõe ao caminho. Os barrancos ainda parecem faixas estreitas e oferecem pouca pista de desnível. |
| Cor | 2 | vila-1920.png | A cerâmica avermelhada e a palha dourada enquadram a água azul-esverdeada como no alvo. Há menos diferença de temperatura entre áreas iluminadas e abrigadas. |
| Movimento | 2 | passo2-1920.png | De passo0 a passo5, as lanças giram à esquerda e a infantaria à direita recua em tempos diferentes sob os impactos. As montarias centrais ficam rígidas e há pouca reação secundária do traje. |
| Legibilidade | 2 | grande-1920.png | Os bandos e a abertura entre fileiras saltam aos olhos sem obstrução da interface. No contato em choque-1920.png, lanças e chapéus se confundem no lado esquerdo. |

## Verificação WebGL2

Three.js 0.180.0 segundo arquitetura.json. WebGL2 é o único modo previsto e foi observado no Chromium com ANGLE e SwiftShader. As vistas de jogo e os seis passos consecutivos de 57 a 62 usam o perfil leve. Os sete pares usam o perfil alto na vila, passo 29010. A tabela compara antes e depois na câmera fornecida. As exclusões seguem a direção de arte.

| Técnica | Resultado | Observação |
|---|---|---|
| proceduralNoise | Passou | A rua junto ao cavalete e o barro à esquerda ganham manchas de poeira de tamanhos diferentes, sem grade evidente. |
| normalMapping | Passou | Os canais das telhas acima do balcão junto ao açude ficam mais definidos, com relevo também nas tábuas sob a cumeeira dupla. |
| roughnessMap | Passou | A chapa à esquerda da roça clareia e os aros dos recipientes concentram brilhos estreitos, enquanto a palha vizinha segue fosca. |
| ambientOcclusion | Passou | O fundo sob o balcão do açude escurece bastante, os pilares permanecem visíveis e os degraus ganham contato sem halo claro. |
| softShadows | Passou | O vão sob a varanda e os pés do cavalete ganham sombra com penumbra. Na cerca de estacas a sombra se difunde cedo, mas o contato permanece. |
| subsurfaceScattering | Não se aplica | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Não se aplica | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Não se aplica | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Passou | Surgem reflexos claros descontínuos nas ondulações dos dois lados da bandeira, sem apagar a margem ou a silhueta dos juncos. |
| volumetricFog | Não se aplica | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Não se aplica | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Passou | Na passagem de ACES para AgX, o amarelo da estrada recua e a palha recupera meios-tons. O chapéu claro e o rosto junto ao cavalete preservam contornos. |

Os pares fixos demonstram mudanças visuais. Não permitem confirmar a estabilidade em panorâmica, a resposta a uma órbita ou a luz móvel. A comparação diurna usa a vista da vila por proximidade de enquadramento. A imagem de referência não documenta hora ou parâmetros exatos da câmera. A amostra não certifica desempenho, compilação ou outros dispositivos.
