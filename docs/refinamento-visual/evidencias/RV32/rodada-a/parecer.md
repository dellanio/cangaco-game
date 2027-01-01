# Piancó · Parecer visual independente

Equipe Piancó · Revisão por olhar32

## Três problemas prioritários

1. **P1 — Identificação individual no combate.** Em `longe-1920.png`, emblemas e chapéus se sobrepõem na primeira linha. Em `choque-1920.png`, a separação melhora. Reduzir o tamanho dos emblemas no afastamento máximo e preservar uma folga entre eles e as cabeças.
2. **P2 — Peso das sombras.** Em `detalhe-1920.png`, os apoios do cavalete à esquerda do armazém deixam manchas quase pretas no chão claro. Reduzir a densidade local da penumbra sem mudar o sol ao sul e a projeção ao norte vista na luta.
3. **P2 — Escala da vila.** Em `vila-1920.png`, as faixas abertas dos dois lados diminuem o destaque das fachadas. Aproximar um pouco a vista usual até que se leiam melhor os utensílios, mantendo as ruas fora dos painéis.

## Resultado

**Nota artística de 7,7/10**, equivalente a 23 de 30 pontos. Aprovado no limite de 2,30/3, sem zeros. Os sete pares WebGL2 passaram e as cinco exclusões seguem a direção de arte. A variação entre barro, palha e pedra e a reação das tropas aos golpes são os pontos fortes.

Na campanha, em `fases/fase-01-pianco-1366.png`, o objetivo do Cabo Branco, o progresso de 0 de 2 e os comandos cabem no pergaminho. Os cadeados distinguem as construções bloqueadas e a trilha segue visível entre as casas e a tropa. A área escura preserva o sigilo. Esta vista de 1366 × 768 é complementar. O modo livre dispensa o pergaminho. As imagens sem seleção não permitem avaliar as barras de vida.

## Alcance da análise

Comparação cega com `referencia.jpg` e `02-art-direction.md`. A descoberta fornecida e os metadados apontam Three.js 0.180.0, comando de compilação `build`, perfil leve e WebGL2 como único modo previsto e observado, em Chromium com ANGLE e SwiftShader por software. Sem troca de modo indicada. O identificador exato da compilação e a recuperação do contexto não foram demonstrados nas imagens.

Os passos 0 a 5 cobrem os ticks 57 a 62 em 1920 × 1080, numa sessão com câmera fixa. Permitem julgar poses, trajetórias e impactos. Não medem fluidez em tempo real, variações em órbita ou desempenho em placa física. O relatório `07-visual-gate.md` contém as dez notas e a evidência de cada técnica.
