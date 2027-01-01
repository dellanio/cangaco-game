# Piancó · Parecer independente de direção de arte

Equipe Piancó · Revisão de rv29_parecer

## Três problemas prioritários

1. **P1 · Leitura do corpo a corpo.** Em `grande-1920.png` distinguem-se as fileiras, mas em `choque-1920.png` e no terceiro quadro da sequência, barras, lanças e chapéus se cruzam no centro. Em `longe-1920.png`, a distinção entre combatentes individuais depende demais da cor. Reduzir a quantidade de barras simultâneas na visão distante e reservar mais contraste à unidade em foco.
2. **P1 · Volume das oficinas.** Em `detalhe-1920.png`, a bandeira e a travessa do cavalete deixam manchas escuras sobre o açude, enquanto a casa de telhado duplo projeta pouco volume visível. Manter o sol ao sul e as sombras ao norte. Atenuar a sombra sobre a água e distinguir melhor a luz das duas águas do telhado para recuperar o relevo da referência.
3. **P2 · Hierarquia do mapa.** O minimapa quadrado em `vila-1920.png` preserva área útil, mas perde a continuidade das estradas claras e o acabamento da rosa dos ventos circular da referência. Em `fases/fase-01-pianco-1366.png` a área conhecida fica espremida no canto superior esquerdo. Reforçar os caminhos e o contorno da câmera só no território revelado, preservando o sigilo.

## Julgamento artístico

**7,8/10.** A assinatura visual mais forte está na sequência de telhas, palha, forno e juncos ao redor do açude. As ruas empoeiradas ligam os ofícios e dão escala à vila. O enquadramento usual abre mais terreno dos lados que a imagem-alvo, reduzindo a presença das fachadas. A maior diferença de acabamento aparece quando o olhar sai da vila e tenta seguir um único combatente.

A mesa de couro mantém boa separação entre recursos, construção e velocidade. A 1366 × 768, o cartão de campanha destaca “Derrube o acampamento do Cabo Branco”, o progresso e os dois comandos. Os cadeados identificam construções indisponíveis. O painel inferior toma quase um quarto da altura, mas o corredor central permanece livre. No modo livre, a ausência desse cartão é adequada.

## Alcance

A arquitetura declarada usa Three.js 0.180.0 com WebGL2 como único modo. As capturas registram Chromium com ANGLE e SwiftShader, perfil leve nas vistas de jogo e alto nos sete pares técnicos. Os pares mantêm câmera, semente e passo 29010. A câmera fixa não permite confirmar estabilidade em movimento ou resposta a uma órbita. Os metadados não informam a exposição separadamente. Não há comprovação de outro dispositivo, modo alternativo ou versão de distribuição. A comparação de luz considera o dia seco e o ponto de vista ortográfico. A referência não informa hora ou escala numérica exatas. Os seis quadros cobrem os passos 57 a 62 da simulação na mesma câmera e permitem avaliar as poses e a ordem dos golpes. A cadência real de exibição fica fora deste parecer.

## Critérios

| Critério | Nota | Imagem | Comparação |
|---|---:|---|---|
| Composição | 2 | vila-1920.png | As ruas enquadram as oficinas e o açude, mas o núcleo ocupa menos largura que na referência e o chão desocupado nas laterais dispersa o olhar. |
| Silhueta | 3 | detalhe-1920.png | Como na referência, o telhado duplo, a torre do forno, os cavaletes e as coberturas baixas de palha se reconhecem pelo contorno, mesmo sem as bandeiras. |
| Materiais | 2 | detalhe-1920.png | Fibras de palha, pedra e barro se distinguem, mas as mesmas faixas claras atravessam várias telhas e a madeira dos cavaletes parece nova em comparação com a referência. |
| Luz | 2 | detalhe-1920.png | Há sombra sob os beirais e projeção para o norte de acordo com o sol ao sul, mas a sombra da bandeira sobre a água é mais escura que a dos prédios e os volumes têm menos modelagem lateral que na referência. |
| Solo | 3 | vila-1920.png | As estradas claras se desfazem em poeira nas bordas, o barro racha a leste e os sulcos escurecem a roça ao sul, com variação de escala comparável à referência. |
| Cor | 2 | vila-1920.png | O azul esverdeado do açude contrasta com o barro e a palha como na referência, embora as fachadas claras e o chão compartilhem mais o mesmo ocre. |
| Leitura | 2 | choque-1920.png | O contato entre vermelho e azul salta aos olhos, mas os marcadores e barras se misturam às lanças no centro, com menos espaço entre figuras que na vila de referência. |
| Personagens | 2 | longe-1920.png | Os imóveis e a água ao norte perdem contraste em relação às tropas, mas os desníveis ao lado do bosque aparecem como faixas escuras, com pouco volume em comparação com a referência. |
| Movimento | 3 | passo2-1920.png | A intenção de cada grupo é visível mesmo na escala do RTS, com cavaleiros de reserva, lanceiros em estocada e combatentes recuando sob impacto, ampliando o repertório dos trabalhadores da referência. |
| Profundidade | 2 | passo3-1920.png | Do passo 0 ao 5, as armas mudam de inclinação em fases distintas e os projéteis cruzam a frente, mas o movimento de roupa e arreios mal se percebe na escala dos personagens da referência. |

**Média de 2,30/3**, sem zeros. Os sete pares WebGL2 atendem ao alvo visual na vista avaliada. As cinco exclusões seguem a direção de arte.

## Verificação técnica

| Técnica | Resultado | Evidência |
|---|---|---|
| proceduralNoise | Aprovada | O terreno à direita do paiol ganha manchas maiores de pó e barro entre as fissuras e o mato, sem repetição regular evidente. |
| normalMapping | Aprovada | O telhado junto ao forno branco a oeste ganha sulcos mais marcados e a madeira da oficina vizinha ganha relevo fino sem inversão aparente. |
| roughnessMap | Aprovada | A chapa e os aros dos três recipientes no sudoeste devolvem mais luz, enquanto a palha ao lado mantém brilho difuso. |
| ambientOcclusion | Aprovada | A faixa azul sob o beiral junto à água escurece na reentrância, sem escurecer a rua em volta ou apagar os pilares. |
| softShadows | Aprovada | Os quatro apoios do paiol a leste ganham contato e penumbra no barro. Os vãos ainda se distinguem e a sombra do cavalete ao norte fica mais suave. |
| subsurfaceScattering | Não aplicável | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Não aplicável | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Não aplicável | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Aprovada | Estrias claras recortam as ondas entre o cavalete e a bandeira e reaparecem à direita do telhado sem embranquecer toda a água. |
| volumetricFog | Não aplicável | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Não aplicável | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Aprovada | De ACES para AgX, a palha e os chapéus perdem o amarelo intenso, os caminhos recuperam meios-tons e as telhas preservam o vermelho do barro. |
