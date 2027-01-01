# Piancó · Parecer independente de direção de arte

Equipe Piancó · Revisão cega por olhar31a

## Três prioridades

1. **P1 · Leitura da linha de frente.** Em longe, as barras verdes passam entre as lanças e os chapéus das duas primeiras filas. A cor ainda resolve a direção do ataque. Testar barras mais curtas para unidades sem seleção e manter a informação completa ao apontar.
2. **P2 · Sombras muito próximas da base.** Em detalhe, o chão junto às estacas do paiol parece contornado de cinza. Preservar o sol ao sul e alongar um pouco a projeção ao norte onde há espaço, sobretudo nos pés e mastros. Evitar copiar a diagonal solar da referência.
3. **P2 · Vegetação uniforme.** Em longe, o campo livre à direita do combate tem pequenos tufos muito parecidos. Intercalar manchas de solo exposto e grupos de capim de alturas distintas junto ao caminho.

## Julgamento artístico

**8,0/10.** O telhado duplo, o forno e a borda do açude dão à vila uma identidade reconhecível antes da leitura dos rótulos. A luta se entende pela cor e pelo movimento. Ao afastar a câmera, a variedade dos combatentes perde força mais depressa que a das construções. A nota artística expressa essa avaliação do conjunto, separada da média de **2,30/3** dos dez critérios.

Na campanha, em fases/fase-01-pianco-1366.png, o pergaminho informa a meta de derrubar o acampamento do Cabo Branco e o progresso de 0 de 2 prédios. Os comandos Acampamento e Reler cabem no painel. A névoa delimita a área revelada e o caminho central segue livre. Os cartões bloqueados têm contraste reduzido, com cadeados distintos. No modo livre, a leitura considera vias, oficinas e avisos. A ausência de missão é esperada.

| Critério | Nota | Captura | Observação |
|---|---|---|---|
| Composição | 3 | vila-1920.png | O açude acima das oficinas, os telhados duplos no centro e os roçados embaixo organizam o olhar como na referência, mesmo com mais casas no eixo vertical. |
| Silhueta | 2 | grande-1920.png | A montaria se distingue da infantaria pelo contorno, mas os braços com armas curtas se confundem nas fileiras mais densas. |
| Materiais | 3 | detalhe-1920.png | As telhas manchadas junto à água, as pontas soltas de palha e as fissuras no forno de barro sustentam o detalhe da referência mesmo na aproximação. |
| Luz | 2 | detalhe-1920.png | A sombra curta ao norte das bandeiras e dos pedestres acompanha a luz do sul, mas sob os beirais a faixa escura quase não indica a hora. |
| Pessoas | 2 | choque-1920.png | Chapéus, gestos e montarias variam entre os grupos, embora os combatentes com lâmina do centro à direita repitam o mesmo porte e inclinação. |
| Terreno | 2 | longe-1920.png | O caminho de terra corta a relva e muda de cor perto das pedras, mas os tufos de tamanho semelhante pontilham a área vazia mais regularmente que na referência. |
| Profundidade | 2 | vila-1920.png | As oficinas do fundo perdem contraste e a vegetação passa à frente da água, mas postes e paredes pouco se separam do chão à sombra. |
| Cor | 2 | vila-1920.png | O barro vermelho e o azul esverdeado do açude reproduzem a paleta, mas a palha e a estrada têm tons mais próximos entre si que no modelo. |
| Movimento | 3 | passo3-1920.png | Entre passo0 e passo5, cavaleiros à esquerda giram em momentos distintos, as lâminas avançam e recuam, e rastros, sombras dos projéteis e faíscas acompanham os golpes. |
| Leitura | 2 | longe-1920.png | A posição dos bandos e o acesso pelo flanco direito são imediatos, mas a sobreposição de barras e hastes exige procurar o portador de cada arma. |

## Evidência técnica

Three.js 0.180.0. A arquitetura aponta WebGL2 como único modo. Os registros do canvas confirmam WebGL 2.0 em Chromium 158, ANGLE com SwiftShader por software, sem troca de backend indicada. Vistas e sequência em 1920 × 1080 no perfil leve, campanha em 1366 × 768 à parte. Os seis quadros da mesma sessão vão dos passos 57 a 62. Permitem avaliar as poses e os efeitos, sem medir fluidez em tempo real.

Nos sete pares em perfil alto, a câmera tem inclinação de 42°, semente 20260920 e passo 29010. Os parâmetros de cada par só diferem na variante. A análise compara as regiões alteradas nas imagens. Os registros não especificam exposição numérica nem permitem confirmar o vetor solar exato, resposta em órbita ou estabilidade durante um deslocamento da câmera. A direção aparente das sombras é compatível com a orientação exigida.

| Técnica | Resultado | Evidência ou motivo de exclusão |
|---|---|---|
| proceduralNoise | Aprovada | Ao sul do milho e no fim da rua à direita, a terra ganha manchas irregulares de ocre sem apagar as fendas. |
| normalMapping | Aprovada | As ondulações das telhas junto ao açude ficam mais nítidas e a fachada de madeira sob a cumeeira dupla ganha relevo discreto. |
| roughnessMap | Aprovada | A chapa e os três recipientes da oficina inferior esquerda passam de cinzentos a prateados, com brilho mais concentrado que na telha e na palha. |
| ambientOcclusion | Aprovada | A abertura sob o telhado vermelho à frente do açude e as portas do prédio duplo escurecem por dentro, preservando os pilares. |
| softShadows | Aprovada | A borda serrilhada cede a uma penumbra curta sob o paiol à direita do forno. Os vãos entre os apoios continuam abertos. |
| subsurfaceScattering | Não se aplica | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Não se aplica | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Não se aplica | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Aprovada | Aparecem traços claros descontínuos sobre as ondas dos dois lados do telhado central, limitados à água. A margem permanece fosca. |
| volumetricFog | Não se aplica | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Não se aplica | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Aprovada | Na passagem indicada de ACES para AgX, a rua perde o amarelo intenso e os chapéus recuperam tons de palha. Ainda se leem as telhas e bandeiras vermelhas. |
