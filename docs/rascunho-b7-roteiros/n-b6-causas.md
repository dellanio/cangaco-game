- **B6, as provas registradas e o que a repetição das antigas pegou.** As seis provas do B6 entraram no placar no commit `1a6bd540`: 29 de 29 unidades e 6 dos 7 aceites, faltando só o fechamento. Repeti também as 29 provas de B0 a
  B5 que tinham vencido, porque a tela mudou depois delas: 26 passaram e 3 não. Abri a causa de cada uma antes de mexer em qualquer coisa.
  - **K-TELA-SIGILO-DA-PREVIA, item 5 (a marca denunciava a casa escondida): defeito do jogo, meu, do B6.** A marca do destino que dura a marcha lia `grupo.lugar`. A regra desvia para a porta a marcha pedida em cima de uma casa, mesmo
    quando o lado não a vê, e a marca mostrava esse desvio: clicar no escuro contava onde havia uma casa. `sinais/luta.ts` agora guarda, por homem, a diferença entre o lugar da regra e o que a mesma ordem teria no
    estado como o lado o conhece, e a marca desconta isso até a casa aparecer. A ordem enviada não mudou.
    - **Uma brecha do próprio conserto, achada na revisão:** a primeira versão esquecia a diferença no clique da ordem seguinte. Até a regra aplicar a ordem nova (um passo no jogo local, alguns em rede), a marca velha pularia para a porta.
      A memória passou a guardar também a que lugar da regra ela pertence. Tem teste próprio.
    - **Limite conhecido:** a memória é da página. Depois de carregar um save feito no meio de uma marcha dessas, a marca mostra o lugar da regra.
  - **K-ENTREGA-PROVA-SE-REPETE (três medidores que não se repetiam): defeito dos scripts, não do jogo.** `alocacao.mjs` lia como árvore suja a falta da prova que o próprio registro acabara de apagar (a medida em si estava boa, −7,67 bytes
    por ator e por quadro, com teto de 16). `K-TELA-SERTAO-PAGINA.js` contava como pedido da página nova todo arquivo com "sertao" no nome, e o relevo antigo de `/` se chama `sertao-128.relevo.json`. E `medir-tela.mjs` aceitava a
    medida na placa errada, caso do item seguinte.
  - **As medidas "da Radeon" desta rodada não valem: foram feitas na RTX.** O Windows desta máquina guarda uma preferência por programa que manda o `chrome-headless-shell` do Playwright para a placa de alto desempenho, com ou sem o nosso
    pedido. Não mexi na preferência, que é da máquina. O script usa, para a Radeon, o Chromium completo do Playwright, que não está na lista, e agora recusa a medida quando a placa lida não é a pedida.
  - **Uma frase da crítica não batia com a foto.** A crítica do choque de 60 × 60 dizia que o caído aparece no quadro. Não aparece: o que se vê é o painel com um Vaqueiro a menos. Frase corrigida e caso registrado de novo.
  - **A repetição inteira, no commit `23ab39d1`:** os 35 casos rodaram em 1 h 5 min e 34 passaram. A que falhou, `b0-mesma-partida`, tem a causa no item seguinte.
  - **K-ENTREGA-PROVA-SE-REPETE, item 4 (a medida de alocação estragava o roteiro seguinte): defeito meu, do script.** `alocacao.mjs` sobe um servidor de desenvolvimento só com a página nova e gravava em `node_modules/.vite/deps` uma lista
    com uma dependência, `three`, sob a mesma assinatura de configuração do servidor dos roteiros. O roteiro das três páginas confiava na lista, descobria o Phaser e os complementos do Three no meio da carga, e a página caía com
    "504 (Outdated Optimize Dep)". Reproduzi num clone: depois da alocação a lista tinha 1 item em vez de 10, e o roteiro estourou a espera. `tools/sertao/servidor-proprio.mjs` dá a cada medidor a pasta dele, fora do projeto.
  - **Desempenho do B6 no build, 2 corridas de 30 s por caso, 1660 × 1080 de desenho numa janela de 1920 × 1080, 1×** (pior das duas corridas; `test-output/tela-b6.json`):

    | cena | RTX 3060, perfil alto | Radeon integrada, perfil leve |
    |---|---|---|
    | vila-120 (110 unidades) | 60 FPS, CPU p95 1,2 ms, 238.869 triângulos | 78,2 FPS, quadro p95 24,3 ms, CPU p95 12,9 ms |
    | combate-300 (318 unidades) | 60 FPS, CPU p95 1,4 ms, 1.048.655 triângulos | 71,4 FPS, quadro p95 30,3 ms, CPU p95 14,5 ms |
    | combate-600 (615 unidades) | 60 FPS, CPU p95 1,4 ms, 1.958.433 triângulos | 53,1 FPS, quadro p95 36,5 ms, CPU p95 19,1 ms |

    De 11 a 14 chamadas de desenho. **O que isto não prova:** nas cenas de combate ninguém estava lutando durante a medida (`lutando 0`, a tropa em marcha), então a meta de combate do §6 fica para o B8, que segura a luta por 60 s.
    A RTX para em 60 por causa do monitor; a Radeon, no Chromium completo, não tem esse limite. A cena de 600 passa do teto de 1,2 milhão de triângulos, e é também do B8.
  - **A crítica da batalha, relida com as fotos novas abertas:** no fim os atiradores estão em três fileiras, e o texto dizia duas. Corrigido.
