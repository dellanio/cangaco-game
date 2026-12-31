# RV17 · A vila com a mesa de construção aberta

Base de comparação [RV16](https://github.com/dellanio/cangaco-game/commit/c675b492bc898774671db313f29e77a8b86427a5). Na última leitura, **20/30**. A exigência de RV14 permanece em 23/30, sem zeros, sem P0 ou P1 e com todas as técnicas aplicáveis aprovadas.

Aprovação visual pendente. As sete técnicas passaram, sem P0 ou P1. Restam três P2 sobre as telhas, a margem e o enquadramento.

## Cinco frentes

1. **Enquadramento.** A mesa mede o espaço disponível na primeira abertura e enquadra os lotes já construídos do jogador. O cálculo exclui os adversários. A navegação manual tem prioridade. A versão compacta da mesa em telas grandes permite preservar mais área vertical.
2. **Oficinas.** A pedreira tem tripé e carga suspensa, a casa do pescador tem rede e empena, o curtume tem varal e cobertura assimétrica, o lenhador tem toras e a oficina de armas tem alpendre e lanças. Os cinco modelos e ícones foram gerados novamente. A prancha de perfis compara as malhas sem cor.
3. **Materiais.** As juntas das telhas, a sobreposição da palha e o polimento das superfícies de madeira respondem à orientação da peça. O detalhe da telha diminui quando os canais ficam menores que alguns pixels.
4. **Luz e volume.** A câmera automática passa a 45°. A altura das peças de construção aumenta 21% nos passes de cor e sombra e as placas acompanham a elevação. A luz refletida do solo ajuda a separar tábuas sob os beirais. O sol mantém 57,5° e sombra ao norte, o que limita a aproximação da luz lateral da referência.
5. **Margens e profundidade.** A distância da água modifica porte e cor dos juncos. O giro independe do tamanho e a variação usa a célula como semente. A névoa de distância foi reduzida. O sigilo da simulação continua independente desse efeito.

## Revisões da mesma referência

- [Primeira](parecer-1.md) · 19/30. A escala reduzia a leitura das fachadas e da rua sul. [Controles](tecnicas-1.md).
- [Segunda](parecer-2.md) · 20/30. A rua ficou visível. A perda de detalhe sob as coberturas motivou o estudo de luz refletida. [Controles](tecnicas-2.md).
- [Terceira](parecer-3.md) · [Controles e prioridades](tecnicas-3.md).

## Protocolo

[Dez pares](pares.json) em 1366 × 768 e 1920 × 1080. A vila no passo 29.010 mede o enquadramento automático. A vista fixa recupera a câmera histórica da RV16, inclusive o recorte inferior. Esse controle, o panorama, Boqueirão e o choque permitem comparar as mesmas câmeras. O custo de um quadro inclui desenhos e triângulos. A sequência de combate cobre dois segundos em 21 amostras espaçadas por 100 ms de simulação.

| Cena | Largura | Desenhos RV16 → RV17 | Triângulos RV16 → RV17 |
|---|---:|---:|---:|
| vila | 1366 | 15 → 15 | 142828 → 116659 |
| vila | 1920 | 15 → 15 | 184252 → 181089 |
| fixa | 1366 | 15 → 15 | 142828 → 140236 |
| fixa | 1920 | 15 → 15 | 184252 → 180904 |
| panorama | 1366 | 15 → 15 | 148569 → 149601 |
| panorama | 1920 | 15 → 15 | 173395 → 174427 |
| choque | 1366 | 12 → 12 | 180460 → 180460 |
| choque | 1920 | 13 → 13 | 216628 → 217012 |
| fase-04-boqueirao | 1366 | 11 → 11 | 102009 → 102037 |
| fase-04-boqueirao | 1920 | 11 → 11 | 104373 → 104457 |

[Controles do perfil alto](controles.json) em 1920 × 1080 com a mesma câmera e relógio. A repetição ab0 mede a variação residual. ab1 a ab4 retiram poeira, normais de detalhe, rugosidade variável e oclusão do material, uma de cada vez. ab5 desliga a sombra direcional, ab6 o prolongamento e ab7 ambos. ab9 retira o reflexo rasante do céu. ACES é a alternativa ao AgX.

[Campanha](campanha.json) com dez aberturas em cada resolução, no passo zero e com verificação dos quatro cantos. A amostra não cobre a conclusão das missões. Em teste separado, a câmera manual conservou 50 pixels por célula e os centros dos 15 controles responderam ao teste de ponteiro em ambas as resoluções. O Chromium usou WebGL 2 via SwiftShader e fonte de reserva porque o acesso à fonte externa falhou. FPS em placa física permanece sem medição.

## Direção artística proposta para a próxima comparação

A última leitura encerrou o problema grave da madeira. A referência também contém um vão escuro. O teste relevante é distinguir a bancada e os pilares à frente dele. Nas três revisões as notas de composição, material e chão ficaram em 2. Para outra tentativa, proponho manter o quadro original como alvo e mudar a técnica desses três elementos. Os custos abaixo são hipóteses de implementação.

| Elemento | Mudança proposta | Custo e verificação |
|---|---|---|
| Telhas curvas | Dar geometria à primeira fiada e ao arremate no modelo próximo. Conservar as normais à distância. | Orçar triângulos por telhado dentro do limite do modelo e inspecionar a troca de nível a 22, 37 e 44 px por célula. |
| Juncos | Usar as posições reais dos tufos para projetar a sombra na margem e modular o reflexo no plano de água. | Uma máscara local adicional. Conferir as duas estações, a oclusão por terra e o custo no perfil leve. |
| Vila | Comparar a câmera fixa com uma vista que reduz a altura ocupada pela mesa e centraliza o núcleo entre estoque e avisos. | Recalcular uma vez ao abrir. Conferir a última rua, as oficinas do norte, os 15 controles e a preservação do zoom manual. |

A mudança de direção e a aprovação final continuam em aberto. O valor mínimo e o quadro de referência permanecem inalterados.

A verificação completa passou. A suíte principal teve 3.662 testes aprovados e 53 ignorados. Com mapas deslocados, foram 3.658 aprovados e 61 ignorados.
