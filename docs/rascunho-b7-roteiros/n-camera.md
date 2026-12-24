- **As duas falhas do fechamento do B6 (retomada em 2026-12-23, 11:31).** O defeito estava na câmera de dois testes, e não no jogo.
  - **Causa:** a passada do mundo deslocado leva a vila 32 células para o lado. `K-TELA-LOTE-UNICO` olhava sempre para a célula 36,5 × 36,5 e `K-TELA-SIGILO-E-ALIADOS` (o caso do mato) para 50,5 × 38,5: no mundo deslocado, isso é mato vazio. Sem casa
    na vista, 0 casas com sombra; na beira do mapa, 1 planta descoberta. Os dois testes são do B4, e a passada deslocada só roda no `verify` completo, que não rodava desde o B2. Por isso o erro esperou o fechamento.
  - **Reproduzido isolado:** os dois arquivos passam no mundo comum (31 de 31) e reprovam só esses dois casos no deslocado.
  - **Conserto:** a vista usa `naVila`, a função do recorte que acompanha a vila, como os outros testes já faziam. Nenhuma exigência mudou. As outras duas vistas de número fixo (`K-ARTE-RECORTE-SEM-TEXTO` e a conta do retalho em
    `K-TELA-LOTE-UNICO`) ficaram: a primeira só lê as placas, que não dependem da câmera, e a segunda confere a textura inteira.
  - **Para não esperar outro fechamento:** o roteiro de envio passa a rodar `tests/sertao` no mundo deslocado antes de cada push.
  - **Verificado, sem tela:** `tests/sertao` inteiro no mundo deslocado, 223 de 223, com 2 processos. Uma corrida anterior, com mais processos e a conferência de tipos ao lado, estourou o limite de 5 s em 5 casos, sem nenhuma exigência
    reprovada; nenhum limite mudou.
