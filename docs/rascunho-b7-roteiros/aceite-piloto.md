
### Bloco B3 — o piloto do recorte jogável (roda logo depois de B1)

#### K-ARTE-PILOTO-RECORTE — 24 × 18 células para provar a leitura antes de fazer o catálogo
**Aceite (escrito antes do código):**
1. `sertao.html?recorte` abre uma sessão controlada com as regras e os comandos de verdade: armazém, roçado, moinho, padaria, uma
   obra, rua bifurcada, juazeiro, mandacaru, água, carregadores, duas fileiras de tropa, um cavaleiro e uma ameaça. Um teste sem
   tela confere o conteúdo, os lotes válidos e o mesmo hash para a mesma semente. Nada muda no que a campanha libera.
2. O roteiro `K-ARTE-PILOTO-PERCURSOS` joga os três percursos com mouse e teclado de verdade:
   - **obra:** prévia, custo e motivo da recusa na tela; posição recusada e cancelamento (Esc e botão direito, com e sem tropa
     escolhida) não deixam obra, cobrança nem ordem de marcha;
   - **economia:** milho → fubá → cuscuz; com o moinho pausado pelo painel, a padaria para e a placa dela diz o que falta; solto o
     moinho, a carga sai da porta dele, chega à da padaria e ela volta sozinha;
   - **tropa:** seleção por caixa, formação arrastada, mudança de ordem no caminho e luta. A frente de cada soldado na tela é a
     da regra.
3. `test-output/K-ARTE-PILOTO-PERCURSOS.json` registra, por gesto, a entrada, o primeiro quadro de resposta, o tick e os comandos
   gerados. Tempo é evidência, nunca asserção.
4. Cada rodada gera 12 vistas (80, 44 e 22 px por célula a 1080p × seca e chuva × cor e cinza) em
   `docs/propostas/evidencias/piloto/`, com nota de 0 a 10 em silhueta, materiais, luz, legibilidade, assentamento, identidade
   regional e vida, o pior defeito e a posição dele. Notas finais ≥ 8 ficam para a conclusão de B3, depois de B2.
5. O desenho não mostra unidade, prédio, sombra ou placa fora do que o lado local vê. Um teste compara dois estados iguais no que
   se conhece e diferentes no que está oculto.
6. Todo modelo respeita os triângulos do §7 do pedido por nível. O §7 não fala de lavoura nem de minério: a célula de
   lavoura (nove pés) tem teto próprio de 900/330/90 e a de minério (monte de pedras) de 560/260/60. Todo modelo está no manifesto com hash, origem e licença, e a falta de um
   arquivo aparece como erro nomeado, nunca como caixa silenciosa. Um teste confere.
