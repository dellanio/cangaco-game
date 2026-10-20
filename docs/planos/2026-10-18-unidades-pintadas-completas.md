# I-ARTE-UNIDADES-PINTADAS-COMPLETAS — redesenho dos trabalhadores e militares

Pedido do operador de 2026-10-18. Execucao na branch codex-unidades-pintadas, sem main, push ou alteracao de sim/GameState. Somente verify:rapido, testes dirigidos e capturas sob a trava durante esta fase de desenho. Aprovacao tecnica nao e homologacao artistica.

## Direcao e sequencia

Arte pintada do piloto atual, sertao dos anos 1930, camera ortografica top-down 3/4, luz unica superior levemente sul, materiais foscos e roupas de algodao/couro. Nenhum asset de 1998, armadura medieval europeia ou referencia de estilo apagada. Identidades abaixo sao propostas de producao conservadoras, ainda sujeitas a homologacao. Preservar equipamento funcional real e nomes do tema.

1. Corrigir caminhada sem carga de serf e laborer, uma unidade por vez.
2. Caminhada com carga do serf: maos vazias sustentam a mercadoria dinamica, nunca bolsa generica. Conferir anchors por fase se necessario.
3. Retomar arco do Obreiro com nova arte apenas onde o aceite anterior falhou, preservando o limite de 1px nos dois apoios.
4. Demais civis, depois militares a pe, mercenarios e montados, na ordem da tabela. Primeiro identidade/pose base; depois caminhada, acoes consumidas e morte. Nao chamar pose estatica de animacao.

Cada unidade/estado e um lote separado, no maximo duas chamadas nativas (inicial e correcao), com registro externo antes da chamada seguinte. Orcamentos anteriores esgotados nao sao apagados; este e um novo pacote autorizado pelo operador. Falha de um lote nao justifica trocar tolerancia nem instalar candidata reprovada. Registrar bloqueio e seguir ao proximo lote independente.

## Aceite comum por unidade/estado, anterior a arte

- Inventario compara data/units.json, tema e manifesto real; inclui 14 civis, 9 militares e 6 mercenarios (padre incluido). Guarda permanente acusa unidade esquecida ou duplicada.
- Base/prompt/id/hash de geracao preservados. Candidatas e provas ficam no registro externo; so derivados aceitos entram no piloto DEV. Nao substituir atlas normais nem habilitar pintado por padrao.
- Oito direcoes logicas: cinco canonicas N/NE/L/SE/S e tres oeste espelhadas junto com equipamento/mascara. Identidade, proporcao, escala e luz coerentes. Usar tamanho real do consumidor; nao impor cegamente um tamanho generico a montarias ou ao Obreiro.
- Preservar contagens e duracoes reais de cada animacao no manifesto. Caminhada tem oito desenhos efetivamente diferentes por rumo, contato esquerdo, compressao, passagem, extensao, contato direito, compressao, passagem, extensao; bracos contrapostos. Deslocar/espelhar a mesma pose ou mudar um pixel nao conta como fase nova.
- Linha de apoio constante no recorte; tronco nao deve saltar por enquadramento independente. Derivacao so por recorte, escala unica, espelho e registro rigido; sem deformar pernas por codigo. Revisao ve a sequencia em loop, incluindo ultimo/primeiro, e rejeita escorregamento ou troca de identidade.
- Trabalho tem ferramenta passando pelas fases reais, e dois pes fixos: manter o limite de 1px por apoio do aceite anterior do Obreiro. Ataque tem preparacao, golpe/disparo e retorno, sem alterar eventos/dano. Montados exigem cavalo e cavaleiro coerentes; nao aplicar ciclo bipede ao cavalo.
- Estados sem arte nova continuam explicitamente antigos, identificados no inventario; nunca declarar unidade completa enquanto houver fallback ou alias de animacao. Acoes internas dos predios sao separadas dos atlas de unidade.
- Teste dirigido mede PNG/alfa/tamanho/anchor/quadros, origem e preservacao dos quadros nao tratados. Revisao independente exigida pelas skills, previa animada e capturas 0,5/1/2 em tres solos e tint 1/0,8. Captura em jogo aberta antes de instalar. verify:rapido 0 antes de cada commit.
- Mascaras de faccao: preservar/planejar lenco + segundo elemento, sem fingir consumo inexistente. Implantacao futura de mascara deve ter aceite proprio; nao mudar gameplay para acomodar a arte.

## Emenda explicita das guardas do piloto e das cargas

A assercao antiga de que andar/0000 e andar/0007 sao iguais documentava a limitacao do estudo, nao o comportamento desejado. Ao entregar cada caminhada, substitui-la por oito hashes de pixels distintos E revisao de fases anatomicas; manter o teste de igualdade para o outro id enquanto nao for tratado. No teste das cargas, a preservacao passa a comparar pixel a pixel todos os quadros anteriores exceto o estado andar explicitamente entregue; carregando continua intacto ate lote proprio. Obreiro passa de preservacao por hash inteiro a comparacao de TODOS os frames fora do estado autorizado com snapshot anterior imutavel. Preservar atlas normais e 29 mercadorias por hashes. Nao remover protecoes, apenas separar o estado expressamente autorizado para redesenho.

