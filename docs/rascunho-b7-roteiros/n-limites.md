- **Quarto fechamento do B6, sobre `067240bb`: reprovado na verificação e interrompido (2026-12-23, 16:04).** `npm run verify` saiu com código 1 em 670 s: na passada do mundo deslocado, `tests/F-CAMPO-a-razao.test.ts` levou 5,06 s para um
  limite de 5 s. A passada comum saiu toda verde (3.954). Nenhuma exigência reprovou.
  - **Correção do que está escrito acima, no segundo fechamento:** "entre os que usam o limite padrão, este era o único acima de 3 s" não bastava como levantamento. Ele deixou de fora os testes que declaram o próprio limite e a passada do
    mundo deslocado, e os 4 processos, que encurtam a suíte, deixam cada teste mais lento. **Os fechamentos voltam a usar 2 processos.**
  - **Levantamento refeito:** a duração de cada teste contra o limite que vale para ele, nas duas passadas, com 4 processos (o pior caso). Dez passavam da metade do limite, e o pior, em `LOTE3-c-pedreiro-lote`, chegava a 95%.
  - **Conserto:** sete desses dez, em cinco arquivos (`F-CAMPO-a-razao`, `LOTE3-c-pedreiro-lote`, `LOTE3-fases-canavial`, `F21-cadeia-do-ouro`, `F24a-armas`), rodavam de duas a seis partidas longas no mesmo caso ou refaziam a partida do
    caso vizinho. Agora cada partida roda uma vez, num caso dela, e os outros a leem (`tests/helpers/uma-vez.ts`). Nenhum limite e nenhuma exigência mudaram; entraram 13 casos, que conferem cada corrida.
  - **Verificado, sem tela:** as cinco evidências são iguais campo a campo antes e depois, nas duas passadas. Com 2 processos, o pior caso dos cinco arquivos caiu de 53% para 33% do limite. Os outros três ficaram como estavam:
    `SHOT-vite-orfao` (62%, espera um processo de verdade), `I-TELA-FONTES-NATURAIS-PELO-VOLUME` (58%) e `D-ARTE-DEPURACAO-LEVA-TRES` (54%), medidos com 4 processos.
- **Na fila, para depois do B8 (pedido do operador de 2026-12-23, recebido por outra sessão).** Não muda a ordem dos blocos nem o escopo da meta em curso. (1) Replanejar a HUD inteira para combinar com a temática, com o Codex da máquina
  para as imagens de referência e, se preciso, para as peças; Blender e Meshy disponíveis. (2) Refazer em 3D a imagem antiga do vale e usá-la como capa da tela inicial. **Hipótese, a confirmar com o operador:** a imagem é
  `assets/sprites/ui/menu/capa.jpg` (`3008e7e5`, 2026-10-15). Também a confirmar: em qual página a capa entra e o teto de créditos do Meshy, que o pedido não menciona.
