# RV56 — A guarda da feira

[Boqueirão](04.webp) · [Campina Grande](05.webp) · [Itabaiana](07.webp)

Referências da sessão: [fachadas RV52](../RV52/fachadas.webp) e [partidas RV55](../RV55/estudo.md). O ZIP original não estava neste ambiente. Mantivemos o enquadramento, os telhados e as cores das equipes.

## Anatomia e movimento

![Comparação da mesma guarda. RV55 à esquerda e RV56 à direita](comparacao.webp)

![Guarda da milícia nos passos 1, 13 e 25](guarda.webp)

O arquivo da milícia contém três troncos com triangulações independentes em cada nível de detalhe. Compartilham o pano de ombro a ombro, a cabeça, os membros, a arma e o esqueleto. Cada instância escolhe um tronco na passagem de cor e na de sombra. Os outros dois são colapsados no shader. A variação da guarda inclui apoio, giro da cabeça e flanco. As demais unidades mantêm seus modelos anteriores.

O novo gerador roda depois da exportação da milícia pelo Blender. Para esta revisão executamos a etapa de costura em Python sobre o GLB exportado da RV55. A geração completa no Blender não foi reexecutada. A primeira tentativa ultrapassava o teto de triângulos. A versão final mantém 1.179, 526 e 259 triângulos nos três níveis e reduz o arquivo de 274.212 para 244.808 bytes. O teste adicional confere as três malhas e a separação dos índices.

## Contato e seleção

A guarda parada alterna os apoios dentro da célula. A sombra acompanha os pés e a marca de equipe diminui até desaparecer na aproximação. Os anéis de seleção e as barras dos selecionados continuam visíveis. A [marcha](marcha.webp) começa com a seleção de oito soldados em 05. Uma estrela de quatro pontas e um contorno escuro destacam o [destino](destino.webp).

## Clima e materiais

![Chuva e seca no mesmo enquadramento](clima.webp)

A comparação usa o controle de clima do jogo em 05, nos passos 28 e 31. As aberturas usam o clima normal. A umidade afeta o barro, as depressões da estrada e a resposta da telha à luz. O tratamento da pele, do couro, do aço e do tecido usa a identificação do material na malha.

## Avaliações independentes

| Rodada | Visual | Arte | Parecer |
| --- | --- | --- | --- |
| 1 | 21/30 | 7/10 | A composição se manteve. Braços e armas se confundiam e havia repetição nas poses. |
| 2 | 21/30 | 7/10 | Melhor contato com o chão. Pouco contraste climático na abertura ensolarada. |
| 3 | 24/30 | 8/10 | Luz, solo, pessoas e composição receberam 3/3. Faltou separar materiais e tornar o destino mais legível. |
| 4 | 21/30 | 7/10 | O aço se distingue do couro. O parecer apontou sobreposição de braços e lâminas, margem abrupta na névoa e poças com aspecto metálico. |
| 5 | 23/30 | 7,7/10 | Luz, pessoas e composição receberam 3/3. Persistem sobreposições entre braços e lâminas, pouca separação entre planos próximos e reflexos simplificados. |

Cada versão foi vista por um avaliador independente diferente. As variações incluem diferenças de julgamento. Nenhuma atingiu 27/30 e 8,5 em arte. Na última rodada os outros sete critérios receberam 2/3. A versão final suaviza a borda da névoa e as poças e acrescenta duas pontas douradas para indicar o rumo de um grupo com destino único. Para um soldado sozinho ficam o destino e a seta de frente. Elas não calculam nem divulgam o caminho por terreno desconhecido.

## Verificação

Build do sertão, Chromium com WebGL2 em software, fontes externas bloqueadas. Em 1366 × 768 e 1920 × 1080, os hashes de abertura das três missões coincidiram com os da RV55. A sequência selecionou u17 a u24, emitiu a ordem de marcha e acompanhou o grupo até o passo 42. O teste de reinício foi repetido depois de corrigir o deslocamento inicial da guarda.

Em execução separada, rv19 teve as mesmas quatro falhas de orientação dos telhados no commit f900291 da RV55 e nesta revisão (stables, wineyard, weapons_workshop e woodcutters). Os modelos de telhado, o leitor GLB e o teste não foram alterados. A verificação rápida cobre os testes relacionados à mudança final. Não houve campanha completa, validação em GPU física ou aceite visual.
