# Bordas naturais do milho e do canavial — 2026-10-19

Item I-TELA-ROCADOS-CONTORNO-IRREGULAR. Aceite antes do código: 9c4893ac; complemento do milho inicial antes de implementá-lo: b70125b8.

## Mudança

A cobertura do chão pintado agora recua discretamente nas bordas externas, com ondulação determinística e uma faixa curta de transparência. Números em data/roca-bordas.json: recuo4px, amplitude3px, transição2px. Os mesmos PNGs e RGB dos sulcos foram preservados. Cana conserva o tint de terra roxa. Miolo e arestas compartilhadas ficam opacos; milho e cana vizinhos formam área contínua. Perfis concordam nas pontas dos tiles e variam entre as quatro variantes existentes, com a semente do mapa. Não se trata de ruído único para cada tile.

Atlas2D1088x612, gutters2px, índices1..8 preservados para interiores; índices adicionais para16vizinhanças. O atlas é montado uma vez na carga; tick/partida recalculam vizinhança e só alteram tiles que mudaram. Câmera/ferramenta Rua não recriam atlas nem cobertura. Somente modo pintado; modo normal mantém o atlas/índices e desenho anteriores.

O milho inicial tinha a mesma terra arada opaca na camada de terreno por baixo. Só recortar a camada superior não mudava sua borda. Um suporte de solo da própria textura de grama cobre essas posições abaixo do recorte. A camada base conserva códigos/índices; apenas seu desenho é transparente ali. As posições vêm da geografia campoArado e conservam o chão arado visual mesmo se não houver recurso associado, garantindo consistência ao carregar saves; nenhum recurso é inventado no GameState. Estado e mapa não foram alterados.

## Verificação

Guardas dirigidas:32testes/4arquivos no início;50testes/4arquivos de terreno/carregamento/sulcos/quadriculado;30testes/4arquivos após complemento;26testes/3arquivos após consistência da cobertura. Grupos se sobrepõem, não somar. Novo teste cobre16vizinhanças, centro opaco, variação do contorno>=2px, continuidade, RGB/fonte sem mutação, retângulo/L/buraco/isolado, índices/gutters e adição real de um tile pelo step/PlowField/trabalho do obreiro. Borracha atual não apaga roçado pronto; não foi criada essa mecânica para a prova.

Primeiro roteiro saiu0 mas o alvo do milho era a média de plantios dispersos e enquadrava água. Revisão independente detectou isso; prova corrigida exige grupo real perto da vila e tiles dentro da vista. A revisão revisao_bordas_rocados abriu capturas do milho/cana e antes/depois da aradura: APTO para avaliação do operador, sem bloqueio funcional identificado. Não é homologação estética pelo operador. Guardas não foram afrouxadas.

Roteiro novo corrigido:10capturas, incluindo milho/cana0.5/1/2, Rua, adição pelo step e controle normal. Roteiro existente I-TELA-CHAO-PINTADO-SEM-QUADRICULADO: saída0/11capturas após complemento do solo. Última revisão de consistência só separou geografia arada de existência do recurso; nova rodada final registrada abaixo quando concluída.

Capturas screenshots/I-TELA-ROCADOS-CONTORNO-IRREGULAR-1-milho-zoom-2.png e -4-cana-zoom-2.png; resultado test-output/I-TELA-ROCADOS-CONTORNO-IRREGULAR-shot.json. Página do jogo http://localhost:5204/?gaveta=1&arte=pintada&depuracao=serf,laborer&semNevoa&previaCorrecoes=1. Recarregar para obter a composição atual.

Nenhum PNG, simulação, GameState, dado de mapa, manifesto normal, main, test-results ou unidade alterados. Sem geração, merge, push, teste completo ou longo. Testes/roteiro adicionados são regressões permanentes; fixtures e capturas geradas ficam em diretórios de evidência ignorados, não na branch. Limpeza das demonstrações temporárias da leva continua prevista.

Rodada final apos consistencia da cobertura estatica: shot saida0/10capturas/40afirmacoes/0falhas/0console. verify:rapido0/38s/6testesrelacionados,tipos/lint/dados0. Principal abriu a captura1 atual do milhozoom2:contorno irregular e solo visivel,sem frestas internas. Sem fonte PNG alterada.

Revisao independente final do complemento geografico: APTO mantido,sem bug funcional identificado;nao cria recurso na sim e conserva identidade do terreno. Servidor5204confirmadoHTTP200.
