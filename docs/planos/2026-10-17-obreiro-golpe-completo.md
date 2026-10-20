# I-ARTE-OBREIRO-GOLPE-COMPLETO — arco continuo de construcao do Builder pintado

Pedido do operador em 2026-10-17: substituir o salto entre mao alta e baixa por movimento completo no piloto pintado.

## Aceites anteriores a arte/codigo
1. Trabalhar apenas na codex-unidades-pintadas, sem main, sim/GameState, atlas normais, test-results.json ou push/merge. Nesta fase, por ordem expressa do operador, apenas verify:rapido e roteiros visuais pertinentes; nao executar verify completo nem suite longa.
2. Preservar personagem, marreta, roupa, luz unica de cima levemente do sul, perspectiva, canvas96x96 e pe90. Serf e os29produtos ficam byte a byte; descanso/caminhada/morte do Obreiro ficam pixel a pixel.
3. Conservar as poses alta/baixa anteriores e gerar quatro intermediarias reais por direcao: inicio da descida, descida proxima do impacto, inicio da recuperacao, retorno acima do ombro. Oito direcoes logicas: cinco canonicas e tres espelhadas com todas as camadas. Pelo menos6poses distintas por direcao, sem contar holds ou aliases como desenho novo. Pequena flexao do tronco acompanha a marreta; pes nao deslizam. Sem sintese de poses por codigo.
4. Um lote nativo de quatro poses novas por cinco direcoes (20desenhos), no maximo duas tentativas honestas; referencia apenas Builder isolado desta conversa. Originais/prompts/id/hash fora do repo e copia da base selecionada no piloto. Revisao independente antes de integrar.
5. Manter o ciclo de8quadros/10fps ja consumido por trabalhar, martelar, assentar e arar, substituindo os aliases por uma sequencia de seis desenhos: alto/alto/descida1/descida2/impacto/impacto/recuperacao1/recuperacao2. Esses quatro nomes ja compartilham a marreta no piloto; esta tarefa melhora o arco e nao promete ferramentas especificas para cada oficio. Nao alterar tempo de gameplay.
6. Snapshot anterior versionado e teste permanente medindo PNG/alfa/margens, seis desenhos distintos nas oito direcoes, pe90, atlas e metadados. Provar preservacao de todos os quadros fora do trabalho e do Serf/produtos/atlas normais por pixels/hashes.
7. Emenda explicita da guarda de I-ARTE-CARGAS-PINTADAS: o Obreiro preservado naquele item continua integro no snapshot anterior a esta tarefa (mesmos hashes registrados); a guarda passa tambem a comparar todos os quadros nao laborais do Obreiro atual contra aquele snapshot. Somente os quatro estados laborais citados podem mudar. Nenhum hash antigo sera sobrescrito e nenhuma verificacao dos demais arquivos sera relaxada.
8. Roteiro em partida real com obra/rua pelo input e step, amostrando sequencia de quadros; capturas nos zooms0,5/1/2 e prancha temporal das oito direcoes. Previa animada HTML local para avaliar continuidade, declarada galeria visual sem sim. Abrir evidencias, revisao independente e verify:rapido0 antes do commit de implementacao. Homologacao artistica continua do operador.

## Plano
Aceite em commit proprio; snapshot e geracao; derivacao deterministica e guardas; partida real e galeria; revisao independente; verify:rapido; PROGRESS e commit.


## Emenda do operador — 2026-10-17, apos revisao da primeira prova
O operador autorizou: "Refazer o ciclo inteiro com os pes fixos (recomendado)".
Substitui a obrigacao de preservar os extremos laborais dos itens3 e5: as seis poses completas do golpe podem ser regeneradas, incluindo alto e impacto. Todos os estados nao laborais continuam imutaveis. O ciclo continua8quadros/10fps, seis desenhos reais. Nova rodada: no maximo duas tentativas para a prancha completa de seis poses por cinco direcoes canonicas (30desenhos), com oeste/leste espelhados.
O requisito de apoio fixo sera medido antes de integrar: pe90 em todas as poses; centro de cada apoio/pe varia no maximo1px no derivado entre fases, sem alterar o limite depois da medida. Medicao por ancoras anatomicas dos contatos das duas solas declaradas no layout de derivacao e comparacao das faixas opacas dos pes; se ferramenta ocluir parte do contato, registrar e revisar visualmente, nunca inventar pixels por script. Mesma escala entre quadros e sem deformacao para corrigir a marcha. A prova anterior (quatro intermediarias com extremos antigos) fica reprovada e preservada externamente.
Somente verify:rapido e capturas visuais: nao rodar suite completa ou longa nesta fase.
