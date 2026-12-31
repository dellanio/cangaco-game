# Piancó • Segunda auditoria visual independente

A referência artística é `referencia.jpg`. A abertura é `vila-1920.jpg`. A aproximação de `centro-1920.jpg` permite comparar as casas em escala semelhante à referência. `fixa-1920.jpg` é apenas controle de zoom manual.

## Sete técnicas no enquadramento da vila

Comparei `controles/ref.png` com cada arquivo da mesma pasta. A repetição `ab0.png` é idêntica nos três canais de cor. A área na tabela conta os pixels cuja média das diferenças absolutas nos canais RGB chegou a pelo menos 3 níveis em 255, de um total de 2.073.600 pixels. O tamanho da área indica onde há mudança e não atribui mérito ao resultado.

| Técnica • controle | Área em pixels | O que muda e o que vale preservar |
| --- | ---: | --- |
| Poeira • ab1 | 954.354 | A terra junto ao milho à direita ganha manchas avermelhadas e disfarça a transição clara para a estrada. As fissuras seguem legíveis. Manter a intensidade. |
| Normais • ab2 | 220.531 | Na oficina com três recipientes metálicos, à esquerda embaixo, o relevo separa as canaletas de cerâmica e quebra o brilho liso do telhado do controle. Manter. |
| Rugosidade variável • ab3 | 44.268 | Na mesma oficina mudam pequenos brilhos ao longo das telhas. O benefício é sutil na escala usual e não resolve a repetição das linhas de desgaste. Prioridade menor. |
| Oclusão do material • ab4 | 183.774 | A empena ganha contorno e os vãos sob o telhado próximo aos potes escurecem. A separação entre parede e cobertura melhora, mas a faixa preta continua escondendo a parede posterior. Suavizar só os vãos mais profundos. |
| Direcional e prolongamento • ab7 | 101.285 | A direcional (ab5, 60.344) marca vãos, roda do moinho e pessoas. O prolongamento (ab6, 47.671) escurece o solo atrás da mina e entre paiol e curral. Os efeitos se sobrepõem. Preservar o norte e aproximar o contorno projetado da estrutura real. |
| Céu rasante • ab9 | 10.818 | A água entre guincho e bandeira ganha reflexos claros e frios. O desenho ondulado se repete por toda a faixa e contrasta mais que na referência. Reduzir a regularidade e concentrar o brilho em poucos trechos. |
| AgX comparado com ACES • aces | 1.650.042 | ACES torna o barro alaranjado, a terra amarela e as bandeiras quase vermelhas puras. AgX mantém a separação da palha e do chão e se aproxima mais da referência. Manter AgX. |

**Controle complementar.** A projeção dos juncos (ab8, 6.110 pixels) escurece a superfície sob os tufos da margem superior. O efeito é localizado e ajuda a ligar os juncos à água.

## Revisão dos três P1

1. **Luz e contato • melhora parcial, P1.** O eixo norte exigido por K-ARTE-LUZ-E-TAIPA explica a ausência da diagonal para a direita da referência. Essa diferença estética é aceitável. O problema que resta é a forma da sombra. Na mina à esquerda, a armação vazada projeta um bloco quase inteiro. No curral abaixo do paiol, a terra escurece até o limite retangular do recinto. O efeito fica particularmente claro em `vila-1366.jpg`. Ajustar a silhueta e a densidade da projeção conforme a altura e a abertura da construção, mantendo o eixo norte sem deslocamento lateral. Os pés e as bases têm contato, mas a luz por si só ainda não comunica a hora com a clareza da referência.
2. **Espaço entre volumes • ganho claro, ajuste residual P2.** A água está visível de ponta a ponta atrás do guincho e da oficina nas duas aberturas. O guincho se recorta melhor contra o azul. O telhado central ainda intercepta a margem próxima, a chaminé encosta no marcador de pausa e a oficina se sobrepõe à fachada azul. As ruas e a fileira inferior inteira cabem acima das cartas. A vila ainda é mais compacta e vertical que a referência.
3. **Distância e limite da câmera • resolvido nas vistas avaliadas da vila.** O terreno chega à borda esquerda em `panorama-1920.jpg`. Em `vila-1366.jpg`, a alvenaria da construção em U, as duas chaminés e os juncos são reconhecíveis. O fundo perde contraste sem apagar os edifícios. Ainda há perda de detalhe fino no moinho e na oficina junto à água, aceitável nessa escala.

**P0.** Nenhum bloqueio de leitura nas vistas avaliadas. Os elementos principais permanecem identificáveis.

**P2 adicionais.** Variar as árvores secas de galhos bifurcados e o desgaste repetido nos telhados. O minimapa plano e quadrado dentro da moldura circular perde os caminhos e o detalhe da referência. A barra superior de recursos aparece na fase 04, enquanto a vila usa o painel compacto à esquerda. Na batalha, reduzir a sobreposição dos símbolos às armas na primeira fileira.

## Movimento e combate

`passo0-1920.jpg` a `passo6-1920.jpg` cobrem os instantes 57 a 63 da simulação, seis intervalos de 100 ms. As armas giram em fases distintas, o impacto aparece em dois soldados no passo 2 e muda de alvo depois. O cavaleiro vermelho logo atrás conserva quase a mesma pose. A sequência mostra reações independentes e não comprova fluidez em tempo real. Não há comparação temporal direta com a referência estática.

Em `grande-1920.jpg` e `longe-1920.jpg`, as duas formações e os flancos se distinguem pelas cores, mas os símbolos e barras se confundem com braços e armas no centro do choque. Os instantes são 44 e 62, respectivamente. A comparação entre eles não isola a alteração de zoom.
