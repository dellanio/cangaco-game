# Controle da producao autonoma de artes — codex-artes

## Contrato atual (2026-10-10)

Referencias: predios aprovados atuais; nao usar nem restaurar assets/base/_estilo/serf-D.png ou storehouse-front-D.png, nem escola rural rejeitada. Estilo pintado para cenario/vegetacao/predios; unidades continuam nos atlas atuais. Luz unica de cima, levemente do sul. Candidatas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/<id>/; base/derivado/manifesto conforme aceite. Registro de cada chamada com prompt, referencias, caminho, hash e portoes tecnicos/visuais.

Lote inicial, especialidade pianco-natural-resources: gold_ore-montanha, iron_ore-montanha, coal-chao. Orcamento inicial: no maximo duas chamadas nativas por id (uma primeira tentativa e uma correcao), dois ensaios de aceite por tarefa. Cada id tem tres volumes/estados na mesma composicao, com camera/canvas/pivo comuns. Sem troca silenciosa de ferramenta ou geracao por script. Revisao independente do gerador depois dos portoes tecnicos. Homologacao do operador fica para o fim.

O controle antigo da noru foi consultado somente em leitura; aquela worktree e seu controle nao recebem nenhuma alteracao desta sessao. Rebase a cada cinco entregas; verificar controles AGENT_STOP/STEER entre itens.

## Fila e contadores

### coal-chao — tentativa 2/2, bloqueado na montagem
- Edicao nativa da tentativa1: corrigir luz sul nos tres estados, norte mais escuro e facetas sul claras; conservar chao plano/camera/escala/contorno; sem eixo leste-oeste ou halo. ID exec-3e8ad0e0-e677-41f1-81db-35c682152845.
- Candidata externa coal-chao/atlas-2.png; SHA256 917770033E2C86BFF4EC1B78FDEE09AC8D32A177BD54A631D486F02C5977221C.
- Validador original passa (errors[]), quatro testes novos/legados passam. Roteiro sai0, duas capturas abertas em screenshots/I-ARTE-JAZIDA-DE-CARVAO-NO-CHAO-{1-prancha-tres-estados-tres-zooms,2-jazidas-adjacentes-e-desgaste-misto}.png.
- Revisao independente reprova montagem3x3: zoom2 x650-952/y53-351 mostra nove circulos separados por solo claro; mesmo defeito em0,5/1. Contraste passa, continuidade nao. Nenhuma terceira chamada.
- Item bloqueado. Mudancas nao commitadas de arte/manifesto/teste/roteiro/derivador desfeitas apenas nesta worktree; evidencias/testes candidatos preservados externamente. Nenhuma guarda existente alterada. Contadores finais deste lote: ouro2/2, ferro1/2, carvao2/2.


### coal-chao — tentativa 1/2
- Geracao nativa exec-c494753e-dac2-4501-b97c-a550d97fb264; candidata externa coal-chao/atlas-1.png.
- SHA256 6758DC7CE5A491DED8955E1D8F7FB5CFFCAD81492438CB6B6F2064B4D4F60CE3.
- Prompt: original pintado, tres celulas iguais, solo escuro com fragmentos angulares embutidos e relevo baixo; tres densidades da mesma jazida no chao, pe/escala comuns, luz cima levemente sul, alfa com borda natural; sem montanha, pilha alta, pixel art, texto ou assets historicos.
- Derivacao 64x64, todas as tres silhuetas60x48, pe62. Validador artistico original reprova luz sul nos estados reduzido (delta -0,8) e remanescente (-0,7). Nenhuma regra alterada. Segunda tentativa corrige luz nativa.
- Teste/roteiro/flag de derivacao em stash exclusivamente desta tarefa enquanto o controle e commitado; nao sao entrega nem exclusao de verificacao existente.


### Ouro — tentativa 2/2, bloqueio do item de montanhas
- Edicao nativa da atlas-1 limpa: remover linhas retas/quadros nas bordas conectadas, continuidade geologica, manter 48 celulas, camera, tres alturas e luz; nao escalar globalmente.
- ID exec-dab928b5-84d2-4ad7-9434-b80c0e913a8a; arquivo externo gold_ore-montanha/atlas-2.png; SHA256 46CA8F65E953417DF90C03E2DB597BC69EDB5E7F4A9812FD3E0B1E5468AEAE9E.
- Revisao independente reprova: pleno x219-222/y130-282, reduzido x553-557/y156-322, remanescente x840 e x904/y150-302 expoem a grade.
- I-ARTE-MONTANHAS-DE-OURO-E-FERRO bloqueado apos duas tentativas honestas. Ferro tentativa1 tambem reprova grade em x154/x218 e faixa de solo y261-285. Arte/manifesto originais intactos. Teste novo e derivador nao commitados foram retirados da branch e preservados na candidata externa; nenhuma guarda existente foi removida ou alterada.
- Proximo: I-ARTE-JAZIDA-DE-CARVAO-NO-CHAO. Contador ouro2/2, ferro1/2, carvao0/2.


### iron_ore-montanha — tentativa 1/2
- Geracao nativa em 2026-10-10; referencia limpa volume-15.png da serra.
- Prompt: 48 modulos em 12x4, tres blocos 4x4 com mascaras N1/E2/S4/W8; ferro em rocha cinza-avermelhada, hematita/magnetita escura e manchas ferruginosas, luz superior/sul sem eixo lateral; pleno, bancada extraida, remanescente redesenhados, pe/envelope comuns; margens transparentes, sem texto, predios ou referencia de 1998.
- Candidata externa: D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/iron_ore-montanha/atlas-1.png. ID/hash na ficha de origem externa antes de integracao. Ainda sem homologacao.
- ID exec-1c1feee3-a58c-4f0a-9f92-c29eb4239ba6; SHA256 B984C92B76AADA8BCA303E37E91DD984C99FE8B6DD69682D9CFC265B0C06275D. 48 modulos medidos, pe157, alturas decrescentes em todas as conexoes.

### Revisao do ouro, primeira tentativa
- 57736 pixels vermelhos do bruto tinham alfa abaixo de 24; nenhum com alfa >=24. Derivacao elimina-os com o limiar vigente da serra.
- 48 modulos 128x160, apoio157 e todas as 16 alturas estritamente decrescentes por estado.
- Revisao independente: reprova costuras verticais no plato reduzido x489/y116-189 e remanescente x839/y124-190. Feather maior foi ensaiado sem resolver completamente; segunda geracao nativa sera dirigida as bordas conectadas.


