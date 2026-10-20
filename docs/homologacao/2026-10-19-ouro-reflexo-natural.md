# I-TELA-OURO-REFLEXO-NATURAL — duas composições reprovadas, sem integração

Aceite f8441f9e anterior ao código. Técnica de efeito vetorial de tela,distinta das inclusões raster nativas reprovadas. Não foi gerado PNG de minério por script nem houve nova chamada de geração. O corpo central2 permaneceu idêntico e externo aos assets do jogo.

## Resultado
Primeira composição:reflexos pequenos em duas cores,3/2/1 por quantidade,sem halo. Revisão independente reprovou:ouro não identificável emareia0,5/tint0,8,quase indistinguível de zero;confusão com manchas ocres no zoom1,e identificação exige busca no zoom2.

Segunda composição:mais área visível e três tons,borda/miolo/reflexo,sem mudar centros ou polígonos das faces. Revisão independente reprovou novamente:melhora pequena,insuficiente em0,5/tint0,8;emzoom2,alguns sinais parecem losangos/contornos esverdeados desenhados sobre a pedra. Sem halo/cordão não compensa a ausência de identidade dourada. Duas reprovações encerram a técnica,sem terceira alteração de contraste/área/ROI.

Revisor revisao_apoio_geologico_serra abriu grama1,areia0,5 e rocha2 de ambas rodadas,e comparou areia0,5 da primeira na avaliação final. Principal abriu as mesmas três da primeira e areia0,5/grama1 da segunda. Não afirmar inspeção de todasas18pranchas. Nenhum parecer aprovou composição ou runtime.

## O que os testes provaram
Cinco testes novos do rascunho passaram:3/2/1/0 facetas;ausência/tipo errado;vértices nas faces;determinismo por tick;posições fixas,cache e recusa de tick/rendimento inválido. Typecheck também saiu0. Cada rodada gerou9pranchas sobtrava,saída0. Conferência de232vértices na primeira e348na segunda sobre o corpo opaco,sem ampliar ROIs. Isso prova funcionamento técnico do efeito experimental,sem aprovação visual.

Sem shot/fixture de mineração/cache de camada completa,pois a composição falhou antes da integração. Não foram copiados corpo/master/manifesto paraassets,alteradaWorldScene ou suprimido indicador anterior.

## Preservação
Diretório absoluto:
D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/ouro-reflexo-natural-20261019/

tentativa-1-reprovada/ e tentativa-2-reprovada/ guardam cada uma9PNGs,configuração,código de regra pura,script da prancha,vetores/medição e parecer. Segunda também guarda o teste e hashes dos três arquivos retirados.

Após a reprovação final,foram retirados SOMENTE os três arquivos novos e nunca commitados do experimento:data/ouro-reflexo-natural.json,src/render/ouro-reflexo-natural.ts,tests/I-TELA-OURO-REFLEXO-NATURAL.test.ts. Suas cópias integrais permanecem no arquivo acessório. Nenhum teste/código/asset existente foi revertido,excluído ou afrouxado.

## Estado
Ouro central segue incompleto. Corpo central2 continua apto isolado,sem indicador/composição aprovados. Aceite não foi enfraquecido,nem efeito declarado inclusão nativa. Pedreira mantém intacta e volume12aptos isoladamente,mas precisa de partes/junções nativas ligadas aos13tiles;nenhum recorte da intacta foi inventado para produzir faces. Serra principal/ferro central/afloramentos e conexão física do garimpo também permanecem pendentes.

Sem main/sim/GameState/manifesto normal/test-results/.claude/rebase/merge/push/completo/longo. Objetivo integral ativo,incompleto.
