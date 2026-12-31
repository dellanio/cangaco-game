# Piancó • Terceira auditoria visual independente

A imagem do operador é `referencia.jpg`. A abertura é `vila-1920.jpg`, a aproximação para comparar os edifícios é `centro-1920.jpg` e a vista `fixa` é apenas controle histórico de zoom. O parecer se baseia nas capturas, sem inspeção do código.

## Decisões sobre as sete técnicas

Comparei cada controle com `controles/ref.png`. A repetição `ab0.png` é idêntica em RGB. A coluna de área informa quantos dos 2.073.600 pixels têm média das diferenças absolutas entre canais RGB de ao menos 3 níveis em 255. A área não mede mérito visual nem custo de renderização. P2 identifica acabamento pendente. “Sem ressalva” indica que a comparação não motivou ajuste da técnica.

| Técnica • controle | Área em pixels | Decisão | Gravidade e evidência |
| --- | ---: | --- | --- |
| Poeira • ab1 | 980.201 | Manter | Sem ressalva. Junto ao milho à direita do paiol, a terra fica mais avermelhada e a transição clara menos uniforme. As fendas permanecem visíveis. |
| Normais • ab2 | 222.119 | Manter | Sem ressalva. Sobre os três recipientes metálicos na oficina inferior esquerda, os canais de cerâmica recuperam nervuras e o telhado perde a aparência lisa. |
| Rugosidade variável • ab3 | 48.163 | Manter com prioridade menor | P2. Na mesma oficina, há brilho mais irregular nas telhas, discreto no conjunto. Variar também a localização das faixas de desgaste, ainda repetidas. |
| Oclusão do material • ab4 | 184.903 | Ajustar localmente | P2. As quinas do forno e a junção de parede e telhado ganham volume. Sob os beirais dos paióis, a soma com a sombra direta deixa faixas quase pretas. Preservar mais detalhe da parede nesses vãos. |
| Direcional, contato e prolongamento • ab7 | 123.735 | Manter as máscaras e o eixo norte | P2 residual. A direcional (ab5, 62.400) separa os vãos, os raios da roda e a trave do guincho. O controle sem máscaras projetadas e sem prolongamento humano (ab6, 74.960) mostra retângulos no curral e sob o paiol, além de pés menos ancorados. Os efeitos se sobrepõem. Ajustar apenas o contato fino dos postes. |
| Céu rasante • ab9 | 10.141 | Ajustar a intensidade | P2. Os reflexos frios recortam a superfície atrás do guincho. Ao contrário da referência, as ondas claras ocupam quase toda a largura de modo repetitivo. Concentrar os reflexos em áreas menores. |
| AgX comparado com ACES • aces | 1.650.747 | Manter AgX | Sem ressalva. Em ACES a palha e o milho amarelam, a terra alaranjada perde contraste com o telhado e as bandeiras ficam saturadas. AgX aproxima esses tons da referência. |

**Complemento da água.** Manter a projeção dos juncos. Em `ab8.png`, 6.580 pixels alcançam o limiar. Sem a projeção, os tufos da margem superior à direita da bandeira parecem separados da superfície.

## Verificação do contato com o terreno

Em 1920, com as máscaras ativas, a terra continua clara entre as estacas do curral, sob os pilares do paiol e nos intervalos da armação da mina. No controle ab6 aparecem placas escuras que preenchem os vãos. O teste altera também o prolongamento humano, por isso a diferença total não pode ser atribuída apenas às malhas.

| Recorte em pixels, origem no canto superior esquerdo | Pixels que atingem o limiar em ab6 |
| --- | ---: |
| Mina • x 455, y 480, 150 × 120 | 2.640 |
| Guincho central • x 795, y 435, 72 × 108 | 1.406 |
| Curral • x 1010, y 738, 170 × 108 | 6.930 |

A projeção para o norte sem desvio lateral atende à premissa de K-ARTE-LUZ-E-TAIPA. A diferença em relação à diagonal da referência é estética. O contato dos postes ainda é tênue e a luz isolada não permite distinguir a hora com segurança.

## Gravidade e verificação em outras escalas

**P0 • Nenhum bloqueio visível.** A abertura mantém os caminhos livres. As duas formações de combate são identificáveis tanto a 1366 como a 1920.

**P1 • Encerrado nas duas resoluções.** Em `vila-1366.jpg`, é possível ver terra clara entre o cocho e a cerca, sob o paiol e junto à armação da mina. A placa escura não reaparece com a redução de detalhe. Os juncos são reconhecíveis, a vila permanece dentro da área útil e o terreno de `panorama-1920.jpg` alcança a borda esquerda.

**P2 • Três diferenças prioritárias diante da referência.**

1. Preservar a sombra estreita nos pés dos pilares, em especial no paiol de `vila-1366.jpg`. Em 1920, as bases se distinguem melhor, mas alguns vãos sob o beiral ficam pretos.
2. Suavizar a repetição de reflexos no açude e de desgaste nas telhas, mais evidente em `centro-1920.jpg`.
3. Separar visualmente a oficina diante do açude da fachada azul. Em `vila-1920.jpg`, também há pouca folga entre o marcador de pausa e a chaminé. O menu inferior preserva a rua. O mapa quadrado apresenta menos caminhos que a bússola da referência.

## Movimento e limites

Os sete quadros de `passo0-1920.jpg` a `passo6-1920.jpg` cobrem os instantes 57 a 63, em intervalos de 100 ms de simulação. O golpe e a reação variam por soldado. No passo 2, dois combatentes vermelhos recebem impactos e os braços dos adversários recuam em momentos diferentes. O cavalo logo atrás permanece quase imóvel. As imagens não medem fluidez em tempo real.

As vistas `grande-1920.jpg` e `longe-1920.jpg` registram os instantes 44 e 62, respectivamente. A comparação não isola a mudança de zoom. As cores separam as fileiras, mas símbolos e armas ainda se sobrepõem no encontro das tropas.
