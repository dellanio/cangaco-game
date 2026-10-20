# I-ARTE-SERRA-PRINCIPAL-PINTADA — serra principal: duas fontes sem encaixe

Worktree D:/projetos-pessoal/cangaco-game-codex-unidades-pintadas,branch codex-unidades-pintadas. Aceite3ec50ceb,anterior a arte. Estado: INCOMPLETO;duas fontes preservadas,nenhuma aplicada. Nao ha entrega de corpo principal ou dos dez indicadores de ferro.

## Geografia e limite
Componente real453tiles,montanha88..119/84..119,bounds32x36,dezfontesiron_ore e nenhuma gold_ore. Mapa,simulacao e recursos intocados. Destino planejado2304x2816/master4608x5632,density1,registro104/120,anchor[.5,2688/2816]. Corpo deve cobrir453centros e nao invadir centros externos no anel lateral/sul;cristas podem projetar na margem norte. Esses centros sao requisito necessario,nunca prova integral de perspectiva/cobertura. Nao substituir por corpo central/outra serra ou repetir mini-serras.

## Fontes e medicao
| Fonte | Origem | SHA256 | Tamanho nativo | Bbox alfa128 | Busca limitada | Melhor resultado |
|---|---|---|---|---|---|---|
|1|exec-d9d94625-87b7-4361-b281-7f274ce1e105|10632e80d883d82690c052855f89db5290f9881aceedd894d1347d272b24fa02|1134x1387|1120x1344,pe1370,area686717|65959registros,0validos|418/453centros;35ausentes;51externos|
|2|exec-0c3b2878-adb7-42bf-8842-a38cfb5b0f6c|8e54ebc351319fce06c0b7c52c6f2bc8621eab3be7d0c6b8588cbe160402532a|1134x1387|1122x1334,pe1364,area743069|66740registros,0validos|443/453centros;10ausentes;56externos|

As duas tem0pixels opacos nas bordas. Fonte1APTOrestritoisolado pela revisao_lajedo_atlas:corpo continuo,pincelada/luz/apoio coerentes,sem plataformas separadas. Isso nao aprova encaixe. Fonte2corrigiu nativamente a silhueta com pontos textuais do footprint,mas continuou sem solucao nesta busca. Nenhuma limpeza de alfa,mascara,deformacao ou terceira geracao. Escalas/limites e translacoes integrais em encaixe-presente-1.json e encaixe-presente-2.json. Busca discreta NAO prova impossibilidade matematica universal.

O medidor percorre o componente cardinal real a partir de88,84,confere453tiles e mede453centros+89centrosexternos. Testa escala uniforme,translacao rigida e pe2656..2688,sem alterar PNG. Intervalos e todososmissing/externos publicados nosJSONs. Nao normaliza cada eixo;nao apaga a pedra fora da pegada. Nenhum derivado de entrega/master/manifesto/runtime foi produzido como aprovado.

## Arquivo acessorio
Diretorio absoluto: D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/serra-principal-pintada-20261019/

- presente-original-{1,2}.png:fontes nativas intocadas.
- presente-prompt-{1,2}.txt e presente-geracao-{1,2}.json:prompt,referencia,id,SHA e orcamento.
- medir-encaixe.mjs e medir-encaixe-2.mjs:mesma medicao,so arquivo de entrada/saida diferente.
- encaixe-presente-{1,2}.json:resultado completo da busca limitada.
- diagnosticar-encaixe.mjs e diagnostico-fonte-{1,2}.{svg,png}:diagramas tecnicos,verde=coberto,vermelho=ausente,laranja=invasao. Nao sao arte/screenshot de jogo ou referencias permitidas de geracao.
- parecer-fonte-1.md:revisao restrita a fonte isolada;revisao de diagnosticos a registrar abaixo.

As buscas e diagramas rodaram pela trava,saida0. Saida0 significa medicao concluida;as duas candidatas REPROVAM o encaixe. Nao ha novo teste permanente de entrega nem shot de runtime,pois o portao anterior impediu integracao. Capturas de jogo antigas nao provam esta serra.

## Proximo passo e preservacao
Duasfontes2/2esgotadas. Nova fonte ou outro metodo de encaixe depende de decisao posterior;nao mudar aceite/limites apos a falha. Manter normal e entregas pintadas atuais. Ouro/ferro centrais,lajedo/pedreira,solo canavial e garimpo conectado continuam pendentes pelos respectivos registros;esta frente nao os conclui. As28unidades seguem fora da geracao por decisao do operador;Builder SpriteCook preservado. Semmain,sim,GameState,manifestonormal,test-results,completo,longo,rebase,merge oupush.

## Revisao independente dos diagnosticos e guardas
Revisao_lajedo_atlas abriu as duas imagens de diagnostico e a fonte2isolada e leu os doisrelatorios/medidores. REPROVADO para encaixe/integracao:confirmou35e10lacunas e51e56invasoes,com extremos norte/oeste/sul descobertos e anel lateral/inferior sobreposto. Corpo continuo isolado nao compensa geografia. O campo best minimiza ausentes+externos,nunca significa maximo isolado de cobertura. Amostras interpoladas>=128,453centros+89externos,61escalas/71posicoes/pe2656..2688passo2;buscas limitadas,nao impossibilidade universal. Nenhumasset modificado pelo revisor.

Guardas dirigidas nesta retomada:112testes/8arquivos,saida0,F04,F17f,F-SPR,F-T1,BuilderSpriteCook,serra oeste,apoio geologico e chao sem quadriculado. Preservacao local verificada;nao prova esta nova arte aplicada. Portao rapido final registrado no PROGRESS.