## Inventario e propostas por unidade
| Id | Nome | Proposta visual | Estados reais e quadros | Status |
|---|---|---|---|---|
| serf | Carregador | Chapeu de palha, camisa crua, lenco vermelho, calca oliva, botas; maos livres, carga so dinamica. | parado:4, andar:8, carregando:8, morrer:12 | planejado |
| laborer | Obreiro | Obreiro robusto do piloto, roupa de trabalho e marreta; marcha com ferramenta sustentada e golpe com pes apoiados. | parado:4, andar:8, trabalhar:8, martelar:8, assentar:8, arar:8, morrer:12 | planejado |
| stonemason | Cabra da Pedreira | Cabra da Pedreira: roupa empoeirada, avental curto de couro e ferramenta de corte legivel; golpe dirigido a face externa da rocha. | parado:1, andar:8, trabalhar:8, morrer:12 | planejado |
| woodcutter | Lenhador | Lenhador: algodao gasto, chapeu e machado de cabo comprido; corte em arco e retorno. | parado:4, andar:8, trabalhar:8, morrer:12 | planejado |
| carpenter | Carpina | Carpina: avental de trabalho, camisa de mangas dobradas e serrote legivel. | parado:1, andar:8, morrer:12 | planejado |
| farmer | Roceiro | Roceiro: palha, algodao cru e enxada; semeadura e colheita diferentes, cana e milho sem confusao com uva. | parado:4, andar:8, trabalhar:8, semear:8, colher:8, carregando:8, morrer:12 | planejado |
| baker | Forneiro | Forneiro: touca simples, avental claro marcado de farinha e pa de forno; sem uniforme industrial moderno. | parado:1, andar:8, morrer:12 | planejado |
| animal_breeder | Criador | Criador: couro utilitario, cambito e roupa rural, silhueta distinta do roceiro; nao embutir animal na pessoa. | parado:1, andar:8, morrer:12 | planejado |
| butcher | Carneador | Carneador: avental robusto e faca de ponta, cores terrosas; sem sangue gratuito. | parado:1, andar:8, morrer:12 | planejado |
| fisherman | Pescador | Pescador: chapeu simples, camisa leve e tarrafa conforme tema; preservar a acao real do consumidor, sem peixe permanente. | parado:1, andar:8, trabalhar:8, morrer:12 | planejado |
| miner | Mineiro | Mineiro: roupa de terra, chapeu, picareta e candeeiro; sem capacete industrial moderno ou lanterna eletrica inventada. | parado:1, andar:8, morrer:12 | planejado |
| metallurgist | Fundidor | Fundidor: avental de couro, tecido escuro e protecao de trabalho; distinguir do ferreiro pela silhueta. | parado:1, andar:8, morrer:12 | planejado |
| blacksmith | Ferreiro | Ferreiro: avental pesado, martelo e tenaz; volumes fortes, nenhum equipamento de combate novo. | parado:1, andar:8, morrer:12 | planejado |
| recruit | Aprendiz | Aprendiz: roupa civil simples, equipamento ainda leve; nao antecipar armadura de tropa. | parado:1, andar:8, morrer:12 | planejado |
| militia | Cabra | Cabra: facao e roupa simples; soldado leve reconhecivel pelo gesto e arma. | parado:4, andar:8, atacar:8, morrer:12 | planejado |
| axe_fighter | Cabra de Gibão | Cabra de Gibao: couro fosco, facao e protecao existente; silhueta mais larga que Cabra. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| sword_fighter | Valente | Valente: peixeira e protecao reforcada do tema; sem espada/placas europeias por traducao literal do id. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| bowman | Bodoqueiro | Bodoqueiro: bodoque real, gesto de esticar e soltar; nao transformar em arco medieval. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| crossbowman | Cabra de Fogo | Cabra de Fogo: bacamarte, preparacao/disparo/recuperacao; nao desenhar besta medieval. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| lance_carrier | Aguilhadeiro | Aguilhadeiro: aguilhada longa de vaqueiro, ataque de estocada legivel. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| pikeman | Ferrão | Ferrao: haste e ponta reforcada, distinguir da aguilhada por equipamento e postura. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| scout | Vaqueiro | Vaqueiro montado: couro utilitario, cavalo menor agil; ciclo quadrupede coerente. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| knight | Capitão do Bando | Capitao do Bando montado: comando por roupa e protecao do tema, cavalo robusto; sem armadura de cavaleiro europeu. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| priest | Padre | Padre: batina e chapeu conforme base existente; reza em vez de ataque, sem arma nova. | parado:1, andar:8, rezar:9, morrer:12 | planejado |
| rebel | Retirante | Retirante: roupa humilde e gasta, equipamento do tema, postura resistente. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| rogue | Emboscador | Emboscador: silhueta enxuta e funda, preparar/rodar/soltar pedra; preservar leitura do projetil. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| vagabond | Andarilho | Andarilho montado: roupa de viagem e cavalo, distinguir do Vaqueiro pelo traje e arreios. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| barbarian | Bruto do Mato | Bruto do Mato: porte forte, roupa sertaneja rustica e arma do tema; sem fantasia viking. | parado:1, andar:8, atacar:8, morrer:12 | planejado |
| warrior | Jagunço | Jagunco: roupa/couro de combatente experiente, arma existente e postura firme. | parado:1, andar:8, atacar:8, morrer:12 | planejado |



## Resultado da primeira rodada (2026-10-18)

Inventario medido em 2026-10-18-inventario-unidades-pintadas.json:29 unidades/114 estados, tres montados. O inventario registra equipamentos do tema, tamanhos e quadros do consumidor e hashes dos atlas normais; nao e selo de arte nova. Script: tools/inventariar-unidades-pintadas.mjs. Teste proprio protege cobertura e preservacao.

Caminhada Serf: BLOQUEADA apos2/2 candidatas. Primeira32/40 figuras e direcoes misturadas; segunda40/40 mas L vira O no meio da terceira linha e diagonal traseira troca lado. Caminhada Obreiro: BLOQUEADA apos2/2 candidatas; primeira repete a mesma perna, segunda mostra flexao mas os contatos1/5 e as duas metades repetem a configuracao anatomica. Revisao independente confirmou as quatro reprovacoes. Nenhuma candidata instalada, nenhum teste antigo alterado.

Candidatas/prompts/hashes/controles externos: D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/serf-andar-20261018 e builder-andar-20261018. Arte continua candidata reprovada, nao base aprovada para os demais personagens. Proximo estudo tecnico: producao por direcao com referencia de poses controladas, mantendo os oito desenhos reais; exige plano/orcamento novo antes de novas geracoes, nao simplesmente mais chamadas do mesmo lote. O redesenho das demais unidades permanece planejado, nao entregue.

## Retomada autorizada pelo operador — producao por direcao e blocos de dez

Em 2026-10-18 o operador autorizou prosseguir com o estudo proposto e executar depois o plano das29unidades, com pontos de retomada a cada10. Esta rodada substitui a estrategia de gerar40figuras na mesma chamada; nao altera nenhum aceite anatomico, tolerancia, contagem de quadros ou guarda anterior.

- Novo orcamento do estudo de caminhada:2chamadas nativas POR direcao canonica por unidade (uma inicial+uma correcao), ate10por unidade/estado, sem reutilizar o orcamento anterior. Comecar pelo perfil L do Serf, oito fases numa unica direcao. So produzir os demais rumos quando esse perfil passar pela revisao independente.
- Cada sublote pede as oito fases em duas linhas de quatro, mantendo a mesma direcao. Referencia apenas do personagem isolado. Registrar contato/perna de apoio e passagem por celula; verificar ultimo/primeiro em loop antes de decidir.
- Se o perfil reprovar nas duas tentativas, marcar o estado bloqueado e encerrar esse estudo, sem instalar ou fabricar animacao por translacao. Demais estados/identidades independentes podem seguir na fila, com seus aceites e orcamentos proprios. A caminhada nao e dispensada da conclusao da unidade.
- Builder: aplicar o mesmo metodo depois do Serf. Carga Serf e golpe Builder continuam separados; golpe mantem os dois apoios em1px. Nenhuma arte reprovada passa a referencia aprovada.
- Execucao da fila das29: usar a ordem registrada, gerar estado por estado e conservar dimensoes/animacoes reais. Identidades novas comecam por pose base coerente nas cinco vistas; ate2chamadas nesse sublote. Animacoes por direcao seguem depois. Fallbacks ficam explicitos no status.
- Ao atingir10,20e29unidades tratadas, salvar docs/planos/RETOMADA-UNIDADES-PINTADAS.md com branch/HEAD, arvore, fila restante, orcamentos, caminhos das bases/capturas, verificacoes e diferenca entre tratada/concluida/bloqueada/homologacao. Nao contar uma candidata reprovada como unidade concluida. Compactacao nao pode ser acionada manualmente por esta interface: o registro permite continuar apos compactacao automatica ou por uma nova mensagem do operador.
- Nao iniciar automacao externa nem outra sessao, nao fazer merge/push, manter somente verificacao rapida. Registrar cada sublote e seguir sem pedir nova permissao para o escopo ja autorizado.

