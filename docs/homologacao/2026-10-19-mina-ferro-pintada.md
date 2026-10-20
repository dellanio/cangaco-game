# Mina de ferro pintada — origem e prova de integração

Worktree: D:/projetos-pessoal/cangaco-game-codex-unidades-pintadas. Branch: codex-unidades-pintadas. Aceite ba0c056 anterior à arte e ao código. Somente piloto DEV `?arte=pintada`; sem integração na main.

## Arte e proveniência

Diretor de sprites, especialidade prédios, contrato de render e ferramentas de derivação. Geração nativa OpenAI image_gen; referência limpa de acabamento: fonte completa2 da jazida de carvão aprovada. A arquitetura de ferro tem arco de pedra cinza dominante, ferragens e guincho suspenso próprios. Não usa assets1998 nem referências apagadas.

Completo: tentativa2/2, exec-10e84ecb-b411-454e-bfd2-ad62f9568609; fonte SHA1aabfe365218f47ec635501da97fb96918040b8c20f217898aa469ed93253198. A tentativa1 foi reprovada por borda alfa1 no master e permanece externamente; não houve limpeza de alfa ou aumento de tolerância. Madeira: tentativa1/2, exec-b3a0f09b-58d7-460b-aaa4-66bbd51ad94e, derivada nativamente da completaAPTO; fonte SHAecec9afc8844434b5f57b4b7bf8e558b08010c25a573ffa1fe8a7d6f2f6172c4.

Fontes, masters, prompts, IDs, configurações e derivadores: assets/base/buildings/pintados/iron_mine/. PNGs de jogo: assets/sprites/buildings/pintados/iron_mine/. Manifesto separado: assets/depuracao/pintados/mina-ferro-manifesto.json. Metadados e snapshots normais: data/mina-ferro-pintada-piloto.json. Candidatas, reprovação e pranchas externas: D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/mina-ferro-pintada-20261019/.

Completo: fonte1374x1145,bbox1268x1025; runtime192x176,silhueta184x149,pé171; master384x352,silhueta368x297,pé342. Madeira: fonte1374x1145,bbox1272x1032; runtime192x176,silhueta184x149,pé171; master384x352,silhueta368x298,pé342. Bordas alfa0; escala uniforme e registro rígido, sem retoque procedural. O footprint3x1 e os números da simulação permanecem intactos.

Anchor[.5,171/176]. Bandeira92,32,alfa253 nos dois PNGs. Área de atividade30,111..52,131 (22x20). Estoque153,157; portal80,101..112,153. Plataforma vazia suporta mercadorias dinâmicas; nenhum estoque permanente ou pessoa na base. Sombra exclusiva do piloto: centro96,169,184x8,opacidade.3. Corpo completo usa a âncora da bandeira; obra parcial preserva o poste do canteiro existente, sem alegar consumo da âncora do PNG nessa fase.

## Revisão externa do par

Revisor independente revisao_mina_ferro: APTO restrito da base, depois APTO restrito do par. Abriu fontes/derivados e três pranchas por etapa; conferiu hashes. Fundação, piso, portal, guincho, plataforma e viga superior correspondem; obra mostra estrutura exposta real. Pranchas `composicao-zoom-0.5/1/2.png` e `par-zoom-0.5/1/2.png`: composições ARTIFICIAIS sobre três solos/tints1/.8, com unidade existente e estoque0/1/5. Não são prova de jogo. A revisão não homologa pelo operador.

## Integração e testes

O registro DEV adiciona iron_mine sem remover coal_mine. Corpo, obra, atividade, pilhas, bandeira, ícone e sombra recebem os metadados efetivos. Teste conjunto exige que todos os outros assets sejam preservados por identidade. O manifesto normal, seus PNGs e ícone mantêm os hashes. SemArte e arquivo ausente conservam fallback. Ocioso genérico semPNG permanece explicitamente publicado como spritefalse, sem inventar animação nova.

