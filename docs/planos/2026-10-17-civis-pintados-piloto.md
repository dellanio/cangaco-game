# I-ARTE-CIVIS-PINTADOS-PILOTO — Carregador e Obreiro pintados no jogo

Pedido do operador: criar uma branch e aplicar as duas pranchas candidatas para ver como ficam no jogo. É um piloto visual, sem homologação de atlas de produção, merge ou push.

## Aceite anterior à implementação

1. Branch `codex-unidades-pintadas`, worktree irmã da main atual, dependências por junction. Nenhuma alteração em src/sim/, GameState, main, outras worktrees, AGENTS.md, .claude/ ou test-results.json.
2. Preservar os dois originais e prompts em assets/base/units/pintados-piloto/, com hashes e ids de geração. Derivar exclusivamente por recorte, redução e alinhamento; nenhuma nova geração. Preservar os atlas ativos e suas guardas.
3. Usar o caminho de depuração existente, exclusivamente no servidor de desenvolvimento, com `?depuracao=serf,laborer&arte=pintada`. Só os dois civis mudam; sem esse parâmetro a arte permanece a atual. Manifesto específico do piloto com os oito campos de cada unidade, quadros 64x96 no Carregador e 96x96 no Obreiro (canvas mais largo para a marreta, sem reduzir o personagem), anchor [0.5,1], pé na linha 90. O carregador tem altura opaca 73px; o Obreiro parado mantém 81px. As demais poses usam a mesma escala por unidade; a ferramenta não inventa quadros intermediários.
4. O piloto oferece oito rumos. Carregador: parado (1 pose), andar (1 pose), carregando (2 poses); Obreiro: parado (1 pose), andar (1 pose), martelar (2 poses). Os ofícios sem desenho próprio usam apenas as poses disponíveis, explicitamente mapeadas no dado, sem afirmar animação pronta. Morte e demais quadros ausentes ficam no atlas anterior, byte a byte; registrar a mistura visual como limitação.
5. O saco pintado é genérico e não substitui o ícone da mercadoria real que o render já sobrepõe; a representação exata de todas as cargas não pertence ao piloto. Não alterar comportamento de carga para acomodar arte.
6. Teste dedicado mede dimensões, pés, completude das oito direções, origem/hashes, preservação dos atlas normais e seleção opt-in. Não enfraquecer testes existentes.
7. Roteiro de jogo verifica as texturas efetivamente carregadas em serf/laborer, avança a partida real e captura os zooms 0,5/1/2. Abrir capturas e deixar um servidor da branch acessível para homologação. Nada de alterar o estado pela ponte do render.
8. `verify:rapido` antes dos commits; ao final `npm run verify`, com saída reportada. Revisão técnica independente do piloto, sem confundir com aprovação artística do operador.

## Limites conhecidos antes da implementação

As pranchas têm quatro linhas de oito figuras; faltam passos intermediários e morte. O andamento sem carga será uma pose que desliza. Não fabricar oito quadros repetidos e apresentá-los como animação completa. Os recortes gerados podem variar em anatomia entre rumos; a captura serve para avaliar essa limitação.
