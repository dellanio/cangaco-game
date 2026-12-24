### Bloco B6 — as unidades e o combate na tela

**De onde vem.** `docs/propostas/prompt-goal-reconstrucao-pianco.md` §5, B6. Os modelos e os clipes das 29 unidades já existem desde o piloto; aqui eles passam
pela prancha, e a tela passa a contar a luta inteira: preparação, disparo, voo, impacto ou erro, recuperação. O desenho nunca decide dano: lê o estado e os eventos do passo.

#### K-TELA-LADO-LOCAL — cada um lê a própria vila
**Aceite (escrito antes do código):**
1. Alertas, jornal, encomenda cumprida, desfazer, passos da partida guiada e o som da tropa com fome usam o lado de quem está na página. Com o lado 1, o prédio parado, a notícia, a obra apagada, a
   encomenda e a fome contados são os do lado 1, e nenhum do lado 0. Sem dizer o lado, tudo segue como hoje.
2. O som do fim da partida é o do resultado de quem ouve.
3. Um teste varre `src/ui/` e `src/three/sertao/`: quem usa `LADO_DO_JOGADOR` só pode usá-lo como valor padrão de um parâmetro.

#### K-TELA-GOLPE-A-GOLPE — do disparo ao impacto, uma vez cada
**Aceite (escrito antes do código):**
1. **A leitura do passo é pura.** De dois estados seguidos sai a lista do que aconteceu: disparo, impacto e erro, no corpo a corpo e à distância, com quem deu, quem levou, onde, e se foi fogo do próprio lado. Cada
   evento da simulação aparece uma vez. O projétil que chega onde não há ninguém também aparece, como chão. Um teste compara a lista com os eventos de uma batalha inteira.
2. **O projétil voa.** Flecha, pedra de bodoque, chumbo e pedra da torre têm forma própria, rastro e sombra no chão. A posição sai de `voo` e `restantes`, na mesma conta de `src/render/projeteis.ts`. O projétil sai da
   mão ou do alto da torre e chega ao lugar em que a regra o faz cair, mesmo que o alvo tenha andado.
3. **O resultado se lê sem som e sem brilho.** Acerto: o corpo recua, lasca vermelha, a vida no anel diminui. Erro no corpo a corpo: o alvo desvia, faísca clara do lado, sem perda no anel. Erro à distância: a flecha fica cravada no chão, com poeira. Fogo do próprio lado:
   sinal próprio sobre quem levou, em forma e cor. Morte: o corpo cai para o lado contrário do golpe.
4. **Uma vez cada.** Os contadores do desenho (disparos, voos, acertos, erros, chão, fogo amigo, conversões) batem com os eventos da simulação no mesmo intervalo, a 1× e a 3×, com a câmera em movimento, no perfil leve e com o som mudo.
   O pedido de som por evento também é um só.
5. O que o lado local não vê não ganha efeito, projétil, sombra nem som. O teste repete a batalha com o lugar escondido e a contagem é zero.
6. Pausado, o projétil para no ar. Trocada a partida, nada voa nem fica cravado.

#### K-TELA-TROPA-LEGIVEL — alcance, ameaça, alvo e vida
**Aceite (escrito antes do código):**
1. **Alcance e arco.** Com atirador escolhido, o chão mostra as células em que algum deles acerta agora, pela própria regra (`noAlcance` e `noArco`): o teste compara célula a célula. Perto demais fica de fora. No arrasto da
   formação, a mancha é a do lugar e da frente que a tropa vai tomar.
2. **Ameaça.** Quem luta com o bando escolhido, segundo a memória do bando (`agressores`), ganha a seta vermelha no pé, só se está à vista.
3. **Alvo.** O alvo da ordem de ataque do bando escolhido fica com a mira enquanto a ordem dura. Com tropa na mão, o ponteiro sobre inimigo ou casa inimiga à vista mostra a mira antes do clique e troca o cursor; sobre aliado, não.
   A mira aparece exatamente quando o botão direito mandaria atacar ou converter.
4. **Vida.** O anel da tropa escolhida se abre conforme a vida perdida. Quem levou golpe há pouco mostra o anel dele, amigo ou inimigo à vista, por dois segundos.
5. **Conversão.** A reza mostra um anel que se fecha sobre o alvo, e a conversão, um clarão e a cor nova. **Investida:** poeira na carreira, em toda distância. **Fome:** a placa que já existe.
6. Nada disso depende só da cor: mira, seta, anel aberto, hachura e placa têm forma própria, conferida em cinza.

#### K-TELA-PERFIL-ALTO-E-LEVE — a mesma informação com menos enfeite
**Aceite (escrito antes do código):**
1. As opções têm "Qualidade da imagem": automática, alta e leve. A automática escolhe pela placa que o navegador informa, e a escolha fica guardada.
2. O perfil leve reduz primeiro pássaros e poeira de ambiente, depois densidade de capim, e por fim a sombra e a resolução interna. Unidades, cargas, ordens, perigos, projéteis e resultado do golpe são os mesmos: o teste compara o
   conjunto de sinais, corpos e projéteis dos dois perfis na mesma cena.
3. Trocar o perfil com a partida aberta não recarrega a página nem perde o jogo.

#### K-ARTE-VINTE-E-NOVE-UNIDADES — a prancha e o movimento
**Aceite (escrito antes do código):**
1. Uma prancha mostra as 29 unidades nos três zooms, de frente e de costas, com o nome fora da figura. Outra, em cinza, prova que militar e civil, a pé e montado, e as armas se distinguem sem cor. Cada unidade tem a prova dela no placar.
2. Os oito rumos de um militar a pé, de um montado e de um civil com carga aparecem numa folha só.
3. Um trecho gravado sem pausa mostra ciclo completo, virada, interrupção e troca de nível de detalhe de repouso, marcha, transporte, trabalho, ataque, disparo, reação e queda.
4. **O pé não escorrega.** Para cada andadura, um teste mede no esqueleto o quanto o pé de apoio anda no chão durante o apoio: menos de 6% de célula por apoio, a pé e no cavalo. A arma fica presa à mão, e o cavaleiro à sela, em todo quadro de todo clipe.
5. Nenhum clipe salta: a maior volta de um osso entre dois quadros vizinhos fica abaixo do limite escrito no teste, inclusive na emenda do laço e na troca de clipe.

#### K-TELA-BATALHA-60X60 — a luta grande se entende
**Aceite (escrito antes do código):**
1. Batalha de 60 × 60 na página, com as regras de verdade. Em três momentos (aproximação, choque e fim), nos três zooms, a captura deixa apontar os lados, a frente, a ameaça, o destino e o resultado do ataque. A crítica escrita
   diz onde cada um está na imagem.
2. O mesmo momento em cinza ainda separa os dois lados, pelo chapéu, pela bandeira ou pelo pano.
3. Dois clientes jogam uma sala no 3D novo: comandos dos dois lados, luta, e o mesmo hash nos mesmos passos. Cada página mostra a própria vila, os próprios avisos e o próprio fim.

