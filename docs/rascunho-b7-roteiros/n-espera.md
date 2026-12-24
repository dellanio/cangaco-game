- **Terceiro fechamento do B6, sobre `82dd5715`: reprovado por um roteiro (2026-12-23, 15:43).** `verify` 0 (770 s), `build:sertao` 0, `shot:todos` 1 (112 de 113 roteiros, 11.192 s), `determinismo` 0 (24 pontos iguais em quatro motores),
  `test:longo` 0 (231, nas duas corridas) e `selo:longo` 0. O reprovado foi `J-SAVE-VOLTAR-PARA-A-PARTIDA`: "o B deveria seguir andando depois do F5 (do 232 ao 282)".
- **K-ENTREGA-ESPERA-PELO-PASSO (os roteiros da sala esperam pelo passo do jogo, e não por segundos) — concluído.**
  - **Causa:** o roteiro esperava 12 s fixos e exigia mais de 60 passos nesse tempo. Sem placa de vídeo, as duas páginas 2D andam a uns 5,5 passos por segundo nesta máquina calma (71 passos em 13 s, medido depois do conserto), e o mínimo
    pedido equivalia a 5. Na corrida reprovada, das 15:13 às 15:15, a CPU estava acima de 90%. A volta à partida estava certa: o B retomou no passo 232 e seguiu andando.
  - **Conserto:** os três roteiros da sala com essa forma esperam a página chegar ao passo. O prazo de 90 s só acusa página travada, com o passo esperado e o alcançado. As exigências ficaram com os mesmos números. O que deixou de existir é
    a exigência implícita de velocidade, que o §8 do `CLAUDE.md` não aceita como asserção; o tempo de cada espera vai para a evidência.
  - **Verificado, sem tela:** `tests/K-ENTREGA-ESPERA-PELO-PASSO.test.ts` falhou antes (2 casos) e passa depois; a página parada reprova e diz onde parou.
  - **Verificado, no navegador:** os três roteiros saem 0. Depois do F5, 80 passos em comum e nenhum hash diferente; depois da pausa, as duas páginas em 105, contra 83 na pausa; nos quatro cantos, A no 216 e B no 217, 133 passos em comum.
