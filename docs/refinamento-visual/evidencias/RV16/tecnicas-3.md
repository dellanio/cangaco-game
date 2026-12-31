# Piancó • segunda leitura independente da imagem

Comparei a arte de referencia.jpg com o jogo em vila-1920.jpg e ref.png, a concentração de tropas em grande, longe e choque, a área explorada de Boqueirão e os seis quadros de passo0 a passo5, separados por 100 ms de simulação. O intervalo observado soma meio segundo. A sequência informa pose e deslocamento, sem medir fluidez em tempo real. A vila mantém a escala ortográfica e a seca da arte. A hora solar exata não consta das capturas.

## Três diferenças prioritárias

1. **P2 — Enquadramento.** O pátio superior perde o fundo e a fileira inferior termina em fragmentos junto à barra de construção. No enquadramento inicial da vila, buscar uma margem que deixe os telhados inteiros entre os controles.
2. **P2 — Sombras.** Sob as coberturas de palha aparecem manchas largas, com cantos arredondados, mesmo entre esteios finos. Fazer a extensão acompanhar melhor a planta e preservar as pequenas projeções dos apoios.
3. **P2 — Cavalaria.** No flanco direito de passo0 a passo5, duas montarias vermelhas quase se confundem, abrem em leque e voltam a se juntar. Suavizar o giro e testar a distância entre montarias nesse encontro.

Não encontrei P0 ou P1 visual comprovado. A média ficou em 2,20, abaixo dos 2,30 necessários. A revisão de imagem não comprova a razão física das sombras.

## Sete comparações com o perfil alto

A base é ref.png, idêntica a controles/ref.png. Em controles/ab0.png a diferença RGB decodificada é nula na região avaliada. Comparei os pares na escala de captura. O número na coluna Δ é a média de diferenças absolutas por canal RGB de 8 bits no retângulo 280 ≤ x < 1650 e 0 ≤ y < 800, com origem no canto superior esquerdo. Ele mede a amplitude da alteração, sem atribuir qualidade ou custo de renderização.

| Variante em controles | Δ | Observação e decisão |
| --- | ---: | --- |
| ab1.png sem poeira procedural | 4,119 | À direita do forno, a terra fica mais uniforme e perde manchas ferrugem em torno das fendas. A poeira quebra áreas extensas de cor. Manter. |
| ab2.png sem normais | 1,632 | Abaixo da Casa do Coronel, os sulcos perdem o claro e escuro nas cristas e parecem pintados. Manter o relevo nas roças. |
| ab3.png com rugosidade fixa | 0,770 | No telhado da oficina inferior esquerda, as faixas claras ficam mais parecidas entre si. A diferença é discreta no quadro inteiro. Preservar no alto, com prioridade menor que o relevo. |
| ab4.png sem oclusão do material | 2,115 | A fachada de pedra da Casa do Coronel clareia sob a varanda e as junções das tábuas no armazém perdem peso. Manter a oclusão. |
| ab7.png sem recepção direcional nem extensão de contato | 1,427 | A oficina de duas chaminés perde sombra junto à base e o abrigo no alto clareia por baixo. Manter os dois efeitos e revisar a forma da extensão. |
| ab9.png sem céu rasante | 0,095 | Somem traços claros na superfície do açude, sobretudo no trecho à direita da bandeira central. Manter onde há água, apesar da média global baixa. |
| aces.png com ACES em lugar de AgX | 17,295 | A palha fica amarela viva, as telhas ficam alaranjadas e a estrada se torna mais luminosa. AgX conserva melhor a transição de areia para barro da arte. |

**Isolamento da sombra.** Em ab5 a diferença se concentra em linhas finas nos mastros, beirais, vegetação e peças sob a cobertura (Δ 0,928). Em ab6 as diferenças são áreas difusas junto às bases e atrás das pessoas (Δ 0,477). Isso permite distinguir recepção direcional e extensão de contato mesmo quando aparecem juntas em ab7.

**Contrato solar.** Nas bandeiras acima das oficinas a separação visível entre pano e projeção é predominantemente vertical. Não usei a diagonal da arte como alvo. A vista ortográfica oblíqua mistura altura e distância no chão. Sem orientação e escala calibradas, não é possível certificar por estes quadros o sol ao sul, projeção norte entre 0,50 e 0,65 da altura e componente leste-oeste nula. A verificação exige comparar base e ponta projetada de uma haste vertical em coordenadas do terreno.
