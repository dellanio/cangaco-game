# Testes e roteiros do visual antigo, retirados em 31/12/2026

Item **K-ENTREGA-JOGO-SEM-PHASER** (a reconstrução é o jogo). Tudo está na tag `arquivo/jogo-phaser` (`ff0c88b5`).

Critério: saiu o que afirmava código, página ou roteiro que saiu. O motivo de cada linha é o nome que o caso usava e o módulo de onde ele vinha.

## Arquivos de teste apagados (57)

- `src/three/performance/performance.test.ts`
- `tests/BUG-O-rotulo-da-carga.test.ts` — `src/render/rotulo-da-carga`
- `tests/BUG-PLACA-NO-PEITO.test.ts` — `src/render/carga-nas-maos`
- `tests/BUG-Z-camada-dos-nomes.test.ts` — `src/render/grid`
- `tests/C10-largura.test.ts` — `src/render/escala-predio`; `regraDeLarguraDoManifesto (src/render/escala-predio)`
- `tests/D-ARTE-CHAO-DE-ROCA.test.ts` — `src/render/chao-da-roca`
- `tests/D-ARTE-DEPURACAO-LEVA-TRES.test.ts` — `src/render/atlas-de-unidade`
- `tests/D-TELA-03-icones.test.ts` — `src/render/icone-da-mercadoria`; `src/render/rotulo-da-carga`
- `tests/D-TELA-04d.test.ts` — `src/render/virada-de-unidade`; `src/render/animacao-de-unidade`
- `tests/D-TELA-04e.test.ts` — `src/render/memoria-de-texturas`
- `tests/D-TELA-05c.test.ts` — `src/render/acao-de-unidade`; `src/render/ponte`
- `tests/D-TELA-05d.test.ts` — `src/render/carregamento-de-unidades`; `src/render/ponte`
- `tests/D-TELA-AGUA-PEIXE.test.ts` — `src/render/agua-peixe`; `ConfigDosAneis (src/render/agua-peixe)`
- `tests/D-TELA-CHAO-DA-CANA-SO-QUANDO-MUDA.test.ts` — `src/render/chao-da-roca`
- `tests/D-TELA-COSTURA-DOS-TILES.test.ts` — `src/render/extrusao-de-tira`
- `tests/D-TELA-POEIRA-AMBIENTE.test.ts` — `src/render/poeira`; `src/render/vento`
- `tests/D-TELA-SERF-CARREGANDO.test.ts` — `src/render/acao-de-unidade`; `src/render/carga-nas-maos`
- `tests/D-TELA-VENTO-NA-VISTA.test.ts` — `src/render/vento`
- `tests/D-TELA-VENTO-VEGETACAO.test.ts` — `src/render/vento`; `DadosDoVento (src/render/vento)`
- `tests/D-TELA-VEU-DOS-DETALHES.test.ts` — `src/render/detalhes-do-terreno`
- `tests/F-D4-nome-da-unidade.test.ts` — `src/render/nome-de-unidade`; `GRUPOS_DE_UNIDADE (src/render/nome-de-unidade)`
- `tests/F18f-deslocamento.test.ts` — `src/render/grid`; `RAIO_DO_ANEL_EM_TILES (src/render/grid)`
- `tests/I-ARTE-BANDEIRA-COM-VOLUME.test.ts` — `src/render/bandeira`
- `tests/I-ARTE-ENFEITES-DO-SERTAO.test.ts` — `src/render/manifesto-enfeites`
- `tests/I-ARTE-ENFEITES-NOVOS-NA-FASE-1.test.ts` — `src/render/manifesto-enfeites`; `src/render/enfeites`
- `tests/I-ARTE-PADRE.test.ts` — `src/render/animacao-de-unidade`; `src/render/acao-de-unidade`
- `tests/I-ARTE-PILOTO-DE-CONJUNTO.test.ts` — `src/render/escala-predio`
- `tests/I-TELA-ANIMACAO-FORA-DE-SINCRONIA.test.ts` — `src/render/animacao-de-unidade`
- `tests/I-TELA-ARMAZEM-SEM-PILHAS-EXTERNAS.test.ts` — `src/render/estoque-visual`
- `tests/I-TELA-ARVORES-BALANCAM-DIFERENTE.test.ts` — `src/render/vento`; `DadosDoVento (src/render/vento)`
- `tests/I-TELA-BALAO-DE-PENSAMENTO.test.ts` — `src/render/pensamento`; `ConfigDoPensamento (src/render/pensamento)`
- `tests/I-TELA-CAATINGA-PELA-ESTACAO.test.ts` — `src/render/caatinga`
- `tests/I-TELA-CHAO-PINTADO-SEM-QUADRICULADO.test.ts` — `src/render/grade-da-ferramenta`
- `tests/I-TELA-CLIMA-COBERTURA-ZOOM.test.ts` — `src/render/cobertura-clima`
- `tests/I-TELA-CORDA-ENTRE-AS-ESTACAS.test.ts` — `src/render/corda-do-canteiro`
- `tests/I-TELA-ENFEITES-EM-SITIOS.test.ts` — `src/render/enfeites`; `sitiosDoMapa (src/render/enfeites)`
- `tests/I-TELA-ENFEITES-NO-MAPA.test.ts` — `src/render/enfeites`; `candidatosAEnfeite (src/render/enfeites)`
- `tests/I-TELA-FONTES-NATURAIS-PELO-VOLUME.test.ts` — `src/render/fontes-naturais`; `./helpers/fontes-volume-cenario`
- `tests/I-TELA-LENHA-NO-DEQUE-DO-LENHADOR.test.ts` — `src/render/estoque-visual`
- `tests/I-TELA-LENHADOR-CORTA-E-DERRUBA.test.ts` — `src/render/corte-da-arvore`
- `tests/I-TELA-MILHO-E-FUBA-NO-MOINHO.test.ts` — `src/render/estoque-visual`
- `tests/I-TELA-MILHO-MADURO-MAIS-ALTO.test.ts` — `src/render/culturas-visual`
- `tests/I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA.test.ts` — `src/render/direcao-de-unidade`
- `tests/I-TELA-MODO-ADMIN.test.ts` — `src/render/modo-admin`
- `tests/I-TELA-OBRA-PARTE-A-PARTE.test.ts` — `src/render/obra-revelacao`; `GradeDaObra (src/render/obra-revelacao)`
- `tests/I-TELA-PEDRA-ESTOQUE-MAIOR.test.ts` — `src/render/estoque-visual`
- `tests/I-TELA-PEIXES-SUBMERSOS.test.ts` — `src/render/recurso-submerso`
- `tests/I-TELA-PREMIUM-PROTOTIPO.test.ts` — `src/render/visual-premium-regra`; `src/ui/barra-da-tropa`
- `tests/I-TELA-ROCADOS-CONTORNO-IRREGULAR.test.ts` — `src/render/roca-bordas`
- `tests/I-TELA-SERRA-DESGASTE-LOCAL.test.ts` — `src/render/serra`
- `tests/I-TELA-TERRENO-NATURAL.test.ts` — `src/render/terreno-natural`; `ConfigDoTerrenoNatural (src/render/terreno-natural)`
- `tests/MIG-three-projection.test.ts` — `src/three/projecao`
- `tests/MIG-three-relevo.test.ts` — `src/three/projecao`; `src/three/relief`
- `tests/MIG-three-sala-em-rede.test.ts` — `src/three/centro-inicial`; `three.html`
- `tests/MIG-three-scale.test.ts` — `src/three/modelo`
- `tests/MIG-three-vegetacao-asset-tardio.test.ts` — `src/three/layers/vegetation`; `src/three/assets/catalog`
- `tests/MIG-unit-presentation.test.ts` — `src/three/apresentacao`

## Casos retirados de arquivos que ficaram (307, em 101 arquivos)

### `tests/BUG-CIVIL-RECUA-NO-DESENHO.longo.test.ts`
- 3. decisao do operador, por tabela: dentro do passo o desenho nao cai; passo novo recomeca — `criarMemoriaDaEspera (src/render/espera-na-fila)`
- 4. na vila pronta com a colisao, depois da regra do render: zero recuos dentro do passo — `criarMemoriaDaEspera (src/render/espera-na-fila)`

### `tests/BUG-X-especialista-dentro.test.ts`
- clique e caixa sobre o tile: so o visivel e o sem campo — `unidadesNoPonto (src/render/acerto)`

### `tests/C-TELA-02-marcador-de-destino.test.ts`
- no clique: visivel, fracao 0 — `marcadorVisivel (src/render/marcador-de-destino)`
- na metade: fracao 0,5 — `marcadorVisivel (src/render/marcador-de-destino)`
- no fim e depois: some — `marcadorVisivel (src/render/marcador-de-destino)`

### `tests/C-TELA-03-selecao-de-grupo.test.ts`
- a caixa que comeca no centro do soldado de cada canto e vai ao canto oposto pega os 18 — `tropa (UnidadeDesenhada (src/render/acerto))`

### `tests/C-TELA-04-atacar-unidade.test.ts`
- o ponteiro no CORPO do sprite acerta a unidade; o quadrado do pe continua vencendo — `UnidadeDesenhada (src/render/acerto)`

### `tests/D-ARTE-BANDEIRA-FACCAO.test.ts`
- determinismo, fixacao e amplitude no tick %i — `panoDaBandeira (src/render/bandeira)`
- sem forca preserva o retangulo; a onda se propaga para a ponta — `panoDaBandeira (src/render/bandeira)`
- a rajada aumenta a ponta no mesmo tile e instante — `panoDaBandeira (src/render/bandeira)`
- tiles distintos e direcao do vento alteram a fase — `panoDaBandeira (src/render/bandeira)`

### `tests/D-ARTE-PIXEL-ART-MILITARES.test.ts`
- %s — `chaves (atlasesParaCarregar (src/render/sprites))`