## Correcao visual do operador — chapeu restrito a tres unidades

2026-10-18: chapeu SOMENTE para serf (Carregador), laborer (Obreiro) e farmer (Roceiro). Todas as outras26unidades ficam de cabeca descoberta, incluindo civis, militares, montados, mercenarios e padre. Nao substituir chapeu por bone, touca, capacete, capuz ou outra cobertura. Cabelo e rosto precisam ficar legiveis nas vistas frontal/lateral; a vista norte permanece de costas.

Esta decisao substitui todas as sugestoes de chapeu/touca/bone/cobertura da tabela de propostas e dos prompts anteriores para esses26ids. Nao muda a excecao dos tres ids nem as armas, ferramentas ou gameplay. A primeira identidade stonemason, com chapeu, foi gerada antes desta correcao e fica REPROVADA por decisao do operador; preservar fonte e registro, refazer na tentativa2/2 do sublote. Demais prompts de identidades devem eliminar cobertura antes da geracao.

Aceite adicional: cada ficha de identidade registra usaChapeu:true exclusivamente para serf/laborer/farmer; todos os demais false. Revisao visual independente verifica cabeca/cabelo/rosto e rejeita qualquer cobertura nos demais. Nenhum sprite anterior ou candidato reprovado e instalado por omissao desse requisito.

## I-TELA-BASES-PINTADAS-NO-JOGO — oito bases homologadas no cenario (2026-10-18)

O operador aprovou a galeria e autorizou aplicar no jogo. Integracao apenas no piloto DEV opt-in existente, nesta worktree; sem merge/push/main/sim/test-results. Snapshot do checkpoint10 continua imutavel como registro historico; homologacao nova e integracao ficam registradas em documento proprio.

Aceites anteriores ao codigo:
1. stonemason,woodcutter,carpenter,farmer,baker,animal_breeder,butcher,fisherman recebem as bases aprovadas no estado parado, oito rumos. Quadros de repouso existentes podem apontar para a mesma BASE ESTATICA; nao declarar animacao nova. Nao substituir andar/trabalhar/semear/colher/carregando/morrer por poses estaticas. Esses quadros anteriores ficam identicos pixel a pixel, com metadados de animacao preservados.
2. Base original/prompt/hash versionados em assets/base/units/pintados-bases/<id>/; base derivada aprovada em assets/sprites/units/pintados-bases/<id>/; atlas parcial carregavel em assets/depuracao/pintados/bases/<id>.png/json, com entrada de oito campos no manifesto DO PILOTO. Manifesto e atlas normais, Serf/Builder e29mercadorias pintadas permanecem iguais. Nao modificar o manifesto de producao para ativar experimental por padrao.
3. Dados em data/civis-pintados-bases.json. O loader DEV fornece os oito atlas, e a selecao ?arte=pintada&depuracao=<ids> permite esses tipos apenas nesse modo, sem ampliar a vitrine normal. URL sem piloto continua igual. Sem regerar arte.
4. Teste em tests/I-TELA-BASES-PINTADAS-NO-JOGO.test.ts mede PNG/tamanho/sola90, origem, oito rumos e comparacao dos quadros nao-parado com os normais; valida selecao DEV e preservacao dos pilotos. Fixture de teste pode montar civis ociosos pelo createInitialState e salvar pelo salvar; o step real e usado para avancar. Nenhuma mutacao de GameState no render ou UI.
5. Roteiro tools/shots/I-TELA-BASES-PINTADAS-NO-JOGO.js carrega o save do teste pela mesma entrada do jogador, afirma oito tipos no mundo e carregamento dos atlas aprovados, captura0,5/1/2 e avanca a sim sem erro de console. Abertura das capturas e revisao independente antes de concluir. Conferir um personagem em movimento usando os quadros antigos.
6. Rodar testes dirigidos, roteiro e verify:rapido0. Mostrar link do jogo real com o piloto ativado e limite de que a nova arte so cobre repouso. Sem suite completa/longo nesta fase de desenho, conforme operador.

## I-TELA-MINEIRO-PINTADO-NO-JOGO — base do Mineiro aplicada no piloto

Aceite antes da integracao. O sublote de identidade miner segue o contrato comum e o orcamento2chamadas do plano29. Aprovacao do operador concedida previamente para esta fila; revisao tecnica/independente continua obrigatoria. Este item nao encerra as animacoes do Mineiro.

1. Base original/prompt/origem SHA256 em assets/base/units/pintados-bases/miner; derivado512x96 (oito quadros64x96, anchor[0.5,1], sola90, cabeca descoberta, picareta acima das solas) em assets/sprites/units/pintados-bases/miner. Cinco vistas corretas e tres espelhos RGBA, revisados independentemente.
2. Atlas parcial assets/depuracao/pintados/bases/miner.png/json e entrada de oito campos no manifesto DO PILOTO; apenas parado novo. Cada pixel de andar/morrer e todos os metadados reais preservados. Manifesto/atlas normais, Serf/Builder,29mercadorias e oito bases anteriores intactos. Configuracao separada data/mineiro-pintado-base.json; nao reescrever snapshot10 nem guardas dos oito ids anteriores.
3. Loader e seletor DEV permitem miner com arte=pintada&depuracao=miner; sem piloto e vitrine normais conservam tipos atuais. Teste tests/I-TELA-MINEIRO-PINTADO-NO-JOGO.test.ts mede fonte/hash/tamanho/apoio/oito rumos, compara todos quadros nao-parado e guardas existentes. Fixture de teste pelo createInitialState/salvar e step, sem mudar sim/render escrevendo estado.
4. Prancha tres solos/zooms0,5/1/2/tints1e0,8 aberta. Roteiro tools/shots/I-TELA-MINEIRO-PINTADO-NO-JOGO.js verifica base/atlas carregados em partida verdadeira e captura nos3zooms. Testes dirigidos, roteiro0, verify:rapido0 antes do commit; PROGRESS separa base entregue de animacoes pendentes. Sem completo/longo/main/push.

## I-TELA-FUNDIDOR-PINTADO-NO-JOGO — base do Fundidor aplicada no piloto

Aceite anterior a integracao. metallurgist usa tenaz conforme tema e cabeca descoberta; sublote de identidade com ate2chamadas conforme plano29. Operador concedeu as aprovacoes de escopo previamente; guardas tecnicas e revisao independente continuam obrigatorias. Nao encerra animacoes da unidade.

