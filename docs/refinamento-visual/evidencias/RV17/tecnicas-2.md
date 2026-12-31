# Piancó · segunda avaliação independente

## Sete técnicas

Todas as comparações usam o quadro completo de `controles/ref.png` a 45° e 37 pixels por célula na seca. Ele é idêntico a `ref.png`. Uma técnica é aprovada quando melhora a leitura de um elemento identificável em tamanho nativo diante da alternativa, ainda que o efeito seja localizado. O resultado do conjunto é avaliado separadamente.

| Técnica | Parecer | Alternativa em controles/ | Área alterada | Evidência em 1920 × 1080 |
|---|---|---|---:|---|
| Poeira | Aprovada | ab1.png | 43,22% | À direita da cobertura de palha (1600,480), o ocre aproxima a terra seca da referência e separa melhor a roça do trecho claro da estrada. O par não demonstra movimento de partículas. |
| Normais | Aprovada | ab2.png | 5,69% | Entre minimapa e mesa (320,960), a saliência do solo forma uma face escura legível. Sem o efeito sobra uma mancha rasa. |
| Rugosidade variável | Aprovada | ab3.png | 1,82% | No telhado junto ao forno (1240,440), o brilho desigual separa fileiras de telha do acabamento mais fosco das paredes. Ganho discreto. |
| Oclusão do material | Aprovada | ab4.png | 7,86% | Atrás da bancada na beira da água (1080,400), o rebaixo fica mais escuro que os pilares. Na alternativa o fundo azul compete com os objetos à frente. |
| Sombra direcional e prolongamento | Aprovada | ab7.png | 3,00% | No abrigo do animal (920,120), o vão entre os pilares ganha profundidade e a cabeça se recorta contra a sombra do beiral. |
| Reflexo do céu em ângulo rasante | Aprovada | ab9.png | 0,17% | No açude (1160,360), os traços claros interrompem a superfície azul uniforme. Benefício restrito à água, sem resolver a repetição de tufos na margem. |
| AgX | Aprovada | aces.png | 79,49% | Nas coberturas (1040,640), palha bege, barro vermelho e terra ocre mantêm tons separados. ACES intensifica o amarelo do chão e o vermelho das bandeiras além da referência. |

A área corresponde à fração do quadro em que ao menos um canal RGB varia mais de cinco níveis em 255. A repetição `ab0.png` mudou no máximo um nível. A área localiza o efeito, sem determinar a aprovação.

## Movimento e silhuetas

Em `passo0-1920.jpg` a `passo20-1920.jpg` a câmera está a 52° no inverno. Em dois segundos, amostrados a cada 100 ms, o cavalo claro no alto do recorte (780,362) a (1065,517) vira em direção ao combate e avança. As lâminas se alternam e os impactos aparecem em instantes distintos. Os quadros não permitem medir a fluidez real. Em `grande-1920.jpg` e `longe-1920.jpg` as cores mantêm os bandos separados, mas já é difícil distinguir armas no miolo das fileiras.

Em `perfis.png`, o guindaste, a rede, o suporte com cobertura, o anexo e as lanças diferenciam os cinco perfis da linha inferior. Os anexos do segundo e do quarto parecem mais integrados ao telhado. Sem os acessórios, as massas do primeiro e terceiro prédios ainda se confundem.

## Prioridades e comparação de câmera

- **P0** · Nenhum bloqueio visual crítico demonstrado.
- **P1** · Em `centro-1920.jpg`, a fachada da oficina junto ao açude e os vãos sob a palha ficam quase pretos. A 45° se vê mais parede, mas pouco detalhe de madeira nesses vãos. Testar mais luz de preenchimento sob o telhado, mantendo a projeção das sombras ao norte. Em `ab5.png` o vão do estábulo clareia e perde profundidade, alteração que atinge 2,58% da tela. Em `ab6.png` muda sobretudo o contato da estrutura com o chão perto de (560,560), em 0,53% da tela.
- **P2** · Tufos verdes de tamanho e saturação semelhantes formam uma faixa acima do açude. Variar a altura e o espaçamento, deixando terra e água aparecerem entre eles.
- **P2** · Em `choque-1920.jpg` a frente vermelha e a azul são claras, mas os chapéus e barras se sobrepõem na linha de contato. Priorizar a barra da unidade selecionada.

Na abertura de `vila-1920.jpg` e em `centro-1920.jpg` a 45° com zoom 44, a rua ao sul da casa com roda está livre. A vista central aproxima a escala da referência e corta parte das oficinas do norte. O panorama preserva mais chão periférico. A antiga câmera reimposta em `fixa-1920.jpg` a 52° ainda põe a rua atrás da mesa. O defeito permanece nesse controle histórico, fora da câmera normal avaliada. Se o ângulo voltar a ser oferecido na vila, tratar essa sobreposição como P1. Em `fase-04-boqueirao-1920.jpg` o objetivo das seis investidas e a instrução de ligar a casa ao armazém ficam fora do caminho visível. A névoa de guerra limita a leitura da ligação entre as áreas.