### gold_ore-montanha — tentativa 1/2
- Ferramenta nativa image_gen; id exec-f56c11fa-b60e-4429-8628-ca8217ef927b.
- Referencia limpa: assets/base/rock-serra-local/volume-15.png (camera/material/geometria dos 16 modulos).
- Prompt: atlas original pintado, ouro em veios ocre discretos na rocha cinza-marrom; 12 colunas por 4 linhas, tres blocos 4x4 com mascaras cardinais N=1/E=2/S=4/W=8; pleno, bancada extraida e remanescente apoiado; luz unica superior levemente sul, sem componente lateral, transparencia, sem texto, sem assets historicos; mesmo envelope/camera/escala/pivo e apoio. Nunca encolher globalmente a intacta.
- Arquivo: D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/gold_ore-montanha/atlas-1.png, 2172x724.
- SHA256: B0E4BB37D980184BDC350EE4D493BD302F83D46D673FA78A8B19AA2D8F5B56B8.
- Status: candidata, revisao independente em andamento, ainda sem derivacao nem homologacao.


O CSV tem 90 itens; esta reconciliado em 381529af. Primeiro minerais, depois Acude, conferencia da caatinga e P0/P1/P2. Nenhuma chamada de geracao deste novo lote foi realizada ainda. Ouro 0/2; ferro 0/2; carvao 0/2. Novos lotes recebem orcamento explicito antes da primeira chamada, respeitando as duas tentativas honestas por item.

## 2026-10-10 — I-ARTE-ACUDE: cheio e vazio (candidatas)
- Aceite anterior à geração: d881ee8. Ficha: reservoir, prédio 4x3, front top-down 3/4; sem trabalhador, estoque, fumaça, bandeira ou animal; atividade visual = nível da água. Entrada sul livre. Luz superior/sul sem eixo lateral. Referência verbal de materiais: pedreira atual, sem usar referências antigas rejeitadas.
- Cheio: exec-ac140032-8988-4be4-aaed-6865377c246d, SHA256 3A743A0B976F2372236169011C1211519057E7A941A357D9D8F1BBA96FABAAC6. Prompt: açude de terra e pedra do sertão dos anos 1930, bacia irregular cheia e sangradouro, margens marrons secas, pintura texturizada, transparência, sem texto/pessoas. Revisão independente aprovou candidata; derivados ainda pendentes.
- Vazio: edição precisa do cheio, exec-204feb43-064c-46c6-8b0a-07cbd4dda49f, SHA256 9FE8631FF9AAF0F2D79573D2980FAD7E4D146CCBDF6458FA477A00B623A5691F. Prompt: alterar só água para fundo de barro rachado e sangradouro seco, conservar barragem, silhueta, luz e registro. Aberta. Próximo: níveis baixo/medio e obra, derivação registrada, medição e prova em jogo.
- Arquivos preservados externamente em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/reservoir/{cheio,vazio}-original.png. Arte ainda não aplicada; nenhuma aprovação do operador presumida.

## 2026-10-10 — I-ARTE-ACUDE: níveis e obra derivados
- Baixo: exec-904f46d2-1fe6-4cea-8f48-ec57962a0086; edição do vazio, poça de água no fundo sem sangria, geometria externa preservada.
- Médio: exec-7dc03768-bf2b-4038-88aa-2b7eec28bba9; edição do vazio, espelho intermediário com margens secas e sangradouro seco.
- Madeira: exec-1a937f0a-c6a3-4dcf-99f8-807376feb934; edição do cheio, bacia sem água, contenções de madeira e barragem parcialmente montada, mesmo contorno e pés.
- Cinco originais preservados; hashes e arquivos em assets/base/reservoir/geracao.json. Derivação exclusivamente por recorte, registro de bbox quando a ferramenta varia canvas, composição de RGB nativo, alfa canônico, resize Lanczos e bleed RGB sem mudar alfa. Números em data/acude-arte.json. Máscara inclui o sangradouro para não deixar água no vazio.
- Validador artístico original: zero erros após corrigir bleed; nenhuma regra alterada. Pranchas normal/RGBx0,8 nos três terrenos e zooms 0,5/1/2 abertas. Revisão independente aprovou os cinco estados como candidatas. Integração passa no validate:data (35 arquivos/zero erros), e nos 31 testes dirigidos com saída 0. Homologação continua do operador.

## 2026-10-10 — I-ARTE-FAZENDA-EM-OBRA, tentativa1
- Aceite anterior à geração: 8db6e763. Categoria prédio, farm4x3, estado madeira, câmera front top-down3/4, canvas final269x200/anchor[0.5,1]. Sem trabalhador, fumaça ou estoque permanente; plataforma de saída do milho vazia, mastro dinâmico preservado no manifesto.
- Referência única: assets/base/farm/farm-D-yellow-tall-master-2x.png, prédio atual aprovado; não usar referências _estilo apagadas. Prompt: editar somente a Fazenda para fase de madeira, mesmas duas águas do telhado/porta/postes/plataforma/escada/fundação; caibros expostos, trechos de palha e painéis ocre incompletos. Transparência nos vãos, luz superior ligeiramente sul sem eixo lateral; sem pessoas, bens, bandeira ou texto.
- Geração nativa exec-99a375aa-385c-47fc-9dee-f9f3cb9a1a7e. Original preservado em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/farm-madeira/madeira-original.png. SHA256 9E983A15F735DBB834B16015D2E54798D3ADBAB8F1C51A04A8EBC3AC7DB8852A. Original aberto; próximo: registro geométrico, validação artística, revisão independente, testes e prova em jogo. Não instalado como entrega.

I-ARTE-FAZENDA-EM-OBRA tentativa1 aprovada tecnicamente: registro por alfa128 sem pixels residuais, bbox4,28..266,197;269x200/pé197. Validador zero erros e revisão independente aprovou arquitetura. Prompt integral em assets/base/farm/prompt-madeira-20261010.txt; hashes e original em geracao-madeira-20261010.json. Seis capturas em jogo e três pranchas abertas, roteiro0; verify:rapido0 (50 arquivos/400 testes). Homologação do operador pendente; não gerar tentativa2 sem reprovação.

## 2026-10-10 — I-ARTE-CANAVIAL-EM-OBRA, tentativa1
Aceite6d7b13fa antes da geração. wineyard3x2, canvas250x180/anchor[0.5,1], madeira derivada da casa verde atual. Referência única assets/base/wineyard/wineyard-D-green-cane-tall10-master-2x.png. Prompt: mesma casa/porta/plataforma/escada/prensa de cana, caibros expostos/cobertura parcial/parede verde incompleta, luz superior sul sem lateral, transparência nos vãos; sem uva/videira/pessoas/barril/texto. exec-8915c854-7ed4-458f-97eb-333a48422db7, original preservado em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/wineyard-madeira/madeira-original.png. Próximo: registro/validação/revisão, ainda não é entrega.