1. Fonte/prompt/hash preservados e versionados em assets/base/units/pintados-bases/metallurgist; derivado512x96 em assets/sprites/units/pintados-bases/metallurgist,8quadros64x96,anchor[0.5,1],sola90. Cinco vistas S/SE/L/NE/N e tres espelhos completos, tenaz acima das solas, ferramentas coerentes e sem cobertura na cabeca. Testes PNG e revisao independente.
2. Atlas parcial em assets/depuracao/pintados/bases/metallurgist.png/json, oito campos no manifesto do piloto. So parado novo; todos pixels de andar/morrer e metadados antigos preservados. Config separada data/fundidor-pintado-base.json. Demais entregas (nove bases anteriores, Serf/Builder/29mercadorias), atlas/manifesto normal e snapshot10 intactos.
3. Loader/seletor DEV aceitam metallurgist apenas com arte=pintada&depuracao=metallurgist; vitrine/normal nao ampliam. Teste tests/I-TELA-FUNDIDOR-PINTADO-NO-JOGO.test.ts mede PNG,fonte,sola,oito rumos, todos pixels nao-parado e selecao; fixture real por createInitialState/salvar/step. Sem alteracao em sim/GameState.
4. Prancha tres solos/tres zooms/dois tints e8rumos gerada e aberta; roteiro tools/shots/I-TELA-FUNDIDOR-PINTADO-NO-JOGO.js captura base no mundo verdadeiro nos zooms0,5/1/2 e avanca a partida. Capturas abertas/revisadas, dirigidos0,shot0 e verify:rapido0 antes do commit. PROGRESS distingue repouso de animacao; sem completo/longo/main/merge/push.

## I-TELA-FERREIRO-PINTADO-NO-JOGO — base do Ferreiro aplicada no piloto

Aceite anterior a integracao. blacksmith usa martelo de forja conforme tema, cabeca descoberta e roupa/aparencia distinta do Fundidor; identidade com ate2chamadas conforme plano29. Aprovacoes do operador ja concedidas no escopo; guardas tecnicas/revisao independente obrigatorias. Nao encerra animacoes.

1. Fonte/prompt/hash em assets/base/units/pintados-bases/blacksmith; derivado512x96 em assets/sprites/units/pintados-bases/blacksmith,8quadros64x96,anchor[0.5,1],sola90. Cinco vistas S/SE/L/NE/N e tres espelhos completos, martelo acima das solas e cabeca sem cobertura. Testes PNG e revisao independente.
2. Atlas parcial assets/depuracao/pintados/bases/blacksmith.png/json, oito campos no manifesto do piloto; so parado novo, todos os pixels andar/morrer e metadados preservados. Config propria data/ferreiro-pintado-base.json. Dez bases anteriores,Serf/Builder/29mercadorias,atlas/manifesto normal,snapshot10 intactos.
3. Loader/seletor DEV permitem blacksmith com arte=pintada&depuracao=blacksmith; sem piloto/vitrine normal preservados. tests/I-TELA-FERREIRO-PINTADO-NO-JOGO.test.ts mede PNG/fonte/apoio/oito rumos, compara todos quadros nao-parado e selecao. Fixture por createInitialState/salvar/step; sem sim/GameState alterado.
4. Pranchas tres solos/tres zooms/dois tints e8rumos geradas/abertas; tools/shots/I-TELA-FERREIRO-PINTADO-NO-JOGO.js captura a base numa partida real nos zooms0,5/1/2 e avanca o tick. Dirigidos0,shot0,capturas abertas/revisadas e verify:rapido0 antes do commit. PROGRESS distingue base de animacoes, sem completo/longo/main/merge/push.

## I-TELA-APRENDIZ-PINTADO-NO-JOGO — base do Aprendiz aplicada no piloto

Aceite anterior a integracao. recruit e adulto jovem, maos vazias, roupa civil simples e cabeca descoberta. A decisao mais recente do operador retira o chapeu sugerido no tema antigo; nao alterar dado de gameplay. Identidade com ate2chamadas conforme plano29. Aprovacoes de escopo concedidas previamente; validacao e revisao independente continuam obrigatorias. Nao conclui animacoes.

1. Fonte/prompt/hash em assets/base/units/pintados-bases/recruit; derivado512x96 em assets/sprites/units/pintados-bases/recruit;8quadros64x96,anchor[0.5,1],sola90. Cinco vistas S/SE/L/NE/N e tres espelhos completos. Sem chapeu/ferramenta/arma/bolsa; maos vazias, corpo adulto coerente. Testes PNG e revisao independente.
2. Atlas parcial assets/depuracao/pintados/bases/recruit.png/json e entrada de oito campos no manifesto do piloto. Somente parado novo; todos os pixels andar/morrer e metadados antigos preservados. Config separada data/aprendiz-pintado-base.json. Onze bases anteriores,Serf/Builder/29mercadorias,manifesto/atlas normal e snapshot10 intactos.
3. Loader/seletor DEV permitem recruit com arte=pintada&depuracao=recruit, sem ampliar vitrine/normal. tests/I-TELA-APRENDIZ-PINTADO-NO-JOGO.test.ts mede PNG/fonte/apoio/oito rumos,pixels nao-parado e selecao. Fixture por createInitialState/salvar/step; sem sim/GameState alterado.
4. Pranchas tres solos/tres zooms/dois tints e8rumos geradas/abertas; tools/shots/I-TELA-APRENDIZ-PINTADO-NO-JOGO.js captura base em partida verdadeira nos zooms0,5/1/2 e avanca tick. Dirigidos0,shot0,capturas abertas/revisadas e verify:rapido0 antes do commit. PROGRESS distingue base de animacoes;sem completo/longo/main/merge/push.

## I-TELA-CABRA-PINTADO-NO-JOGO — base do Cabra aplicada no piloto

Aceite anterior a integracao. militia e militar humano com facao e nenhuma protecao,conforme tema;cabeça descoberta conforme operador. Base com ate2chamadas no plano29;escopo preaprovado,guardas/revisao independente obrigatorias. Nao encerra andar/atacar/morrer.

