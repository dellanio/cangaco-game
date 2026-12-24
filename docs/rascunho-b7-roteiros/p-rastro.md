    - **Correção:** este registro dizia que o pano seguia o vento comum, e não seguia: a bandeira tinha onda própria. Agora ela lê a mesma rajada do capim.
      Um teste percorre todos os materiais da cena e confere o uniforme, e reprova com a onda antiga.
  - **K-TELA-LADO-LOCAL (cada um lê a própria vila), trazido do B6.** A comparação de telas do sigilo mostrou, pelo lado 1, que a caixa de alertas
    contava os prédios parados do lado 0, inclusive uma casa que ninguém viu ("Sem estrada até o armazém"). Alertas, jornal, encomenda, desfazer,
    passos guiados, aviso de ordem recusada e som passaram a usar o lado da página. As páginas antigas ganham o mesmo na partida em rede.
    - **Verificado, sem tela:** 6 testes, 5 deles vistos vermelhos antes. Um varre `src/ui/` e `src/three/sertao/` atrás do jogador 1 fixo.
  - **K-TELA-PONTE-SEM-RASTRO (trocar de partida não deixa nada para trás).**
    - **Verificado, no build com o mouse:** `tools/sertao/rastro.mjs`, código 0, 23 conferências. Depois de outra partida, de carregar, de rever a gravação e
      de trocar de lado, o resumo do que vai para a placa é igual ao de uma página recém-aberta no mesmo estado, e geometrias, texturas,
      programas e canais de som são exatamente os mesmos números (17, 16 e 15).
    - **Mudança no jogo que isso pediu:** as famílias que ainda não tinham aparecido (poeira, chuva, planta na mão) só iam para a placa na
      primeira vez. Agora o palco manda todas antes do primeiro quadro. A memória deixa de crescer no meio da partida, e a primeira poeira não
      compila programa com o jogo andando (o ganho no engasgo não foi medido).
  - **K-TELA-SIGILO-DA-PREVIA e K-TELA-ALIADO-NAO-E-ALVO, a parte do navegador.** `tools/sertao/aliados.mjs`, código 0, 50 conferências.
    - **Sigilo:** duas abas com o relógio parado no mesmo instante, uma com uma casa inimiga que o lado não vê. Seis gestos (cursor, clique,
      prévia da planta, prévia da rua, mandar marchar e um passo depois) em quatro casos: partida nova, carregada, pelo outro lado e pelo outro lado
      carregada. Placa, minimapa, cursor, aviso, destino, recibo, sons e a foto da janela inteira são iguais. O par de controle (a mesma cena
      aberta duas vezes) varia 1/255; a comparação conta a partir de 3/255. A mesma casa à vista muda placa, minimapa, prévia e recibo.
    - **Limite conhecido, da regra:** no passo seguinte à ordem, os soldados podem sair para outro lado, porque a navegação já conhece a porta
      da casa oculta. A diferença fica toda em cima da tropa (nenhum pixel fora dela). O pedido manda preservar a navegação, e ela ficou como está.
    - **Aliados:** com a vista junta, o olho do aliado mostra o inimigo; com a separada, nada de longe, e ele aparece quando a tropa chega. Clicar no
      aliado ou na casa dele marcha, clicar no inimigo ataca, e o Padre só recebe ordem de converter o inimigo. Quatro capturas abertas.
    - A cena de prova abre pelo outro bando com `?recorte&lado=1`. Só essa URL muda o lado fora de uma sala.