Teste tests/I-ARTE-MINA-FERRO-PINTADA.test.ts:12casos. Mede fontes/PNGs/masters,estados,hashes,pés,bordas,contatos,carregamento,semArte,ícone,sombra e integração conjunta. Fixture real cenarioDaCadeiaDoFerro usa step e exige redução de iron_ore em1500ticks. Trabalhoquadro2 alcançado no tick1. Estoques0/1/5 e obra70% são controles ARTIFICIAIS declarados em test-output/mina-ferro-controles.json, não cronologia de construção ou transporte.

Dirigidos dos dois prédios:22casos0 antes do complemento conjunto. Guardas com complemento:129testes/8arquivos0, incluindo F04,F-SPR,F17f,F17g,F-VIVO-a/b/e. Nenhuma guarda existente alterada. Primeira corrida do roteiro homônimo:0/24capturas. Repetição em andamento apenas para reenquadrar a câmera, pois bandeira em zoom2 encostava na barra superior. Roteiro afirma hashesBlob decodificados,corpo/origem/escala/bandeira/sombra reais,estoques,obra,ocupante oculto,atividade em ticks consecutivos,ícone real e passo despausado.

## Estado atual

Verificação técnica do piloto concluída: corrida reenquadrada0/24capturas/330afirmações, revisão independente APTO e verify:rapido0/12relacionados/43s. Pronto para commitfeat, sem alegar integração na main. Esta entrega não representa serra de ferro, ouro conectado, pedreira, unidades ou integração na main. Não executado verifycompleto/testlongo nesta fase por ordem do operador.

Avaliação posterior do operador: aprovar / reprovar: ____________________


## Fechamento técnico confirmado

Revisor revisao_ferro_runtime_curta: APTO técnico restrito, sem bloqueador concreto na amostra. Abriu exatamente as capturas1,12,16,17,20,4e22; leu código/configuração/manifesto/testes/roteiro/JSON. Confirmou bandeira inteira em zoom2, apoio/sombra184x8,opacidade.3/centro2pxacima do pé,portal livre,estoque à direita,atividade22x20 à esquerda,ocupante oculto e mudança de fase. Obra corresponde e conserva poste do canteiro;ícone novo e controle normal coerentes. Carvão permanece registrado. Ocioso semPNG é fallback declarado, não animação nova. Não reexecutou testes nem examinou visualmente as outras17capturas. O principal abriu corpo,estoque5 eobra em zoom2 da corrida final,além de fonte/derivados eprancha.

Portão final: verify:rapido0,12testes relacionados/1arquivo,43s;typecheck/lint0,validate:data36arquivos/10fases/0erros. Dirigidos com guardas129/8arquivos0. Nenhum código alterado após o portão;complemento final apenas documental. Sem verifycompleto/testlongo,main,merge oupush. Objetivo integral continua aberto:ouro conectado,serras/desgaste,pedreira e solo do canavial ainda não foram resolvidos por este item;unidades fora da fila por decisão SpriteCook.

Capturas da corrida final:

- screenshots/I-ARTE-MINA-FERRO-PINTADA-1-pintada-base-zoom-2.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-2-pintada-base-zoom-1.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-3-pintada-base-zoom-0.5.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-4-icone-pintado.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-5-pintada-estoque-0-zoom-2.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-6-pintada-estoque-0-zoom-1.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-7-pintada-estoque-0-zoom-0.5.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-8-pintada-estoque-1-zoom-2.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-9-pintada-estoque-1-zoom-1.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-10-pintada-estoque-1-zoom-0.5.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-11-pintada-estoque-5-zoom-2.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-12-pintada-estoque-5-zoom-1.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-13-pintada-estoque-5-zoom-0.5.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-14-pintada-obra-zoom-2.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-15-pintada-obra-zoom-1.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-16-pintada-obra-zoom-0.5.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-17-pintada-trabalho-zoom-2.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-18-pintada-trabalho-zoom-1.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-19-pintada-trabalho-zoom-0.5.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-20-trabalho-quadro-seguinte.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-21-normal-zoom-2.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-22-normal-zoom-1.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-23-normal-zoom-0.5.png
- screenshots/I-ARTE-MINA-FERRO-PINTADA-24-icone-normal.png
