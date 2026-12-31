# Piancó • Auditoria visual independente

A referência artística é `referencia.jpg`. O controle técnico é `controles/ref.png`, com os efeitos ativos. O segundo render `ab0.png` repete integralmente o RGB do controle. A comparação considera 2.073.600 pixels por quadro. A coluna de área conta pixels em que a média das diferenças absolutas entre os três canais RGB chega a pelo menos 3 níveis em 255. Esse limiar descreve a distribuição do efeito e não mede qualidade perceptiva.

## Sete técnicas

| Técnica e controle | Pixels acima ou no limiar | Leitura visual e decisão |
| --- | ---: | --- |
| Poeira • ab1 | 935.070 | À direita do paiol junto ao milho, a poeira ativa puxa a terra para o vermelho e reduz as manchas claras. Os galhos e fissuras continuam visíveis. Manter a variação e evitar reforço global. |
| Normais • ab2 | 234.797 | Na água do telhado acima dos potes, as canaletas recuperam linhas de luz e sombra. Sem o efeito os relevos ficam lavados. Manter, revendo as faixas escuras transversais que se repetem em vários telhados. |
| Rugosidade variável • ab3 | 52.012 | A principal diferença aparece no brilho das telhas da mesma casa. Na tela completa mal se distingue do controle. Manter se o custo permitir. Evitar contar essa mudança como correção da repetição na palha. |
| Oclusão do material • ab4 | 230.497 | A quina sob a varanda e a base da alvenaria da casa azul ganham contraste. O vão sob o telhado à esquerda do açude chega a preto, perdendo detalhe. Reduzir ali a soma com a sombra direta. |
| Sombra direcional e prolongamento • ab7 | 84.408 | Sem a direcional (ab5, 75.083), vê-se a parede de fundo do paiol. Sem o prolongamento (ab6, 12.366), a mudança é discreta ao lado da roda e do trabalhador. Na imagem ativa a sombra se concentra sob o volume, bem aquém da diagonal à direita da referência. Rever orientação, alcance e preenchimento. Os totais individuais se sobrepõem. |
| Céu rasante • ab9 | 4.809 | Com o céu, as manchas claras na faixa de água entre o guincho e o telhado ficam mais claras e frias. O efeito é local e preserva o azul esverdeado. As bordas leitosas ainda deixam a margem pouco definida. |
| AgX comparado com ACES • aces | 1.648.140 | ACES amarela fortemente palha, milho e estrada, além de saturar bandeiras. AgX preserva os tons de barro e palha da referência. Manter AgX. |

A projeção dos juncos (ab8, 3.392 pixels no limiar ou acima) escurece trechos pequenos da margem, sobretudo do lado direito. É complementar ao céu. O telhado à frente encobre boa parte da superfície e limita o ganho visível.

## Três problemas prioritários

1. **P1 • Luz e contato.** No armazém de duas águas e na olaria de `centro-1920.jpg`, quase toda a sombra cai sob o edifício. Na referência, uma faixa diagonal de sombra separa cada fachada da rua e aparece também nos trabalhadores. Comparar novamente as mesmas duas fachadas após ajustar o sol e abrir os vãos escuros.
2. **P1 • Espaço entre volumes.** Em `vila-1920.jpg`, o guincho e o telhado diante do açude deixam apenas uma fita azul visível. No alto, o ícone de pausa e a chaminé disputam a varanda. Preservar espaço visível entre margens, equipamentos e telhados. Na abertura, manter a rua inferior acima das cartas.
3. **P1 • Distância.** Em `vila-1366.jpg`, os edifícios superiores desbotam e os juncos viram pontos. Em `panorama-1920.jpg`, há uma faixa escura de cerca de 50 px à esquerda, com um pequeno tufo fora da terra. Conferir os limites de câmera e preservar o contorno da vegetação ao simplificá-la.

**P0 • Bloqueios.** Nenhum visível nas capturas. A vila, os caminhos principais e os dois bandos permanecem localizáveis. Isso não testa comandos ou desempenho.

**P2 • Acabamento.** Variar os tufos repetidos, as árvores secas bifurcadas e as manchas dos telhados. Rever o mapa quadrado de cores planas dentro da moldura circular e o painel compacto de recursos à esquerda, que diferem da bússola e da barra superior da referência. A barra superior já aparece em `fase-04-boqueirao-1920.jpg`. Conferir a leitura da frente de combate com menos sobreposição de barras e marcadores.

## Alcance da comparação

A abertura avaliada é `vila-1920.jpg`. O enquadramento de `centro-1920.jpg` aproxima a escala das casas da referência. A vista `fixa` é apenas controle manual. As telas de 1366 mostram a vila, o centro, o panorama e o choque em outra escala. Em `grande-1920.jpg` e `longe-1920.jpg`, a linha de contato permanece nítida pela cor, mas as armas e as bases se confundem no flanco esquerdo. Esses dois quadros representam instantes distintos, 44 e 62, e não isolam o efeito do zoom.

A sequência `passo0-1920.jpg` a `passo6-1920.jpg` cobre os instantes 57 a 63 da simulação, com seis intervalos de 100 ms. Ela evidencia golpes e reações independentes. Não permite medir fluidez em tempo real nem avaliar um ciclo completo de caminhada. A referência estática não oferece comparação temporal.