I-ARTE-CANAVIAL-EM-OBRA tentativa1: SHA256 original4F2DE844DEABD70654863813C7CD7A0AC9C7B601CCBF35B04FC442C6B8F0204B. Validador técnico zero erros e revisão independente aprovou arquitetura/porta/prensa/plataforma, luz superior/sul provável. Derivado250x180/pé177, master500x360/pé355. Todas as seis capturas e três pranchas abertas; teste2/2 e roteiro0, verify:rapido0 (51 arquivos/402 testes). Prompt integral e hashes versionados em assets/base/wineyard/. Operador ainda homologa.

## 2026-10-10 — I-ARTE-PESCADOR-EM-OBRA, tentativa1
Aceite6cd2f623 antes da geração. Referência única master azul atual fishermans; mesma porta/plataforma/anexo de varanda/caibros e volume do telhado, paredes azuis incompletas, estoque vazio, luz superior sul sem lateral, transparência; sem trabalhador/peixe/texto/água/terreno. exec-de8fa9cb-65e5-4765-a5d5-041070829e34, original externo em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/fishermans-madeira/madeira-original.png. Derivado registrado no envelope atual; ainda candidato não homologado. Próximo: validador/revisão e prova em jogo.

Pescador tentativa1: original SHA25633C174BE31CA8147145DDA95FBA4514BF2E058BCC3AFF7B041E3BCF72921A831, validador acusou luz sul invertida Δ-5,2; revisão visual não substitui essa guarda. Segunda geração exec-f2150259-a88e-4373-ac7a-e6c2fef0460f só corrige luz, SHA25694A03901950B4B0F6FFF7F846FCA1216057B5C3988CF014ECD1D2F6853064BC3, preservada externamente em madeira-original-2.png. Validador original zero erros, revisão independente aprovada. Registros em assets/base/fishermans/,192x176/pé175 e384x352/pé351. Prompts integrais preservados. Não fazer terceira geração.

## 2026-10-12 — I-ARTE-MOINHO-EM-OBRA/A05, tentativa1
Aceite7718a3fe antes da geração. Ficha: mill3x3, canvas221x276, anchor[0.5,1], madeira derivada do master atual mill-D-plus15. Atividade da casa na área[0.39,0.6,0.6,0.87], milho em[0.12,0.78], fubá em[0.75,0.78], plataformas vazias; ocupante dentro oculto, sem trabalhador pintado, fumaça/animais não acrescentados. Bandeira dinâmica no ponto existente. Obra não anima produção. Referência KaM somente linha Mill (W2/mastro de pás) não governa a geometria: Piancó preserva sua roda lateral atual. Prompt: mesma torre/telhados/roda/porta/plataformas/pés; caibros, alvenaria e roda incompletos; luz superior sul sem eixo lateral, transparência, sem pessoas/estoque/texto. exec-a328bfba-ac94-43e6-ad22-507c79f70fd0. Original externo D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/mill-madeira/madeira-original.png; registro em derivados/derivacao.json. Próximo: validar/revisar/capturar. Não é entrega homologada.

A05 tentativa1 aprovada tecnicamente: SHA256original E4D6535D723BFC70AE82BF87AF763949290E38A9F5AF68AEE99D4E6CE2FD9EE6;221x276/pé273/master442x552/pé547. Validador original zero erros, revisão independente aprovada; teste2/2 e roteiro0, nove evidências abertas, verify:rapido0 (53 arquivos/406 testes,65s). Prompts/hashes/base em assets/base/mill/. Homologação visual pendente.

## 2026-10-12 — I-ARTE-PADARIA-EM-OBRA/A06, tentativa1
Aceite21f65105 antes da geração. bakery3x3/canvas192x192, anchor[0.5,1]; referência exclusiva base/bakery/bakery-D-master-2x.png, mesma porta esquerda/forno/vitrine/balcão direito/chaminé/telhado. Receita farinha→pães, ocupante dentro oculto; madeira não anima nem fuma; zonas do manifesto preservadas, sem mercadoria/trabalhador pintados na obra. Prompt: caibros/cobertura/paredes/chaminé incompletos, remover pães do estado madeira, preservar registro, luz superior sul sem lateral. exec-e8eb2fde-4d80-44fd-a311-7aaa24802333. Original externo em bakery-madeira/madeira-original.png. Próximo validar/revisar; não é homologação. Divergência medida no completo atual: vitrine ainda tem pães pintados, apesar da nota dizer apagados; não alterar o completo nesta tarefa, registrar para composição/animação.

A06 tentativa1 tecnicamente aprovada: SHA256original F29797F1B46CC8B292C56EC5517B6CF6FD127659F77979CA3ECDCBB8BB26952C;192x192/pé191,master384x384/pé383. Validador original zero erros e revisão independente aprovada. Teste2/2/roteiro0, nove evidências abertas, verify:rapido0 (54 arquivos/408 testes,50s). Homologação pendente. Pães fixos do completo registrados para tarefa separada, sem alteração nesta obra.

## 2026-10-12 — I-ARTE-ARMAZEM-EM-OBRA/A07, tentativa1
Aceiteacd9c6cd antes da geração. Referência exclusiva storehouse-D-roof-straight-plus20-master-2x atual, footprint3x3/canvas230x230/anchor[0.5,1]. Sem trabalhador/atividade/produção/fumaça/animais; plataforma e entrada livres, sem estoque externo pintado, bandeira dinâmica existente. Prompt: mesma casa de dois pisos/postes/portas/janelas/sacada/telhado reto/pés; caibros e tábuas incompletos, estrutura e registro preservados, luz superior sul sem lateral, transparência. exec-3bb96a1b-3a37-469b-b342-01ce929269bb, original externo em storehouse-madeira/madeira-original.png. Próximo validar/revisar, ainda não homologado. Só estado madeira substitui arte provisória antiga; completo não muda.

A07 tentativa1 reprovada pelo validador original por luz sul invertidaΔ-3,6. SHA256original9C1309006FA194A6B444898E040E6B8CC3400099F37B5120954C1E94F9DE84BF. Candidata não instalada. Tentativa2 deve corrigir somente luz superior/sul, mantendo registro/arquitetura. Sem flexibilizar validador; limite duas tentativas.

A07 tentativa2 aprovada tecnicamente: SHA256original B65576F1AAF0193F7D4C79699A4E5F3443EB84BD8D7947BCCB3AB1297AADA541; validador original zero erros/revisão independente aprovada. Teste2/2 e roteiro0; nove evidências abertas; verify:rapido0 (55 arquivos/410 testes,47s). canvas230x230/pé226/master460x460/pé453. Nenhuma terceira geração. Homologação pendente.

