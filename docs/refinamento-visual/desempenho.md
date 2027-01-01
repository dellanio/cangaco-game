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

## RV19 a RV28 · Piancó

Comparação com fef4e3f, mesma fase, semente, passo, inclinação, centro e zoom. Perfil leve. As amostras de heap registram memória JavaScript, sem medir memória da placa.

| Vista e largura | Chamadas | Triângulos | Texturas |
|---|---:|---:|---:|
| vila · 1366 | 15 → 15 | 122225 → 122549 | 19 → 20 |
| vila · 1920 | 15 → 15 | 183147 → 183963 | 19 → 20 |
| fixa · 1366 | 15 → 15 | 142294 → 143110 | 19 → 20 |
| fixa · 1920 | 15 → 15 | 182962 → 183778 | 19 → 20 |
| panorama · 1366 | 15 → 15 | 151659 → 152475 | 19 → 20 |
| panorama · 1920 | 15 → 15 | 176485 → 177301 | 19 → 20 |
| choque · 1366 | 12 → 12 | 180460 → 180460 | 19 → 20 |
| choque · 1920 | 13 → 13 | 217550 → 217550 | 19 → 20 |
| fase-04-boqueirao · 1366 | 11 → 11 | 104195 → 104195 | 19 → 20 |
| fase-04-boqueirao · 1920 | 11 → 11 | 105019 → 105019 | 19 → 20 |

No perfil alto, a vila em 1920 tem 16 chamadas e 198253 triângulos. Os controles de técnica repetem a cena e o instante, variando um termo por par. As sete imagens com o efeito restabelecido são idênticas. A metade de contato do atlas usa mais 294912 bytes R8 por cópia antes de custos do driver. O atlas inteiro ocupa 768 × 768 texels R8, ou 589.824 bytes. A RV18 não enviava sequer a metade de projeção à GPU. A correção acrescenta uma textura residente e não requer outra chamada de desenho. A textura é descartada por mundo e o cálculo é compartilhado pelo acervo.

Para as placas físicas, em máquina com as duas GPUs previstas, compilar com npm run build e npm run build:sertao e usar o medidor do projeto sem CANGACO_CHROMIUM em modo de emulação.

```sh
node tools/sertao/desempenho.mjs --placas rtx,radeon --corridas 5 --segundos 60 --saida test-output/rv26-placas
```

Verificação completa aprovada. Mundo original com 3682 testes aprovados e 53 ignorados. Mundo transladado com 3678 aprovados e 61 ignorados. WebGL 2 no Chromium com SwiftShader. Acesso à fonte externa indisponível no ensaio. Sem medição em GPU física ou teste humano prolongado. As estratégias percorrem a simulação e o navegador carrega os estados registrados. Os desfechos fotografados não comprovam uma partida inteira por gestos.
