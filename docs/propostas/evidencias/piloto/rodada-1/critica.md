# Piloto do recorte · crítica da rodada 1

Cena: `sertao.html?recorte`, passo 121, build de produção na RTX 3060, 1920 × 1080. As 12 vistas e os números de cada uma estão em
`vistas.json`. A árvore tinha mudanças ainda não commitadas sobre o `12cf1d1c`.

**Comparação com a página antiga.** `/three.html` não tem o recorte: a partida dela nasce noutro lugar do mapa e com outros prédios.
O controle é esta rodada 1, a primeira versão reproduzível do recorte, com a mesma câmera, semente e passo da rodada 2.

Notas de 0 a 10. Cor e cinza da mesma vista têm a mesma nota, salvo onde a cor decide (legibilidade).

| Vista | Silhueta | Materiais | Luz | Legibilidade | Assentamento | Identidade | Vida | Pior defeito e lugar |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| seca 80 px, cor | 8 | 6 | 7 | 7 | 7 | 7 | 6 | a rua parece borracha: borda lisa, sem marca de roda (faixa inteira, y 510) |
| seca 80 px, cinza | 8 | 6 | 7 | 6 | 7 | 7 | 6 | tropa quase do mesmo cinza do chão (590–990, 740–820) |
| chuva 80 px, cor | 8 | 6 | 7 | 7 | 7 | 7 | 6 | parede do moinho laranja demais (1105, 215) |
| chuva 80 px, cinza | 8 | 6 | 7 | 6 | 7 | 7 | 6 | idem à seca |
| seca 44 px, cor | 7 | 6 | 7 | 7 | 7 | 7 | 6 | terra de um tom só, saturada |
| seca 44 px, cinza | 7 | 6 | 7 | 6 | 7 | 7 | 6 | tropa some no chão |
| chuva 44 px, cor | 7 | 4 | 6 | 7 | 7 | 7 | 6 | telhado da padaria rosado, como outro material (675, 385) |
| chuva 44 px, cinza | 7 | 5 | 6 | 6 | 7 | 7 | 6 | o mesmo telhado, claro |
| seca 22 px, cor | 6 | 5 | 6 | 6 | 6 | 7 | 5 | cavaleiro sem cor de bando: um risco preto (851, 555) |
| seca 22 px, cinza | 6 | 5 | 6 | 5 | 6 | 7 | 5 | corpo da tropa e chão no mesmo cinza |
| chuva 22 px, cor | 6 | 4 | 6 | 6 | 6 | 7 | 5 | telhado da padaria rosado (709, 450) |
| chuva 22 px, cinza | 6 | 5 | 6 | 5 | 6 | 7 | 5 | idem |

**O que a rodada manda corrigir, na ordem do estrago:** contraste da tropa de longe; cor do bando no cavaleiro; telhado que muda de
material com a distância; rua sem uso; chão de um tom só; parede do moinho.
