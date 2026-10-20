# Serra oeste pintada — entrega regional do piloto

Worktree: `D:/projetos-pessoal/cangaco-game-codex-unidades-pintadas`. Branch: `codex-unidades-pintadas`. Aceite anterior a arte/codigo: `0ccb7234`.

Estado: entrega tecnica regional verificada no pilotoDEV, com revisao independente final APTO e portao rapido0. Nao integrada na main. Unidades permanecem fora da fila por decisao do operador.

## Escopo entregue no piloto

- Somente `?arte=pintada`, mapa `sertao-128`, componente oeste de 39 tiles (6x7). Um corpo continuo e ate quatro veios locais.
- Corpo: fonte768x1152, display384x576, silhueta720x1075, pe1120. Master1536x2304, silhueta1440x2151, pe2240. Fonte base2/2; nenhuma terceira chamada.
- Ferro e ouro: tres fases nativas, derivados128x128 e masters256x256, pes112/224, anchor[0.5,0.875], display64x64. Escala e apoio constantes entre fases; retiram-se ramos e topo, sem encolher toda a imagem.
- Todos os PNGs finais tem bordas alfa0; fontes/masters/derivados e hashes constam do dado e do manifesto separado. Manifesto normal e simulacao preservados.
- A camada exige os sete assets carregados para retirar os39blocos antigos. Retira tambem sprites antigos dos quatro recursos e os marcadores genericos, inclusive no esgotamento. No normal, conserva39blocos,4fontes e opacidade original.

## Proveniencia e metricas

| Chave | Fonte | Geracao / tentativa | SHA256 runtime |
|---|---|---|---|
| serra-oeste:corpo | assets/base/resources/pintados/western_mountain/base-original-2.png | exec-13d0e938-72f2-4f7e-9a87-a9faac00cde5 / 2 de2 | 15f918054d6e710097a57a8a1261393e48e6cbc68d47abcbe72fadbfb7eb9fad |
| serra-oeste:iron_ore:presente | assets/base/resources/pintados/western_mountain/veios/ferro/presente-original-1.png | exec-17ff50cf-8518-4196-a183-770bb10505ca / 1 de2 | 145f703383db923d26cc75e704a46404b63c2f0d88520f3d561a8e765191f59f |
| serra-oeste:iron_ore:reduzido | assets/base/resources/pintados/western_mountain/veios/ferro/reduzido-original-1.png | exec-4b7a4205-d5b4-48c7-9221-d337ba1dbf0a / 1 de2 | c6ff44b5d815adb221d0d08a2b061561865f4adf8ddb23fe1b25d6e553253fee |
| serra-oeste:iron_ore:remanescente | assets/base/resources/pintados/western_mountain/veios/ferro/remanescente-original-1.png | exec-860b26ae-0f25-401d-8bb2-8656ffa3d52d / 1 de2 | 53a3363eae3c5b73164c2a4196998dd65c402a7e64740e4866f57d226abc9e2c |
| serra-oeste:gold_ore:presente | assets/base/resources/pintados/western_mountain/veios/ouro/presente-original-1.png | exec-5f94590b-0d1a-40c8-9318-0f158a5a43c6 / 1 de2 | d6f6b7d64cfccd3fe5f5763488c297e90869f0c22853f19dd6b96b2203b9e362 |
| serra-oeste:gold_ore:reduzido | assets/base/resources/pintados/western_mountain/veios/ouro/reduzido-original-2.png | exec-315e7cd4-189b-4011-bc0f-2d86e98c6578 / 2 de2 | 08111049be35a93d31cb4ecebd4c7c2512830d280e30b2ccf4d3c26ca4906b14 |
| serra-oeste:gold_ore:remanescente | assets/base/resources/pintados/western_mountain/veios/ouro/remanescente-original-1.png | exec-11fb79b1-314a-4962-8e22-35bd2c45242c / 1 de2 | 11fd3d61bd5d8d7df6a20add5316e2b786d340b34ab5f8534ed0b70a44642d9a |

Bases e masters em `assets/base/resources/pintados/western_mountain/`; derivados em `assets/sprites/resources/pintados/western_mountain/`. Manifesto separado em `assets/depuracao/pintados/serra-oeste-manifesto.json`, com oito campos por entrada. Configuracao em `data/serra-oeste-pintada-piloto.json`.

Candidatas, reprovacoes e pranchas preservadas em `D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/serra-oeste-pintada-20261019`. Fontes originais limpas; nenhuma referencia do jogo de1998. Provas de solo/casa/unidade sao composicoes artificiais e nunca foram usadas como referencia de geracao.

## Verificacao em jogo

Roteiro corrigido: saida0, 27 capturas, 1073 afirmacoes, 0 falhas e 0 erros de console. Os sete Blobs realmente decodificados conferem com os hashes dos PNGs.

Fixture real: mina14,35 aceita pelo canPlace e cardinalmente adjacente ao ferro13,35. Montagem usa helpers existentes de produtor ocupado e rede legal, sem alterar sim. Primeiro ensaio da fixture falhou por nao semear a rua da porta do armazem; corrigido pelo mesmo padrao dos testes de cadeia.

