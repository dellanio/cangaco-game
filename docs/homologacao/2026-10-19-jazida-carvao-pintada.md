# Jazida de carvao pintada — arte e integracao do piloto

Worktree: D:/projetos-pessoal/cangaco-game-codex-unidades-pintadas. Branch: codex-unidades-pintadas. Somente DEV `?arte=pintada`. Aceite da arquitetura cedef236; emenda de contato da sombra c89f75a4, ambas anteriores ao respectivo codigo. Sem merge, push ou mudanca de sim.

## Fontes e par

Diretor de sprites, especialidade predios e contrato de render. Fontes nativas autorizadas, sem assets1998. Completo aprovado na segunda tentativa de duas; madeira na primeira de duas. Completo geracao exec-c116ed24-875b-4cfe-88db-6a2ee6cd7113; madeira exec-42394ba5-59b2-4628-9175-b0d017c14ac8. Revisao externa do par APTO, sem equivaler a homologacao do operador.

Bases, masters, prompts, IDs e derivadores: assets/base/buildings/pintados/coal_mine/. Derivados: assets/sprites/buildings/pintados/coal_mine/. Manifesto separado: assets/depuracao/pintados/jazida-carvao-manifesto.json. Configuracao, hashes e snapshot normal: data/jazida-carvao-pintada-piloto.json. Fontes/pranchas externas: D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/jazida-carvao-pintada-20261019/.

Par192x176: silhuetas184x148, pe171. Masters384x352: completa368x296, madeira368x295, pe342. Bordas alfa0. Fonte completa1254x1254,bbox1083x872;madeira1254x1254,bbox1095x878. Derivacao por escala uniforme/registro rigido, sem retoque procedural de arte. Anchor[.5,171/176]. Bandeira90,34 em pixelopaco nos dois estados;atividade30,112..52,132;estoque155,160. Porta80,104..107,153 distinta da atividade e plataforma.

## Integracao e evidencias

Registro DEV substitui somente coal_mine, com metadados coerentes para corpo/obra/trabalho/pilhas/bandeira. Normal sem registro devolve mesmo manifesto; sprites e icone normais mantem hashes. Mesclagem recusa duplicata,IDnovo,footprint divergente e perda de estado. Icone do piloto e a propria imagem completa nova. SemArte e arquivo ausente continuam com fallback.

Teste tests/I-ARTE-JAZIDA-CARVAO-PINTADA.test.ts mede PNGs,hashes,pes,bordas,contato,normalpreservado,mesclagem,loader,icone e sombra. Fixture da cadeia do ouro existente;1500ticks peloStep comprovam reducao do recurso coal. Quadroluz2 alcancado peloStep no tick2. Estoques0/1/5 e obra70% sao controles ARTIFICIAIS declarados em test-output/jazida-carvao-controles.json,nao cronologia de construcao ou transporte.

Roteiro tools/shots/I-ARTE-JAZIDA-CARVAO-PINTADA.js compara pintado/normal,3zooms,estoques0/1/5,obra e trabalho. HashesBlob das fontes realmente decodificadas;origem/escala/bandeira e sombra leem objetos reais. Ocupante logico oculto;icone real do menu conferido porhash;clique com passo despausado;atividade avanca pelo relogio. Laço generico ocioso NAO tem PNG neste checkout: o quadro continua publicado,`sprite:false`,sem atividade sobreposta. Fallback existente preservado;nao e animacao nova entregue.

Primeira revisao runtime das23capturas:par/camadas/icone APTO,mas sombra generica REPROVADA por mancha afastada da fundacao. Emenda c89f75a4 permite contato proprio: centro96,169,elipse184x8,opacidade.3. Configuracao exclusiva do piloto;normal conserva regra generica. Centro2px acima do apoio e limiteinferior2pxabaixo. Sem regeneracao de PNG.

## Estado de fechamento

ENTREGA TECNICA DO PILOTO VERIFICADA: roteiro final0,24capturas/330afirmacoes,verify:rapido0 e revisao independente finalAPTO,conforme complemento abaixo. Guardas dirigidas anteriores126testes/8arquivos0. Teste da sombra e premium15testes/2arquivos0. Nenhum completo/longo nesta fase por instrucao do operador. Nao declarar homologacao nova nem integracao na main.

Avaliacao posterior do operador: aprovar / reprovar: ____________________

## Corrida final confirmada

Shot0/24capturas,com sombra corrigida e amostragem de ticksconsecutivos. JSON: test-output/I-ARTE-JAZIDA-CARVAO-PINTADA-shot.json; medidas reais em test-output/jazida-carvao-pintada-no-jogo.json. Agente principal abriu corpozoom2,estoque5zoom2,obrazoom2,trabalhozoom.5 e icone. Revisao independente finalAPTO (amostra de7capturas,escopo abaixo). verify:rapido final0:206testes/29arquivos,61s;typecheck/lint0,validate:data36arquivos/10fases/0erros. Sem fechamento completo/longo.

- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-1-pintada-base-zoom-2.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-2-pintada-base-zoom-1.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-3-pintada-base-zoom-0.5.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-4-icone-pintado.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-5-pintada-estoque-0-zoom-2.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-6-pintada-estoque-0-zoom-1.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-7-pintada-estoque-0-zoom-0.5.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-8-pintada-estoque-1-zoom-2.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-9-pintada-estoque-1-zoom-1.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-10-pintada-estoque-1-zoom-0.5.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-11-pintada-estoque-5-zoom-2.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-12-pintada-estoque-5-zoom-1.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-13-pintada-estoque-5-zoom-0.5.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-14-pintada-obra-zoom-2.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-15-pintada-obra-zoom-1.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-16-pintada-obra-zoom-0.5.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-17-pintada-trabalho-zoom-2.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-18-pintada-trabalho-zoom-1.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-19-pintada-trabalho-zoom-0.5.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-20-trabalho-quadro-seguinte.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-21-normal-zoom-2.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-22-normal-zoom-1.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-23-normal-zoom-0.5.png
- screenshots/I-ARTE-JAZIDA-CARVAO-PINTADA-24-icone-normal.png


## Revisao independente final e limites

Revisor revisao_carvao_final_curta,contexto novo apos limite tecnico413do revisor anterior:APTO tecnico do piloto,sem achado concreto impeditivo na amostra. Abriu exatamente capturas1,12,16,17,20,4e22 (corpozoom2,estoque5zoom1,obrazoom.5,trabalhozoom2,quadroseguinte,iconepintado e normalzoom1),nao as24novas. Confirmou contato da sombra184x8/opacity.3,plataforma/porta/atividade22x20,obra correspondente e normal preservado. JSONfinal24capturas/330afirmacoes0falhas. Trabalho observado entre ticks2e3. Revisao somenteleitura,nao reexecutou testes. Revisao anterior abriu23capturas antes da sombra e o par externo nos3solos/tints;nao confundir essas corridas.

Bandeira do completo toca cumeeira. Bandeira da obra continua no POSTE DO CANTEIRO existente;nao e prova de ancora90,34consumida na madeira parcial. A ancora da fonte madeira e opaca conforme teste/prancha,mas esse ponto nao e usado pelo consumidor durante revelacao. O comportamento existente foi preservado e explicitamente considerado na revisao final.

Entregue somente coal_mine no piloto,nao ferro/ouro/serra/pedreira,nao novas unidades e nao animacao ociosa generica. Imagens e capturas permanecem nos diretorios indicados. Nao executado verifycompleto/testlongo,por ordem do operador nesta fase. Main nao integrada.
