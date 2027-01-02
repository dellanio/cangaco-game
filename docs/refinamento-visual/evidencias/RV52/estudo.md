# RV52 · Fachadas e personagens

**Aprovação artística pendente.** A meta conjunta é 27/30 e 8,5/10.

![Fachadas na RV51 acima e na RV52 abaixo](comparacao.webp)

[RV51](../RV51/estudo.md) · [Boqueirão](04.webp) · [Campina Grande](05.webp) · [Itabaiana](07.webp) · [Fachadas](fachadas.webp) · [Armazém](armazem.webp) · [Vigia](vigia.webp) · [Marcha](marcha.webp)

## O que observar

- O Quartel volta a ter quatro guaritas salientes. Na Bodega, o plano do letreiro acompanha o alpendre. A inscrição perde definição na vista geral. O Armazém mantém a estrutura de madeira exposta. Usamos como referência os três desenhos de buildings.zip.
- Os 30 perfis alteram os vértices dos GLBs ao carregar o acervo, nos três níveis de detalhe. Os arquivos originais permanecem intactos. Os perfis preservam a base estática, os lotes e o entulho. As partes animadas sobem inteiras com seus pivôs. Conferimos as malhas dos 30 por teste e uma amostra em jogo.
- Nas vilas pequenas vistas de lado, a câmera mostra a malha detalhada mais cedo. O custo extra de triângulos em GPU física ainda precisa de medição.
- Na tropa, compare a largura dos ombros, altura, abas de couro, correias e os movimentos de vigia. A variação usa o identificador do personagem. A gola e os ombros mantêm a cor de equipe. Na seleção coletiva os anéis ficam menores e abertos nas laterais.
- A margem do pergaminho usa apenas a máscara de exploração e ruído. O vazio entre núcleos de Boqueirão continua visível. Mantivemos posições, distâncias e regras de exploração.

## Rodadas independentes

Os avaliadores examinaram versões e capturas diferentes. As notas expressam julgamentos individuais.

1. 17/30 e arte 5,7/10. A tabuleta parecia vazia, as varandas escuras e a seleção formava uma massa branca e vermelha. A segunda versão incorporou o letreiro, a luz no reboco e a redução dos anéis.
2. 17/30 e arte 6,5/10. Melhora nas telhas e no madeiramento. As guaritas ainda se confundiam com a muralha e os uniformes se repetiam. A marcha não estava disponível neste parecer. A terceira versão elevou as guaritas e diferenciou couro, correias e gestos.
3. 19/30 e arte 7/10. A vigia e os passos ficaram mais variados. Pessoas recebeu 1/3 e os outros nove critérios, 2/3. O avaliador pediu menos brilho nas telhas e mais distinção entre os combatentes. Na formação de oito milicianos, a distribuição anterior não exibia a correia cruzada. A versão seguinte separou quatro cortes estáveis por identificador, diferenciou o caimento do manto e reduziu o brilho das cristas de telha.
4. 19/30 e arte 7/10. Silhuetas alcançaram 3/3. Pessoas e profundidade ficaram em 1/3. Composição, materiais, luz, solo, cor, movimento e legibilidade receberam 2/3 cada. A pedra do Quartel continua escura. A névoa interrompe a leitura do terreno em 04 e os corpos se confundem na formação compacta. Os quatro cortes não resolvem a repetição da anatomia.

## Verificação

Three.js 0.180, Chromium com WebGL 2 via ANGLE e SwiftShader. Build do Sertão e verificação rápida com 414 testes. Capturas das missões 04, 05 e 07 em 1366 × 768 e 1920 × 1080. Imagens anexas na primeira resolução, com recortes para comparar os gestos. Os hashes do passo inicial nas duas resoluções coincidem com a RV51.

| Missão | Hash inicial |
|---|---|
| 04 | b4ef730f8ef2c65d |
| 05 | 55740358ac5be864 |
| 07 | d3a9445fbca60bd3 |

Em Campina Grande, o arrasto selecionou oito milicianos e a ordem de marcha alterou suas posições. O zoom preservou a célula (25, 73) sob o cursor. O atalho da feira voltou ao centro (64,5 × 64,5). A montagem de vigia cobre os passos 1, 6, 16 e 21. A de marcha mostra a seleção e os passos 5, 9, 13, 17 e 21. Não houve validação da campanha inteira, de todos os ângulos ou do desempenho em hardware físico.
