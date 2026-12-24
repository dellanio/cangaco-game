- **K-COMBATE-FASE-COM-MARCOS (a fuga, o portão e os momentos em que o roteiro fala), 2026-12-24. Só simulação e dados.** Primeira etapa do B7 na linha principal; a tela que mostra isto vem nas etapas seguintes.
  - **Marcos em dados:** cada fase declara os momentos dela (tempo, prédio ferido ou caído, leva vencida, área alcançada, fuga e portão). Cada um acontece uma vez, sai no evento `phase-milestone` e fica no estado, inclusive depois de salvar e
    carregar. A simulação não conhece o texto; o validador recusa marco que aponta o que a fase não tem.
  - **Itabaiana (7):** Vicente se assusta quando a tropa chega perto, avisa e corre pela rota do leste. Entrar com todos pela frente o deixa escapar, e escapar é derrota com motivo próprio. Um grupo no corredor antes do susto o cerca, e aí a
    captura vence. Vicente morto também é derrota.
  - **João Pessoa (9):** o portão começa trancado, avisa, abre, avisa que vai fechar e fecha, nos tempos do dado; o caminho da tropa acompanha, e ele espera o último sair de cima. **Cabedelo (10):** vencer pede o forte e o ancoradouro, com o
    aviso do embarque; o forte ganhou muralha no mapa, com duas bocas.
  - **Verificado, sem tela:** onze casos em `tests/K-COMBATE-FASE-COM-MARCOS.test.ts`. Dois nasceram de defeitos achados jogando: Santa Rita começava sem obreiro e nada saía do chão (aceite 7), e num ensaio de Patos a investida pedia mais homens
    que o teto do inimigo e nunca sairia (aceite 8).
  - **Números das fases:** o antes e o depois estão no lote de 2026-12-24 do `BALANCE_LOG.md`, com oito sorteios por caso.
  - **O portão recusou a primeira tentativa, e estava certo.** Areia e Santa Rita começavam com mais pedra e tábua do que o operador pediu (I-TERRENO-ESTOQUE-POR-DIFICULDADE), faltava uma refeição em Patos, e em Boqueirão dois cabras novos nasciam no
    alcance do bodoque da última leva, que perdia a formação. Os três eram dados do rascunho e foram corrigidos nos dados, sem tocar nesses testes. Dois testes descreviam o dado antigo e mudaram: o do reforço usa Patos, porque em Piancó o teto da sobra
    agora é zero, e ganhou um caso para essa regra; o da fase recém-criada conhece o portão trancado.
  - **Partida salva antiga de João Pessoa**, sem o portão gravado, abre e segue sem portão. É aceitável: a fase nova só começa numa partida nova.
- **K-ENTREGA-CAMPANHA-PELA-INTERFACE (campanha pela interface), fase 1, 2026-12-24: a partida que não acaba.** Piancó não tem veio de ouro. Quem perde a tropa e gasta as moedas não forma mais ninguém, e a fase só se perde quando caem o
  armazém e a escola. Como o acampamento não ataca a vila depois da terceira leva, a partida pode seguir sem vitória nem derrota. Visto na prova sem tela: 40.000 passos com 0 homens nossos e 17 deles.
  **Pergunta ao operador:** nesse caso a fase deve terminar em derrota ("sem gente e sem com que formar"), ou o acampamento deve vir até a vila? **Até a resposta:** a regra fica como está, e o jogador sai por "Desistir", nas opções.
  **Junto dela:** no passo 18.000 a tropa que ninguém alimentou morre de fome, dos dois lados, e o acampamento repõe a guarda aos poucos. Vale desde antes, e só aparece em Piancó, a única fase de ataque sem prazo. Quem monta vila vence
  antes, entre os passos 12.000 e 15.400.