## 2026-10-12 — I-ARTE-ARVORE-CRESCENDO / A08
Aceite 5a1b8bb0 antes da arte. Referência única: juazeiro-D-double-master-2x, transparência normalizada fora do repo (RGB invisível zerado, sem mudança visual). Primeiro estado muda: exec-750f8084-d5f4-4e29-ac10-d14a71720c89. Original externo: D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/tree-crescimento/muda-original.png. Prompt: juazeiro juvenil de haste fina e 3-4 ramificações/pequenas copas, pintura e materiais da referência, luz superior sul sem eixo leste-oeste; planta isolada transparente, pés centrais, sem miniatura de copa adulta, chão, texto, objetos ou pessoas. Candidata ainda não derivada/revisada/homologada.


A08 crescendo_1: exec-0db9fde6-4e69-426b-887f-c4383b0649ed. Original externo tree-crescimento/crescendo_1-original.png. Referências: adulta limpa e muda gerada. Prompt: juazeiro adolescente de tronco ainda esbelto com bifurcação e aproximadamente cinco ramos abertos/copa juvenil mais cheia, mesmo material/paleta, luz superior sul sem lateral, pés centrais, transparência e sem chão/objetos/texto. Desenho próprio, não cópia reduzida. Candidata ainda sem homologação; próximo estado crescendo_2.


A08 crescendo_2: exec-65a64283-960e-48ed-bdf1-08f1a84efed9. Original externo tree-crescimento/crescendo_2-original.png. Referências: adulta limpa e adolescente. Prompt: juazeiro juvenil quase adulto, copa irregular aberta em guarda-chuva mais larga, tronco bifurcado menos retorcido que adulta; material/paleta coerentes, pés centrais, luz superior sul sem eixo leste-oeste, sem chão/objetos/texto. Candidata ainda sem validação/homologação. Próximo: medir alfa, derivar os três portes e abrir prancha.


A08 tentativa1 medida nos derivados: muda Δsul-norte +5,725; crescendo_1 -0,517; crescendo_2 -3,593. A guarda mantém tolerância original 0,5: os dois últimos reprovam, apesar da revisão visual independente ter passado. Originais preservados como crescendo_1-original-1.png e crescendo_2-original-1.png. Próxima tentativa só corrige iluminação superior/sul, sem alterar anatomia. Sem relaxar o validador.


A08 crescendo_1 tentativa2: exec-0441e815-4d07-48ee-879f-90691eace40e, original externo crescendo_1-original-2.png. Edição só da luz: folhagem norte mais sombreada, faces sul de tronco/galhos/raízes iluminadas em bege/ocre, sem iluminação inferior/lateral e sem mudança pedida de anatomia. Original1 preservado; medir e revisar antes de escolher.


A08 crescendo_2 tentativa2: exec-324cd3fe-69a1-4053-9315-73d4b35a86ef, original externo crescendo_2-original-2.png; somente luz superior/sul com folhas norte sombreadas e tronco/galhos/raízes sul iluminados naturalmente. Originais1 preservados. Os aliases externos de derivação agora apontam às tentativas2; não há nova geração autorizada além das duas tentativas honestas por estágio.


A09 verde tentativa1: exec-0e3ea8d5-98ad-4aca-8900-426c9ca62b47. Original externo D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-autonomo/corn-crescimento/verde-original.png. Referência limpa da padaria madeira-original-20261012 apenas para pincelada/material, conforme escolha do operador de usar prédios aprovados; milho maduro canônico contém chão e não foi enviado como referência. Prompt: cinco pés de milho verde imaturo, folhas alongadas sem espigas/tasséis, arte pintada, luz superior sul sem eixo leste-oeste, fundo transparente sem chão/texto; silhueta larga, mesma linha de raízes. Candidata ainda sem validação/revisão/homologação. Orçamento duas tentativas por estágio. Próximo: inspecionar e gerar muda/semeado com esta base limpa.

A09 muda tentativa1: exec-71dc8a0f-1456-40f2-a9cc-241df9e07610. Original externo corn-crescimento/muda-original.png. Referência: verde-original limpa desta geração. Prompt: mesmos cinco locais de semeadura e mesma câmera/paleta/pincelada, apenas duas ou três folhas curtas por planta, sem espigas/tasséis/chão, menor altura real (não encolher madura); luz superior/sul, fundo transparente. Candidata sem validação/homologação; próxima geração semeado, depois derivação e medidas.

A09 semeado tentativa1: exec-db9d7561-2462-4b18-80cc-dc0536972021. Original externo corn-crescimento/semeado-original.png. Referência muda-original limpa. Prompt: cinco marcas locais de semeadura, pequenas covas com grãos ocre e migalhas de terra, sem plantas e sem quadrado de chão; composição larga/baixa, luz superior sul, transparência entre marcas. Próximo: redução/validador/revisão, sem instalar candidata reprovada.


# Controle da arte — codex-fase2

2026-10-20: gerada uma candidata de base parada do serf em cinco vistas canonicas. Identidade do serf atual de producao; acabamento do laborer SpriteCook pintado. Uma chamada nativa image_gen, nenhum credito SpriteCook.

Pasta externa: D:/projetos-pessoal/cangaco-game-candidatos/arte/hand-painted-fase2/serf/
Leia AVALIACAO.md, prompt-v1.txt, audit-current.json e validacao-candidata-v1.json. Abra previa-serf-v1.html para comparar tamanho real.
Bruto: serf-parado-cinco-vistas-v1.png, SHA256 8c0f1fc1bc2a0772d7f5fc880c054710c0b94ca07fc7e48a6b91d5a09f45828d.
Status: candidata; nao homologada; nao integrada. Nao houve alteracao de sprites de producao ou simulacao. Nao foram geradas animacoes. Proximo passo: homologar a base e entao definir aceite para animacoes e integracao. Sem autorizacao para nova chamada nesta etapa. Nao reciclar a candidata como referencia aprovada antes do aceite do operador.
Revisao independente concluida: apta para aprovacao visual da base parada; detalhes e limites em REVISAO-INDEPENDENTE.md na pasta externa. Animacao e implantacao permanecem pendentes.

Lenhador 16 quadros — base/cinco: D:/projetos-pessoal/cangaco-game-candidatos/arte/hand-painted-fase2/woodcutter/base-cinco-v1.png SHA256 c23729b57971f9147057f4a6fecc4a24609d249c9fb89ef1718807513999b8e3; prompt D:/projetos-pessoal/cangaco-game-candidatos/arte/hand-painted-fase2/woodcutter/base-cinco-prompt.txt; chamada 1/11; candidata sem homologacao. Proximo: revisar layout e medidas antes de avancar.

