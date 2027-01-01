# Piancó · Parecer independente de direção de arte

**Nota artística de 7,0/10.** A vila se reconhece pelo desenho das ruas entre o açude, as oficinas e os roçados. A vista habitual é a mais próxima da imagem de referência. Ao afastar a câmera, a cor mantém a batalha legível, mas os volumes perdem força.

## Três prioridades

1. **P1 · Volume das oficinas.** Em `vila-1920.png`, observe a construção em U no alto à direita e o alpendre de palha abaixo do milho. A referência deixa ver a sombra inteira de um lado. Aqui ela fica quase toda atrás dos imóveis. Mantendo o sol ao sul, testar um deslocamento lateral e uma altura menor para que o chão mostre até onde vai o beiral.
2. **P1 · Identificação na linha de frente.** Em `grande-1920.png` e `longe-1920.png`, o agrupamento à esquerda do centro funde chapéus, armas e indicadores. As cores e as bases distinguem os bandos. Para distinguir funções, testar perfis de chapéu e porte de arma mais diferentes e deslocar ícones que se sobrepõem.
3. **P2 · Repetição da vegetação.** À direita do açude em `detalhe-1920.png`, as folhas do milho abrem quase nos mesmos ângulos. À esquerda da batalha em `choque-1920.png`, as copas redondas se acumulam numa ilha compacta. Variar altura, falhas e inclinação, principalmente na borda de cada conjunto.

## Leitura de tela inteira

O minimapa quadrado no canto inferior esquerdo e a coluna de recursos acima dele dão mais peso à esquerda que o mostrador circular e a barra superior da referência. O centro fica livre. O pedido de trabalhador no canto superior direito e o marcador sobre a casa ligam a tarefa à vila. A mesa de construção mantém seis cartas, com ilustrações proporcionalmente menores. A barra de comandos da direita deixa uma faixa útil até a lavoura.

Nos passos 0 a 5, os projéteis cruzam o espaço entre as fileiras, os cavaleiros vermelhos fecham o flanco direito e a infantaria azul reage em momentos diferentes. Os seis quadros correspondem aos passos de simulação 57 a 62 em uma única sessão. Permitem avaliar as poses e o sentido das ações. A fluidez em tempo real e a estabilidade em panorâmica permanecem sem teste.

## Escopo

Autoria da Equipe Piancó. Avaliação de critica_c, às cegas, por comparação com `referencia.jpg`. A arquitetura fornecida declara Three.js 0.180.0 e apenas WebGL 2. Os registros das imagens mostram Chromium com ANGLE e SwiftShader por software, perfil leve nas vistas, alto nos pares e tela de 1920 × 1080. Sem indicação de troca de API. A vista da vila usa inclinação de 42° durante a seca. A imagem de referência não traz parâmetros que comprovem hora e enquadramento idênticos. A revisão visual não certifica a compilação, a recuperação do contexto nem o desempenho de uma placa física.

## Resultado da rubrica

**Reprovado.** A média de 2,1 em 3 fica abaixo do mínimo de 2,3. Não há zeros. Em WebGL 2, seis controles passam, um falha e cinco são inaplicáveis pela direção de arte. O resultado dos pares no perfil alto não comprova a mesma resposta no leve.

| Critério | Nota | Captura | Leitura |
|---|---:|---|---|
| Composição | 3 | vila-1920.png | O açude por trás do miolo de barro e palha, a cruz de ruas e o catálogo na base sustentam a mesma hierarquia da referência, com o povoado mais compacto e os recursos no alto à esquerda. |
| Silhueta | 2 | detalhe-1920.png | O forno arredondado à direita e o armazém de duas empenas no centro são inequívocos, mas as duas pequenas oficinas à esquerda do armazém têm contornos quase idênticos e as bandeiras perdem a haste no barro. |
| Materiais | 2 | detalhe-1920.png | Vê-se a fibra da palha à direita, a junta da pedra e a curvatura das telhas centrais, mas a cumeeira e as bordas das tábuas mantêm acabamento mais regular que o da referência. |
| Iluminação | 2 | vila-1920.png | Há contato sob os pés e os beirais e luz dentro do pátio superior direito, mas a sombra dos edifícios fica atrás deles e quase desaparece, enquanto na referência se estende pela rua à direita. |
| Pessoas | 2 | choque-1920.png | Cavaleiros e pedestres se voltam para o adversário em poses distintas, mas as fileiras azuis no centro repetem chapéu e largura de ombros com mais regularidade que os passantes da referência. |
| Chão | 2 | vila-1920.png | O grão da estrada, os sulcos no terço inferior e o barro escuro junto à água distinguem usos e umidade, embora a rua termine em cortes mais retos e claros à direita do forno. |
| Profundidade | 2 | grande-1920.png | As casas junto ao açude superior perdem contraste e a frente de batalha se destaca, mas as bordas escuras dos barrancos à direita parecem linhas sobre o campo e têm menos volume que o relevo da referência. |
| Cor | 2 | vila-1920.png | A palha dourada e a telha ferrugem cercam o azul esverdeado do açude como na referência, mas há mais amarelo na terra e menos separação entre o lado iluminado e a sombra. |
| Movimento | 2 | passo2-1920.png | Nos passos 0 a 5 os dois cavaleiros vermelhos à direita se separam e convergem enquanto as lâminas giram e os disparos cruzam o centro em tempos distintos, sem movimento secundário claro nas roupas. |
| Legibilidade | 2 | longe-1920.png | Mesmo na vista distante a linha de choque aparece de imediato pelas duas cores e pelos marcadores de formas diferentes, mas a função dos combatentes no centro se perde na sobreposição e depende dos ícones. |

## Controles de realismo

Pares com a mesma câmera, semente, perfil e inclinação. A exposição não consta como campo separado nos registros. As observações se restringem ao enquadramento fornecido.

| Controle | Resultado | Evidência |
|---|---|---|
| proceduralNoise | Passa | À direita da rua do forno, surgem manchas avermelhadas de tamanhos diferentes entre as rachaduras e os postes, sem repetição regular perceptível no par fixo. |
| normalMapping | Passa | No terço inferior esquerdo, as telhas ao lado da chapa clara ganham canais mais definidos e as tábuas da fachada mostram veios, sem inversão aparente. |
| roughnessMap | Passa | Na oficina inferior esquerda os três recipientes ganham reflexos pontuais sobre o cinza e a chapa fica quase branca, em contraste com a palha fosca e os brilhos largos da telha. |
| ambientOcclusion | Passa | No centro, o fundo da varanda junto ao açude e os vãos sob a fachada clara escurecem junto aos apoios, sem halo claro na rua. |
| softShadows | Falha | A transição suaviza junto aos passantes na rua do moinho, mas os 3.222 pixels modificados concentram-se nas pessoas e seus arredores. O beiral e os vãos do paiol à direita permanecem idênticos, sem comprovar a penumbra prevista. |
| subsurfaceScattering | Não se aplica | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Não se aplica | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Não se aplica | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Passa | Na faixa de água entre o guincho e o telhado baixo, as cristas claras passam a recortar o verde. A margem de terra conserva a cor. O ângulo único limita a avaliação da resposta em órbita. |
| volumetricFog | Não se aplica | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Não se aplica | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Passa | Ao passar de ACES a AgX, a estrada perde o amarelo intenso e os chapéus e braços recuperam tons de palha e pele, com menor contraste nas telhas do centro. |
