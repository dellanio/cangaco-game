- **B6, unidades e combate na tela: o que entrou.** Aceites em `BUILD_PLAN.md` (`7a7250ea` e `4776f977`), antes do código. Nenhum arquivo de `src/sim/` mudou.
  - **K-TELA-GOLPE-A-GOLPE:** `src/three/sertao/efeitos/golpes.ts` lê dois passos seguidos e devolve a lista do que aconteceu (disparo, acerto, erro, chão, casa, conversão, fogo do próprio lado). Desenho e som saem dessa lista,
    uma vez cada. `projeteis.ts` põe a flecha, a pedra e o chumbo no ar pela mesma conta da regra.
  - **K-TELA-TROPA-LEGIVEL:** alcance e arco dos atiradores (`sinais/alcance.ts`, pela própria regra), ameaça, alvo, destino e vida no anel (`sinais/luta.ts`).
  - **K-TELA-PERFIL-ALTO-E-LEVE:** "Qualidade da imagem" nas opções (automática, alta, leve), trocada sem recarregar (`nucleo/perfil.ts`).
  - **K-ARTE-VINTE-E-NOVE-UNIDADES e K-TELA-BATALHA-60X60:** os roteiros `elenco`, `movimento`, `golpes`, `batalha` e `dois-clientes`, em `tools/sertao/`.
- **B6, o movimento medido no esqueleto (K-ARTE-VINTE-E-NOVE-UNIDADES).** O teste escrito antes do código reprovou na primeira corrida, com três defeitos de verdade. Nenhum limite dele mudou.
  - **O pé afundava em vez de rolar.** O sinal da rotação do tornozelo estava trocado: no fim do apoio o calcanhar entrava no chão, e o pé só tocava 8% da volta. Agora o pé chega de
    calcanhar, assenta e sai pela ponta, com o ponto que pisa parado no chão, na gente e no cavalo. O galope também mudou: o corpo do cavalo subia quando as patas pisavam, e elas não alcançavam o chão.
  - **A arma voltava de estalo a cada golpe.** A regra bate a cada 3 passos (0,3 s) e o clipe do golpe durava 1 s: a cada batida a arma pulava 0,87 de célula. O golpe agora é de ida e volta e
    pega nas duas, e o tempo do clipe se ajusta à cadência da regra. No passo em que ela bate, a arma da malha está no golpe (afirmado no teste, em toda a batalha de 18 × 18).
  - **O braço estalava.** A mão ia em linha reta e passava rente ao ombro; agora vai em arco, e o cotovelo tem plano próprio. O gerador confere apoio e ritmo de todos os clipes e recusa o que passar.
  - **O chapéu diz quem luta.** Sete ofícios saíam sem chapéu ou de pano, o Aprendiz usava o de couro, e o Retirante e o Andarilho, que lutam, usavam o de palha. O GDD §9.5 e a decisão 2 do prompt
    pedem palha no civil e couro no militar. Um teste novo confere os 29 modelos nos três níveis. O Aprendiz leva o chapéu de couro novo nas costas; o Emboscador segue de pano e o Bruto do Mato,
    sem chapéu, porque nenhum civil anda assim.
- **B6, o que a crítica das fotos mudou (K-TELA-TROPA-LEGIVEL, K-TELA-GOLPE-A-GOLPE).** Defeitos que nenhum roteiro acusava, achados abrindo as imagens.
  - **O destino sumia.** A marca do clique durava 1,4 s, e nas fotos seguintes da marcha não havia como dizer para onde a tropa ia. Agora o lugar do líder e a seta da frente ficam no chão enquanto a ordem
    de marcha dura, só para o bando que está na mão, lidos de `grupo.lugar`, `grupo.direcao` e `grupo.ordem`. É a mesma regra que a mira do ataque já seguia.
  - **O rastro parecia facho de luz.** A fita da pelota tinha 6 px de largura e quase opacidade cheia: puxava o olho mais que quem atira. Virou um fio que some para trás.
  - **O fim da luta cortava o inimigo a 80 px.** O roteiro centrava em quem lutava; no fim, centra entre os dois homens mais próximos de cada lado.
  - **Dois roteiros paravam por erro deles, não do jogo:** `golpes.mjs` procurava o botão de imagem na ajuda (ele fica na aba Opções) e `dois-clientes.mjs` lia o fim do link da sala, que no 3D novo é a porta do servidor.
  - **O meio do minimapa era zona morta (K-TELA-MINIMAPA-SEM-ZONA-MORTA).** O carimbo "3X" e o contador "Paz: 9:59" ficam por cima dele e engoliam o clique, nas três páginas. O defeito é antigo e só
    apareceu porque o roteiro dos dois clientes centra a câmera pelo minimapa, a 3× e em paz. Teste que reprovou antes, `pointer-events: none` nas duas classes, e o roteiro refeito.
  - **A foto da luta dos dois clientes saiu com o campo vazio, e por trás dela havia uma regra sem decisão.** No roteiro, os dois bandos pararam a 6 células um do outro durante a paz. Três bodoqueiros mataram 23
    dos 27 homens do outro lado antes de a paz acabar, sem ordem de ataque nenhuma. Refeito no Node com as mesmas duas ordens de marcha (semente 900255276): 274 tiros, 256 deles em cima de alguém, e 23 mortes, tudo na paz. O roteiro
    agora para as tropas fora do alcance e só as aproxima quando a paz acaba. A regra não mudou: ver a pergunta abaixo.
- **Pergunta em aberto (para o operador): na paz, a tropa pode atirar sozinha?** Hoje a paz recusa as *ordens* de combate, e a marcha é livre por decisão de 2026-09-29. Quem está parado escolhe alvo sozinho também na
  paz: um bando de atiradores estacionado perto de uma tropa inimiga a dizima, e o corpo a corpo não acode, porque flecha de longe não puxa a tropa (K-COMBATE-SOCORRO). O texto do jogo diz "Daqui em diante o outro bando
  pode atacar", ou seja, antes não poderia. O KaM não responde: lá a tropa nem marcha na paz (`src/game/gip/KM_GameInputProcess.pas:153-155`), e os bandos nunca se encontram. **Recomendação:** ninguém escolhe alvo na paz,
  nem de perto nem de longe, e a torre também não. Fica como está até a resposta (prompt da meta, §4, item 10).
