# Ciclo RV19–RV28

23/30, resultado PASS na rubrica visual. Arte 7,7/10. Aceite do operador em aberto. Das doze técnicas, 7 aprovadas, 0 reprovadas e 5 sem aplicação nesta câmera.

### Rodadas de leitura independente

- A obteve 21/30 e arte 7,0/10. O brilho do metal, a sombra da vila e o acabamento do minimapa motivaram a revisão. A sombra difusa passou a considerar o céu encoberto pela casa e o quadro de couro passou a acompanhar os quatro cantos ativos do mapa.
- B obteve 18/30 e arte 6,0/10. A rugosidade passou. Ao alternar o efeito, a maior diferença absoluta de canal em 255 foi de 2 para 30 na oficina (730, 226, 42 × 15) e de 2 para 47 nas lanças (620, 300, 37 × 21). A sombra dos pilares, a separação dos planos e a leitura das classes continuaram pendentes. Cada nota vem de uma leitura independente, portanto a diferença entre elas não mede sozinha o efeito de uma mudança.
- C ampliou a penumbra dos apoios, diferenciou a madeira do açude, aumentou a perspectiva atmosférica no fundo e deu espessura às hastes e abas no zoom distante. O controle de sombras de A e B desligava a projeção e deixava o retângulo de contato genérico. Em C a prova compara o recorte duro com a penumbra na mesma projeção, mantendo o sol. Não comparar a amplitude desse par entre rodadas.

Na versão C, a variação de canal nas duas amostras foi de 21 e 32 níveis, respectivamente. A névoa de distância atenua os valores no fundo. As medições de cor são controles locais e o parecer considera a tela inteira.

A rodada C recebeu 21/30 e arte 7,0/10. O controle de sombra mudou 3.222 pixels nos pedestres, mas deixou o paiol inalterado. A análise mostrou que as máscaras calculadas desde a RV18 ficavam em memória sem atualização inicial de DataTexture. A versão zero impede o primeiro envio dos dados pelo WebGLRenderer. Portanto, as leituras das rodadas A a C não comprovam o efeito da máscara de prédios, mesmo quando a avaliação visual isolada o aceitava.

A rodada D testa a correção do envio inicial, inclusive ao criar outra partida com o acervo em cache. O teste rv23 verifica a versão positiva das duas texturas além do conteúdo dos pixels. O cenário, o procedimento de comparação e a referência foram mantidos.

O teste novo detectou versão zero durante uma execução iniciada antes da correção. No primeiro ensaio com o atlas ativo o escurecimento se estendia além dos alpendres. Reduzimos a vizinhança da cobertura de 27 × 27 para 15 × 15 texels e atenuamos a perda de luz difusa. A tela da vila passou de 19 para 20 texturas residentes com 15 chamadas de desenho, a 1920 × 1080 no perfil leve.

No perfil alto, ao alternar o recorte duro e a penumbra, a contagem de pixels que mudaram passou de 3.222 para 155.968 na tela. No recorte do paiol, de (998, 603) até (1180, 738) com limite superior exclusivo, passou de 86 para 8.818. No armazém, de (876, 405) até (1022, 531), passou de 147 para 3.477. Os retângulos também contêm chão e passantes. O ensaio comprova a resposta do efeito sem substituir a leitura artística.

### Resultado da rodada D

A leitura independente chegou a 23/30, média de 2,30, sem zeros, com arte em 7,7/10. Materiais, personagens e movimento receberam 3/3. As sete técnicas aplicáveis passaram e cinco foram justificadas como não aplicáveis. Foi atingido o mínimo técnico. Ainda não foram atingidas as metas de 27/30 e 8,5/10.

A leitura inicial do modo livre apontou dois P1. O mesmo avaliador examinou quatro vistas adicionais da campanha. A missão ocupa a área superior esquerda, com o estoque na faixa central. A hierarquia não impediu a leitura. A projeção estritamente ao norte foi mantida conforme K-ARTE-LUZ-E-TAIPA. A intensidade do contato foi classificada como P2 na campanha. Preservamos o parecer inicial e o complemento, sem recalcular a nota. Não há bloqueio identificado nas quatro vistas de campanha examinadas. O vínculo entre aviso de combate e minimapa no modo livre ainda requer validação em uso.

Recomendação de entrega para avaliação do operador na branch. Manter em aberto o aceite humano e o ensaio em hardware físico. O acabamento das bordas de sombra e a repetição dos troncos na caatinga merecem a próxima revisão.


Verificação completa aprovada. Mundo original com 3682 testes aprovados e 53 ignorados. Mundo transladado com 3678 aprovados e 61 ignorados. WebGL 2 no Chromium com SwiftShader. Acesso à fonte externa indisponível no ensaio. Sem medição em GPU física ou teste humano prolongado. As estratégias percorrem a simulação e o navegador carrega os estados registrados. Os desfechos fotografados não comprovam uma partida inteira por gestos.

Comparação com fef4e3f, mesma fase, semente, passo, inclinação, centro e zoom. Perfil leve. As amostras de heap registram memória JavaScript, sem medir memória da placa.

| Vista e largura | Chamadas | Triângulos | Texturas |
|---|---:|---:|---:|
| vila · 1366 | 15 → 15 | 122225 → 122549 | 19 → 20 |
| vila · 1920 | 15 → 15 | 183147 → 183963 | 19 → 20 |
| fixa · 1366 | 15 → 15 | 142294 → 143110 | 19 → 20 |
| fixa · 1920 | 15 → 15 | 182962 → 183778 | 19 → 20 |
| panorama · 1366 | 15 → 15 | 151659 → 152475 | 19 → 20 |
| panorama · 1920 | 15 → 15 | 176485 → 177301 | 19 → 20 |
| choque · 1366 | 12 → 12 | 180460 → 180460 | 19 → 20 |
| choque · 1920 | 13 → 13 | 217550 → 217550 | 19 → 20 |
| fase-04-boqueirao · 1366 | 11 → 11 | 104195 → 104195 | 19 → 20 |
| fase-04-boqueirao · 1920 | 11 → 11 | 105019 → 105019 | 19 → 20 |

No perfil alto, a vila em 1920 tem 16 chamadas e 198253 triângulos. Os controles de técnica repetem a cena e o instante, variando um termo por par. As sete imagens com o efeito restabelecido são idênticas. A metade de contato do atlas usa mais 294912 bytes R8 por cópia antes de custos do driver. O atlas inteiro ocupa 768 × 768 texels R8, ou 589.824 bytes. A RV18 não enviava sequer a metade de projeção à GPU. A correção acrescenta uma textura residente e não requer outra chamada de desenho. A textura é descartada por mundo e o cálculo é compartilhado pelo acervo.

Para as placas físicas, em máquina com as duas GPUs previstas, compilar com npm run build e npm run build:sertao e usar o medidor do projeto sem CANGACO_CHROMIUM em modo de emulação.

```sh
node tools/sertao/desempenho.mjs --placas rtx,radeon --corridas 5 --segundos 60 --saida test-output/rv26-placas
```


[Consultar a matriz completa](../../matriz-rv28.md).