1. Fonte/prompt/hash em assets/base/units/pintados-bases/militia;derivado512x96 em assets/sprites/units/pintados-bases/militia;8quadros64x96,anchor[0.5,1],sola90. Cinco vistas S/SE/L/NE/N e tres espelhos RGBA,sem cobertura na cabeca,um facao coerente acima das solas,sem armadura/escudo inventados. Testes PNG/revisao independente.
2. Atlas parcial assets/depuracao/pintados/bases/militia.png/json,oito campos no manifesto do piloto;so parado novo(pode alias4quadros de repouso existentes),todos pixels andar/atacar/morrer e metadados anteriores preservados. Config data/cabra-pintado-base.json. Doze bases anteriores,Serf/Builder/29mercadorias,manifesto/atlas normal e snapshot10 intactos.
3. Loader DEV aplica pintado a militia com arte=pintada&depuracao=militia. IMPORTANTE: militia JA pertence a depuracao/vitrine normal;esses caminhos continuam aceitando militia e carregando arte anterior sem arte=pintada. Nao alterar o comportamento antigo do seletor para forcar teste. tests/I-TELA-CABRA-PINTADO-NO-JOGO.test.ts mede PNG/fonte/apoio/oito rumos,pixels nao-parado e selecao. Fixture por createInitialState/salvar/step;sem sim/GameState alterado.
4. Pranchas tres solos/tres zooms/dois tints e8rumos geradas/abertas;tools/shots/I-TELA-CABRA-PINTADO-NO-JOGO.js captura repouso em partida real nos zooms0,5/1/2 e avanca tick. Dirigidos0,shot0,capturas abertas/revisadas e verify:rapido0 antes do commit. PROGRESS separa base de animacoes;sem completo/longo/main/merge/push.

## I-TELA-CABRA-DE-GIBAO-PINTADO-NO-JOGO — base do Cabra de Gibao no piloto

Aceite anterior a integracao. axe_fighter usa FACAO e gibao de couro,conforme tema;cabeca SEM chapeu apesar da sugestao antiga,por correcao do operador. Identidade com ate2chamadas no plano29;escopo preaprovado e revisao tecnica independente obrigatoria. Nao encerra andar/atacar/morrer.

1. Fonte/prompt/hash em assets/base/units/pintados-bases/axe_fighter;derivado512x96 em assets/sprites/units/pintados-bases/axe_fighter;8quadros64x96,anchor[0.5,1],sola90. Cinco vistas S/SE/L/NE/N e tres espelhos RGBA;gibao tradicional,um facao coerente acima das solas,sem cobertura de cabeca,sem machado/escudo/armadura europeia inventados. Testes PNG/revisao independente.
2. Atlas parcial assets/depuracao/pintados/bases/axe_fighter.png/json,oito campos no manifesto do piloto;somente parado novo,todos pixels andar/atacar/morrer e metadados antigos preservados. Config data/cabra-gibao-pintado-base.json. Treze bases anteriores,Serf/Builder/29mercadorias,manifesto/atlas normal,snapshot10 intactos.
3. Loader/seletor DEV permitem axe_fighter com arte=pintada&depuracao=axe_fighter;normal/vitrine nao ampliados,casos antigos continuam iguais. tests/I-TELA-CABRA-DE-GIBAO-PINTADO-NO-JOGO.test.ts mede PNG/fonte/apoio/oito rumos,pixels nao-parado e selecao. Fixture createInitialState/salvar/step;sem sim/GameState alterado.
4. Pranchas tres solos/tres zooms/dois tints e8rumos geradas/abertas;tools/shots/I-TELA-CABRA-DE-GIBAO-PINTADO-NO-JOGO.js captura repouso em partida real nos zooms0,5/1/2 e avanca tick. Dirigidos0,shot0,capturas abertas/revisadas e verify:rapido0 antes do commit. PROGRESS distingue base de animacoes;sem completo/longo/main/merge/push.

## I-TELA-VALENTE-PINTADO-NO-JOGO — base do Valente aplicada no piloto

Aceite anterior a integracao. sword_fighter usa peixeira longa,gibao reforcado e peitoral de couro cru,conforme tema;cabeca descoberta. Identidade com ate2chamadas no plano29;escopo preaprovado,revisao tecnica independente obrigatoria. Nao encerra andar/atacar/morrer.

1. Fonte/prompt/hash em assets/base/units/pintados-bases/sword_fighter;derivado512x96 em assets/sprites/units/pintados-bases/sword_fighter;8quadros64x96,anchor[0.5,1],sola90. Cinco vistas S/SE/L/NE/N e tres espelhos RGBA;peixeira longa/protecao de couro coerentes,sem cobertura de cabeca,espada/escudo/armadura europeia inventados. Testes PNG/revisao independente.
2. Atlas parcial assets/depuracao/pintados/bases/sword_fighter.png/json,oito campos no manifesto do piloto;so parado novo,todos pixels andar/atacar/morrer e metadados antigos preservados. Config data/valente-pintado-base.json. Quatorze bases anteriores,Serf/Builder/29mercadorias,manifesto/atlas normal,snapshot10 intactos.
3. Loader/seletor DEV permitem sword_fighter com arte=pintada&depuracao=sword_fighter;normal/vitrine nao ampliados. tests/I-TELA-VALENTE-PINTADO-NO-JOGO.test.ts mede PNG/fonte/apoio/oito rumos,pixels nao-parado e selecao. Fixture createInitialState/salvar/step;sem sim/GameState alterado.
4. Pranchas tres solos/tres zooms/dois tints e8rumos geradas/abertas;tools/shots/I-TELA-VALENTE-PINTADO-NO-JOGO.js captura repouso em partida real nos zooms0,5/1/2 e avanca tick. Dirigidos0,shot0,capturas abertas/revisadas e verify:rapido0 antes do commit. PROGRESS distingue base de animacoes;sem completo/longo/main/merge/push.

### I-TELA-BODOQUEIRO-PINTADO-NO-JOGO — base do Bodoqueiro no piloto

Subitem do redesenho aprovado, antes da arte e do codigo. Unidade bowman do tema: gibao de couro, cabeca descoberta e bodoque brasileiro de madeira, duas cordas com bolsa central para pedra; nao arco de flechas europeu, besta ou arma de fogo. Repouso com arma sustentada acima das solas, sem confundir a bolsa funcional do bodoque com carga do serf. Cinco vistas canonicas e tres espelhos, canvas64x96, anchor[0.5,1], sola90 e altura humana73 conforme regua atual. Orcamento:duas chamadas nativas no maximo.

Aceite: fonte/prompt/id/hash e derivados medidos, oito rumos coerentes e revisao independente em solos reais nos zooms0.5/1/2 e tint1/0.8. Aplicar SOMENTE parado no piloto DEV arte=pintada&depuracao=bowman; preservar todos os pixels andar/atacar/morrer e metadados atuais. Manifesto/atlas normais,sim,GameState e29mercadorias intactos. Teste tests/I-TELA-BODOQUEIRO-PINTADO-NO-JOGO.test.ts pela trava; roteiro homonimo com tres zooms abertos e step real; verify:rapido0 antes do commit. Sem declarar animacoes novas entregues, sem main/merge/push.

### I-TELA-CABRA-DE-FOGO-PINTADO-NO-JOGO — base do militar com bacamarte

Subitem do redesenho aprovado, antes da arte/codigo. Unidade crossbowman do tema: bacamarte curto de coronha de madeira, cano escuro e boca alargada; gibao reforcado, cabeca descoberta. Nao besta medieval, rifle moderno ou armadura europeia. Repouso com arma em diagonal junto ao tronco, sustentada nas duas maos e acima das solas. Cinco vistas canonicas/tres espelhos,64x96,anchor[0.5,1],sola90,altura humana73. Orcamento maximo:duas chamadas nativas.

