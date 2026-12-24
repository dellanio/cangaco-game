- **Pausa pedida pelo operador em 2026-12-23, 10:44 (para gravar um vídeo; a meta continua depois).** O fechamento do B6 sobre `0c502865` foi interrompido por mim e já estava reprovado:
  - `npm run verify` saiu com código 1 em 1.155 s. A primeira passada teve 3.952 testes verdes; a passada com o mapa transladado teve 2 falhas em 4.041: `K-TELA-LOTE-UNICO` ("quem faz sombra a manda, e so a mercadoria no chao fica sem ela",
    `tests/sertao/K-TELA-LOTE-UNICO.test.ts:90`, esperava mais de 3 e veio 0) e `K-TELA-SIGILO-E-ALIADOS` ("o mato de onde ninguem foi nao vai para a placa", `tests/sertao/K-TELA-SIGILO-E-ALIADOS.test.ts:130`, esperava mais de 100 e veio 1).
  - `npm run build:sertao` saiu com código 0. `npm run shot:todos` foi cortado no meio, com 46 roteiros OK e nenhum reprovado até ali. Determinismo, testes longos e selo não rodaram; os logs deles em `test-output/fechamento/` são do B2.
  - **Causa das duas falhas: ainda não investigada.** Só se sabe que aparecem na passada transladada, e não na comum.
  - **Ao retomar:** achar a causa, consertar com os testes como estão, e refazer o fechamento inteiro do B6 num HEAD novo. Nada do B6 foi enviado ao GitHub.
