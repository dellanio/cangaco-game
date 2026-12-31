# Piancó · Parecer independente

## Três prioridades

1. **P1 · Sombras humanas.** Em vila-1920.jpg e controles/ref.png, os moradores na rua acima do açude têm uma mancha curta sob o pé. Na referência, a sombra deslocada ajuda a aferir altura e direção do sol. Conferir com o sol das bandeiras e com os montados em choque-1920.jpg.
2. **P1 · Brilho das telhas.** No prédio junto à bússola, os reflexos formam trilhos verticais que atravessam fiadas inteiras. Interromper os brilhos nas juntas e variar a força por peça. Preservar a distinção da palha.
3. **P1 · Silhuetas distantes.** Em grande-1920.jpg e longe-1920.jpg a cor separa os bandos, mas os combatentes a pé no miolo se confundem. Testar a leitura das armas e dos chapéus nessa escala sem depender da cor.

Nenhum P0 visível nas amostras. O escuro do Boqueirão coincide com as áreas ocultas do minimapa. Não o considerei falha de iluminação. O aviso e a interrogação ainda são necessários para identificar a ligação pendente.

## Comparações do perfil alto

Comparei controles/ref.png à variante indicada. As coordenadas em pixels partem do canto superior esquerdo e indicam o início de recortes de 255 × 165. A coluna Δ mostra a parcela com mudança de pelo menos 4 níveis em algum canal RGB na área x ∈ [240,1580), y ∈ [0,800). A repetição ab0.png foi idêntica nessa área. A medida localiza mudanças, sem definir qualidade. Os pareceres são visuais.

| Efeito | Variante | Recorte | Δ | Parecer |
|---|---|---|---:|---|
| Poeira procedural | ab1.png | 750,60 | 58,52% | Parcial. A terra entre forno e pilha de madeira escurece de forma irregular e quebra a uniformidade. A mudança é difusa e não comprova depósito seletivo em objetos. |
| Normais | ab2.png | 300,641 | 16,28% | Aprovo. Sem normais a faixa de luz fica larga e leitosa. Com elas, os canais das telhas têm cristas mais nítidas. |
| Rugosidade variável | ab3.png | 300,641 | 8,90% | Reprovo o acabamento atual da cerâmica. A versão fixa perde o relevo luminoso, mas a variável exagera as linhas brancas. O efeito existe e precisa de ajuste. |
| Oclusão do material | ab4.png | 720,405 | 18,03% | Aprovo. Aprofunda os vãos dos dois telhados e a madeira sob os beirais sem fechar a janela. |
| Sombra direcional | ab5.png | 620,0 | 4,72% | Parcial. A bandeira projeta uma faixa diagonal e a varanda ganha sombra. A mancha principal da casa persiste sem essa luz. A projeção dos moradores continua fraca. |
| Céu rasante | ab9.png | 885,240 | 0,94% | Aprovo. A faixa clara acompanha ondulações no açude sem cobrir a água toda. A pequena área alterada corresponde ao trecho de água. |
| AgX frente a ACES | aces.png | 880,425 | 98,87% | Prefiro AgX. ACES intensifica o vermelho e amarela a rua, afastando ambos da paleta da referência. AgX preserva melhor a separação entre reboco e barro. |

Controle adicional ab6.png, recorte 260,480, Δ de 4,24%. A sombra estendida ancora a oficina e a carroça, mas forma uma placa quase retangular atrás delas. Não atribuir todo o volume à sombra direcional.

## Alcance

A vila e a referência permitem comparar vista ortográfica e iluminação diurna. A hora exata e a equivalência numérica do enquadramento não são comprovadas pelas imagens. A sequência passo0 a passo5 cobre 0,5 s simulados no perfil leve. Mostra ações e efeitos secundários, sem demonstrar cadência em tempo real, caminhada prolongada ou estabilidade do perfil alto em movimento. A aprovação de 2,30 é no limite e não elimina os P1.