| Fase real pelo step | Tick | Quantidade no tile | Releituras | Recomposicoes | Alteracoes de imagens |
|---|---:|---:|---:|---:|---:|
| reduzido | 1500 | 7 | 2 | 2 | 6 |
| remanescente | 2700 | 3 | 3 | 3 | 7 |
| esgotado | 3600 | 0 | 4 | 4 | 8 |

Quadros pausados conservam os contadores; quantidade no mesmo patamar nao recompoe (teste). Misturas, ouro-zero, ferro-zero, todos-zero e fases artificiais do ouro estao explicitamente separados das transicoes reais pelo step. O corpo permanece depois de esgotar um ou todos os veios; outros veios conservam suas chaves.

## Reprovacoes preservadas e correcoes

- Base1 falhou altura e mostrou halo; base2 passou sem limpar alfa.
- Apresentacao48px reprovada por ferro ilegivel no menor zoom/tint0.8. Nao aplicada. Encaixe64px usa pixels reais e vazios dos veios, mantendo separacao e apoio integral na uniao das seis fases. Busca limitada achou solucao viavel, nao prova posicao otima.
- Ouro reduzido1 falhou por alfa1 na borda; reduzido2 nativo passou. Presente/remanescente usaram1/2 cada, ferro1/2 por estado. Nenhuma terceira geracao.
- Primeira integracao tinha montinhos e losangos duplicados apesar de27shots verdes. Revisao independente reprovou; corrida e JSONs em `runtime-1-reprovado/` no diretorio de candidatas. Corrigidos ambos consumidores com o mesmo predicado e sincronizacao por tick/partida. Roteiro agora confere fontesAntigasNaRegiao vazia e alfa0 dos quatro marcadores reais; controle normal exige4fontes e alfa1.

## Capturas finais

- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-1-presente-zoom-2.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-2-presente-zoom-1.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-3-presente-zoom-0.5.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-4-mistura-zoom-2.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-5-mistura-zoom-1.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-6-mistura-zoom-0.5.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-7-ouro-reduzido-zoom-2.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-8-ouro-reduzido-zoom-1.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-9-ouro-reduzido-zoom-0.5.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-10-ouro-remanescente-zoom-2.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-11-ouro-remanescente-zoom-1.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-12-ouro-remanescente-zoom-0.5.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-13-ouro-zero-zoom-2.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-14-ouro-zero-zoom-1.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-15-ouro-zero-zoom-0.5.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-16-ferro-zero-zoom-2.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-17-ferro-zero-zoom-1.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-18-ferro-zero-zoom-0.5.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-19-todos-zero-zoom-2.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-20-todos-zero-zoom-1.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-21-todos-zero-zoom-0.5.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-22-step-reduzido.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-23-step-remanescente.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-24-step-esgotado.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-25-normal-zoom-2.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-26-normal-zoom-1.png`
- `screenshots/I-ARTE-SERRA-OESTE-PINTADA-27-normal-zoom-0.5.png`

Principal abriu capturas2,4,19,24 da primeira corrida, detectando duplicacao; depois reabriu2,19,24 da corrida corrigida. Revisor independente revisao_serra_oeste_runtime reabriu oito capturas atuais:2,3,4,7,10,19,24,26. APTO tecnico restrito ao runtime regional corrigido; nao alegar que abriu as27. Conferiu os27registros JSON e sete hashesBlob. Nao executou testes. Contorno retangular do material de terreno preexistente permanece fora desse parecer.

## Limites e pendencias do objetivo integral

- Esta entrega regional nao cobre a serra principal453tiles, os afloramentos centrais e os veios sobre rocha.
- O material de terreno montanha original permanece sob a formacao, incluindo segmentos retos no contorno da pegada; revisao das transicoes de terreno continua pendente. Isso nao e fundo pintado no PNG.
- A mina de ouro pode produzir a6tiles de distancia: conexao fisica depende de contrato de posicionamento/sim, documentado em `docs/planos/2026-10-19-ouro-conectado-e-serras-pintadas.md`. Nenhum tunel ou deslocamento visual ficticio foi criado.
- Pedreira predio e solo do canavial continuam bloqueados nos orcamentos anteriores. Desgaste de rock em cinco volumes e ausencia de pedra emzero continua separado do esgotamento destes veios.
- Nenhuma nova unidade foi gerada. Sem main, rebase, merge, push, verify completo, testes longos ou escrita em test-results.json.

## Portoes finais

- Guardas dirigidas posteriores a correcao:121testes/8arquivos,saida0.
- verify:rapido final:saida0,12relacionados/1arquivo,37s;typecheck/lint0,validate:data36arquivos/10fases/0erros.
- Roteiro corrigido:saida0,27capturas/1073afirmacoes/0falhas;revisaoindependente finalAPTO.
- Nenhum codigo ou PNG alterado apos esse portao;somente registro documental final. Nenhum teste antigo alterado,ignorado ou afrouxado.
