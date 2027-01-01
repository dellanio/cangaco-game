# Decisões e limites

## RV00–05

O defeito de seleção foi reproduzido sobre o botão de recolhimento. O teste de tela deve ler a seleção depois de um quadro da interface. A leitura síncrona logo depois de soltar ainda pode refletir a seleção anterior. O canvas captura o ponteiro só quando a origem é o mapa. A moldura da ajuda tinha uma regra de especificidade maior que a margem do texto. A ajuda recebe o foco enquanto está aberta. A seleção de mercadorias ordena uma cópia dos dados. Todos os ícones conservam seu ID e o clique ainda alterna o recebimento.

A ilustração nova é exclusivamente uma capa. O ganho de definição no menu não representa mudança de geometria na partida. A comparação com a imagem anterior precedeu a troca. Não houve substituição de personagem nomeado, de modelos compartilhados ou de retratos. Ver capa.md.

## RV06–12

Mantidos os esqueletos e os clipes de 29 tipos de unidades. A largura também se aplica à carga para não separar a ferramenta do corpo. O passo continua vinculado à distância e ao tamanho. A reação varia por ID. O primeiro teste de tiro vetou ampliar a faixa de altura dos atiradores. O instante dos golpes continua definido pela simulação. Os modelos de construção compartilham as mudanças de materiais e de contato. A inspeção do inventário e os testes de malha não equivalem a fotografar todos os ofícios em todos os estados de trabalho e destruição.

A projeção da abertura usa só o lado local. O zoom mínimo tem prioridade sobre caber a qualquer custo. As fases 04, 05, 07 e 09 testam respectivamente extensão vertical, extensão horizontal, dois grupos e proximidade dos objetivos. Em Cabedelo o forte e o ancoradouro continuam acessíveis pelos objetivos. Não se deslocou a névoa para expor o mar. As telas de vitória e derrota foram acionadas por estado de teste, e o encerramento por entrada direta.

O jornal confirma a onda no passo 2800 e mostra a seca no passo 4200. A regra de mostrar a manchete mais recente foi preservada. Os testes da interface verificam as duas fontes locais em uso e retêm separadamente os tipos locais e a folha externa.

## RV13–14

O primeiro parecer independente após as correções marcou 19 de 30, com luz e pessoas em 1. O controle repetido revelou que o vento continuava avançando entre fotografias do mesmo passo. Na segunda série o tempo entregue ao quadro também ficou fixo. O controle repetido deve voltar aos mesmos pixels. A técnica de ruído compara a modulação de solo. As normais são substituídas pelas geométricas no controle. A rugosidade é fixada em 0,85 no controle. A oclusão controla a contribuição do material, não as marcas de contato. As sombras usam a recepção da luz direcional. A prova da água isola a parcela de céu rasante, e não remove todo o Fresnel do material físico. ACES é a alternativa, com exposição constante.

Para os ensaios o Playwright injeta os interruptores no shader já compilado pelo jogo. Esses interruptores não fazem parte do executável entregue. O navegador de teste usa SwiftShader. A velocidade de reprodução da galeria não mede os quadros por segundo.

A segunda rodada reduz o espalhamento da sombra de contato. O sol continua ao sul, com sombra ao norte de comprimento inferior a 0,65 da altura. Tecidos variam por ID antes da aplicação da cor do bando. O combate usa apenas unidades próprias no recorte da câmera e libera a mesa de construção na entrada em luta numerosa. Reabrir a mesa continua permitido. A folha do jornal atenua a cena e tira de baixo dela o painel inferior. O menu mantém as explicações dos bloqueios acessíveis por foco.

## RV19 a RV28 · Piancó

A avaliação usou a revisão 82f2d52 do fantastic-game-starter. A imagem do operador e o sol a 57,5° permanecem. A direção de sombra ao norte limita a diagonal da imagem. Variamos coberturas e pátina pela posição, movimento do pescoço e cauda pela pose, vegetação pela elevação e céu pela rajada. Corrigimos a trave da moenda que excedia o limite do lote e a tora do lenhador à distância. O primeiro shader duplicava um identificador do barranco, corrigido antes das provas finais. Mantivemos a tecnologia do cliente e a identidade da capa.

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
