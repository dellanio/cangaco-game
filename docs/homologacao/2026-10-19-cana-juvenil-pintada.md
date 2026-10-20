# I-ARTE-CANA-JUVENIL-PINTADA — três idades próprias da cana

Worktree D:/projetos-pessoal/cangaco-game-codex-unidades-pintadas. Aceite74326f91 antes de geração/código. Implementação somente no piloto arte=pintada. Manifesto normal e PNG original da cana, adulta4x e milho pintado preservados porSHA256. Nenhuma unidade nova gerada.

| Estado | Runtime | Altura alfa128 / pé | Master | Altura alfa128 / pé |
|---|---|---|---|---|
| Semeado |256x256|40 /248|512x512|80 /496|
| Muda |256x256|96 /248|512x512|192 /496|
| Verde |256x256|176 /248|512x512|352 /496|

Display64x64, densidade4, escala uniforme.25/.25, filtroLINEAR. Apoio no sul do tile e depth pelo mesmo sul; fonte própria para cada idade, sem adulta encolhida.

Fontes semeado1/2,muda2/2,verde1/2 em assets/base/resources/pintados/grapes/juvenis/ com prompts,gerações,derivador,configuração,masters e relatórios. Derivados em assets/sprites/resources/pintados/grapes/juvenis/. Metadados/hashes em data/cana-juvenil-pintada-piloto.json. Manifesto separado assets/depuracao/pintados/cana-juvenil-manifesto.json declara exatamente os3estados reais. Loader adicional específico registra3aliases somente se existirem no piloto; consumidor normal e seletor anterior permanecem intactos.

Antes:screenshots/I-ARTE-CANA-JUVENIL-PINTADA-10-controle-normal.png.
Depois:screenshots/I-ARTE-CANA-JUVENIL-PINTADA-1-cana-semeado-zoom-2.png até -9-cana-verde-zoom-0.5.png. Principais1/4/7/10 abertos; revisão independente abre10. Pranchas3solos/campoCana/adulta/unidade/zooms/tints abertas em D:/projetos-pessoal/cangaco-game-candidatos/arte/2026-10-piloto-pintado/cana-juvenil-pintada-20261019/capturas/. Fontes e tentativas anteriores preservadas nesse diretório externo.

Primeira muda rejeitada na inspeção inicial por aparente halo. Revisão posterior da segunda fonte confirmou que o wash em768,102 é RGB77,83,28 com alfa0: a cor não cobre o chão. Candidatas finais APTO visual em três zooms/tints. Não houve limpeza de alfa. O primeiro master da muda2 tinha dois pixels alfa1 na borda inferior; derivador corrigido para escolher, dentro do mesmo intervalo de escala uniforme, apenas resultados que já cumpram borda0 após registro. Runtime/hash da muda não mudou; master novo mantém altura192/pé496,largura330<=448. Versão anterior preservada em antes-da-guarda-de-borda/. Nenhuma terceira geração.

Cenário inicial cenarioDeCanavialDaVila tem apenas4partidos ao alcance, plantados em181ticks; não produz quatro idades simultâneas. O setup adiciona27campos legais com canPlowField/comOTileArado, mesmo procedimento do helper cenarioDeCanavial; todos nascem q0/sem relógio. O Step então planta e cresce normalmente. No tick1446:semeado37,35;muda42,33;verde38,33;pronto37,33. Relógios e dados do jogo não foram alterados.

Verificado:100dirigidos/12arquivos0. Shot0/10:9hashes reais porBlob correspondem aos3derivados, PNG256x256/display64x64/escala.25/LINEAR, apoio/depth corretos, adulta4x preservada, controle normal anterior e passo despausado1446→1447. Exemplo semeado:posição2400,2305.75,apoio2400,2304,depth2304. Evidência:test-output/cana-juvenil-pintada-no-jogo.json.

Prévia:http://localhost:5198/test-output/cana-juvenil-pintada-preview.html. Gaveta3 de demonstração com backup e seletor de idade; não é a partida anterior do operador. Rápido e parecer final runtime em conclusão.

Pendências separadas:terreno do canavial bloqueado2/2,pedreira/minas/serras/carvão. Produção de unidades fora da fila por decisão do operador; identidades existentes preservadas.

Avaliação visual posterior do operador: aprovar / reprovar: ____________________

Fechamento tecnico de I-ARTE-CANA-JUVENIL-PINTADA (tres idades proprias da cana): verify:rapido saiu 0, typecheck/lint sem erros, validate:data com 36 arquivos e 10 fases sem erros, 5 testes relacionados aprovados, 43 s. Revisao independente revisao_cana_juvenil_runtime abriu dez capturas e JSON e emitiu APTO restrito ao runtime/codigo, sem achado bloqueante; confirmou nove hashes Blob, escala uniforme, LINEAR, apoio, crescimento pelo Step e preservacao das culturas anteriores. Nao reexecutou testes nem substitui avaliacao visual do operador. Agente principal confirmou por git diff que src/sim/, assets/manifest.json e data/culturas-visual.json nao mudaram. Continuam somente os arquivos proprios deste lote e os dois residuos antigos nao rastreados. Unidades permanecem fora da fila; proximo trabalho: pedreira e minerais. Sem completo/longo, merge ou push.
