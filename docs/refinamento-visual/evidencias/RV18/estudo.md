# RV18 · Telhas, margens e enquadramento

Nota final de 20/30. Aprovação visual pendente. A revisão independente não encontrou P0 ou P1. Permanecem ajustes de prioridade P2. O aceite continua exigindo 23/30, sem zeros, sem P0 ou P1, sem regressões funcionais relevantes e com todas as técnicas aplicáveis aprovadas.

A comparação parte da [RV17](https://github.com/dellanio/cangaco-game/commit/bb6f168f1d7dfa8084286dae2bdfc15b2e82e4a1). A [imagem do operador](../../../../assets/base/hud-gibao/operador/partida.jpg) permanece idêntica, com SHA-256 `21c29b8e586dabba6b08d3c93eea0f823dc23c616c6466ee02930c189dd64b9d`.

| Rodada | Leitura independente | Realismo e gravidade |
|---|---|---|
| 1 | [20/30](parecer-1.md) | [Verificações](tecnicas-1.md) |
| 2 | [20/30](parecer-2.md) | [Verificações](tecnicas-2.md) |
| 3 | [20/30](07-visual-gate.md) | [Verificações](tecnicas.md) |

## Decisões e verificação

1. **Telhas.** Os cortes seguem a orientação do beiral nas coordenadas UV e coincidem com os canais do material. A primeira implementação modificava o lote na memória e falhou no teste de correspondência com os GLBs. Na entrega, a curvatura fica gravada em 16 arquivos, verificada atributo por atributo após a gravação. O gerador limita os dois primeiros níveis a 5.000 e 1.200 triângulos. O nível distante permanece original. Depois da geração dos prédios no Blender, executar `node tools/sertao/curvar-telhas.mjs`, depois `node tools/sertao/manifesto.mjs` e `node tools/sertao/manifesto.mjs --conferir`.
2. **Açude.** A primeira revisão deixou pouca água entre as casas. A segunda abriu o leito raso e melhorou o contraste à distância. Um teste detectou sete centros transitáveis sob a água. O ajuste preserva a borda irregular e mantém esses centros secos. Uma textura de dois canais registra a posição dos juncos visíveis. As ondulações deslocam o reflexo e preservam a direção da sombra. Trata-se de uma aproximação local.
3. **Câmera.** A inclinação passou de 45° na RV17 a 38° na primeira leitura, depois a 42° para separar equipamentos e telhados. A centralização programática respeita a transição lateral do mapa. O panorama de 1920 desloca o centro de 30,5 para 33 células. A aproximação manual, o combate, as partidas em rede e as missões mantêm o controle da navegação.
4. **Sombras.** O teste de luz exige um único sol de 57,5° ao sul e sombras para o norte, sem componente lateral. A diagonal da referência continua limitada. A segunda rodada revelou marcas retangulares sob estruturas abertas. Para casas inteiras, o jogo agora projeta os triângulos do modelo próximo sobre um plano local no carregamento e reúne os contornos em uma textura. A projeção é reutilizada entre partidas que compartilham o mesmo acervo. Cada mundo possui a própria textura. O desenho segue o relevo, a chuva e a visibilidade. Obras e ruínas conservam apenas o contato básico. As máscaras estáticas não acompanham a animação de cada peça móvel.

## Medições

[Dez pares de capturas](pares.json) nas duas resoluções. O enquadramento da vila é automático. A vista fixa isola as diferenças de material no zoom histórico. A fase de Boqueirão começa no passo zero. O combate usa o passo 56.

| Cena | Pixels por célula | Chamadas | Triângulos |
|---|---:|---:|---:|
| vila-1366 | 23 → 25 | 15 → 15 | 116659 → 122225 |
| vila-1920 | 37 → 39 | 15 → 15 | 181089 → 183147 |
| fixa-1366 | 44 → 44 | 15 → 15 | 140236 → 142294 |
| fixa-1920 | 44 → 44 | 15 → 15 | 180904 → 182962 |
| panorama-1366 | 30 → 30 | 15 → 15 | 149601 → 151659 |
| panorama-1920 | 30 → 30 | 15 → 15 | 174427 → 176485 |
| choque-1366 | 32 → 32 | 12 → 12 | 180460 → 180460 |
| choque-1920 | 32 → 32 | 13 → 13 | 217012 → 217550 |
| fase-04-boqueirao-1366 | 22 → 22 | 11 → 11 | 102037 → 104195 |
| fase-04-boqueirao-1920 | 34 → 34 | 11 → 11 | 104457 → 105019 |

Os números descrevem um quadro, sem estimar FPS. A execução usou Chromium 158 com WebGL 2 e SwiftShader. A fonte externa não carregou. Os [controles](controles.json) usam a mesma câmera e relógio. O teste ab8 isola os juncos na água. O controle ab6 desativa a máscara e o prolongamento, restaurando o contato básico. A [sequência](sequencia.json) percorre os passos 57–63, com 100 ms de jogo por intervalo. A [galeria](campanha.json) registra as dez aberturas da terceira rodada. Não verifica o fim das missões.

Verificação completa aprovada. No mundo original, 3668 testes passaram e 53 foram ignorados. No mundo transladado, 3664 passaram e 61 foram ignorados. O teste manual preservou o zoom de 50 pixels por célula e o ponteiro alcançou os 15 controles nas duas resoluções.

## Próxima decisão de arte

As três avaliações ficaram em 20/30. Recomendo manter o sol atual, dar perfis diferentes às oficinas e variar o desgaste por fachada antes de outra rodada. A alternativa de sombras diagonais exigiria rever a regra de iluminação com o operador.