Lenhador 16 quadros — andar/s: D:/projetos-pessoal/cangaco-game-candidatos/arte/hand-painted-fase2/woodcutter/andar-s-v1.png SHA256 f9e1a5122e5e87a6f01930324ec7bf5bdd66a9000ff6c4797eef2bc8ad0e82b3; prompt D:/projetos-pessoal/cangaco-game-candidatos/arte/hand-painted-fase2/woodcutter/andar-s-prompt.txt; chamada 2/11; candidata sem homologacao. Proximo: revisar layout e medidas antes de avancar.
Lenhador: piloto andar/s REPROVADO na revisao independente por fases repetidas, alternancia desordenada das pernas e tronco rigido; expansao interrompida conforme aceite. Evidencia externa REPROVACAO-PILOTO.md e andar-s-piloto.gif. 2/11 chamadas consumidas; nao houve outras vistas animadas, trabalho ou previa no jogo. Aguardar decisao do operador para retomar sem afrouxar o aceite.

Lenhador 16 quadros — trabalhar/s: D:/projetos-pessoal/cangaco-game-candidatos/arte/hand-painted-fase2/woodcutter/trabalhar-s-v1.png SHA256 74facab529e6313903e3a991031454de1866a9bfb77665347727f985c04c985e; prompt D:/projetos-pessoal/cangaco-game-candidatos/arte/hand-painted-fase2/woodcutter/trabalhar-s-prompt.txt; chamada 3/11; candidata sem homologacao. Proximo: revisar layout e medidas antes de avancar.
Retomada autorizada em2026-10-20: trabalhar/s planejado em16 fases; chamada1/2 desta retomada,3 no total da frente; cotejar PLANO-TEMPORAL-RETOMADA.md. Bruto registrado; fase anotada nao e automaticamente observada. Proximo: derivar e revisar GIF, sem implantar.
Retomada andar/s v2: bruto D:/projetos-pessoal/cangaco-game-candidatos/arte/hand-painted-fase2/woodcutter/andar-s-v2.png; fonte exec-b5dce3ec-a045-41a8-b727-947b9d916835; prompt andar-s-v2-prompt.txt e plano PLANO-TEMPORAL-RETOMADA.md. Chamada2/2 da retomada,4 no total. Fases de passagem5/13 solicitadas; ainda candidatas a conferir. Sem outras chamadas nesta etapa.
GIFs da retomada preservados em pilotos-temporais/: caminhar16/0,8s e cortar16/1,6s com ritmo por fase. Relatorio RELATORIO-GIFS.md e derivacao.json. Corte legivel mas envelope96x128 reprovado, tela96x144 so diagnostica; caminhada ainda deficiente. Nenhuma integracao.6 testes da ferramenta passaram;2/2 chamadas novas consumidas. Revisor independente nao declarou observacao de reproducao animada.
Bloqueio8: pose de passagem isolada, chamada1/3, exec-9cfc8a81-1d12-4bf9-880e-6fbfa79e0fbc; D:/projetos-pessoal/cangaco-game-candidatos/arte/hand-painted-fase2/woodcutter/bloqueio-oito/passagem-v1.png SHA256 24DAC0ECC185289DC90A29E3BE8F685B8B63B1CA5C501227C8482F7DA250D52C; prompt passagem-prompt.txt; validar se o pe movel passa sob quadril antes da folha8. Candidata, nao homologada.
Bloqueio8: folha4x2 em bloqueio-oito/bloqueio8-v1.png, exec-8c6eb4db-d408-49c6-9743-082e3b0cbd1d; prompt bloqueio8-prompt.txt; chamada2/3. Pose isolada1 teve passagem ambigua conforme revisor e foi usada so como auxiliar com correcao explicita. Nao gerar16 antes de revisar3/7 e o laco8. Arte candidata, sem implantar.
Bloqueio8 REPROVADO na revisao independente:1/5mesma perna,2/6mesmafamilia,3/7nao sao passagens opostas; nao completar16.2/3chamadas usadas; terceira condicional nao realizada. GIF limpo final-8/gifs/caminhar.gif com8quadros/0,8s validado por ffprobe e decodecompleto; RESULTADO.md descreve falhas. Corte aprovado visualmente pelo operador permanece intacto, sem integracao.

2026-10-20 Meta unidades16: Obreiro andar/S tentativa1, chamada nativa image_gen1 desta rodada, exec-0e4f2f34-3374-4e0b-957d-17880b032db8, externo unidades16-20261020/laborer/andar-s-1.png SHA256 4F2745809E8B8F7A4C60233465F25A8B131403F831BE1DC07BDC61295815671C. Ref somente walk_s.png do proprio Obreiro aprovado; prompt externo andar-s-1-prompt.txt. Sem chamada SpriteCook/credito SpriteCook novo. Revisao de16fases pendente; ainda candidata, nada integrado.
Revisao independente revisao_serf: REPROVADA1/2. Frames1-4mesma familia;4→5e7→8trocam lado sem passagem;11→12→13→14alternam abruptamente. Identidade preservada, passagem oposta ausente. Franjas coloridas dependem auditoria alfa; nao limpar por script. Proximo: segunda e ultima tentativa com fases explicitas, somente referencia propria aprovada.

2026-10-20 Obreiro andar/S tentativa2, chamada nativa2, exec-b818bde3-bea4-4530-80c5-f667310d948b; externo unidades16-20261020/laborer/andar-s-2.png SHA256 974325C4AD01B73995211F045C109F7D8A6DD1291B6D2449C29797873D5044D0. Ref propria walk_s.png; prompt externo andar-s-2-prompt.txt. Candidata a conferir; nao expandir antes do parecer.
Revisao independente candidata2: REPROVADA2/2, trocas1→2→3e passagens opostas ausentes. Auditoria alfa128:16corpos em ambas, sem componente secundario>=2, fontes intactas. Encerra Obreiro nesta rodada, preservar8quadros atuais; proximoSerf. Registro assets/base/laborer/registro.json.

2026-10-20 Carregador andar/S tentativa1, chamada nativa1desteid, exec-09a39912-f077-45d4-b7fe-f7bdeba685ef, externo unidades16-20261020/serf/andar-s-1.png SHA256 179C6B5909FC7A64FAD53B919034EC5CCDF61E53F35FB03A3D60E820F8B0CE6B. Referencia somente tira propria atualpixelartproporcoes; acabamento pintado pedido em texto. Prompt externo andar-s-1-prompt.txt. Conferir16fases;semSpriteCook/semcredito informado.
Serf candidata1 REPROVADA1/2 por revisao_serf:1-3mesmafamilia,3→4troca sem passagem,5→6→7alternamindev,7-12repetemlado,13-16sem duas passagens opostas. Auditoria alfa128:16corpos separados,folgas23/17/13px,0componentes secundarios>=2. Proximo tentativa2, layout8x2 para explicitar dois meios-ciclos; sem integrar.

