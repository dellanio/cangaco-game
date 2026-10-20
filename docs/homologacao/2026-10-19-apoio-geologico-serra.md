# I-ARTE-APOIO-GEOLOGICO-SERRA — apoio nativo da serra oeste

Branch codex-unidades-pintadas. Aceite anterior à arte/código:62d782a4. Somente piloto DEV arte=pintada;normal e main preservados.

## Mudança

A região da serra oeste passa a usar uma saia de lajedos baixos desenhada nativamente, sob o corpo e seus veios. O solo regional repete as mesmas variantes/fase do chão seco. A camada oculta apenas o alfa dos39tiles de montanha, conservando os índices e códigos;fallback restaura o chão anterior. O corpo e os seis estados locais de minério mantêm os PNGs,hashes,anchors e escalas anteriores. A máscara procedural reprovada não foi restaurada.

Fontes finais,master,prompts,ids,registro e derivador:
`assets/base/resources/pintados/western_mountain_apron/`.
Derivado:`assets/sprites/resources/pintados/western_mountain_apron/presente.png`.
Configuração:`data/apoio-geologico-serra-pintada.json`.
Manifesto separado:`assets/depuracao/pintados/apoio-serra-manifesto.json`.

## Geração e medidas

Ferramenta nativa OpenAI image_gen,duas chamadas. Primeira exec-f295411c-de21-4a93-8dc1-60cfe94e09bd:encaixe37/39,reprovada e preservada externamente. Segunda exec-272a0ce4-9b84-453c-aaae-80549263265d:alargou o pé,cobre39/39centros e0centros externos na faixa vizinha. Nada de preencher lacunas,limpar alfa ou deformar eixos por script.

Fonte1182x1330;derivado1024x1152/master2048x2304;density2,anchor[.5,8/9],apoio mundial11,39. Escala uniforme e translação congeladas em registro.json. Rederivação reproduziu os hashes do par,4949f7af9aafd228f95cf7545612cb5c2268f73aeaab826a11385491e9f632a9 e5faa8c64212f11782f1345096826ec6e5cc5b66c2e51dc034b2996a4165c0030. Área opaca588074/638976pixels interiores;centro não é prova de cobertura integral ou superfície3D. O corpo isolado continua com11lacunas,corretamente acusadas pela auditoria anterior.

Raiz acessória:
`D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/apoio-geologico-serra-20261019/`.
Ela guarda ambas fontes,metadados,prompts integrais,encaixes,cobertura,pranchas3solos/3zooms/tint.8. Os prompts finais também estão em presente-prompt-1.txt e presente-prompt-2.txt na base versionada;referência de geração limpa,sem grade/solo do jogo. As composições artificiais não podem ser usadas como referência artística.

## Evidência

-25testes dirigidos/3arquivos0(novo7,serra12,auditoria6).
-72guardas/6arquivos0:grid,carregamento,terreno,chãosemquadriculado,terrenonatural,Builder.
-Shot0:33capturas,1618afirmações,0errosdeconsole.
-Blob do PNG realmente carregado e hash do raster regional conferidos;39índices preservados;pilotoalfa0/normalalfa1;1composição/2imagens,sem repintura por tick,zoom,Rua ou extração.
-Normal sem camada nova,extração real mantém corpo/outrosveios;misturas artificiais identificadas pelo roteiro anterior,reutilizado integralmente.

Principal abriu as capturas2(presentezoom1),20(todoszerozoom1),32(Ruazoom.5). A faixa escura ao norte/direita é carvão real nos tiles13,32/13,33/13,34,conferido no save;não deve ser apagada como se fosse chão antigo da montanha. Revisão raster independente APTOrestrito abriu fonte2,derivado2,corpo e5pranchas. Revisão final de runtime e portão após whitespace são registrados no PROGRESS quando terminarem.

## Limites

Não é entrega da serra principal,afloramentos centrais,mina de ouro conectada ou desgaste de rock. Sem geração de outras unidades e sem sim/main/manifestonormal/test-results. Nenhum completo/longo foi executado,conforme pedido do operador. O objetivo integral continua aberto.

## Capturas em jogo
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-1-presente-zoom-2.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-2-presente-zoom-1.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-3-presente-zoom-0.5.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-4-mistura-zoom-2.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-5-mistura-zoom-1.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-6-mistura-zoom-0.5.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-7-ouro-reduzido-zoom-2.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-8-ouro-reduzido-zoom-1.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-9-ouro-reduzido-zoom-0.5.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-10-ouro-remanescente-zoom-2.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-11-ouro-remanescente-zoom-1.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-12-ouro-remanescente-zoom-0.5.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-13-ouro-zero-zoom-2.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-14-ouro-zero-zoom-1.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-15-ouro-zero-zoom-0.5.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-16-ferro-zero-zoom-2.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-17-ferro-zero-zoom-1.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-18-ferro-zero-zoom-0.5.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-19-todos-zero-zoom-2.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-20-todos-zero-zoom-1.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-21-todos-zero-zoom-0.5.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-22-step-reduzido.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-23-step-remanescente.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-24-step-esgotado.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-25-normal-zoom-2.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-26-normal-zoom-1.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-27-normal-zoom-0.5.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-28-rua-zoom-2.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-29-esc-zoom-2.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-30-rua-zoom-1.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-31-esc-zoom-1.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-32-rua-zoom-0.5.png`
- `screenshots/I-ARTE-APOIO-GEOLOGICO-SERRA-33-esc-zoom-0.5.png`

## Parecer final

Revisão independente de runtime APTO técnico restrito ao piloto:abriu11capturas(2,3,5,20,24,25,26,27,28,30,32),conferiu33registros/1618afirmações e dadosreais. Semretorno de moldura quadrada emRua/zoom,semflutuação/halo,apoio/corpo/veios/recursosvizinhoscoerentes;normalintacto. Não abriu todas33nem executou testes. Rápido finalapóswhitespace0,7testes/1arquivo,39s,tipos/lint/dados0. Código não mudou depois dessa corrida;somente notas finais. Nenhuma nova homologação humana foi atribuída.
