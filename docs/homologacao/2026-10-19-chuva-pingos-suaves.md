# Pingos da chuva suaves — 2026-10-19

I-TELA-CHUVA-PINGOS-SUAVES (acabamento dos pingos). Aceite anterior ao código: d80dae1e.

## Entrega

Traços uniformes foram substituídos por rastros finos afilados, com transparência gradual e três camadas determinísticas de tamanho/opacidade. Parâmetros em data/clima-visual.json; validação estrita dos novos campos. Material procedural criado uma vez, sem geração externa nem PNG novo. Trajetórias, quantidade, tempo interpolado, estações e calor conservados. Compensação existente de zoom e cobertura mantida.

Medição no material real: 64×256 pixels, 232 níveis de alfa, uma textura e pool fixo de 220 imagens. Ativas conta imagens habilitadas, não garante que todas estejam dentro da vista. Zoom, pan, resize e passagem à seca conservam pool/material; seca tem zero gotas ativas.

## Verificado

- Testes dirigidos: 29 testes em quatro arquivos, saída 0 (pingos, clima visual, cobertura e F04).
- npm run verify:rapido: saída 0; 607 testes/50 arquivos, 81 segundos nesta corrida; tipos, lint e dados sem erros.
- npm run shot -- I-TELA-CHUVA-PINGOS-SUAVES: saída 0; seis capturas, 69 afirmações, zero falhas e zero erros de console.
- npm run shot -- I-TELA-CLIMA-COBERTURA-ZOOM: saída 0; 16 capturas, 122 afirmações, zero falhas e zero erros de console.
- Capturas atuais: screenshots/I-TELA-CHUVA-PINGOS-SUAVES-{1..6}-*.png. Incluem inverno nos zooms 0.5/1/2, outro instante após trecho despausado, resize e controle na seca.
- Principal abriu screenshots/I-TELA-CHUVA-PINGOS-SUAVES-2-inverno-zoom-1.png. Revisão independente revisao_chuva_suave abriu as seis: APTO para avaliação visual, sem bloqueios encontrados, sem halo/retângulo perceptível ou ampliação pelo zoom.
- Evidências: test-output/I-TELA-CHUVA-PINGOS-SUAVES-shot.json, test-output/chuva-pingos-suaves-no-jogo.json e test-output/I-TELA-CLIMA-COBERTURA-ZOOM-shot.json.

## Limites e avaliação do operador

Capturas estáticas não comprovam fluidez percebida. Movimento foi comprovado por mudança de posição no trecho despausado; backend Canvas não foi exercitado. Revisão técnica não é homologação estética do operador.

Avaliação: aprovar / reprovar: ____________________

Jogo: http://localhost:5204/?gaveta=1&arte=pintada&depuracao=serf,laborer&semNevoa&previaCorrecoes=1 (recarregar; chuva durante o inverno).

Sem mudança de sim/GameState, mapa, manifesto, PNGs, main ou test-results.json. Sem geração, merge, push, teste completo ou longo. Não foram criadas páginas temporárias de demonstração; teste e roteiro são regressões permanentes, capturas/JSON são evidência ignorada pelo Git. Dois arquivos antigos não rastreados ({const e {if(!b)throw) preservados.