Aceite: fonte/prompt/id/hash,medicao de tamanho/sola/margens/oito rumos e revisao independente nos tres solos,zooms0.5/1/2,tints1/0.8. Integracao SOMENTE parado no piloto DEV arte=pintada&depuracao=crossbowman. Todos os pixels de andar/atacar/morrer e metadados atuais preservados. Sem sim/GameState,atlas/manifesto normal ou29mercadorias alterados. Teste tests/I-TELA-CABRA-DE-FOGO-PINTADO-NO-JOGO.test.ts e shot homonimo pela trava,step real/tres capturas abertas;verify:rapido0 antes do commit. Animacoes novas continuam pendentes;sem main/merge/push.

### I-TELA-AGUILHADEIRO-PINTADO-NO-JOGO — base do vaqueiro com aguilhada

Antes da arte/codigo: unidade lance_carrier,aguilhada de vaqueiro com haste fina de madeira e ponta curta de ferro,gibao de couro,cabeca descoberta. Haste longa legivel,inteira e acima das solas,proxima do corpo em repouso;nao lanca medieval de lamina larga. Cinco vistas canonicas/tres espelhos,canvas64x96,anchor[0.5,1],sola90,regua humana73 preservada;ferramenta pode ultrapassar a cabeca dentro das margens do canvas. Orcamento maximo:duas chamadas nativas.

Aceite:fonte/prompt/id/hash,PNGmedido/margens/sola/oito rumos e revisao independente em tres solos,zooms0.5/1/2,tints1/0.8. Somente parado novo no piloto DEV arte=pintada&depuracao=lance_carrier;pixels e metadados de andar/atacar/morrer anteriores preservados integralmente. Sem sim/GameState,atlas/manifesto normais ou29mercadorias alterados. Teste tests/I-TELA-AGUILHADEIRO-PINTADO-NO-JOGO.test.ts e shot homonimo sob trava,step real/tres zooms abertos,verify:rapido0 antes do commit. Sem declarar animacoes novas completas e sem main/merge/push.

## Aceite do checkpoint20 — registro de continuidade

Criar fotografia NOVA em docs/planos/2026-10-18-producao-unidades-pintadas-checkpoint20.json,sem modificar a fotografia10nem sua guarda. Aceite:todos os29ids sem duplicacao;20tratados exatamente(2pilotos anteriores+18bases integradas SOMENTE repouso),9identidades seguintes explicitamente planejadas,ZEROunidades com animacoes novas completas. Somente serf/laborer/farmer permitem chapeu. Cada base nova aponta para config,origem e hash real existentes no piloto. Teste proprio com contagens e listas CONCRETAS,medicao PNG64x96/8rumos/sola90 e arquivos de captura existentes. Snapshot10e teste historico devem continuar verdes. Renovacao de contexto usa RETOMADA-UNIDADES-PINTADAS.md e este checkpoint;nao marcar o objetivo integral como concluido. verify:rapido0antes do commit.

### I-TELA-FERRAO-PINTADO-NO-JOGO — base do militar com ferrao comprido

Antes da arte/codigo: unidade pikeman,ferrao comprido com haste fina de madeira e ponta reforcada estreita de ferro,gibao reforcado,cabeca descoberta. Distinguir do Aguilhadeiro pela protecao e ponta,sem armadura europeia ou lamina larga. Haste inteira acima das solas,com ponta acima da cabeca dentro das margens. Cinco vistas canonicas/tres espelhos,64x96,anchor[0.5,1],sola90,regua humana73;nao reduzir corpo para acomodar haste. Orcamento maximo:duas chamadas nativas.

Aceite:fonte/prompt/id/hash,PNGmedido/tamanho/sola/margens/oito rumos e revisao independente em tres solos,zooms0.5/1/2,tints1/0.8. Integrar SOMENTE parado no piloto DEV arte=pintada&depuracao=pikeman;preservar integralmente pixels de andar/atacar/morrer e metadados antigos. Sem sim/GameState,manifesto/atlas normais ou29mercadorias alterados. Teste tests/I-TELA-FERRAO-PINTADO-NO-JOGO.test.ts e shot homonimo pela trava,step real/tres capturas abertas;verify:rapido0antes do commit. Sem main/merge/push;animacoes novas continuam pendentes.

### I-TELA-VAQUEIRO-PINTADO-NO-JOGO — base do Vaqueiro montado

Antes da arte/codigo: scout/Vaqueiro,facão,gibao completo,cabeca descoberta,cavalo sertanejo castanho pequeno/agil,arreio de couro fosco. Cavalo com quatro pernas anatomicas,casco apoiado,sem marcha/congelamento fingidos;este lote e repouso. Cinco vistas canonicas e tres espelhos incluindo cavalo/arreio/arma. Orcamento maximo:duas chamadas nativas.

Correção por inventario REAL do consumidor: scout,knight,vagabond usam128x128no manifesto e em todos os quadros normais,anchor[.5,1],casco mais baixo122. O scout frontal normal tem envelope50x96,perfil97x86. Este lote usa canvas128x128,linha122,altura frontal de conjunto96e escala uniforme nas cinco vistas;nao o96x128genericoda nota antiga. Adaptar o integrador de bases aos tamanhos declarados no dado,recusando dimensao diferente da entrada normal,sem alterar os atlas normais. Civis64x96continuam intactos.

Aceite:fonte/prompt/id/hash,PNGmedido128x128/8rumos/linha122/margens/espelhos,identidade do homem e cavalo/coerencia de arreio/arma revisados independentemente em tres solos,zooms0.5/1/2,tints1/0.8. Aplicar SOMENTE parado no piloto DEV arte=pintada&depuracao=scout. Preservar todos os pixels/metadados andar/atacar/morrer normais,sim/GameState/manifesto normal e29mercadorias. Teste tests/I-TELA-VAQUEIRO-PINTADO-NO-JOGO.test.ts e shot homonimo pela trava com passo real/tres zooms abertos;verify:rapido0antes do commit. Nao chamar repouso de animacao montada completa;sem main/merge/push.

### I-TELA-CAPITAO-PINTADO-NO-JOGO — base montada do Capitao do Bando

Antes da arte/codigo: knight/Capitao do Bando,peixeira e cano de fogo,gibao reforcado e peitoral,cabeca descoberta,cavalo castanho-escuro robusto. Peixeira sustentada acima do dorso,arma de fogo curta de madeira/ferro presa ao arreio/waist para manter maos/redeas plausiveis;sem armadura europeia. Repouso com quatro pernas anatomicas/cascos apoiados,mesmo cavalo/cavaleiro nas cinco vistas e tres espelhos. Orcamento maximo:duas chamadas nativas.

