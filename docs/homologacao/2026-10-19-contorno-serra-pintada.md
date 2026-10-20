# I-TELA-CONTORNO-SERRA-PINTADA — contorno continuo da serra oeste

Worktree D:/projetos-pessoal/cangaco-game-codex-unidades-pintadas, somente piloto DEV arte=pintada. Aceite anterior ao codigo: 5f5dd3a3. Nao integra main nem encerra o objetivo integral.

## Implementacao

Composicao regional512x576/294912pixels na camada0.08, usando os cinco materiais existentes. Mascara continua por distancia a arestas externas da uniao dos39tiles, sem arestas internas. Solo conserva variante e fase originais; indices20..23 e codigos de terreno ficam intactos. Apenas alfa dos39tiles e ocultado apos a composicao estar pronta. No normal,sem fonte ou geometria diferente,fallback integral. Cache por grade/fontes/semente/tamanho; sem recomposicao por camera,zoom,Rua,tick ou quantidade de minerio.

Mascara recuo0.32/amplitude0.18/escala1.8/suavidade0.12tile. Perfil oeste medido entre y33e37,sem esquinas: variacao0.140580134tile, minimo0.08. Mesma semente reproduz raster e mascara; outra semente muda mascara. Composicao em canais premultiplicados8bits para preservar igualdade exata entre PNG e leitura Canvas sem tolerancia de hash. Antes da correcao,503canais do material montanha diferiam em1nivel devido ao alfa239..249 e desmultiplicacao do Canvas; a mascara ja coincidia. Erro inicial documentado,nao considerado entrega.

## Verificado

- Teste novo e sete guardas:88testes/8arquivos,saida0. Inclui F-T1(terreno),F04(grid ortogonal),F-SPR(carregamento),solo seco pintado,terreno natural,desgaste local e serra oeste. Teste novo7casos,com prova adicional da composicao premultiplicada.
- Shot I-TELA-CONTORNO-SERRA-PINTADA:saida0,30capturas,3541afirmacoes. Reutiliza integralmente o roteiro anterior da serra,sem apagar ou modificar guardas. Tres zooms2/1/.5,Rua nos tres,passos despausados,extracao real e controle normal. Hashes reais da mascara e do raster iguais a regra pura,cada fonte real verificada por Blob. Uma composicao/repintura no piloto,zero no normal;39indices iguais,alfa0no piloto/1no normal.
- Sete PNGs da serra,cinco materiais,manifesto normal e configuracao anterior preservados por hash. Sem PNGnovo,src/sim,GameState,main ou test-results.
- Referencias: test-output/contorno-serra-referencia.json,contorno-serra-perfil.json,contorno-serra-no-jogo.json e I-TELA-CONTORNO-SERRA-PINTADA-shot.json.

## Capturas

Todas em screenshots/I-TELA-CONTORNO-SERRA-PINTADA-*.png. Principal abriu4presente1x,6presente0.5x,22todos-zero2x,27step-esgotado2x. A revisao independente registra as suas imagens separadamente ao concluir.

- 1presente2xRua e2presente2x;3presente1xRua e4presente1x;5presente0.5xRua e6presente0.5x.
- 7..9mistura;10..12ouro-reduzido;13..15ouro-remanescente;16..18ouro-zero;19..21ferro-zero;22..24todos-zero.
- 25step-reduzido;26step-remanescente;27step-esgotado;28..30normal2/1/.5.

## Limites

A faixa escura13,32..34e o carvao REAL,fora dos39tiles de montanha,confirmado em data/maps/sertao-128.json. Seu contorno ainda e retilineo e pede item proprio; nao ocultar recurso para melhorar esta captura. Serra principal453tiles,afloramentos,ligacao fisica do ouro e pedreira/desgaste de rock continuam pendentes. Nenhuma unidade gerada: frente retirada pelo operador em favor dos testes no SpriteCook. Sem verify completo ou longo por decisao vigente; nao alegar fechamento integral ou integracao.

Revisao independente e portao rapido: pendentes no momento desta nota; resultado sera acrescentado antes do commitfeat.

## Revisao independente — REPROVADO visualmente

Revisor revisao_contorno_serra abriu22todos-zero2x,23todos-zero1x,24todos-zero0.5x,28normal2x,29normal1x,30normal0.5x e4presente1x. A faixa cinza continua formando uma pegada retangular reconhecivel,apesar da borda suavizada. Em23,esquerda aproximadamentex596e basey607;em24,x526/y484. Nao confundiu com carvao. Nao observou costura por tile,halo luminoso ou flutuacao evidente. Provas de hash/cache/topologia continuam validas,mas NAO provam aceite visual. Nenhum commitfeat nem integracao autorizados por este resultado.

Hipotese de limite do contrato: distancia a uniao ortogonal com recuo0.32/amplitude0.18 ainda preserva a pegada larga do retangulo. Nao alterar esses numeros nem acrescentar recorte pela silhueta silenciosamente. Implementacao candidata permanece em andamento,com parametros/guardas intactos. Nova solucao precisa atender ao mesmo aceite ou registrar emenda explicita antes do codigo;nao reduzir minimo0.08nem dispensar revisao visual.

Portao tecnico final: npm run verify:rapido saiu0;7testes relacionados/1arquivo,57s;typecheck/lint0;validate:data36arquivos/10fases/0erros. Corrigidos tipos e lint nos arquivos novos,sem relaxar regras. Sem commit de entrega porque a revisao visual permanece REPROVADA. Implementacao em andamento no HEAD5f5dd3a3.

## Segunda tentativa — REPROVADA

Mantidos todos os parâmetros, fontes, PNGs e guardas. O remapeamento contínuo do ruído por seno elevou a variação do perfil oeste para0.346252882tile, ainda limitada à amplitude0.18do contrato. Os19testes de contorno/serra passaram;shot0/30capturas/3541afirmações. O verde não prova aparência.

Revisor revisao_contorno_serra reabriu4,6,22,23,24,27da segunda rodada e23da primeira preservada. REPROVADO: em23,limite esquerdo aproximadamente verticalx590–612e limite sul aproximadamente horizontaly609–620;24e6confirmam leitura de tapete na escala de jogo. Em22e27a faixa cinza inferior permanece evidente. Não confundiu com carvão,não observou halo/costura por tile/flutuação nova. Principal abriu4da segunda tentativa.

Regra BUILD_PLAN.md: após duas reprovações,parar o loop e registrar o motivo. Não haverá terceira tentativa por troca de ruído,parâmetros ou limites. Ambas as candidatas são preservadas externamente e em stash;retirar o código candidato do piloto. A próxima abordagem de apoio precisa de aceite próprio que trate a forma geológica,sem repetir a mesma técnica nem desativar testes. Item bloqueado,incompleto;nenhuma aprovação de entrega.