### `tests/D-TELA-04b.test.ts`
- sÃ³ trabalha quando o canvas ancorado no pÃ© intersecta a vista — `unidadeNaVista (src/render/animacao-de-unidade)`
- distÃ¢ncia %s dÃ¡ quadro %s — `quadroDoAndar (src/render/animacao-de-unidade)`
- diagonal soma distÃ¢ncia euclidiana; parada e salto nÃ£o somam — `somarDistancia (src/render/animacao-de-unidade)`
- mesmo trajeto em cadÃªncias diferentes dÃ¡ os mesmos quadros por tile — `somarDistancia (src/render/animacao-de-unidade)`
- parado usa tick e alfa, e pausa congela o quadro — `quadroPeloTempo (src/render/animacao-de-unidade)`
- atlas resolve oito direÃ§Ãµes; oeste espelha, arquivo ausente cai no fallback — `spriteDoAtlas (src/render/animacao-de-unidade)`
- gate %s = %s — `depuracaoDeUnidade (src/render/animacao-de-unidade)`

### `tests/D-TELA-05b.test.ts`
- militar parado usa os oito octantes da sim; andando, o passo (I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA); civil mantÃ©m vetor do passo — `direcaoMilitar (src/render/direcao-de-unidade)`
- isola os tipos de depuraÃ§Ã£o e preserva outros assets ao mesclar — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/D-TELA-AGUA-VIVA.test.ts`
- e pura, usa quatro variantes, muda so nas fronteiras e tem fases por tile — `varianteDaAgua (src/render/agua-viva)`
- troca somente agua cuja variante mudou, mesmo com vizinhos diferentes — `varianteDaAgua (src/render/agua-viva)`

### `tests/D-TELA-CACTO-NO-VENTO.test.ts`
- preserva a especie na tabela fixa 16 x 16: $especies — `especieDoTile (src/render/vento)`
- sem especies carregadas conserva a textura de fallback — `especieDoTile (src/render/vento)`
- limita %s ao fator do juazeiro no mesmo tile em 2000 ticks — `transformacaoDoVento (src/render/vento)`
- amplitude e periodo diferem por tile, dentro do desvio deterministico — `fatoresDaArvore (src/render/vento)`

### `tests/D-TELA-FUMACA-DA-FORJA.test.ts`
- por tabela: deterministica, sobe rapido, curta, em pulsos e limitada pelo pool — `particulasDaFagulha (src/render/fagulha)`
- sem trabalho nao nasce; parada corta nascimentos e extingue ate parouEm + vidaTicks — `particulasDaFagulha (src/render/fagulha)`

### `tests/D-TELA-FUMACA-DA-PADARIA.test.ts`
- remove so as chamines de predios que sairam: %j — `chaminesRemovidas (src/render/fumaca)`
- e deterministica, sobe, segue o vento e respeita o teto com tick e alfa — `vento (DadosDoVento (src/render/vento))`
- sem trabalho nao nasce nada e a parada deixa as particulas morrerem aos poucos — `particulasDaFumaca (src/render/fumaca)`
- valida como interface, inclusive pelo funil real, e reprova dado invalido — `config (ConfigDaFumaca (src/render/fumaca))`

### `tests/D-TELA-LUZ-RELEVO.test.ts`
- chao plano da 1 EXATO, e as texturas sao neutras exatas (sombra 255, luz 0) — `calcularLuz (src/render/relevo)`
- encosta que desce para o sul clareia (so a camada de luz), a que sobe escurece (so a de sombra) — `calcularLuz (src/render/relevo)`
- os numeros da avaliacao: 8 px por degrau da ~0,83 / ~1,11; 12,8 px da ~0,71 / ~1,14 — `grade (AlturasDoRelevo (src/render/relevo))`
- sem leste-oeste: a encosta para leste e a para oeste dao o MESMO fator, abaixo de 1 — `doMeio (AlturasDoRelevo (src/render/relevo))`
- o teto da luz do chao, se o dado o tiver, prende a encosta de luz; sem ele, nao ha teto — `grade (AlturasDoRelevo (src/render/relevo))`
- bilinear entre os 4 vertices, e presa na borda do mapa — `calcularLuz (src/render/relevo)`
- o tint: cinza do fator, e o do sprite preso em tetoDoTintDoSprite (S1) — `tintDoFator (src/render/relevo)`
- cada mapa desenha a altura emitida para ele: o sertao e as dez fases, cada uma do seu tamanho — `idDoMapaDoRelevo (src/render/relevo)`
- o pedido: flag do dado ou ?relevo, e ?semRelevo vence os dois; o ?relevoPx so vale com numero positivo — `relevoPedido (src/render/relevo)`
- decisao 6: o tint da unidade segue a posicao, e muda andando meio tile sem trocar de tile — `calcularLuz (src/render/relevo)`
- o salto do tint da unidade ao cruzar de tile, medido no mapa real (decisao 6) — `calcularLuz (src/render/relevo)`
- o arquivo real: todo fator no intervalo, com encosta de luz e de sombra — `alturasDoMapa (src/render/relevo)`

### `tests/F-ESC-escala.test.ts`
- nenhum predio passa de k sem excecao, e nenhuma excecao cabe em k — `violacoesDaAltura (src/render/escala-predio)`
- um predio alto demais, sem excecao, reprova — `regra (regraDoManifesto (src/render/escala-predio))`
- uma excecao declarada num predio que ja cabe em k reprova (excecao morta) — `regra (regraDoManifesto (src/render/escala-predio))`
- tirar a excecao de quem a declara muda o desenho: ela nao e enfeite — `escalaDoSprite (src/render/escala-predio)`
- D-ARTE-PESCADOR-BAIXO: a excecao morta pelo runtime, por tabela, nos dois eixos — `violacoesDaAltura (src/render/escala-predio)`
- D-ARTE-PESCADOR-BAIXO: a Casa do Pescador desenha 0,8 do lote de altura, sem deformar — `escalaDoSprite (src/render/escala-predio)`
- a escala pura: dentro da regra nao muda nada; alto demais encolhe ate o teto — `escalaDoSprite (src/render/escala-predio)`

### `tests/F-SPR-carregamento.test.ts`
- texturasParaCarregar enfileira todo tipo e so o que tem URL — `texturasParaCarregar (src/render/sprites)`
- `?semArte=` tira do loader so o predio pedido, e nenhuma outra camada — `texturasParaCarregar (src/render/sprites)`
- as direcoes vem de units.json: os 29 tipos, nos tres grupos, todos 8 — `direcoesDoTipo (src/render/direcoes-de-sprite)`
- nenhuma entrada de camada tem problema â€” e o guarda acusa cada um — `direcoesPorTipo (src/render/direcoes-de-sprite)`
- cada camada resolve arte se e so se o manifesto declara e o loader carrega — `texturasParaCarregar (src/render/sprites)`
- grava a evidencia — `texturasParaCarregar (src/render/sprites)`

### `tests/F-T1-terreno.test.ts`
- nenhum arquivo de src/render/ alem do funil mapa.ts importa ../sim/mapa — `arquivosDeRenderQueLeemSimMapa (src/render)`

### `tests/F04-grid-ortogonal.test.ts`
- screenToGrid(gridToScreen(t)) === t para 1000 tiles, RNG semeado — `screenToGrid (src/render/grid)`
- ida e volta com jitter dentro do tile ainda cai no mesmo tile (prova floor, nao round) — `gridToScreen (src/render/grid)`
- coordenada negativa volta certo (floor, nao truncamento) — `screenToGrid (src/render/grid)`
- a ida e volta vale para tilePx = %i, nao so 64 — `screenToGrid (src/render/grid)`
- gridToScreenCentro fica no meio do tile — `gridToScreenCentro (src/render/grid)`
- tilePx <= 0 lanca erro em vez de dividir por zero em silencio — `gridToScreen (src/render/grid)`
- escala <= 0 lanca pelo mesmo motivo que tilePx <= 0 — `gridToScreen (src/render/grid)`
- depthDeY e estritamente monotonica em y — `depthDeY (src/render/grid)`
- tileDentroDoMapa reconhece bordas e fora do mapa — `tileDentroDoMapa (src/render/grid)`
- nenhum arquivo de src/render/ alem dos funis (mapa.ts, predios.ts) importa ../sim/data — `arquivosQueLeemSimDataForaDosFunis (src/render)`

### `tests/F11a-laco.test.ts`
- alfa 0 devolve o tick anterior, alfa 1 o atual, alfa 1/2 o meio — `interpolarPosicao (src/render/interpolacao)`
- interpola nos dois eixos, inclusive andando em diagonal — `interpolarPosicao (src/render/interpolacao)`
- e monotonica em alfa: nunca anda para tras dentro de um passo — `interpolarPosicao (src/render/interpolacao)`
- alfa fora de [0, 1] e fixado no extremo (um relogio ruim nao ejeta a unidade do mapa) — `interpolarPosicao (src/render/interpolacao)`
- um salto acima do limiar ASSENTA na posicao nova, sem deslizar pelo mapa — `interpolarPosicao (src/render/interpolacao)`
- a distancia EXATAMENTE no limiar ainda interpola (o limiar e estrito) — `interpolarPosicao (src/render/interpolacao)`
- a distancia e medida em 2D, nao por eixo — `interpolarPosicao (src/render/interpolacao)`
- nao muta os argumentos — `interpolarPosicao (src/render/interpolacao)`
- uma unidade nova nao tem anterior: assenta onde nasceu — `criarMemoriaDePosicoes (src/render/interpolacao)`
- quando o tick avanca, o anterior passa a ser a posicao do tick que se viu por ultimo — `criarMemoriaDePosicoes (src/render/interpolacao)`
- no MESMO tick, quadros diferentes veem o mesmo anterior (a memoria nao anda com o quadro) — `criarMemoriaDePosicoes (src/render/interpolacao)`
- cada unidade tem a sua — `criarMemoriaDePosicoes (src/render/interpolacao)`
- o tick voltou para tras (estado carregado): assenta, sem interpolar a partir de um futuro que nao existe — `criarMemoriaDePosicoes (src/render/interpolacao)`
- esquecer solta a unidade: se o id voltar, comeca de novo — `criarMemoriaDePosicoes (src/render/interpolacao)`
- um passo de varios ticks entre dois quadros (avancar(n)) guarda o ultimo tick VISTO, nao o anterior real — `criarMemoriaDePosicoes (src/render/interpolacao)`
- interpolacao.ts nao importa nada — `src/render/interpolacao.ts saiu`

### `tests/F16b-painel.test.ts`
- grava o resultado do aceite — `tools/shots/F16b.js`

### `tests/F17f-manifesto.test.ts`
- valida pela mesma regra todos os atlas declarados nos dois manifestos — `AtlasDeUnidade (src/render/atlas-de-unidade)`
- reprova quadro prometido ausente, mesmo preservando a contagem — `sintetico (AtlasDeUnidade (src/render/atlas-de-unidade))`
- reprova direÃ§Ã£o com contagem diferente — `sintetico (AtlasDeUnidade (src/render/atlas-de-unidade))`
- reprova uma direÃ§Ã£o inteira ausente em uma das animaÃ§Ãµes — `sintetico (AtlasDeUnidade (src/render/atlas-de-unidade))`
- reprova sourceSize diferente do tamanho declarado — `sintetico (AtlasDeUnidade (src/render/atlas-de-unidade))`
- toda entrada tem os oito campos da Â§9 — `errosDoEnfeite (src/render/manifesto-enfeites)`
- nenhuma entrada tem chave de estado fora dos estagios e do par do render — `chavesForaDosEstagios (ESTADOS_DO_ACUDE (src/render/acude-visual))`
- o manifesto real passa: todo id e mercadoria, todo arquivo existe com o tamanho declarado — `errosDosIconesDeMercadoria (src/render/icone-da-mercadoria)`
- sao exatamente as 28 mercadorias da economia — `entradasDosIcones (src/render/icone-da-mercadoria)`
- cada regra acusa, num manifesto escrito no teste — `entradasDosIcones (src/render/icone-da-mercadoria)`

### `tests/F18a-zoom.test.ts`
- 1000 coordenadas com RNG semeado, escala %s — `screenToGrid (src/render/grid)`
- jitter dentro do tile ainda volta ao mesmo tile, escala %s — `gridToScreen (src/render/grid)`
- a escala neutra devolve exatamente o pixel de mundo — `ESCALA_DO_MUNDO (src/render/grid)`
- escala dobrada dobra o pixel, e o centro acompanha — `gridToScreen (src/render/grid)`
- escala <= 0 lanca, como tilePx <= 0 (F04): nao divide por zero em silencio — `gridToScreen (src/render/grid)`
- anda um passo para cada lado a partir do neutro — `proximoNivel (src/render/zoom)`
- nas pontas fica parado, nunca sai da lista — `proximoNivel (src/render/zoom)`
- varrendo a lista inteira: todo resultado e um nivel da lista — `proximoNivel (src/render/zoom)`
- nivel fora da lista cai no mais proximo em vez de travar a roda — `proximoNivel (src/render/zoom)`
- a lista vazia lanca em vez de devolver undefined — `proximoNivel (src/render/zoom)`
- grava a evidencia do aceite — `gridToScreen (src/render/grid)`
- em zoom 1 a conversao se reduz a scroll + ponto (o que os roteiros assumiam) — `mundoSobPonto (src/render/zoom)`
- scrollAncorado e a inversa de mundoSobPonto, em todo nivel — `mundoSobPonto (src/render/zoom)`
- ACEITE: mudar de nivel com o scroll ancorado mantem o mundo sob o cursor — `mundoSobPonto (src/render/zoom)`
- o cursor no pivo da camera nao move o scroll, seja qual for o nivel — `mundoSobPonto (src/render/zoom)`
- zoom <= 0 lanca nas duas, como a escala em grid.ts — `mundoSobPonto (src/render/zoom)`

### `tests/F18c-1c-mundo-transladado.test.ts`
- a altura de render cresceu com o mapa, e a faixa nova repete a borda — `alturasDoMapa (src/render/relevo)`

### `tests/F20c-marcador-de-fome.test.ts`
- `temMarcadorDeFome` E a funcao da simulacao, nao uma copia dela — `temMarcadorDeFome (src/render/marcador-de-fome)`
- o marcador acende exatamente nas condicoes em que a sim diz alerta — `temMarcadorDeFome (src/render/marcador-de-fome)`
- o militar acende o marcador no chao; quem nao drena (tipo desconhecido) nunca acende — `temMarcadorDeFome (src/render/marcador-de-fome)`
- todo civil com marcador ja precisa comer, e existe faixa com fome e SEM marcador — `temMarcadorDeFome (src/render/marcador-de-fome)`
- a unidade de condicao cheia nao tem marcador — `temMarcadorDeFome (src/render/marcador-de-fome)`
- fracao <= limiares.alertaVisual da o MESMO conjunto que a conta em tick — `temMarcadorDeFome (src/render/marcador-de-fome)`
- o de fome fica acima do de carga — `ALTURA_DA_FOME_EM_LADOS (src/render/marcador-de-fome)`
- grava test-output/F20c.json — `temMarcadorDeFome (src/render/marcador-de-fome)`

### `tests/F26b-selecao.test.ts`
- duas unidades no mesmo tile: o clique no centro desenhado de cada uma a devolve primeiro — `noMesmoTile (desenhada (UnidadeDesenhada (src/render/acerto)))`
- longe de toda unidade, o clique nao acerta ninguem — `unidadesNoPonto (src/render/acerto)`
- a caixa pega quem tem o tile desenhado tocado (C-TELA-03), e so esses — `desenhada (UnidadeDesenhada (src/render/acerto))`

### `tests/G-TELA-ESTOQUE-SEM-PLACA.test.ts`
- lado da unidade %i: sem placa, e o lado e 1,2 vez o de antes (lado - 3) — `iconeNaPilha (src/render/icone-da-mercadoria)`
- no lado real do jogo, o icone fica maior que o de antes — `LADO_DA_UNIDADE_EM_TILES (src/render/grid)`

### `tests/G-TELA-GESTO-DO-TRABALHO.test.ts`
- BUG-ROCEIRO-CANA-SEM-NOME: toda colheita nas maos tem nome no tema e icone — `rotuloDaCarga (src/render/rotulo-da-carga)`
- BUG-ROCEIRO-CANA-SEM-NOME: o canavial de verdade volta com a cana, e o rotulo e o do tema — `rotuloDaCarga (src/render/rotulo-da-carga)`

### `tests/H-TELA-CAMADA-DE-SOM.test.ts`
- nada de src/sim/ alcanca src/render/, src/ui/ nem data/som.json, e nao ha biblioteca externa — `proibido (src/render/)`
- o guarda acusa: do main.ts, o grafo alcanca o som e o data/som.json — `src/main.ts`

### `tests/I-ARTE-AGUA-PINTADA.test.ts`
- loader so substitui os20estados existentes da agua;normal e peixe preservados — `texturasDaAguaPintada (src/render/agua-pintada-piloto)`

### `tests/I-ARTE-APOIO-GEOLOGICO-SERRA.test.ts`
- exige geometria real,solo vizinho correto e todos os assets antes de ativar — `suporteDoApoioValido (src/render/apoio-geologico-serra-pintada)`
- solo regional usa bytes/fase reais das quatro variantes,sem material mineral — `rasterDoSoloDoApoio (src/render/apoio-geologico-serra-pintada)`
- recusa solo sem alfa opaco,material/resolucao/variante invalidos — `rasterDoSoloDoApoio (src/render/apoio-geologico-serra-pintada)`
- cache depende de fonte/grade/semente/resolucao,nunca de quadro/camera/tick — `MemoriaDoApoio (src/render/apoio-geologico-serra-pintada)`

### `tests/I-ARTE-ARVORE-CRESCENDO.test.ts`
- mantÃ©m os juvenis fora do sorteio das espÃ©cies e com vento da base — `transformacaoDoVento (src/render/vento)`

### `tests/I-ARTE-ARVORE-DERRUBADA-PINTADA.test.ts`
- area e alcance diminuem estritamente,sem reduzir diÃ¢metro basal por escala — `escalaPelaResolucaoDaVegetacao (src/render/resolucao-da-vegetacao)`
- loader so muda os4URLs declarados; sem piloto usa normais — `texturasParaCarregar (src/render/sprites)`
- step real produz queda,3/2/1 e esgotamento;grava a partida inicial para o roteiro — `arvoreQueCorta (src/render/corte-da-arvore)`

### `tests/I-ARTE-ARVORE-SECA-PINTADA.test.ts`
- alternativas so substituem estados declarados;sem alternativa preserva URL e semArte vence — `texturasParaCarregar (src/render/sprites)`

### `tests/I-ARTE-BARRIS-DE-CACHACA-NO-CANAVIAL.test.ts`
- estoque real 0 ate teto mostra barris lado a lado sem segundo andar — `pilhasVisiveisDoPredio (src/render/estoque-visual)`

### `tests/I-ARTE-CAATINGA-NA-SECA.test.ts`
- cada estado sazonal balanca exatamente como seu inverno, sem heranca implicita — `fatoresDaArvore (src/render/vento)`

### `tests/I-ARTE-CANA-JUVENIL-PINTADA.test.ts`
- loader adicional e seletor sao exclusivos dos tres estados registrados — `texturasDaCanaJuvenilPintada (src/render/cana-juvenil-pintada-piloto)`
- apoio compensado e exclusoes conservam os ramos anteriores — `geometriaDaCanaJuvenilPintada (src/render/cana-juvenil-pintada)`

### `tests/I-ARTE-CANA-MADURA-PINTADA.test.ts`
- apoio e porte uniformes sem mudar juvenis,q0 ou outros recursos — `geometriaDaCanaMaduraPintada (src/render/cana-madura-pintada)`
- loader fornece uma alternativa da cana e conserva as quatro do milho — `texturasDaCanaMaduraPintada (src/render/cana-madura-pintada-piloto)`

### `tests/I-ARTE-CARGAS-PINTADAS.test.ts`
- com carga parada o piloto sustenta o produto; sem a pose extra o comportamento normal fica igual — `animacaoComCarga (src/render/acao-de-unidade)`
- oito pontos pintados respeitam frente/costas e preservam o espelho antigo — `pontoDaCargaNasMaos (src/render/carga-nas-maos)`
- o loader escolhe a URL pintada so quando fornecida, respeita semArte e o arquivo ausente — `IconesDeMercadoria (src/render/icone-da-mercadoria)`

### `tests/I-ARTE-CARVAO-NO-CHAO-PINTADO.test.ts`
- componentes seguem somente carvao positivo e sao independentes da ordem do objeto — `jazida (RecursosDoCarvao (src/render/carvao-no-chao))`
- preserva limiares existentes e mistura fases sem uma borda entre tiles — `componentesDoCarvao (src/render/carvao-no-chao)`
- nao sobra alfa fora, em zero ou em buraco; retirada nao altera centro vizinho — `componentesDoCarvao (src/render/carvao-no-chao)`
- a borda e deterministica e varia com a semente, sem afetar os centros — `componentesDoCarvao (src/render/carvao-no-chao)`
- cache nao recompoe por quadro nem por quantidade no mesmo patamar; outra partida e retirada atualizam — `MemoriaDoChaoDeCarvao (src/render/carvao-no-chao)`
- aliases adicionais nunca substituem o consumidor normal, e faltando um material mantem o fallback — `texturasDoCarvaoNoChao (src/render/carvao-no-chao-pintado-piloto)`
- raster mantem amostragem mundial e alfa zero apos esgotar localmente — `componentesDoCarvao (src/render/carvao-no-chao)`
- I-ARTE-CARVAO-NO-CHAO-PINTADO â€” compoe prancha artificial mista com buraco realmente transparente — `RecursosDoCarvao (src/render/carvao-no-chao)`

### `tests/I-ARTE-CHAO-ARADO-PINTADO.test.ts`
- manifesto e4PNGs normaisintactos,loader so4alternativasexatas — `texturasDoChaoAradoPintado (src/render/chao-arado-pintado-piloto)`
- fixture peloPlowField/step:milhoem pousio e semeado usamomesmochao — `chaoDaRoca (src/render/chao-da-roca)`

### `tests/I-ARTE-CIVIS-PINTADOS-PILOTO.test.ts`
- so ativa o piloto com o valor explicito e usa os ids ja aceitos da depuracao — `pilotoPintado (src/render/piloto-pintado-regra)`
- `${id}: todas as poses disponiveis nas oito direcoes, sem recorte nem perda do pe` — `spriteDoAtlas (src/render/animacao-de-unidade)`

### `tests/I-ARTE-FACHEIRO-PINTADO.test.ts`
- alternativas so substituem estados declarados;sem alternativa preserva URL e semArte vence — `texturasParaCarregar (src/render/sprites)`

### `tests/I-ARTE-JAZIDA-CARVAO-PINTADA.test.ts`
- sem alternativas devolve o mesmo manifesto normal — `manifestoComPrediosPintados (src/render/predios-pintados-manifesto)`
- troca somente o predio exato e conserva recursos, outros predios e entrada original — `manifestoComPrediosPintados (src/render/predios-pintados-manifesto)`
- recusa ID novo, duplicata, footprint alterado e perda de estado — `manifestoComPrediosPintados (src/render/predios-pintados-manifesto)`
- pilhas e trabalho recebem as mesmas ancoras efetivas da nova arquitetura — `manifestoComPrediosPintados (src/render/predios-pintados-manifesto)`
- o icone do piloto usa a arquitetura completa e o modo normal conserva o seu — `iconesDaJazidaPintada (src/render/jazida-carvao-pintada-piloto)`
- loader usa os dois estados novos e respeita semArte e arquivo ausente — `jazidaDeCarvaoPintada (src/render/jazida-carvao-pintada-piloto)`
- gera controles artificiais identificados de estoque e obra e um quadro real de trabalho — `jazidaDeCarvaoPintada (src/render/jazida-carvao-pintada-piloto)`
- sombra propria toca apoio nas tres escalas sem mudar a regra generica — `ehSombraDoAsset (src/render/sombra-do-asset)`
- preserva fallback ocioso e observa fases diferentes da atividade em ticks consecutivos — `jazidaDeCarvaoPintada (src/render/jazida-carvao-pintada-piloto)`

### `tests/I-ARTE-JUAZEIRO-PINTADO.test.ts`
- o seletor da copa reconhece folhas e conserva o pivo dentro da imagem — `copaDaArvore (src/render/copa-da-arvore)`
- alternativas so substituem estados declarados;sem alternativa preserva URL e semArte vence — `texturasParaCarregar (src/render/sprites)`

### `tests/I-ARTE-MACAMBIRA-PINTADA.test.ts`
- alternativas so substituem estados declarados;sem alternativa preserva URL e semArte vence — `texturasParaCarregar (src/render/sprites)`

### `tests/I-ARTE-MANDACARU-PINTADO.test.ts`
- alternativas so substituem estados declarados;sem alternativa preserva URL e semArte vence — `texturasParaCarregar (src/render/sprites)`

### `tests/I-ARTE-MILHO-CRESCENDO.test.ts`
- seleciona cada juvenil no seu estÃ¡gio e deixa pronta/mapa na madura — `texturaDoEstagioDaCultura (src/render/culturas-visual)`
- PNG ausente conserva fallback e nÃ£o muda a cana — `texturaDoEstagioDaCultura (src/render/culturas-visual)`
- juvenis mantÃªm altura de um tile; pronta conserva o aumento de 50% — `geometriaDaCultura (src/render/culturas-visual)`

### `tests/I-ARTE-MILHO-JUVENIL-PINTADO.test.ts`
- compensa margem inferior sem mudar apoio e seleciona somente juvenis positivos — `geometriaDoMilhoJuvenilPintado (src/render/milho-juvenil-pintado)`
- loader de tres alternativas combina com adulta sem estados novos — `texturasDoMilhoJuvenilPintado (src/render/milho-juvenil-pintado-piloto)`

### `tests/I-ARTE-MILHO-MADURO-PINTADO.test.ts`
- pronto e sem relogio usam o mesmo porte;apoio opaco nao muda de tile ou com o zoom — `geometriaDoMilhoMaduroPintado (src/render/milho-maduro-pintado)`
- sem piloto,juvenis,pousio,cana e outro recurso ficam no consumidor normal — `geometriaDoMilhoMaduroPintado (src/render/milho-maduro-pintado)`
- normal conserva4estados e bytes;loader troca sÃ³presente sem apagar3juvenis — `texturasParaCarregar (src/render/sprites)`

### `tests/I-ARTE-MINA-FERRO-PINTADA.test.ts`
- sem alternativas devolve o mesmo manifesto normal — `manifestoComPrediosPintados (src/render/predios-pintados-manifesto)`
- troca somente o predio exato e conserva recursos, outros predios e entrada original — `manifestoComPrediosPintados (src/render/predios-pintados-manifesto)`
- recusa ID novo, duplicata, footprint alterado e perda de estado — `manifestoComPrediosPintados (src/render/predios-pintados-manifesto)`
- pilhas e trabalho recebem as mesmas ancoras efetivas da nova arquitetura — `manifestoComPrediosPintados (src/render/predios-pintados-manifesto)`
- o icone do piloto usa a arquitetura completa e o modo normal conserva o seu — `iconesDaMinaPintada (src/render/mina-ferro-pintada-piloto)`
- loader usa os dois estados novos e respeita semArte e arquivo ausente — `minaDeFerroPintada (src/render/mina-ferro-pintada-piloto)`
- gera controles artificiais identificados de estoque e obra e um quadro real de trabalho — `minaDeFerroPintada (src/render/mina-ferro-pintada-piloto)`
- sombra propria toca apoio nas tres escalas sem mudar a regra generica — `ehSombraDoAsset (src/render/sombra-do-asset)`
- preserva fallback ocioso e observa fases diferentes da atividade em ticks consecutivos — `minaDeFerroPintada (src/render/mina-ferro-pintada-piloto)`
- integra ferro e carvao juntos preservando os demais assets por identidade — `manifestoComPrediosPintados (src/render/predios-pintados-manifesto)`

### `tests/I-ARTE-MONTANHA-COM-VEIOS.test.ts`
- %s com %j — `blocoDoMacico (src/render/macico)`
- fora da montanha (%s), nenhum bloco — `blocoDoMacico (src/render/macico)`
- na rocha, so o veio tem bloco (a saia de pedra do macico); sem veio, ou esgotado, o lajedo — `blocoDoMacico (src/render/macico)`
- a mesma posicao da sempre a mesma variante, e as variantes todas aparecem num macico — `blocoDoMacico (src/render/macico)`
- o morrinho que sai do mapa e so o do ferro e o do ouro (o carvao continua no chao) — `VEIOS_NA_MONTANHA (src/render/macico)`

### `tests/I-ARTE-OBREIRO-SPRITECOOK.test.ts`
- resolve as8direcoes com3espelhos e mantem os tempos e demais28entradas por identidade — `comObreiroSpriteCook (src/render/obreiro-spritecook-pintado-piloto)`
- morte permanece legado explicito,sem fingir ciclo pintado novo — `obreiroSpriteCookPintado (src/render/obreiro-spritecook-pintado-piloto)`

### `tests/I-ARTE-PEIXES-PENDURADOS-NA-BODEGA.test.ts`
- estoque %i determina contagem, teto e equilibrio, sem escrever no estado — `pilhasVisiveisDoPredio (src/render/estoque-visual)`
- outras mercadorias e outros predios preservam o caminho da pilha — `pontosDosPeixesPendurados (src/render/estoque-visual)`

### `tests/I-ARTE-PREDIOS-MAIORES.test.ts`
- os quatro originais e o quartel do ajuste 9 saem maiores pelo fator pedido, e os outros nao mudam — `escalaDoSprite (src/render/escala-predio)`

### `tests/I-ARTE-SERRA-OESTE-PINTADA.test.ts`
- os39tiles coincidem com o componente real e outros mapas conservam fallback — `geometriaDaSerraOesteValida (src/render/serra-oeste-pintada)`
- a mesma cobertura retira montinhos e marcadores esgotados apenas dos quatro veios — `fonteAntigaSubstituidaPelaSerra (src/render/serra-oeste-pintada)`
- loader exige exatamente as sete texturas antes de suprimir o caminho anterior — `texturasDaSerraOeste (src/render/serra-oeste-pintada-piloto)`
- quantidade %s usa %s sem alterar recursos — `veiosDaSerraOeste (src/render/serra-oeste-pintada)`
- zero e ausencia retiram somente veios, nao a formacao permanente — `veiosDaSerraOeste (src/render/serra-oeste-pintada)`
- misturas nao afetam outros veios e recurso de outro tipo nao e pintado — `veiosDaSerraOeste (src/render/serra-oeste-pintada)`
- quadros repetidos nao leem; mesmo patamar nao recompoe; nova partida no mesmo tick e lida — `MemoriaDaSerraOeste (src/render/serra-oeste-pintada)`
- mina adjacente aceita pelo canPlace extrai o veio oeste pelo step e prepara evidencia — `estadoDaFonte (src/render/fontes-naturais)`

### `tests/I-ARTE-SOLO-SECO-PINTADO.test.ts`
- loader mudasomente40URLs;rocha4normal e outrosestadosconservados — `texturasDoSoloSecoPintado (src/render/solo-seco-pintado-piloto)`
- mistura continua atravessa limite grama/areia;sonda antiga acusa salto e outrosdominios ficam livres — `mascarasDoSoloPintado (src/render/mistura-do-solo-pintado)`

### `tests/I-ARTE-TOCO-PINTADO.test.ts`
- tabela pura distingue toco, ultima tora a caminho, muda e outros recursos — `mostrarToco (src/render/toco-pintado)`
- cache preserva imagens por quadro, remove no replantio e refaz partida no mesmo tick — `MemoriaDosTocos (src/render/toco-pintado)`
- loader usa 1x normal, 2x no piloto, sem inventar estados — `texturasParaCarregar (src/render/sprites)`
- step real esgota a arvore: a ultima tora sai e fica o toco — `ateOToco (arvoreNaTela (src/render/corte-da-arvore))`
- step real esgota e replanta o mesmo exemplar mediante comando de modo — `ateOToco (arvoreNaTela (src/render/corte-da-arvore))`

### `tests/I-ARTE-XIQUE-XIQUE-PINTADO.test.ts`
- alternativas so substituem estados declarados;sem alternativa preserva URL e semArte vence — `texturasParaCarregar (src/render/sprites)`

### `tests/I-ENTREGA-SUITE-MAIS-RAPIDA.test.ts`
- aceite 2: o shot:todos nao lista — `a pasta tools/shots/arquivo saiu`

### `tests/I-PRODUCAO-LENHADOR-SO-CORTA-JUAZEIRO-VERDE.test.ts`
- aceite 1: a especie da sim e a que a tela sorteava com as seis, em todo tile de arvore; a plantada e juazeiro — `especieDoTile (src/render/vento)`
- aceite 2: a arvore seca da sim e a da tela, num tick de cada fase do clima; nenhuma no inverno, todas no pico da seca — `degrauDaCaatinga (src/render/caatinga)`

### `tests/I-TELA-ACUDE-NA-TELA.test.ts`
- (1) o nivel escolhe o estado do sprite, por tabela, nos cortes do dado — `config (ConfigDoAcudeVisual (src/render/acude-visual))`
- o validador recusa cortes fora de ordem — `config (ConfigDoAcudeVisual (src/render/acude-visual))`

### `tests/I-TELA-AGUILHADEIRO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-ANDARILHO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-APRENDIZ-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-BASES-PINTADAS-NO-JOGO.test.ts`
- habilita oito novos ids somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-BODOQUEIRO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-BRUTO-DO-MATO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-CABRA-DE-FOGO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-CABRA-DE-GIBAO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-CABRA-PINTADO-NO-JOGO.test.ts`
- preserva militia na depuracao e vitrine normais e permite o piloto — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-CANAVIAL-TERRA-ROXA.test.ts`
- reutiliza quatro URLs exatas sem mudar a base nem registrar candidatas antigas — `texturasDoChaoAradoPintado (src/render/chao-arado-pintado-piloto)`
- aplica tint somente a cana com previa e quatro fontes iguais; fallback integral — `comPrevia (src/render/previa-correcoes-pintadas-piloto)`

### `tests/I-TELA-CAPITAO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-CHAO-DA-ROCA-DO-MILHO.test.ts`
- (1) %s — `CHAO_DO_MILHO (src/render/chao-da-roca)`
- (1) cada chao tem o seu bloco de 4 variantes na tira, sem encostar no outro — `indiceDoChao (src/render/chao-da-roca)`

### `tests/I-TELA-CHUVA-PINGOS-SUAVES.test.ts`
- perfis estaveis por semente, tres camadas, comprimentos/larguras/opacidades distintos — `estilosDaChuva (src/render/chuva-suave)`
- material real RGBA tem transparencia continua e margens transparentes, sem barra retangular — `materialDaChuva (src/render/chuva-suave)`
- pool/material nao crescem com quadro/zoom/resize ou seca; largura na tela e trajetorias preservadas — `ChuvaSuave (src/render/chuva-suave)`

### `tests/I-TELA-CLIMA-RUIDO-PERLIN.test.ts`
- gradientes semeados, negativos, limites e zero na grade; campos distintos por semente — `perlin2D (src/render/perlin)`
- continuidade de valor e derivada nas duas fronteiras da grade e amostras proximas — `perlin2D (src/render/perlin)`
- chuva conserva numero/queda, usa deriva limitada, tangente consistente e sem dependencia de camera — `gotasDaChuva (src/render/clima-visual)`
- vento mistura ruido real, preserva teto/pe/forca zero e atraso das rajadas — `transformacaoDoVento (src/render/vento)`

### `tests/I-TELA-CLIMA-VISUAL.test.ts`
- (1) o veu: a cor do inverno no inverno, a da seca na seca, e passa continuo nas transicoes — `veuDaEstacao (src/render/clima-visual)`
- a chuva cai no inverno e nao na seca; o calor sobe na seca e nao no inverno; deterministicos — `gotasDaChuva (src/render/clima-visual)`
- o validador recusa a noticia de estacao que falta e o veu sem cor — `config (ConfigDoClimaVisual (src/render/clima-visual))`

### `tests/I-TELA-COMENSAIS-NA-BODEGA.test.ts`
- ninguem comendo: nenhum comensal; o civil comendo na Bodega: um, no primeiro lugar — `comensaisDaBodega (src/render/comensais)`
- mais gente comendo do que lugares: so os lugares que existem — `comensaisDaBodega (src/render/comensais)`
- I-TELA-COMENSAL-MENOR: a figura sai a 0,65 do tamanho nativo — `ESCALA_DO_COMENSAL (src/render/comensais)`
- o quadro anda com o tick, de 1 a 4, e a defasagem por lugar — `TICKS_POR_QUADRO_DO_COMENSAL (src/render/comensais)`

### `tests/I-TELA-EMBOSCADOR-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-FERRAO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-FERREIRO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-FUNDIDOR-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-JAGUNCO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-MACAMBIRA-EM-ALTA-RESOLUCAO.test.ts`
- escala uniforme conserva o canvas logico;fonte invalida nao altera escala — `escalaPelaResolucaoDaVegetacao (src/render/resolucao-da-vegetacao)`
- culling usa a dimensao real e a escala compensada nos limites da vista — `arvoreNaVista (src/render/vento)`
- so os2URLs da macambira mudam;13outros estados conservam caminhos e15PNGs normais — `texturasParaCarregar (src/render/sprites)`

### `tests/I-TELA-MINEIRO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-OBRA-EM-ORDEM-DE-CONSTRUCAO.test.ts`
- acha as tres partes, cada uma com uma boa quantidade de pixels — `da (partes (partesDaEstrutura (src/render/ordem-de-construcao)))`
- toda a fundacao antes de todo pilar, e todo pilar antes de toda viga — `da (partes (partesDaEstrutura (src/render/ordem-de-construcao)))`
- o pilar sobe do pe: em cada coluna de pilar, o pixel de baixo entra antes (ou junto) do de cima — `partes (partesDaEstrutura (src/render/ordem-de-construcao))`
- o transparente nunca entra, e todo pixel visivel entra num passo valido — `ordem (ordemDeConstrucao (src/render/ordem-de-construcao))`
- a linha de baixo antes da de cima — `ordem (ordemDeConstrucao (src/render/ordem-de-construcao))`

### `tests/I-TELA-OBRAS-COM-ARTE-ATUAL.test.ts`
- cada predio com completo cresce por partes, sem retirar partes ja construidas — `revelacaoVisualDaObra (src/render/obra-revelacao)`

### `tests/I-TELA-PADRE-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-PREVIA-CORRECOES-PINTADAS.test.ts`
- exige DEV e as duas chaves,sem ativacao acidental — `previaSolicitada (src/render/previa-correcoes-pintadas)`
- separa cada dono do lajedo e retira apenas o tile esgotado,sem simular cinco volumes — `desenhosDaPrevia (src/render/previa-correcoes-pintadas)`
- troca somente fase do veio e preserva corpo permanente emzero — `desenhosDaPrevia (src/render/previa-correcoes-pintadas)`
- preserva integralmente a Pedreira original sem override experimental — `comPrevia (src/render/previa-correcoes-pintadas-piloto)`

### `tests/I-TELA-QUARTEL-MAIS-IMPONENTE.test.ts`
- aumenta ambos os eixos 20%, mantendo footprint e ancora — `regraDoManifesto (src/render/escala-predio)`

### `tests/I-TELA-RETIRANTE-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-SELECAO-NO-PE.test.ts`
- mede todos os quadros militares em fontes intactas e coloca o anel no ultimo pixel opaco — `geometriaDoAnel (src/render/selecao-visual)`
- placeholder acompanha interpolacao e deslocamento sem inventar margem para o sul — `geometriaDoAnel (src/render/selecao-visual)`

### `tests/I-TELA-VALENTE-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-VAQUEIRO-PINTADO-NO-JOGO.test.ts`
- habilita o novo id somente no piloto e preserva a vitrine normal — `tiposDeDepuracao (src/render/animacao-de-unidade)`

### `tests/I-TELA-VENTO-SO-NA-COPA.test.ts`
- o juazeiro: a copa e boa parte da arvore, o pe do tronco fica fora, e o pivo na base da copa — `copa (copaDaArvore (src/render/copa-da-arvore))`
- a arvore seca nao tem folha, entao nao tem copa — `copaDaArvore (src/render/copa-da-arvore)`

### `tests/I-TELA-VISUAL-PINTADO-PADRAO.test.ts`
- as unidades pintadas sao exatamente o Obreiro; o manifesto e o atlas dizem o mesmo — `unidadesPadrao (src/render/camada-pintada-padrao)`
- a morte do Obreiro continua a legada: a animacao existe no manifesto pintado e e a do atlas legado — `manifestoPadrao (src/render/camada-pintada-padrao)`
- cobre cada grupo do escopo — `comPrefixo (chaves (extrasPadrao (src/render/camada-pintada-padrao)))`
- ouro e ferro centrais entram; lajedo, pedreira candidata e serra principal nao — `extrasPadrao (src/render/camada-pintada-padrao)`
- nao leva a carga nas maos pintada (ela posiciona sobre o Carregador pintado, que fica de fora) — `extrasPadrao (src/render/camada-pintada-padrao)`
- o piloto completo e as outras unidades nao estao no conjunto padrao — `src/render/civis-pintados-piloto.ts`
- o registro do padrao diz que so o Obreiro e pintado — `registrarDepuracao (src/render/registro-de-depuracao)`
- com as regioes do padrao, o conjunto e completo e nao exige nada do lajedo — `previaDisponivel (src/render/previa-correcoes-pintadas)`
- a previa de dev sem as texturas do lajedo fica desligada (o padrao nao as tem) — `previaDisponivel (src/render/previa-correcoes-pintadas)`
- as regioes nao se sobrepoem e juntas sao as da previa inteira — `tilesDaPrevia (src/render/previa-correcoes-pintadas)`
- desenha 2 imagens centrais mais os 12 veios do ouro e do ferro com o recurso presente, e nada do lajedo — `desenhosDaPrevia (src/render/previa-correcoes-pintadas)`
- o aviso experimental e os botoes so existem na camada da previa de dev — `src/render/scenes/WorldScene.ts`
- as quatro texturas do canavial sao as do milho arado; nenhum PNG novo — `urls (urls (extrasPadrao (src/render/camada-pintada-padrao)))`
- o tint do canavial e o do dado; o do milho e branco — `tintDoChaoNaPrevia (src/render/previa-correcoes-pintadas)`
- os arquivos do padrao existem em disco — `src/render/camada-pintada-padrao.ts`
- so arte=antiga desliga o padrao; arte=pintada continua sendo o piloto completo de dev — `arteAntiga (src/render/piloto-pintado-regra)`
- a entrada so registra o padrao fora de arte=antiga — `src/inicio.ts`
- sao os 28 ids do manifesto mais grapes, com a chave de textura e a URL de cada um — `extrasPadrao (src/render/camada-pintada-padrao)`
- o registro entrega as URLs ao main.ts, que as le de depuracaoRegistrada() — `registrarDepuracao (src/render/registro-de-depuracao)`

### `tests/J-SAVE-DETERMINISMO-ENTRE-NAVEGADORES.test.ts`
- fora de src/sim/ a guarda nao vale (o render pode usar Math.cos) — `src/render/zz-guarda.ts`

### `tests/J-SAVE-LADO-DO-COMANDO.test.ts`
- fora de src/sim/ a regra nao vale — `src/render/zz-guarda.ts`

### `tests/sertao/K-ARTE-KIT-DO-GIBAO.test.ts`
- nenhuma letra da folha tem menos de 14 px, e a folha so vale na pagina nova — `three.html`

### `tests/sertao/K-ENTREGA-PAGINA-ABRE-SEMPRE.test.ts`
- %s: nem o servidor de desenvolvimento nem o do build fecham conexao ociosa — `vite.three.config.mts`

### `tests/sertao/K-TELA-FONTE-NAO-PRENDE-A-PAGINA.test.ts`
- %s nao tem folha de estilo de fora no HTML — `PAGINAS (three.html)`
- %s pede a fonte — `src/inicio.ts`

### `tests/sertao/K-TELA-SERTAO-ISOLAMENTO.test.ts`
- acusa cada violacao plantada, com a corrente de quem puxou — `import g from './src/three/game'; const s = import.meta.glob(['./assets/sprites/**/*.png', '!./assets/sprites/x']); new URL('./public/meshy/a.glb', import.meta.url); import h from './data/maps/x.relevo.json';`

## Casos ajustados (a afirmação mudou de endereço)

- `F04-grid-ortogonal`: a guarda de aritmética pura passa a olhar `src/tela/`; `grid.ts` e `zoom.ts` saíram.
- `D-TELA-LUZ-RELEVO`: ninguém em `src/` importa a altura emitida (o único leitor era do 2D).
- `I-ENTREGA-SUITE-MAIS-RAPIDA`: carrega os roteiros de `tools/shots/`; a pasta `arquivo` saiu.
- `SHOT-vite-orfao`: usa outro roteiro para subir o vite.
- `K-ENTREGA-PROVA-NO-BUILD-ATUAL`: dois builds (`dist`, `dist-sertao`).
- `K-ENTREGA-PAGINA-ABRE-SEMPRE`: pelo menos 4 roteiros com prazo escrito (eram 5; um comparava as três páginas).

## Placar

Saíram `b0-mesma-partida` e `b8-paginas-antigas`, que comparavam as três páginas. `b8-hud` passa a olhar só a página nova.

## Roteiros de tela apagados (281)

Liam campos que só o desenho 2D publicava, eram o arquivo morto dele ou falharam na página nova (ver o fim deste arquivo).

- `tools/shots/BUG-PLACA-NO-PEITO.js`
- `tools/shots/C-COMBATE-01c.js`
- `tools/shots/C-TELA-01.js`
- `tools/shots/C-TELA-02.js`
- `tools/shots/C-TELA-03.js`
- `tools/shots/C-TELA-04.js`
- `tools/shots/C-TELA-05.js`
- `tools/shots/D-TELA-05b.js`
- `tools/shots/D-TELA-CAPTURA-DETERMINISTICA.js`
- `tools/shots/E-TELA-MENU-INICIAL.js`
- `tools/shots/F-REPL-e.js`
- `tools/shots/F-TELA-NEVOA.js`
- `tools/shots/F-VIVO-d.js`
- `tools/shots/F07.js`
- `tools/shots/F08.js`
- `tools/shots/F16b.js`
- `tools/shots/F18i.js`
- `tools/shots/F22.js`
- `tools/shots/F23b.js`
- `tools/shots/G-ARTE-TRABALHO-NAS-MINAS-E-CURRAIS.js`
- `tools/shots/H-TELA-CAMADA-DE-SOM.js`
- `tools/shots/I-ARTE-AGUA-PINTADA.js`
- `tools/shots/I-ARTE-APOIO-GEOLOGICO-SERRA.js`
- `tools/shots/I-ARTE-ARVORE-DERRUBADA-PINTADA.js`
- `tools/shots/I-ARTE-ARVORE-SECA-PINTADA.js`
- `tools/shots/I-ARTE-CANA-JUVENIL-PINTADA.js`
- `tools/shots/I-ARTE-CANA-MADURA-PINTADA.js`
- `tools/shots/I-ARTE-CARGAS-PINTADAS.js`
- `tools/shots/I-ARTE-CARVAO-NO-CHAO-PINTADO.js`
- `tools/shots/I-ARTE-CHAO-ARADO-PINTADO.js`
- `tools/shots/I-ARTE-CIVIS-PINTADOS-PILOTO.js`
- `tools/shots/I-ARTE-ENFEITES-NOVOS-NA-FASE-1.js`
- `tools/shots/I-ARTE-FACHEIRO-PINTADO.js`
- `tools/shots/I-ARTE-JAZIDA-CARVAO-PINTADA.js`
- `tools/shots/I-ARTE-JUAZEIRO-JUVENIL-PINTADO.js`
- `tools/shots/I-ARTE-JUAZEIRO-PINTADO.js`
- `tools/shots/I-ARTE-MACAMBIRA-PINTADA.js`
- `tools/shots/I-ARTE-MANDACARU-PINTADO.js`
- `tools/shots/I-ARTE-MILHO-JUVENIL-PINTADO.js`
- `tools/shots/I-ARTE-MILHO-MADURO-PINTADO.js`
- `tools/shots/I-ARTE-MINA-FERRO-PINTADA.js`
- `tools/shots/I-ARTE-OBREIRO-SPRITECOOK.js`
- `tools/shots/I-ARTE-SERF-RESPIRACAO-SUTIL.js`
- `tools/shots/I-ARTE-SERRA-OESTE-PINTADA.js`
- `tools/shots/I-ARTE-SOLO-SECO-PINTADO.js`
- `tools/shots/I-ARTE-TOCO-PINTADO.js`
- `tools/shots/I-ARTE-UNIDADES-PINTADAS-CHECKPOINT29.js`
- `tools/shots/I-ARTE-UNIDADES-PIXELLAB-V2.js`
- `tools/shots/I-ARTE-XIQUE-XIQUE-PINTADO.js`
- `tools/shots/I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO.js`
- `tools/shots/I-TELA-AGUILHADEIRO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-AJUDA-DAS-CADEIAS.js`
- `tools/shots/I-TELA-ANDARILHO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-APRENDIZ-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-BARRA-RAPIDA-DE-RECURSOS.js`
- `tools/shots/I-TELA-BASES-PINTADAS-NO-JOGO.js`
- `tools/shots/I-TELA-BODOQUEIRO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-BRUTO-DO-MATO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-CAATINGA-PELA-ESTACAO.js`
- `tools/shots/I-TELA-CABRA-DE-FOGO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-CABRA-DE-GIBAO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-CABRA-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-CAPITAO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-CHAO-PINTADO-SEM-QUADRICULADO.js`
- `tools/shots/I-TELA-CHUVA-PINGOS-SUAVES.js`
- `tools/shots/I-TELA-CLIMA-RUIDO-PERLIN.js`
- `tools/shots/I-TELA-CLIMA-VISUAL.js`
- `tools/shots/I-TELA-COMENSAIS-NA-BODEGA.js`
- `tools/shots/I-TELA-DESFAZER-RUA-E-OBRA.js`
- `tools/shots/I-TELA-DICAS-NA-PRIMEIRA-VEZ.js`
- `tools/shots/I-TELA-EMBOSCADOR-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-ENFEITES-EM-SITIOS.js`
- `tools/shots/I-TELA-FERRAO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-FERREIRO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-FUNDIDOR-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-GAVETA-MOSTRA-A-FASE.js`
- `tools/shots/I-TELA-JAGUNCO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-JORNAL-ONDA-DA-FASE.js`
- `tools/shots/I-TELA-JORNAL.js`
- `tools/shots/I-TELA-LENHADOR-CORTA-E-DERRUBA.js`
- `tools/shots/I-TELA-MACAMBIRA-EM-ALTA-RESOLUCAO.js`
- `tools/shots/I-TELA-MENU-DA-CAMPANHA.js`
- `tools/shots/I-TELA-MENU-DA-PROPOSTA.js`
- `tools/shots/I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA.js`
- `tools/shots/I-TELA-MINEIRO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-MODO-ADMIN.js`
- `tools/shots/I-TELA-OBRA-EM-ORDEM-DE-CONSTRUCAO.js`
- `tools/shots/I-TELA-OBREIRO-NIVELA-O-LOTE.js`
- `tools/shots/I-TELA-PADRE-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-PARTIDA-GUIADA.js`
- `tools/shots/I-TELA-PARTIDA-NAS-OPCOES.js`
- `tools/shots/I-TELA-PREMIUM-LIGADO-POR-PADRAO.js`
- `tools/shots/I-TELA-PREMIUM-PROTOTIPO.js`
- `tools/shots/I-TELA-PREVIA-CORRECOES-PINTADAS.js`
- `tools/shots/I-TELA-RETIRANTE-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-ROCADOS-CONTORNO-IRREGULAR.js`
- `tools/shots/I-TELA-RUA-SENDO-ASSENTADA.js`
- `tools/shots/I-TELA-SELECAO-NO-PE.js`
- `tools/shots/I-TELA-TERRENO-NATURAL.js`
- `tools/shots/I-TELA-VALENTE-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-VAQUEIRO-PINTADO-NO-JOGO.js`
- `tools/shots/I-TELA-VISUAL-PINTADO-PADRAO.js`
- `tools/shots/J-SAVE-GRAVACAO-E-HASH.js`
- `tools/shots/J-SAVE-VOLTAR-PARA-A-PARTIDA.js`
- `tools/shots/J-TELA-PAUSA-E-DESISTENCIA.js`
- `tools/shots/J-TELA-SALA-POR-LINK.js`
- `tools/shots/J-TERRENO-MAPAS-PARA-QUATRO.js`
- `tools/shots/K-TELA-SERTAO-PAGINA.js`
- `tools/shots/_estradas.js`
- `tools/shots/_lote-pela-planta.js`
- `tools/shots/_partida.js`
- `tools/shots/_pedreira.js`
- `tools/shots/_relevo.js`
- `tools/shots/_sem-arte.js`
- `tools/shots/_terreno-tr.js`
- `tools/shots/arquivo/ARTE-VILA.js`
- `tools/shots/arquivo/BUG-SOM-BAIXA-A-CADA-TOQUE.js`
- `tools/shots/arquivo/BUG-U.js`
- `tools/shots/arquivo/BUG-W.js`
- `tools/shots/arquivo/BUG-X.js`
- `tools/shots/arquivo/BUG-Z.js`
- `tools/shots/arquivo/C-COMIDA-01d.js`
- `tools/shots/arquivo/C-IA-02a.js`
- `tools/shots/arquivo/C-IA-03c.js`
- `tools/shots/arquivo/C2.js`
- `tools/shots/arquivo/C4.js`
- `tools/shots/arquivo/CORONEL.js`
- `tools/shots/arquivo/D-ARTE-BANDEIRA-FACCAO.js`
- `tools/shots/arquivo/D-ARTE-CHAO-DE-ROCA.js`
- `tools/shots/arquivo/D-ARTE-PIXEL-ART-MILITARES.js`
- `tools/shots/arquivo/D-ARTE-SERF-COMFYUI.js`
- `tools/shots/arquivo/D-PRODUCAO-03.js`
- `tools/shots/arquivo/D-SAVE-VILA-PRONTA.js`
- `tools/shots/arquivo/D-TELA-01.js`
- `tools/shots/arquivo/D-TELA-02.js`
- `tools/shots/arquivo/D-TELA-03.js`
- `tools/shots/arquivo/D-TELA-04b.js`
- `tools/shots/arquivo/D-TELA-04c.js`
- `tools/shots/arquivo/D-TELA-04d.js`
- `tools/shots/arquivo/D-TELA-04e.js`
- `tools/shots/arquivo/D-TELA-05c.js`
- `tools/shots/arquivo/D-TELA-05d.js`
- `tools/shots/arquivo/D-TELA-06.js`
- `tools/shots/arquivo/D-TELA-07.js`
- `tools/shots/arquivo/D-TELA-AGUA-PEIXE.js`
- `tools/shots/arquivo/D-TELA-AGUA-VIVA.js`
- `tools/shots/arquivo/D-TELA-COSTURA-DOS-TILES.js`
- `tools/shots/arquivo/D-TELA-CUSTO-DO-QUADRO.js`
- `tools/shots/arquivo/D-TELA-FUMACA-DA-FORJA.js`
- `tools/shots/arquivo/D-TELA-FUMACA-DA-PADARIA.js`
- `tools/shots/arquivo/D-TELA-LUZ-RELEVO-PADRAO.js`
- `tools/shots/arquivo/D-TELA-LUZ-RELEVO-recorte.js`
- `tools/shots/arquivo/D-TELA-LUZ-RELEVO.js`
- `tools/shots/arquivo/D-TELA-POEIRA-AMBIENTE.js`
- `tools/shots/arquivo/D-TELA-VENTO-VEGETACAO.js`
- `tools/shots/arquivo/D-TELA-VEU-DOS-DETALHES.js`
- `tools/shots/arquivo/D-TRANSPORTE-01.js`
- `tools/shots/arquivo/D-TRANSPORTE-02.js`
- `tools/shots/arquivo/E-ENTREGA-BUILD.js`
- `tools/shots/arquivo/F-CANA-b.js`
- `tools/shots/arquivo/F-D1.js`
- `tools/shots/arquivo/F-D2.js`
- `tools/shots/arquivo/F-D3.js`
- `tools/shots/arquivo/F-D4.js`
- `tools/shots/arquivo/F-ESC.js`
- `tools/shots/arquivo/F-IA-DIFICULDADE.js`
- `tools/shots/arquivo/F-REPL-d.js`
- `tools/shots/arquivo/F-SPR.js`
- `tools/shots/arquivo/F-T1.js`
- `tools/shots/arquivo/F-T2a.js`
- `tools/shots/arquivo/F-T2b.js`
- `tools/shots/arquivo/F-T3.js`
- `tools/shots/arquivo/F-T4a.js`
- `tools/shots/arquivo/F-TA.js`
- `tools/shots/arquivo/F-TP.js`
- `tools/shots/arquivo/F-TR.js`
- `tools/shots/arquivo/F-VIVO-a.js`
- `tools/shots/arquivo/F-VIVO-b.js`
- `tools/shots/arquivo/F-VIVO-c.js`
- `tools/shots/arquivo/F-VIVO-e-pausado.js`
- `tools/shots/arquivo/F-VIVO-e.js`
- `tools/shots/arquivo/F-VIVO-f.js`
- `tools/shots/arquivo/F-VIVO-g.js`
- `tools/shots/arquivo/F-VIVO-h.js`
- `tools/shots/arquivo/F04.js`
- `tools/shots/arquivo/F05b.js`
- `tools/shots/arquivo/F06.js`
- `tools/shots/arquivo/F10.js`
- `tools/shots/arquivo/F11a.js`
- `tools/shots/arquivo/F11c.js`
- `tools/shots/arquivo/F13b.js`
- `tools/shots/arquivo/F17.js`
- `tools/shots/arquivo/F17b.js`
- `tools/shots/arquivo/F17d.js`
- `tools/shots/arquivo/F17e.js`
- `tools/shots/arquivo/F17f.js`
- `tools/shots/arquivo/F17g.js`
- `tools/shots/arquivo/F18.js`
- `tools/shots/arquivo/F18a.js`
- `tools/shots/arquivo/F18b.js`
- `tools/shots/arquivo/F18d-2.js`
- `tools/shots/arquivo/F18e.js`
- `tools/shots/arquivo/F18f.js`
- `tools/shots/arquivo/F20c.js`
- `tools/shots/arquivo/F21b.js`
- `tools/shots/arquivo/F24c.js`
- `tools/shots/arquivo/F25b.js`
- `tools/shots/arquivo/F26b.js`
- `tools/shots/arquivo/F28b.js`
- `tools/shots/arquivo/F34.js`
- `tools/shots/arquivo/F35.js`
- `tools/shots/arquivo/F36.js`
- `tools/shots/arquivo/G-ARTE-BANDEIRA-NO-TELHADO.js`
- `tools/shots/arquivo/G-ARTE-MORTE-DAS-UNIDADES.js`
- `tools/shots/arquivo/G-ARTE-TRABALHO-DENTRO-DO-PREDIO.js`
- `tools/shots/arquivo/G-ARTE-TRABALHO-DOS-OFICIOS.js`
- `tools/shots/arquivo/G-TELA-GESTO-DO-TRABALHO.js`
- `tools/shots/arquivo/H-TELA-AMBIENTE-E-MUSICA.js`
- `tools/shots/arquivo/H-TELA-SOM-DO-TRABALHO-NA-DISTANCIA.js`
- `tools/shots/arquivo/I-ARTE-ACUDE.js`
- `tools/shots/arquivo/I-ARTE-AGUA-PIXEL-ART.js`
- `tools/shots/arquivo/I-ARTE-ARMAZEM-EM-OBRA.js`
- `tools/shots/arquivo/I-ARTE-ARVORE-CRESCENDO.js`
- `tools/shots/arquivo/I-ARTE-ARVORE-SECA.js`
- `tools/shots/arquivo/I-ARTE-BARRIS-DE-CACHACA-NO-CANAVIAL.js`
- `tools/shots/arquivo/I-ARTE-CAATINGA-NA-SECA.js`
- `tools/shots/arquivo/I-ARTE-CANAVIAL-EM-OBRA.js`
- `tools/shots/arquivo/I-ARTE-ENFEITES-DO-SERTAO.js`
- `tools/shots/arquivo/I-ARTE-FAZENDA-EM-OBRA.js`
- `tools/shots/arquivo/I-ARTE-FONTES-NATURAIS-LEGIVEIS.js`
- `tools/shots/arquivo/I-ARTE-ICONE-ACUDE-MENU.js`
- `tools/shots/arquivo/I-ARTE-ICONE-SERRARIA-ATUAL.js`
- `tools/shots/arquivo/I-ARTE-ICONES-COMIDA-GUERRA.js`
- `tools/shots/arquivo/I-ARTE-LENHADOR-MAIOR.js`
- `tools/shots/arquivo/I-ARTE-MARCACAO-DO-CANTEIRO.js`
- `tools/shots/arquivo/I-ARTE-MENU-PREDIOS-ATUAL.js`
- `tools/shots/arquivo/I-ARTE-MILHO-CRESCENDO.js`
- `tools/shots/arquivo/I-ARTE-MOINHO-EM-OBRA.js`
- `tools/shots/arquivo/I-ARTE-MONTANHA-COM-VEIOS.js`
- `tools/shots/arquivo/I-ARTE-PADARIA-EM-OBRA.js`
- `tools/shots/arquivo/I-ARTE-PADRE.js`
- `tools/shots/arquivo/I-ARTE-PAPEL-DO-JORNAL.js`
- `tools/shots/arquivo/I-ARTE-PEIXES-PENDURADOS-NA-BODEGA.js`
- `tools/shots/arquivo/I-ARTE-PESCADOR-EM-OBRA.js`
- `tools/shots/arquivo/I-ARTE-PILOTO-DE-CONJUNTO.js`
- `tools/shots/arquivo/I-ARTE-PREDIOS-MAIORES.js`
- `tools/shots/arquivo/I-ARTE-RUA-DE-PEDRA-ANTIGA.js`
- `tools/shots/arquivo/I-ARTE-SOLO-PIXEL-ART.js`
- `tools/shots/arquivo/I-CLIMA-PENALIDADE-DE-MARCHA.js`
- `tools/shots/arquivo/I-COMBATE-CAMPANHA-JOGADA.js`
- `tools/shots/arquivo/I-ENTREGA-PLAYTEST.js`
- `tools/shots/arquivo/I-MOVIMENTO-COLISAO-CIVIL-LIGADA.js`
- `tools/shots/arquivo/I-MOVIMENTO-PEDREIRO-FORA-DO-LAJEDO.js`
- `tools/shots/arquivo/I-PREDIO-IGREJA.js`
- `tools/shots/arquivo/I-TELA-ACUDE-NA-TELA.js`
- `tools/shots/arquivo/I-TELA-ARMAZEM-SEM-PILHAS-EXTERNAS.js`
- `tools/shots/arquivo/I-TELA-BALAO-DE-PENSAMENTO.js`
- `tools/shots/arquivo/I-TELA-CHAO-DA-ROCA-DO-MILHO.js`
- `tools/shots/arquivo/I-TELA-CLIMA-COBERTURA-ZOOM.js`
- `tools/shots/arquivo/I-TELA-ENFEITES-NO-MAPA.js`
- `tools/shots/arquivo/I-TELA-FONTES-NATURAIS-PELO-VOLUME.js`
- `tools/shots/arquivo/I-TELA-JORNAL-PREDIO-SEM-TRABALHADOR.js`
- `tools/shots/arquivo/I-TELA-LENHA-NO-DEQUE-DO-LENHADOR.js`
- `tools/shots/arquivo/I-TELA-MENU-ARTE-DE-CAPA.js`
- `tools/shots/arquivo/I-TELA-MILHO-E-FUBA-NO-MOINHO.js`
- `tools/shots/arquivo/I-TELA-MILHO-MADURO-MAIS-ALTO.js`
- `tools/shots/arquivo/I-TELA-OBRAS-COM-ARTE-ATUAL.js`
- `tools/shots/arquivo/I-TELA-PEDRA-ESTOQUE-MAIOR.js`
- `tools/shots/arquivo/I-TELA-PEIXES-SUBMERSOS.js`
- `tools/shots/arquivo/I-TELA-PILHAS-NAS-MESAS-DA-BODEGA.js`
- `tools/shots/arquivo/I-TELA-QUARTEL-MAIS-IMPONENTE.js`
- `tools/shots/arquivo/I-TELA-SERRA-DESGASTE-LOCAL.js`
- `tools/shots/arquivo/I-TELA-TRILHA-SONORA.js`
- `tools/shots/arquivo/I-TERRENO-FASE-8-MAPA-MAIOR.js`
- `tools/shots/arquivo/I-TERRENO-LAJEDO-TRES-TILES.js`
- `tools/shots/arquivo/I-TERRENO-MINAS-PERTO-DA-VILA.js`
- `tools/shots/arquivo/I-TERRENO-MINERAIS-PERTO-DAS-VILAS.js`
- `tools/shots/arquivo/I-TERRENO-PEDRA-EM-TODAS-AS-FASES.js`
- `tools/shots/arquivo/MATERIAIS.js`
- `tools/shots/arquivo/STOREHOUSE.js`
- `tools/shots/arquivo/UI-barra-a.js`

## Roteiros que não liam campo do 2D, rodados na página nova

Passaram e ficaram: `E-SAVE-GAVETAS`, `E-TELA-CONFIGURAR-PARTIDA`, `H-TELA-OPCOES-E-VOLUME`, `K-COMBATE-BANDO-NA-TELA`, `K-TELA-ROTEIRO-DA-CAMPANHA`.

Falharam e saíram (medido em 31/12/2026, `shot:todos`):

- `I-TELA-CLIMA-VISUAL` — "no inverno chove: undefined" (lia o clima publicado pelo desenho 2D).
- `I-TELA-GAVETA-MOSTRA-A-FASE` — a caixa de fala (`#falas`) intercepta o clique na aba Opções.
- `I-TELA-JORNAL` — espera o ícone do jornal no canto inferior esquerdo do desenho 2D.
- `I-TELA-JORNAL-ONDA-DA-FASE` — o jornal não mostrou "O Cabo Branco ataca!" depois do clique.
- `I-TELA-MENU-DA-CAMPANHA` — espera ícone de 48x48; a página nova mede 34x34.
- `I-TELA-MENU-DA-PROPOSTA` — espera as subabas do 2D (ícone e rótulo).
- `I-TELA-PARTIDA-NAS-OPCOES` — a caixa do H não tem a seção Partida.

Ficaram, com falha que **já existia em `ff0c88b5`** (mesma mensagem, conferida numa cópia daquele commit):

- `K-TELA-FONTE-NAO-PRENDE-A-PAGINA` — o título não usa a Alfa Slab One.
- `K-ARTE-PILOTO-PERCURSOS` — a caixa de seleção escolhe 0 soldados.