Aceite:consumidor real128x128,anchor[.5,1],casco122,escala uniforme com conjunto frontal100px(envelope frontal normal100,perfil103). Fonte/prompt/id/hash,medicao PNG/margens/espelhos/oito rumos e revisao independente de identidade/equipamento/apoio/escala em tres solos,zooms0.5/1/2,tints1/0.8. SOMENTE parado no piloto DEV arte=pintada&depuracao=knight;pixels/metadados andar/atacar/morrer intactos. Integrador recusa canvas diferente do normal em teste de processo. Sem sim/GameState,manifesto/atlas normais ou29mercadorias alterados. Teste tests/I-TELA-CAPITAO-PINTADO-NO-JOGO.test.ts e shot homonimo pela trava com passo real/tres capturas abertas;verify:rapido0antes do commit. Novas animacoes pendentes;sem main/merge/push.

### I-TELA-PADRE-PINTADO-NO-JOGO — base do Padre com rosto descoberto

Antes da arte/codigo: priest/Padre nao combatente,batina preta com botoes,colarinho clerical claro,estola curta vermelha e cordao de cintura,rosto/cabelo grisalho visiveis. Livro de oracoes pequeno e terco/crucifixo discretos,sem arma/chapeu/capuz. Repouso humano73,botas visiveis abaixo da bainha,cinco vistas canonicas/tres espelhos. Orcamento maximo:duas chamadas nativas.

Consumidor real do Padre e80x96(anchor[.5,1]),nao64x96;PNGnormal frontal tem altura73com alfa128e apoio89(perfil90). Novo repouso adota apoio90,mesma regua dos humanos,sem mudar tamanho/anchor normais. Aceite:fonte/prompt/id/hash,PNG80x96/oito rumos/margens/apoio90,identidade e objetos coerentes em tres solos,zooms0.5/1/2,tints1/0.8,revisao independente. SOMENTE parado no piloto DEV arte=pintada&depuracao=priest;preservar cada pixel e metadado de andar/rezar/morrer,especialmente os9quadros de reza. Sem sim/GameState,manifesto/atlas normais/29mercadorias alterados. Teste tests/I-TELA-PADRE-PINTADO-NO-JOGO.test.ts e shot homonimo pela trava com passo real/tres capturas abertas;verify:rapido0antes do commit. Novos ciclos nao entregues por este lote;sem main/merge/push.

### I-TELA-RETIRANTE-PINTADO-NO-JOGO — base rural do Retirante

Antes da arte/codigo: rebel/Retirante. Tema/dado nao fixam arma especifica;interpretacao visual conservadora e rural:algodao cru remendado,colete de tecido gasto,calca terrosa,botas/sapatos gastos,lenco e faixa vermelhos,rosto descoberto. Ferramenta improvisada:forcado rural simples de madeira com duas pontas curtas de ferro,inteiro acima das solas,sem armadura ou arma de fogo. Nenhuma mudanca em dano/regra da sim. Cinco vistas canonicas/tres espelhos,64x96,anchor[.5,1],apoio90,human73;orcamento maximo:duas chamadas nativas.

Aceite:fonte/prompt/id/hash,PNGmedido/margens/espelhos/oito rumos,recorte por componente sem fragmento vizinho,revisao independente em tres solos/zooms0.5/1/2/tints1/0.8. SOMENTE parado no piloto DEV arte=pintada&depuracao=rebel;pixels/metadados andar/atacar/morrer normais preservados. Sem sim/GameState,manifesto/atlas normais ou29mercadorias alterados. Teste tests/I-TELA-RETIRANTE-PINTADO-NO-JOGO.test.ts e shot homonimo pela trava com step real/tres zooms abertos;verify:rapido0antes do commit. Novos ciclos pendentes;sem main/merge/push.

### I-TELA-EMBOSCADOR-PINTADO-NO-JOGO — base do atirador de funda

Antes da arte/codigo: rogue/Emboscador,arma funda confirmada pelo projetil em data/units.json. Homem enxuto,algodao cinza-oliva/colete leve de couro gasto,lenco/faixa vermelhos,cabeca descoberta,sem capuz/armadura. Funda tradicional de duas cordas e pequena bolsa oval de couro sustentada nas maos junto ao tronco;nao bodoque/arco,arma de fogo ou bolsa de carga. Repouso sem gesto de disparo. Cinco vistas canonicas/tres espelhos,64x96,anchor[.5,1],apoio90,human73;maximo duas chamadas nativas.

Aceite:fonte/prompt/id/hash,PNGmedido/margens/espelhos/apoio/oito rumos,recorte por componente,revisao independente de funda/identidade/5vistas em tres solos,zooms0.5/1/2,tints1/0.8. SOMENTE parado no piloto DEV arte=pintada&depuracao=rogue;preservar todos os pixels/metadados andar/atacar/morrer e a emissao real de projetil existente. Sem sim/GameState,manifesto/atlas normais/29mercadorias alterados. Teste tests/I-TELA-EMBOSCADOR-PINTADO-NO-JOGO.test.ts e shot homonimo pela trava com step real/tres zooms abertos;verify:rapido0antes do commit. Novo ataque/animacoes ainda pendentes;sem main/merge/push.

### I-TELA-ANDARILHO-PINTADO-NO-JOGO — base do mercenario montado

Antes da arte/codigo: vagabond/Andarilho,montado confirmado no dado,roupa rural de viagem simples(camisa crua/colete gasto/calca terrosa),lenco/faixa vermelhos,cabeca descoberta,cavalo tordilho compacto/arreio de couro. Tema/dado nao fixam arma:facão curto como leitura conservadora de defesa rural,sem arma de fogo/nova regra. Menos protecao visual que Vaqueiro/Capitao. Repouso,quatro pernas anatomicas/cascos apoiados,mesmo cavalo/cavaleiro nas cinco vistas/tres espelhos;maximo duas chamadas nativas.

Aceite:canvas real128x128,anchor[.5,1],casco122,conjunto frontal98px(envelope normal98),escala uniforme. Fonte/prompt/id/hash,PNGmedido/margens/espelhos/recorte por componente e revisao independente em tres solos/zooms0.5/1/2/tints1/0.8. SOMENTE parado no piloto DEV arte=pintada&depuracao=vagabond;todos os pixels/metadados andar/atacar/morrer normais intactos;integrador recusa dimensao diferente do normal em processo. Sem sim/GameState,manifesto/atlas normais/29mercadorias alterados. Teste tests/I-TELA-ANDARILHO-PINTADO-NO-JOGO.test.ts e shot homonimo sob trava com step real/tres zooms abertos;verify:rapido0antes do commit. Novos ciclos pendentes;sem main/merge/push.

### I-TELA-BRUTO-DO-MATO-PINTADO-NO-JOGO — base do mercenario robusto

