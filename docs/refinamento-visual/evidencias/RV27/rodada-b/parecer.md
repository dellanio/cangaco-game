# Piancó · Ferro e Mandacaru

**Parecer independente de critica_b sobre a cena da Equipe Piancó**

## Três prioridades

1. **P1 · Sombra dos imóveis.** Em vila-1920.png, compare o chão à direita dos galpões com a diagonal das sombras em referencia.jpg. A palha parece suspensa. Projetar a cobertura e os apoios na direção coerente com o sol ao sul, mantendo frestas e penumbra. Conferir o vão aberto no par softShadows.
2. **P1 · Separação dos planos.** Em detalhe-1920.png o guincho se funde ao açude e em vila-1920.png a oficina superior compete com o moinho inferior. Diferenciar os valores de água, madeira e telhado, preservar o contraste local mais forte nas áreas ativas e manter a névoa de guerra para sigilo.
3. **P2 · Leitura das classes em combate.** Em grande-1920.png os blocos são claros, mas em choque-1920.png e longe-1920.png armas e chapéus desaparecem na linha de encontro. Dar pesos de contorno diferentes a lanças, arcos e montarias e conferir o resultado sem ampliar. Preservar vermelho e azul.

## Nota artística de 6,0/10

A vila convence pela paleta de barro e palha, pelo desenho das oficinas e pelas miniaturas que correspondem ao mapa. A luz baixa e lateral da referência dá volume às ruas e reúne os edifícios em grupos. Na captura usual, o desenho dos telhados sustenta quase toda essa leitura. O minimapa quadrado perdeu as trilhas e a moldura circular da referência. A faixa de construção deixa a ação central livre.

A soma de 18 pontos em 30 corresponde a 1,80/3. O mínimo é 2,30. Dos sete controles aplicáveis, seis atendem na vista testada e um falha. As cinco exclusões seguem a direção de arte. Não há impedimento P0 visível. A revisão visual reprova esta versão.

## Evidência e limites

Comparei a referência e a vila lado a lado e examinei a tela inteira das cinco vistas. Nos seis quadros da mesma sessão, passos 57 a 62, os cavaleiros à direita se separam e voltam a se aproximar, enquanto faíscas surgem em pontos distintos do centro. A captura por passo permite avaliar poses e trajetórias, sem medir fluidez em tempo real.

A arquitetura fornecida identifica Three.js 0.180.0 e WebGL 2 como único modo. Os registros mostram WebGL 2 em Chromium 158 via ANGLE e SwiftShader, renderização por software a 1920 × 1080. As vistas e o movimento usam o perfil leve. Os sete pares usam o perfil alto, na câmera da vila, com a mesma semente e passo 29010. A luz e a exposição não têm registro independente. A referência não informa a câmera ou a hora exatas. As comparações de controles valem para a vista fixa fornecida. Deslocamento de textura em panorâmica, órbita do açude, luz rasante móvel e transição de cascatas exigem sequências próprias. Não houve inspeção do código, teste de GPU física, recuperação de contexto ou verificação independente de compilação nesta avaliação cega.

## Notas por critério

- **Composição · 2/3** em vila-1920.png. O açude organiza o miolo e as ruas ligam os grupos, mas a vila ocupa uma faixa central mais estreita e a margem superior esquerda perdeu o painel de objetivo que equilibrava a referência.
- **Silhueta · 2/3** em detalhe-1920.png. O telhado duplo no centro e o forno arredondado à direita têm contornos distintos, mas as oficinas retangulares junto ao açude dependem dos detalhes de fachada para se diferenciar.
- **Materiais · 2/3** em detalhe-1920.png. Palha fibrosa à direita, barro canelado no centro e tábuas da oficina se distinguem, embora o padrão escuro das telhas se repita até a cumeeira e as bases pareçam limpas demais.
- **Iluminação · 1/3** em vila-1920.png. Sob os galpões de palha à direita há uma faixa escura, mas os pilares e os imóveis quase não projetam sombra no terreiro, em contraste com as diagonais longas e nítidas da referência.
- **Pessoas · 2/3** em passo2-1920.png. Chapéus, armas, cavalos e poses de ataque variam entre indivíduos, embora os troncos dos combatentes no centro repitam proporções e a cadência visual das fileiras seja muito regular.
- **Terreno · 2/3** em detalhe-1920.png. As marcas de plantio abaixo da rua e as rachaduras do barro à direita têm escala convincente, mas a estrada clara termina abruptamente junto ao forno e a margem do açude forma degraus.
- **Profundidade · 1/3** em vila-1920.png. A sobreposição dos telhados contra a água sugere distância, mas a oficina do alto e o moinho de baixo têm contraste muito próximo e faltam sombras projetadas para separar os planos.
- **Cor · 2/3** em vila-1920.png. O ocre das ruas, o vermelho das telhas e o azul esverdeado do açude se aproximam da referência, mas a sombra quase da cor do chão reduz a separação entre luz quente e áreas frescas.
- **Movimento · 2/3** em passo2-1920.png. Nos passos 0 a 5 os cavaleiros da direita convergem em tempos diferentes e há golpes, projéteis e faíscas no centro, mas as montarias mudam de direção com pouca preparação visível.
- **Legibilidade · 2/3** em longe-1920.png. O confronto entre vermelho e azul e a trilha que chega por baixo são imediatos, mas as classes se confundem na linha de contato e o minimapa à esquerda mal mostra os percursos.

## Controles de realismo

- **proceduralNoise · atende**. À direita do paiol e na base dos pilares surgem manchas de terra mais escuras e grãos finos, sem repetição evidente sobre o leito rachado.
- **normalMapping · atende**. Ganham definição os canais das telhas junto ao forno e, em menor grau, os veios da madeira nas fachadas abaixo do açude, sem inversão evidente de relevo.
- **roughnessMap · atende**. Na oficina inferior esquerda a chapa cinza passa a refletir quase branco e as cubas ganham pontos claros, enquanto a palha segue fosca e o barro tem brilhos estreitos. A chapa perde detalhe.
- **ambientOcclusion · atende**. O fundo azulado sob o beiral junto ao açude escurece e o encontro dos pilares com o piso ganha contraste, sem halo claro aparente. O recesso fica quase preto.
- **softShadows · falha**. A sombra retangular anterior desaparece sob o paiol do centro inferior. Os vãos ficam livres, mas resta uma faixa preta sob o piso, quase sem penumbra projetada pelos pilares na terra.
- **subsurfaceScattering · não se aplica**. A câmera de estratégia não resolve pele translúcida nem folhas em contraluz.
- **planarReflection · não se aplica**. O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência.
- **waterCaustics · não se aplica**. O fundo lodoso não expõe receptores submersos de luz focalizada.
- **fresnelRim · atende**. No lado direito do açude aparecem cristas claras descontínuas seguindo a superfície, com intervalos de água azul e borda dos juncos preservada neste ângulo.
- **volumetricFog · não se aplica**. O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo.
- **emissiveBloom · não se aplica**. A referência diurna não apresenta emissores intensos com halos.
- **acesToneMapping · atende**. Na troca de ACES por AgX, a palha do alto perde o amarelo intenso, as paredes recuperam tons de cal e os rostos ficam menos alaranjados sem apagar o vermelho das bandeiras.
