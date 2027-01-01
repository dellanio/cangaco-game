# Piancó · Parecer independente de direção de arte

Autoria da cena — Equipe Piancó
Revisão — juizo30b

## Três principais problemas

1. **P1 · Leitura dos combatentes.** Em passo2 a passo5, barras de vida atravessam chapéus da fileira vizinha. Na direita, dois cavalos se sobrepõem ao convergir. A cor distingue os bandos, mas seguir um ferido exige esforço. Priorizar a barra de quem está selecionado e deslocar as demais quando houver colisão.
2. **P1 · Volume da vila.** Em vila-1920.png, a sombra de várias coberturas fica quase toda atrás das fachadas, deixando os apoios escuros como principal pista de altura. Preservar sol ao sul e sombra ao norte. Testar uma projeção mais longa ao norte em terreno livre, sobretudo junto ao paiol, sem escurecer os vãos.
3. **P2 · Repetição no pasto.** Em longe-1920.png, a faixa entre a batalha e o açude à direita mostra a mesma trama diagonal em áreas extensas. Interromper o padrão com manchas irregulares de capim e solo exposto junto aos caminhos.

## Resultado

**Nota artística própria de 7,8/10. Aprovado no limite de 2,30/3, sem zeros.** A identidade da vila vem do desenho de cada oficina, dos acabamentos e da relação entre roça, água e estrada. O combate surpreende pelos pequenos movimentos secundários. A menor separação de figuras e volumes impede que o conjunto alcance a mesma clareza da referência. A nota artística é um juízo global independente da média.

| Critério | Nota | Imagem | Comparação com referencia.jpg |
|---|---:|---|---|
| Composição | 2 | vila-1920.png | A estrada clara liga açude, oficinas e lavouras, mas a vila se comprime no centro e a cruz do andaime se sobrepõe à fachada do armazém, com menos respiro que na referência. |
| Silhueta | 3 | detalhe-1920.png | Mesmo sem as cores, a cumeeira dupla, o forno bojudo, os cavaletes e as palhoças elevadas se distinguem pelo contorno tão bem quanto na referência. |
| Materiais | 3 | detalhe-1920.png | As diferenças entre fiadas de telha, palha desfiada, tábuas cinzas e anéis irregulares do forno sustentam o mesmo detalhe artesanal da referência. |
| Luz | 2 | vila-1920.png | Há contato sob os pilares e luz nas fachadas, mas as sombras curtas ao norte quase somem atrás dos telhados, dando menos volume que as projeções da referência. |
| Pessoas | 2 | choque-1920.png | Cavaleiros e lanceiros assumem poses diferentes, mas os chapéus e troncos repetidos na linha vermelha individualizam menos as figuras que os moradores da referência. |
| Solo | 2 | longe-1920.png | Barro, borda de barranco e trilhas são claros, mas a trama diagonal nos pastos se repete com mais regularidade que as manchas da terra na referência. |
| Profundidade | 2 | grande-1920.png | A mata sobrepõe a encosta e as casas ao fundo perdem contraste, mas o terreno entre os grupos tem menos relevo aparente que o da referência. |
| Cor | 2 | vila-1920.png | O azul esverdeado do açude separa bem os ocres e o barro vermelho, mas a terra pálida e as sombras neutras reduzem o calor da referência. |
| Movimento | 3 | passo4-1920.png | Na sequência de seis quadros, os cavaleiros convergem pela direita enquanto as lâminas giram em fases distintas e rastros e faíscas marcam impactos individuais, dando vida à cena estática de referência. |
| Legibilidade | 2 | longe-1920.png | As duas cores e o corredor da direita localizam o confronto de imediato, mas a sobreposição da primeira fileira dificulta seguir indivíduos, mais espaçados na referência. |

## Campanha e modo livre

Em fases/fase-01-pianco-1366.png o pergaminho no alto à esquerda apresenta a ordem de derrubar o acampamento do Cabo Branco, a contagem de 0 de 2 prédios e os controles de consulta. O centro fica livre para distinguir tropas e moradores. A névoa recorta a área conhecida sem revelar o alvo. A barra inferior ocupa cerca de um quarto da altura, o que recomenda recolhê-la ao entrar em combate. Na vila livre avaliei orientação pelas ruas, oficinas e avisos. Esse modo dispensa objetivo de campanha.

## Controles WebGL2

Cada linha aplicável compara os arquivos da técnica com sufixos _before-1920.png e _after-1920.png, nessa ordem. O perfil alto usa a mesma câmera, inclinação de 42°, semente 20260920 e passo 29010. Os sete pares têm pixels distintos.

| Técnica | Avaliação | Observação |
|---|---|---|
| proceduralNoise | Passou | O chão da rua em frente ao forno ganha variações de pó em manchas curtas e longas sem modular as telhas. |
| normalMapping | Passou | As ranhuras das telhas acima do balcão junto ao açude e os veios das tábuas da fachada ficam mais definidos sem inverter a luz entre fiadas. |
| roughnessMap | Passou | Na oficina inferior esquerda a chapa e as bordas dos recipientes clareiam muito mais que a telha vizinha, enquanto a palha mantém brilho difuso. |
| ambientOcclusion | Passou | Sob o balcão à beira do açude e na união das paredes com os degraus, a sombra local aprofunda os vãos sem criar uma borda clara. |
| softShadows | Passou | A penumbra substitui o contorno serrilhado sob o paiol à direita. Os quatro apoios ainda fazem contato e deixam vãos entre si. |
| subsurfaceScattering | Excluída | A câmera de estratégia não resolve pele translúcida nem folhas em contraluz. |
| planarReflection | Excluída | O açude é raso e turvo, com reflexo local de juncos, sem espelho plano na referência. |
| waterCaustics | Excluída | O fundo lodoso não expõe receptores submersos de luz focalizada. |
| fresnelRim | Passou | As faixas claras aparecem nas ondulações à direita do cavalete do açude. A água entre as faixas continua turva, sem brilho na areia. |
| volumetricFog | Excluída | O vale tem céu aberto sem feixes em meio volumétrico e a névoa é de sigilo. |
| emissiveBloom | Excluída | A referência diurna não apresenta emissores intensos com halos. |
| acesToneMapping | Passou | Ao passar de ACES para AgX o amarelo da estrada e os vermelhos nos telhados perdem saturação. Os chapéus deixam de parecer brancos e as fachadas preservam detalhe nas sombras. |

## Alcance

Avaliação cega das imagens e metadados fornecidos. O inventário identifica Three.js 0.180.0 com WebGL2 como único modo permitido. As capturas registram WebGL 2.0 no Chromium 158 via ANGLE e SwiftShader, sem troca de API indicada. A tela principal mede 1920 × 1080. As vistas de jogo usam perfil leve e a sequência cobre os passos 57 a 62 em ordem. As projeções visíveis atrás das tropas são compatíveis com sombra ao norte. As imagens não medem o azimute exato do sol.

Os controles isolados demonstram a resposta visual no enquadramento fornecido. Sem varredura da câmera ou da luz, não avaliei a estabilidade dos mapas em panorâmica nem a curva angular completa da água. O material não estabelece versão da compilação, recuperação de contexto ou desempenho em placa física.
