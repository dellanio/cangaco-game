- **Conclusão do B3 (o recorte jogável) — quatro itens concluídos.**
  - **K-ARTE-RECORTE-VILA-QUE-ANDA (a vila do recorte trabalha sozinha):** o recorte deixa de ser cena parada. Milho vira fubá e fubá vira cuscuz
    com a gente e as estradas da própria regra, e a obra da serraria sobe até o fim (`178d2ff9`).
  - **Simulação, em commit próprio:** `desenhoDaMarcha` passa a dizer quem fica em cada lugar da fileira (`7fa746d2`). Só leitura para a
    tela: nenhum hash de referência mudou.
  - **K-TELA-RESPOSTA-AOS-CONTROLES (o gesto responde no quadro seguinte):** arrastar o botão direito mostra a formação antes de soltar, e a ordem
    ganha recibo na hora; quem aceita ou recusa continua sendo a regra, a 10 Hz. **Verificado** em `tools/sertao/resposta.mjs`, na RTX 3060:
    26 gestos, pior caso 1 quadro, nenhuma ordem a mais. `Esc`, botão direito com e sem ferramenta, pausa e volta para a aba conferidos; na volta, no
    máximo um passo por quadro. Provas em `docs/propostas/evidencias/recorte/resposta/`.
  - **K-ARTE-RECORTE-RODADAS (três rodadas, a mesma cena, doze vistas cada):** `rodada-1` a `rodada-3`, na vila e na luta, sempre com o mesmo hash, a
    crítica de cada vista e um filme com a partida andando. A rodada 1 tinha notas de 3 a 8 e a 2 ainda reprovava por 4 e 5 em cinza. A 3 tem
    todas em 8 ou mais. **São notas minhas, não de pessoas.** Custo na RTX: 63 chamadas, até 145.665 triângulos, CPU p95 de 2 ms, 60 FPS.
    - **O lado passou a ter forma.** Cada militar à vista leva no chão uma base redonda, uma divisa em V, uma faixa dupla ou um losango. Era
      o defeito que mudava decisão: em cinza os dois bandos eram iguais. Diferença da proposta técnica: a faixa reta do primeiro bando virou base
      redonda, porque uma barra sob os pés se lia como barra de vida. No pano, a faixa reta continua.
    - **Um passo atrás e a correção:** a primeira versão da rodada 3 apagou a rua, e o ramal de uma célula sumia. A beira agora se desfaz e o leito
      não. A rodada foi capturada de novo depois disso.
    - As rodadas 1 e 2 foram fotografadas nos commits delas, guardados no `vistas.json`. A comparação é entre versões do recorte, e não com a página
      `/three.html`: ela não abre a cena do recorte. O controle é a rodada 1, como o §5 do pedido permite.
  - **K-ARTE-RECORTE-SEM-TEXTO (a cena se explica sem rótulo):** com todo texto escondido, onze capturas mostram o fubá na porta do moinho e no ombro
    do carregador, a padaria parada com o fubá riscado e a tropa em marcha e formada para o leste, com o estado lido ao lado de cada uma.
    - **Defeito achado pelo teste e corrigido:** a placa de casa parada recomeçava a contar a cada troca de motivo. Uma serraria sem gente que
      recebia o carpinteiro e ficava sem tora passava 2,5 s calada. A conta agora é desde que o ciclo parou.
    - **Outro, achado na captura:** de perfil, o cavalo ficava longe da base dele. O recuo segue o giro do corpo.
  - **Verificado, percursos:** `K-ARTE-PILOTO-PERCURSOS`, código 0, com as 11 capturas abertas. Rua com custo, recusa "Tem roça no lugar", nenhum comando ao
    cancelar, padaria parada e de volta sem comandar civil, 13 da tropa numa ordem só, 27 golpes na luta.
  - **Fica para B5 e B8:** faltam ícones de 24 prédios e o desenho das abas; a caixa de dica cobre o canto de baixo do mapa, inclusive uma luta.
