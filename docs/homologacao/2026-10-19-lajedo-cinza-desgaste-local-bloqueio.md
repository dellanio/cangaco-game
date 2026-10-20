# Lajedo cinza com desgaste local — bloqueio da produção modular

I-ARTE-LAJEDO-CINZA-DESGASTE-LOCAL. Aceite anterior à produção:3e72a908. Pedido: aplicar o cinza aprovado com retirada local15/12/9/6/3/0 e cascalho raso emzero.

## Estado: NÃO ENTREGUE / NÃO APLICADO

Não foi alterado o render, PNG, manifesto, mapa, simulação, GameState ou menu do jogo. O lajedo anterior continua ativo. Não confundir duas novas fontes experimentais com integração. Não houve teste/shot do novo lajedo em jogo porque não existe consumidor aprovado para esse kit.

Revisão independente preliminar confirmou que a fonte única aprovada não contém as faces ocultas nem a geometria das13áreas; recorte/escala/fade não resolve. Identificou solução técnica para alfa49: padding rígido transparente preservando todos pixels e recalculando anchor; ainda não derivado/aplicado. Não é necessário apagar pixels nem afrouxar a guarda. Isso não certifica halo, geometria ou desgaste.

## Produção efetiva e reprovações

Diretor de sprites + especialidade pianco-natural-resources, contrato e ferramentas; geração nativa image_gen, fonte limpa aprovada como referência, nenhum asset1998. Novo kit piloto de2setores. Orçamento15:2/2esgotado; demais estados não gerados sobre geometria reprovada.

1. exec-872f8056-783c-4231-8f02-87d443990bf0,1774x887,SHA3996eed648732ab6f1bd8db24b1a71fef8f7403643be7e520eab354f648549fd. Fonte piloto-15-original-1.png. Reprovada:duas formações completas com ápices e bases próprias,semjunção. Medição por célula alfa128:782x720 e785x448;220/211pixels opacos na divisão central;folga0/0. Não separar recortando sprites que se tocam.
2. exec-65489d19-d9b9-4bb3-8871-a517a900583f,1774x887,SHA7846fbf8423679c87ecbdf75aca2b185056ba9901e763e81fe2265d64d913778. Fonte piloto-15-original-2.png. Referência de material recortada rigidamente da original2 aprovada,box[460,640,500,430],sem alterar RGBA; não usa a candidata1 reprovada. Reprovada como kit:melhor cinza/fratura/apoio e semápices,porém blocos autônomos sem correspondência da borda sul/norte ou crista comum. Bboxes801x566 e791x451,pés741/748,folga interna28/42px(fontepedia48). Espaçamento não prova encaixe. Sobrepor apenas esconderia a falha até extração.

Principal abriu as duas fontes e detalhe; revisor revisao_lajedo_cinza abriu ambas independentemente e reprovou para integração. Fontes/prompt literal/meta/hash/medidas e auditoria preservados em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/lajedo-cinza-desgaste-local-20261019/. Controle externo versionado a cada geração/parecer:05c0bbb,1490869,0896a8e,31ca4e9,8de4937. Erro inicial de URL ESM do auditor corrigido e execução real registrada; não confundir o registro prematuro com a medida posterior confirmada.

## O que falta antes da próxima produção

Fixar de verdade a ficha de geometria:projeção/pivô/escala dos13donos;fronteira compartilhada;apoio ao chão;oclusão;faces expostas quando vizinho baixa/some. O erro desta abordagem foi tentar obter encaixe apenas pelo prompt antes dessa ficha estar comprovada. Duas imagens bonitas não determinam correspondência geométrica. Não repetir a mesma abordagem nem reabrir o orçamento do estado15 nesta rodada.

Depois de geometria demonstrada:volumes nativos por setor e junções,mosaicos15/9,12/6,6/3,15/0,cascalho raso,integração com quantidade real/save-load/cache/obstruções e captura em jogo. Nada disso deve ser declarado implementado por este documento. A candidata cinza original2 permanece visualmente homologada e preservada;novas fontes não a substituem.

Sem main/merge/push,teste completo/longo,test-results.json/.claude/AGENTS.md alterados. Só documentos na branch;duas fontes rejeitadas externas. Nenhuma página de demonstração temporária adicionada ao jogo.

Verificação do bloqueio/preservação:9testes dirigidos/2arquivos saída0 (candidata cinza/preview). verify:rapido saída0/69s/tipos,lint,dados0;0testes relacionados pois só documentos mudaram na branch. git diff --exit-code bc6a2180 -- src assets data saída0. Isso prova preservação do jogo, não conclusão do novo lajedo. Não há shot da integração inexistente.
