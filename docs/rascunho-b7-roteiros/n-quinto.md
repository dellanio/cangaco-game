- **Quinto fechamento do B6, sobre `ea741fb3`: reprovado na suíte longa (2026-12-23, 19:49).** Com código 0: `verify` (1.528 s), `build:sertao` (2 s), `shot:todos` (10.162 s, 113 roteiros) e `determinismo` (48 s). `test:longo` reprovou 1 de
  231 na passada comum: `F-REPL-a-toco-rebrota` levou 16,4 s para um limite de 15 s. Interrompi a corrida na segunda passada, e `selo:longo` não rodou. Nenhuma exigência reprovou.
  - **Causa:** a máquina passou a corrida com picos acima de 90% e a trava do cpu-guard ligada. Das 19h às 20h15, 20 dos 27 picos tinham à frente o Chrome do operador, aberto desde 18/12 (conferido pelo caminho do programa: não é sobra
    do Playwright). Nessas horas um teste chega a levar mais de 8 vezes o tempo que leva sozinho, e o limite do projeto é de cerca de 5 vezes.
  - **Falha minha:** o levantamento do quarto fechamento não incluiu a suíte longa.
  - **Correção de uma afirmação acima:** "as cinco evidências são iguais campo a campo antes e depois, nas duas passadas" só estava verificado na passada comum. A deslocada grava em `test-output/transladado`, e eu tinha comparado o arquivo
    da comum duas vezes. **Refeito com as versões antigas dos testes: são iguais também na deslocada.**
  - **Conserto:** a suíte longa foi medida inteira, cada teste contra o próprio limite, nas duas passadas. Seis arquivos passavam de 45% (`F-REPL-a`, `F-REPL-b`, `C-IA-03b`, `C-IA-04`, `F-VIVO-e`, `LOTE3-fases-quatro`); os outros vinte ficavam
    em 31% ou menos. Nos seis, cada partida longa agora roda uma vez, num caso dela. Cada caso separado tem limite igual ou menor que o do caso de onde saiu, e as exigências são as mesmas; entraram 26 casos.
  - **Verificado, sem tela:** as doze evidências dos onze arquivos (os cinco de antes e estes seis) são iguais campo a campo antes e depois, nas duas passadas. Depois da última separação, o pior caso de `F-REPL-b` ficou em 10% do limite, e o
    dos outros cinco em 16%. **Ressalva:** a medida de depois pegou a máquina mais calma que a de antes; a queda junta o conserto e a calma.