2026-10-20 Carregador andar/S tentativa2, chamada nativa2desteid, exec-37ec7e40-6ba6-40ad-9efc-989a068244e3, externo unidades16-20261020/serf/andar-s-2.png SHA256 DF1B181E7B6DB0241D28710B40EF21233A8A1D42B141B004FC4B556AF4AB07FD. Layout8x2 para fasesopostas. Refsomente propria pixelart. Prompt externo andar-s-2-prompt.txt. Conferencia pendente;nenhuma integracao.
Serf candidata2 REPROVADA2/2 por revisao_serf:1-10mesmaperna,11oposta isolada,12-16retornamesmafamilia. Fontes intactas,ambas16componentes separados em alfa128. Encerra id,semacoes/vistas dependentes;legado8preservado. Proximo stonemason full-frame,nao cutout. Registro assets/base/serf/registro.json.

2026-10-20 Pedreiro full-frame16/S tentativa1, image_gen1desteid, exec-37936923-9421-463b-85a6-5f8aedd1879c. Fonte externa unidades16-20261020/stonemason/andar-s-1.png SHA256 FD88FB365297A56950C4F6EE03CF70D72BD7470A4771369FC8590A5DB8560287. Referencias somente propria base aprovada original-2e guia tecnico2Dexterno;nenhuma peca/atlas cutout. Prompt integral externo andar-s-1-prompt.txt. Candidata a revisar,sem integracao.
Pedreiro full-frame candidata1 REPROVADA1/2 por revisao_serf:2→3→4troca/reverteperna;5joelhoisolado e6-7retorno;9→10→11semprogressao;12-16naodesenvolveapoiooposto. Identidade/volumeaptos apenascomo posesestaticas. Guia nao foi obedecido;nao conta como anatomia observada. Proximo2:guia como alvo principal,pintura integral nativa,semcutout.

2026-10-20 Pedreiro full-frame16/S tentativa2, image_gen2desteid, exec-6cddd0d9-d5e0-4bb1-a10a-a03c5d1c598e; externo unidades16-20261020/stonemason/andar-s-2.png SHA256 209C7131661653CBAF357D2DB8762240A38CCB43BCCE3692EA7A76AA05E555BB. Guia tecnico como edit-target primario, identidade propria original-2secundaria. Prompt externo andar-s-2-prompt.txt. Conferir16poses,nada integrado.
Pedreiro full-frame candidata2REPROVADA2/2:SEemvezS,1-13mesmafamilia,14/16opostas isoladas;guia naoobedecido. Fontes/alfa intactos. Encerraid,semexpansao/integracao,proximoLenhador. Registro assets/base/stonemason/registro.json. Descoberta pública SpriteCookframe-engineoutput_frames16;semtool/autenticacaoexposta,nenhumacredencial/custo novo.


## 2026-10-21 — ciclos-oito: Pedreiro base primeira candidata
Aceite3a590062 antes da arte;rodada própria solicitada,nao reabreunidades16. Orçamento2por estado(basePedreiro/andarPedreiro/trabalharPedreiro/andarLenhador),total8. Primeira chamadaexec-0db66119-9c96-4da0-9416-3e46053148ea,fonte própriaoriginal-2.png;capacete branco5vistas,identidade preservada segundo revisão independente revisao_ciclos_oito. PNG/prompt/hash/auditoria externos em arte/ciclos-oito-20261021/stonemason/base-capacete-1.{png,json}. Eapta sócomoreferência;vistaNferramenta encosta na borda,pendente/nao integrar integralmente. Base1/2chamadas,total1/8;zeroSpriteCook,custo monetário não informado. Próximo corrigir margem direita ou gerar pilotoE usando figuraE íntegra;nenhuma animação nova alegada.

Revisão retificada antes de outra geração:1983x793,bboxalfa128[32,69,1964,729],colunadireita0pixels,margem19px. Revisor retirou suspeita de corteN,contorno fechado. Base5vistas apta como referência estática,sem gastarcorreção;aprovação do operador pendente. Próximo pilotoL8deandar.


### Pedreiro andarL8 — piloto1 reprovado
Exec43d941c6-3979-4f7f-b915-6b85ae5bf185,SHA3e13232eaa419e8fc119c661eb70baf115bda221dd1f7a992e0cbd2a7b537299,fontebase-capacete-1;PNG/prompt/registroexternos andar-l-piloto-1. Principal/revisorabertos:duaslinhasrepetemmesmomeiopasso,1/5mesmapernadominante,3/7chutessem passagem;vistaSEemvezL. Reprovado,nenhuma integração. AndarPedreiro1/2,total2/8. ÚnicachamadarestanteserácorreçãopilotoL8comrecorterígidoE,semexpansãosepilotonãopassar. Base5aptaestática;work/Lenhadoraindazero.


### Pedreiro andarL8 — encerrado2/2 sem integração
Únicacorreçãoexec-034f54d7-ff22-4d58-b2d7-172ae88183a2,SHAe383e874b47829129364c0d1f0fbf5a5aadb5aa7786647d844afbf6c794cc639,prompt/fonte/PNGexternos andar-l-piloto-2. Principal/revisorabertos:perfilE melhorou,masF1/F5mesmapernaàfrente,F3/F7sem passagem,F4/F8semcontatooposto. Segunda reprovação;orçamento andarPedreiro2/2esgotado,semterceira/expansão/integração. Caminhadaatualficaemfallback.Novofício/basePedreiroeandarLenhadorcontinuamindependentes.Total3/8chamadas,zeroSpriteCook,custo não informado. Roteiroda página corrigida saiu0/8capturas,comSerfatual4quadros64x96 confirmado. Próximo gerar ofícioE6,antesdeexpandir.


### Pedreiro ofícioL6 — piloto apto para expansão
Exec1ef64e76-414b-4161-9bfb-4e864115d7d4,SHA986d229c9e1d1a776bf76b87272077132aec12d5544fba93f4428cbd55e6f43d,fonteperfilcapacete. PNG/prompt externos trabalhar-l-piloto-1. Principalerevisorabriram fonte/atlasfinal:6posesclaras,cinzelfixoapósregistrorígido,pé/ferramentaíntegros. Derivação192x320/display0.5,escalaúnica0.3498098859,6hashesdistintos,239558bytes. Semupscale/cortedealfa128/warp;scripttools/derivar-ciclos-oito.py. GIF0.6s/10fps e relatório geradossobtrava saída0;approvedfalsecomoexigidopararevisãohumana,não medecontatomaterialsem marcos. Riscos:contato5parcialmenteoculto,3→4rápido;revisar nojogo. RevisorpermiteexpansãoS/SE/NE/N6cada preservandoE.Ofício1/2,total4/8. Lenhadorplanejado comguia técnico depernaslaranja/próxima eazul/distante,sem pixelsdoguianojogo;únicareferênciaartística baseSEverdeprópria. Próximo expandirofício,semreabrirandarPedreiro.


