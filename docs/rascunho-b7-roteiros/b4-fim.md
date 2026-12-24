  - **B4, provas registradas e desempenho (2026-12-23).** `ponteiro`, `rastro`, `aliados` e `alocacao` estão no placar com commit, hash e prova
    (`b4-celula-tela-celula`, `b4-ponte-sem-rastro`, `b4-sigilo-e-aliados`, `b4-sem-alocacao-por-ator`). A alocação por pessoa e por quadro deu
    −2,54 bytes no navegador (teto 16; o sinal é ruído da medida). **`b4-dez-mapas-e-salas` fica aberto** até as casas do B5 entrarem.
    - **Medido, não afirmado em teste:** duas corridas de 30 s por cena e placa, 1660 × 1080, DPR 1 (`evidencias/mundo/desempenho-b4.json`).

      | cena | placa | FPS (2 corridas) | quadro p95 (ms) | CPU p95 (ms) | chamadas | triângulos | unidades |
      |---|---|---|---|---|---|---|---|
      | vila-120 | RTX 3060 | 59,5 / 59,2 | 16,8 / 16,8 | 1,8 / 3,0 | 13 | 238.917 | 110 |
      | combate-300 | RTX 3060 | 58,5 / 59,0 | 16,7 / 16,8 | 2,0 / 1,9 | 13 | 1.043.595 | 318 |
      | combate-600 | RTX 3060 | 56,7 / 59,4 | 16,8 / 16,7 | 3,0 / 2,1 | 13 | 1.953.059 | 615 |
      | vila-120 | Radeon | 58,3 / 47,4 | 16,8 / 16,8 | 7,1 / 19,5 | 13 | 238.917 | 110 |
      | combate-300 | Radeon | 38,1 / 52,6 | 83,3 / 33,3 | 79 / 30,8 | 13 | 1.043.595 | 318 |
      | combate-600 | Radeon | 27,1 / 51,0 | 100 / 33,4 | 95,1 / 37,4 | 13 | 1.953.059 | 615 |

    - **Isto não prova combate:** nas cenas "combate" ninguém estava lutando (`lutando: 0`), porque o roteiro só manda ordem por um lado. O B8 mede
      com cenas em que os dois lados lutam.
    - **Os números da Radeon estão contaminados:** outros programas levaram a CPU a 95% a 100%, e o `cpu-guard` do operador freou processos durante
      as corridas (00:26 a 00:34). A diferença entre as duas corridas da mesma cena vem daí, por hipótese. O B8 repete.
    - **Fora do limite, para o B8:** o quadro de 600 pessoas soma 1,95 milhão de triângulos (limite 1,2 milhão), porque cada pessoa entra de
      perto na cor e na sombra. O de 300 fica dentro.
