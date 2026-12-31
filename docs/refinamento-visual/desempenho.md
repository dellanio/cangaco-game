# RV13 · Vila no passo 29010

Chromium 158, WebGL 2 por SwiftShader, escala 1, câmera 33,5 × 32 com 44 pixels por célula. A mesma cena de teste foi carregada nas duas versões. Após duas apresentações de aquecimento, oito quadros sincronizados por leitura de pixel. O ensaio passa de leve a alto. CPU é mediana de submissão, ciclo é tempo médio do ensaio. Heap JS é uma amostra, não VRAM. Abertura inclui esperas programadas da automação e vai até a primeira apresentação controlada.

|Tela|Versão|Perfil|Chamadas|Triângulos|CPU ms|Ciclo ms|Heap MB|Geometrias|Texturas|Abertura ms|
|---|---|---|---|---|---|---|---|---|---|---|
|1366|Base|leve|15|142552|1.5|2134|87.1|21|18|8254|
|1366|RV|leve|15|142552|1.5|1611|95.4|21|18|7859|
|1366|Base|alto|15|147004|1.4|2309|84.8|21|18|8254|
|1366|RV|alto|15|147004|1.3|1848|90.1|21|18|7859|
|1920|Base|leve|15|183976|1.5|2455|84.4|21|18|9548|
|1920|RV|leve|15|183976|1.4|2180|90.3|21|18|12902|
|1920|Base|alto|15|194488|1.2|3161|84.8|21|18|9548|
|1920|RV|alto|15|194488|1.3|2313|90.9|21|18|12902|

Nos dois perfis e resoluções, a vila manteve 15 chamadas, 21 geometrias e 18 texturas, com igual contagem de triângulos por par. A variação de heap JS entre base e revisão foi de 5,3 a 8,3 MB. Em 1920, a abertura medida foi de 9.548 para 12.902 ms. Em 1366, de 8.254 para 7.859 ms. O ciclo médio ficou menor nos quatro pares. Não há repetição suficiente para isolar o custo da aplicação da disputa por CPU. O ensaio curto em SwiftShader, com outras tarefas concorrentes, não permite concluir sobre FPS, estabilidade de longo prazo ou consumo de VRAM em GPU física. Foram testadas as dez aberturas, sem completar a campanha manualmente. Vitória e derrota foram induzidas. A rede foi testada localmente, sem partida pública entre dispositivos. A fonte remota opcional falhou no ambiente. A tipografia local e a reserva permaneceram utilizáveis.

Build de avaliação 2f14f2ab. Verificação completa aprovada. Suíte normal com 3.653 testes aprovados e 53 ignorados. Suíte transladada com 3.649 aprovados e 61 ignorados. Inclui saves, sigilo, campanha, rede com dois clientes WebSocket em servidor local e confrontos de até mil soldados na verificação de orçamento. As oito checagens de fontes também passaram. Nas capturas do jogo, arrasto pelas quatro direções, combate de 60 contra 60 e 96 contra 96, primeira onda no passo 2800 e seca no 4200.