### Pedreiro ofício — expansão reprovada, somenteL6 apto àprévia
Exec6a42e3b1-fc80-48d6-9fa9-471420c7ab19,SHAd8da01fda80b1c7f323ac7dc5ddbb433c6c4f409ca9de9dd55c52491dfad46a8,fontebasecapacete+pilotoL6,prompt/PNG externos trabalhar-outros-rumos-2. Principalerevisorabriram24poses:S4viraSEecinzelmudaalvo;SE4/5viramE;NE/N4/5tambémmudamorientaçãoeferramentareapareceemoutroalvo. Ocultaçãonãoprovaestabilidade.Nãoderivar/integrar4linhas. Ofício2/2chamadas(total5/8);semterceira/correçãodessaexpansão. PreservarL6apto e fallbackoutrasvistas;baserepouso5vistasapta,nãociclo5vistas. PróximoLenhadorandar8comguia técnico própriodepernas e identidadeverdeS/SE.Osguiasforamrevisadossócomoinstrução,nãoprovaanatomia/nãopixelsfinais.


## 2026-10-21 — Lenhador caminhada8 tentativa1/2 reprovada
Fonte externa ciclos-oito-20261021/woodcutter/andar-l-piloto-1.png; prompt/hash/revisão no JSON ao lado. Ferramenta nativa exec-b8560baa-eabe-46af-bdb3-9f89c6ed8e00. Revisão independente /root/revisao_ciclos_oito: fundo pintado com vinheta, câmera SE em vez de L, F1/F5 mesma perna dominante e F3/F7 sem passagem. Não integrar. Total6 chamadas; Lenhador andar1/2, correção única restante. Próximo: corrigir transparência/câmera/alternância com guia; nenhuma expansão se falhar.


## 2026-10-21 — Lenhador caminhada8 encerrada2/2; integração parcial
Correção nativa exec-10a4fbea-19d9-404b-8db2-f43e0c904299 preservada em ciclos-oito-20261021/woodcutter/andar-l-piloto-2.png, prompt/hash/revisão no JSON ao lado. Revisão independente /root/revisao_ciclos_oito reprovou fundo/vinheta, F2/F6 e F3/F7 repetem mesmo meio-passo, F4/F8 chutam àfrente; perfil melhor não resolveu ciclo. Nenhuma terceira chamada nem remoção de fundo para fingir aptidão. Total7chamadas: basePedreiro1,andarPedreiro2,ofícioPedreiro2,andarLenhador2. Caminhadas novas bloqueadas nasduasunidades. PréviaDEV aplica apenas basePedreiro5vistas/ofícioL6(oesteespelhado) e repousoLenhadorS/SE/corteS16preservados;demaisações/direções legadas explicitadas. Nenhuma homologação visual presumida.

## 2026-10-21 — I-ARTE-PEDREIRO-GUIA-POSES (chamada1/2, candidata reprovada tecnicamente)
Autorização humana “Autorizado” para piloto separado e exceção pontual de referência própria; aceite a8599e54 antes da extração/geração. Guia rígido externo8poses do atlas próprio,64x96 nativos/célula128x96,semupscale/anatomia nova. Revisão independente prévia revisao_ciclos_oito: posições/balanço de braços observáveis,apoio anatômico desconhecido emtodos; não chamarF3/F7passagens pois são posesabertas. Identidade somente referencia-l.png da basecapacetebranco homologada.
Chamada1exec-97503cf9-0917-4725-aa9d-422ad1277c74,PNG1448x1086 preservado externo pedreiro-guia-poses-20261021/stonemason/andar-l-1.png,SHA3abe9ea4bc3f47422e85942e34b92c9f16d485abd9b1afcbf880f4b5e2f73393. Prompt/fonte/planejamento/auditoria externos. Principal abriu: identidade mantida,aparente repetição da perna próxima avançadaF3/F7 e passagemF1/F5. Auditoria sobtrava confirmou alfa0..255 e invasão de célulasF3/F7direita,F4/F8esquerda,margem0: reprovada tecnicamente,sem derivar/aplicar. Revisão visual independente da saída solicitada,pendente de parecer; nenhuma segunda chamada antes dela e do commit destecontrole. Uma chamada nativa/uma reprovação técnica/únicacorreção restante;zeroSpriteCook,custo monetário não informado. Corrigir margens/alternância sem cortar pixels,warp ou afrouxamento. Rodadas históricas intactas;sem runtime novo/merge/push.
Revisão independente da saída1 recebida antes da correção: reprovada1/2;F1/F5mesma bota próxima sobcorpo,F2/F6eF3/F7mesmo arranjo, F4/F8mesmo pé distante recuado;braço muda sóemF6,não prova inversão. Cinzel parece cilindro rombudo em2/3/5/7. Correção orientada: F3próximaàfrente/F7distanteàfrente e próximaatrás,F1passagemdistante/F5passagempróxima;margem10%/largurafigura~65%. Parecer revisao_ciclos_oito,sem integração.

### I-ARTE-PEDREIRO-GUIA-POSES — correção2/2 exportada; movimento não verificado
Exec2bf98599-e6cd-4ff1-a18a-43aba50da30f,SHA8baa0a3ba1378e3693982917a87589e1293553ecc0ca7ba21c1aca83ebf84fa8,2048x768,externo pedreiro-guia-poses-20261021/stonemason/andar-l-2.png. Prompt/referências originais/PNG/auditoria preservados; nenhuma candidata rejeitada usada como referência. Principal/revisor inicialmente reprovaram por suposto fundo/vinheta, mas retiraram integralmente esse motivo: view_image mostrou RGB oculto em pixelsalfa0. AmostragemRGBA e contato-composto-2.png confirmam fundo uniforme após composição correta; nenhuma remoção ou retoque. Parecer independente final: transparência/identidade/capacete/perfil/cinzel aptos, F1/F5 diferentes (retirada leitura de simples cópia do meiopasso). Oposição anatômicaF3/F7 e fechamento continuam não confirmados; sem integração. Contagem correta:2chamadasconsumidas,1candidatareprovada e1candidata com movimento não verificado. Sem terceira chamada ou expansão.
Piloto externo derivado sobtrava de master nativo:192x320porframe,pé276,escalaúnica0.5364431486880467,8hashesRGBA distintos/320902bytes. Somente redução/registro rígido,sem anatomia sintética; oeste espelha cadaframeintegralmente mantendo ordem. GIFs externos piloto-gifs/pedreiro-l.gif e pedreiro-o.gif, versõesdiagnósticas e movimento.json approvedfalse;ffprobe0 confirma288x352/8frames/0.8s/10fps. Abertoframeoeste002composto:capacete,ferramentas,pés íntegros,semvinheta visível;imagemparada não aprova movimento. Não declararGIFcomoartefinal ou captura de jogo. Registropequeno assets/base/stonemason/guia-poses-registro.json. Atlas homologado anterior/padrão do jogo/28demaisunidades intactos. Meta29incompleta,piloto aguarda conferência,orçamento encerrado;semmerge/push.