Antes da arte/codigo: barbarian/Bruto do Mato. Tema/dado nao fixam arma e a unidade e de corpo a corpo:leitura conservadora de homem robusto rural,camisa crua de mangas dobradas/colete forte de couro gasto/calca terrosa,lenco/faixa vermelhos,rosto/cabeca descobertos. Porrete simples de madeira nodosa sustentado junto ao tronco,cabeca engrossada natural,sem espinhos/metal fantasioso/arma de fogo. Sem armadura europeia ou pele de barbaro medieval. Cinco vistas/tres espelhos,64x96,anchor[.5,1],apoio90,human73;maximo duas chamadas nativas.

Aceite:fonte/prompt/id/hash,PNGmedido/apoio/margens/espelhos/recorte por componente,arma inteira acima solas,identidade robusta coerente em tres solos/zooms0.5/1/2/tints1/0.8,revisao independente. SOMENTE parado no piloto DEV arte=pintada&depuracao=barbarian;preservar todos os pixels/metadados andar/atacar/morrer normais. Sem sim/GameState,manifesto/atlas normais/29mercadorias alterados. Teste tests/I-TELA-BRUTO-DO-MATO-PINTADO-NO-JOGO.test.ts e shot homonimo pela trava com step real/tres zooms abertos;verify:rapido0antes do commit. Novos ciclos pendentes;sem main/merge/push.

### I-TELA-JAGUNCO-PINTADO-NO-JOGO — base do mercenario de gibao reforcado

Antes da arte/codigo: warrior/Jagunco,combatente corpo a corpo(dado sem aDistancia),arma nao fixada no tema. Interpretacao conservadora:facão de lamina utilitaria larga/gibao escuro reforcado/peitoral de couro cru,calca oliva,botas fortes,lenco/faixa vermelhos,cabeca descoberta e rosto de veterano. Sem arma de fogo/armadura europeia/escudo;nenhuma mudanca em combate. Arma junto ao peito,inteira acima das solas. Cinco vistas/tres espelhos,64x96,anchor[.5,1],apoio90,human73;maximo duas chamadas nativas.

Aceite:fonte/prompt/id/hash,PNGmedido/margens/espelhos/apoio/recorte por componente,revisao independente de identidade veterana/equipamento/5vistas em tres solos/zooms0.5/1/2/tints1/0.8. SOMENTE parado no piloto DEV arte=pintada&depuracao=warrior;preservar integralmente pixels/metadados andar/atacar/morrer normais. Sem sim/GameState,manifesto/atlas normais/29mercadorias alterados. Teste tests/I-TELA-JAGUNCO-PINTADO-NO-JOGO.test.ts e shot homonimo sob trava com step real/tres zooms abertos;verify:rapido0antes do commit. Novos ciclos pendentes;sem main/merge/push.

## I-ARTE-UNIDADES-PINTADAS-CHECKPOINT29 — fotografia das identidades e vista conjunta

Aceite antes do codigo:criar docs/planos/2026-10-18-producao-unidades-pintadas-checkpoint29.json sem alterar snapshots10/20. Exatamente29ids reais,29tratados(2pilotos anteriores+27bases repousoDEV),ZEROunidades com animacoes novas completas e nenhuma identidade planejada. Manter chapeus somente serf/laborer/farmer. Cada uma das27bases aponta para config/fonte/hash/derivado/capturas reais;medir oito rumos,canvas e apoio conforme consumidor(64x96/90comuns,80x96/90Padre,128x128/122montados). Guardas antigas intactas.

Criar teste proprio com listas/contagens concretas e fonte/hash/PNG/apoio/anchor. Fixture carregavel por salvar/carregar/step com29personagens visiveis em area livre;preservar saves pessoais. Roteiro homonimo sob trava comprova29ids/29sprites em repouso pintado e passo real,com capturas abertas nos zooms0.5/1/2 e revisao independente da vista conjunta. Preview local usa partida de teste em gaveta3com backup,sem arte pintada por padrao nem alteracao sim/atlas normais. Verify:rapido0antes dos commits. PROGRESS separa identidades aplicadas de animacoes pendentes/bloqueadas;nenhum merge/push/main/completo/longo.

## I-ARTE-CAMINHADA-POR-POSE — estudo de poses individuais do Carregador

Aceite e estrategia novos,antes de gerar. Estudos anteriores por folha40e por direcao8ficam encerrados/reprovados;seus orcamentos nao sao reabertos. Operador autorizou prosseguir no objetivo e preaprovou decisoes do escopo. Novo metodo:uma figura por chamada,perfil L do serf,mesmo personagem aprovado,produzindo desenhos anatomicos individuais e usando referencia limpa isolada. Nenhum esqueleto,parte do corpo ou interpolacao e desenhado por codigo.

Primeiro sublote:quatro chaves0,2,4,6(contacto esquerdo,passagem direita,contacto direito,passagem esquerda). Cada pose deixa inequivoco qual perna esta perto da camera:na0a perna proxima avanca/heelcontact,e a distante fica atras/toeoff;na4trocam. Na2a proxima sustenta e a distante passa dobrada;na6a distante sustenta e a proxima passa dobrada. Braco oposto a perna avanca. Identidade/roupa/chapeu/pincelada/camera/luz preservados;maos vazias,sem bolsa/mercadoria/ferramenta. Vista apontaLdurante todo ciclo,sem virar diagonal ou espelhar metade do passo.

Orcamento novo EXPLICITO:8chamadas individuais iniciais(uma por fase) e no maximo2correcoes individuais para TODOperfil,10total. Nao gerar outros rumos antes do Lpassar. Revisao independente apos as4chaves e apos os8quadros em loop. Se as4chaves nao demonstrarem troca de apoio mesmo apos correcao pertinente,registrar o bloqueio e seguir estado independente,sem instalar. Duas falhas concretas nao autorizam simplesmente mais chamadas.

Prova externa:fontes/prompt/id/hash por pose,dimensoes/alfa/margens,registro rigido e escala UNICAcompartilhada;nao normalizar altura de cada quadro para esconder salto nem modificar anatomia por codigo. Medir marcos comuns(cabeca/quadril) e apoio do chao;derivacao somente recorte/escala/espelho/translacao rigida,canvasserf64x96/anchor[.5,1]. Ver oito hashes RGBA distintos e fases reais em loop0.5/1/2sobre tres solos/tints1/.8. Este estudo intermediario e externo,sem alterar atlas/piloto ate todos rumos/guardas/capturas do estado completo passarem. Limites anteriores do golpe Builder1pxcontinuam intactos.

Somente com perfil aprovado,documentar sublotes dos demais rumos antes de gerar. Integracao do estado andar completo tem aceite proprio,guardas antigas de carga/piloto passam a comparar pixel a pixel TODOSos outros estados conforme emenda existente;8desenhosporrumo e contagens/duracoes normais intactas. Somente rapido/dirigidos/shots,sem main/sim/merge/push/test-results. Candidatas em raiz externa serf-andar-poses-20261018;controle externo versionado apos cada geracao e antes da proxima.
