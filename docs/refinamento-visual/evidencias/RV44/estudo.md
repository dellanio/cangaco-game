# RV44 · Armazém e caatinga

## Modelagem

No comparativo, a versão de cima é a RV43 (1e93360). Abaixo está a terceira versão da RV44. A referência de madeira do ZIP orientou o desenho da cobertura, os pilares com amarrações e as aberturas no mezanino. O fundo escuro sob as pranchas preserva a cobertura interna. A ocupação e as posições das mercadorias e do trabalhador foram mantidas.

![Armazém e Escola](armazem.webp)

A revisão inicial perdeu a avaria progressiva do telhado. O teste de incêndio e reparo detectou o problema. Cada tábua agora tem um limiar de dano e as peças de travamento caem antes da ruína.

![Vegetação antes à esquerda e depois à direita](caatinga.webp)

Refiz a distribuição dos galhos do umbuzeiro e desloquei a copa principal do juazeiro. A posição na grade determina porte, abertura e tom. A mesma forma acompanha o vento e a troca de nível de detalhe. Mandacarus e facheiros variam em porte e inclinação. Ainda há sobreposição visual de cactos e árvores nesse ângulo.

| Modelo | Próximo | Médio | Distante |
|---|---:|---:|---:|
| Armazém | 3703 | 893 | 80 |
| Juazeiro | 520 | 160 | 32 |
| Umbuzeiro | 504 | 148 | 40 |

## Campanha

Three.js 0.180.0, cliente de produção, Chromium em 1920 × 1080. WebGL 2 observado no renderizador da partida com ANGLE e SwiftShader. A fonte web foi bloqueada para capturar com a fonte local. A simulação avançou por comandos e passos, sem inserir objetos ou revelar o mapa. As comparações usaram câmeras controladas, sem modificar a câmera inicial do jogo.

| Fase | Centro, zoom | Passo | Hash RV43 e RV44 | Chamadas na última passagem em ambas |
|---|---|---:|---|---:|
| [04 Boqueirão](04.webp) | 59,72 · 40 | 25 | a825f5761cc5bc6d | 11 |
| [05 Campina Grande](05.webp) | 23,61 · 49 | 650 | 0c89eb6748415a19 | 13 |
| [05 Balcões](posto.webp) | 17,61 · 78 | 650 | 0c89eb6748415a19 | 13 |
| [07 Itabaiana](07.webp) | 16,55 · 39 | 25 | 48c1733475f49b61 | 7 |

Em 05, a construção da rua parte de (14,61), segue até (29,61) e termina com (29,62) a (31,62). Abaixo, seis recortes dos passos 652 a 662, da esquerda para a direita a cada 200 ms. O contador de desenho mede a última passagem, sem indicar tempo de GPU ou fluidez contínua.

![Rua e postos em sequência](rua.webp)

A partir da segunda rodada foram incluídos o [conjunto de Boqueirão](conjunto.webp) e a [mata de Itabaiana](mata.webp). O minimapa identifica os destinos fixos dos botões do roteiro por número. Os números não acompanham os inimigos. A margem da névoa foi suavizada apenas pelo lado conhecido.

## Avaliação independente

Três avaliadores distintos receberam as referências e as capturas da respectiva rodada, sem notas anteriores. As notas de arte são julgamentos separados. A divergência entre avaliadores não permite atribuir uma queda ou melhora à mudança de uma peça isolada.

| Critério | 1 | 2 | 3 | Evidência da terceira rodada |
|---|---:|---:|---:|---|
| Composição | 1 | 1 | 1 | A névoa divide o açude, o casario e a tropa em 04. |
| Silhueta | 2 | 2 | 2 | Telhados e pátio se distinguem. Os dois sobrados têm contornos próximos. |
| Materiais | 2 | 2 | 2 | Madeira, barro e pedra legíveis. Os encaixes e a ferragem perdem força. |
| Iluminação | 2 | 2 | 1 | A projeção das copas parece centrada em comparação à dos telhados. |
| Pessoas | 3 | 3 | 2 | Há trabalho no balcão e transporte. Os corpos se sobrepõem nos cruzamentos. |
| Chão | 2 | 2 | 1 | Persistem tufos repetidos. A estrada comunica pouco a umidade. |
| Profundidade | 1 | 1 | 1 | O contraste entre planos é pequeno perto do limite da visão. |
| Cor | 2 | 2 | 2 | Barro e madeira coerentes. Predominam os tons de oliva. |
| Movimento | 3 | 3 | 3 | Alternância de passadas, pausas, cargas e bandeiras. |
| Legibilidade | 1 | 1 | 1 | Em 07 os dois números ainda exigem busca no minimapa. |
| **Total** | **19** | **19** | **16** | **Meta 27/30 pendente.** |
| **Arte** | **7,2** | **6,8** | **6,0** | **Meta 8,5/10 pendente.** |

A primeira leitura motivou mudanças nas ferragens, na umidade do terreno, nas sombras e na localização dos destinos. A segunda motivou novas malhas das árvores, alturas de cactos, vãos no telhado e bases dos pilares. A terceira ainda pede relevo na entrada e leitura da corda. Recomenda-se mudar a técnica de composição, começando pela câmera sobre o território já explorado e por sombras direcionais das copas, preservando o sigilo e a referência.

Limites da terceira avaliação. As cenas de inverno não isolam ruído, normais, rugosidade, oclusão, penumbra nem mapeamento de tons. Não houve pele em contraluz, espelho de água amplo, fundo submerso legível, variação angular para Fresnel, fachos volumétricos ou fontes emissivas fortes. Sem aprovação técnica desses efeitos. Foram avaliados trechos, sem terminar as missões nem medir GPU física. A verificação rápida passou em 413 testes de 56 arquivos.