## 2026-10-21 — I-ARTE-PEDREIRO-POSES-IDENTIFICADAS (estudo1, cinemática ainda reprovada)
Operador reprovou fluidez do piloto anterior:registro guia-poses-registro.json atualizado sem alterar chamadas históricas. Novo aceiteecf29952 antes da arte;orçamento2chamadastotais,estudo+acabamento sóseestudoapto(oucorreçãoestudo semfinal). Chamada1exec-b257fcc8-3dfb-49fd-a119-42980a57365c,SHA5f3ba2225f192db5de4a761595f4ab8b50bc8023c7a16f896ce02479c9ecc3bb,1448x1086,PNG/prompt/auditoria externos pedreiro-poses-identificadas-20261021/stonemason. Referência apenas perfilcapacetehomologado;corescianoDpróxima/laranjaEdistante temporárias no estudo nativo,nunca produção. Sem poses/anatomia criadas emscript.
Principal/revisorabriram:oposiçãoF1/F5ejoelhosflexionadosF3/F7agora rastreáveis,masF4/F8antecipam contato e repetem apoio amploF5/F1,provávelpausa;passagens3/7joelho alto parece marcha. Revisão independente não libera acabamento semcorrigir4/8:pé deapoio conserva ponta nochão/calcanharerguido,livreaindanoar;baixar arco3/7. F5atravessa divisãohorizontaluniforme,masfiguras estãoseparadas:recortesretangularesíntegros naslacunas,assertivasalfa128>=2px,nova margemtransparente512x640porcélula;sem deformar/redesenhar/cortar figura. Originalintacto;guiaenquadradoSHA7885e155642f6ea28b9cd0e09440678d5257063d010d582157d78f110ccbe661,2048x1280;registroenquadramentoexterno. Uma chamada consumida/estudoreprovado;única segunda será correção deestudo,semfinalpintado nesteorçamento sefalharopiloto. Nada integrado;controle serácommitado comgateverde antesda chamada2.

### I-ARTE-PEDREIRO-POSES-IDENTIFICADAS — estudo2 revisado; sem acabamento final
Chamada2exec-136dcf0f-1cd4-4606-9b82-f55b687671e3,SHA bc0250accb794300934feafd4a2465a09bde4a8beea46cd37d17088b3d816bcb,1586x992. Correção nativa do estudo atualenquadrado;semusar pilotoantigoreprovado. Principal/revisor abriram:coresmantêmduas pernas rastreáveis,F4corrigeparteimpulso,F3baixa arco;F8aindaparececontatoantecipado eF7maisflexionadoqueF3,fecho8→1não comprovadofluido. Parecer não libera acabamento/integração. Não alegar fundoindevido porRGBoculto. Duaschamadasconsumidas noestudo;nenhuma chamada restante nemfinalpintadonestarodada.
Recortesrectangulares íntegrosdos8corpos completos por componentesalfa128>10000pixels(separados denúmerosdeanotação),sem máscara de remoção/anatomia criada;coordenadas/hash registrados externamente. Derivação0sobtrava:8frames192x320,pé276,escalaúnica0.5054945054945055diretodo master,284552bytes. EspelhoOquadroaquadro preserva ordem. GIFsestudo-gifs/pedreiro-l.gif e pedreiro-o.gif:288x352/8frames/0.8s/10fpsffprobe0,approvedfalse. Coresciano/laranja temporárias sódiagnóstico,nãono jogo. AbertoquadroO007composto,semhalo;estático não prova fecho. Proxybordacoloridainferior:F4livre21pxacimaapoio,F8apenas5px;limita-seapixelscoloridos,excluicontornoescuro/nãomedepontomaterial/pisofísico. Estudo maisrastreável não équivalentefluido. Registropequeno poses-identificadas-registro.json;todoestudo/prompts/GIFs/medições externos. Sem novoatlasprodução/build/sim/data/.claude/test-results/merge/push;meta29incompleta.

## 2026-10-21 — I-ARTE-PEDREIRO-PINTURA-POR-QUADRO (0002primeira saída; corrigir instrução geométrica)
Aceitec448c214 antesdaextração/edição. PixelLab/SpriteCook nãoexpostos nasferramentas;nãoalegar motor novo. OitooriginaisrigidamentecopiadosRGBA64x96 semupscale,ordem/pixels preservados;rodada externa pedreiro-pintura-por-quadro-20261021/stonemason. Chamada1exec10c99902-0bee-4984-9a86-a36539f145f9,SHA40afc8d986bf379fc9319f55b99881d15908a49f1cfef4e67c7cde47e418808d,1024x1536,alfa0..254,bbox128[146,183,915,1397]. Referências sóoriginal0002e perfilhomologado;nenhuma folhaouposeinventada por código. PNG/prompt/auditoria/comparação externos;composiçãoRGBA corretaaberta.
Revisorreprovoutransferênciaporbraçosvoltaremàposebaixadaidentidade,martelojuntoàcoxa/cinzelàcinturaemvezdeantebraçosdobradosàfrentedoaltoavental. Principal identificou ERRO PRÓPRIO doprompt1: descreveu botaàfrentecomoamaisbaixa;sourceéoposto. ROIsalfa128diretas: rear[14,75,31,92]terminay91;front[38,71,56,87]terminay84,7pxacima(dentrodeH73). Nova saídaobedeceupedidoverticalerrado,nãoatribuirdefeitosomenteaogerador. Aceiteexigegeometriadosource,quecontinuavigente;corrigir instrução semalterar critério. Uma chamada/uma reprovação/até9chamadasrestantesorçamento10,incluindono máximo2correções. Próximachamadacorreção0002comsource/identidadeoriginais,semusarcandidatareprovadacomoreferência,semexpandirpar0006antesdarevisão. SemnovoGIF/atlas/jogo/merge/push.
