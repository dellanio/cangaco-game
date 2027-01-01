# RV14 · Parecer independente

RV14 reprovada. A última leitura somou 20/30 sem zero. O mínimo é 23/30. Recomendo manter em avaliação na branch e não integrar à main. A tela passou de 1,50 para 2,00/3. Leituras intermediárias de 1,90, 1,90, 2,20, 1,80, 2,20 e 1,90. 5 de 7 comparações técnicas aprovadas. Cinco técnicas sem aplicação nesta câmera.

Nenhum P0 visual observado. P1 em ordem de prioridade — dar volume às sombras sobre o chão, separar os planos da vila e rever a área útil de Boqueirão, integrar margem, milho e árvores secas. P2 — conciliar a moldura com os cantos do minimapa, aumentar o contraste do estoque e variar a infantaria. O recorte técnico da vila mantém câmera fixa para comparação. O açude continua isolado pela visibilidade da fase. A direção oblíqua das sombras da referência contraria o teste de luz atual. A nova rodada deve começar por um estudo de luz e relevo antes de substituir modelos.

A nota artística da última leitura foi 7/10. As notas são leituras independentes, sujeitas à variação entre avaliadores. Os arquivos de evidência contêm os hashes das fotos originais e dados da cena. A galeria offline transcodifica as fotos para WebP. A prova de técnicas e movimento usa PNG nativo. Os caminhos nos índices são relativos ao pacote de fotos, com fotos e antes para a base e depois para a rodada.

|Critério|Base|Primeiro passe|Segundo passe|Terceiro passe|Quarto passe|Quinto passe|Sexto passe|Última leitura|Justificativa|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
|Composição|2|2|2|2|2|3|2|2|Armazém e açude organizam a vila. A barra de recursos e a mesa cortam duas fileiras no recorte fixo.|
|Silhueta|2|2|2|2|2|2|2|2|Moinho, forno e galpão distinguíveis. As classes de infantaria se confundem à distância.|
|Materiais|1|2|2|2|2|2|2|2|Palha, telha, barro e madeira reconhecíveis. O desgaste poderia marcar melhor bases e passagens.|
|Iluminação|1|1|1|2|2|2|2|2|O contato existe sob os beirais. A sombra dos trabalhadores indica pouco a direção do sol.|
|Pessoas|1|1|2|2|2|2|2|2|Cavaleiros viram e soldados atacam em fases distintas. Corpos e chapéus da fileira se repetem.|
|Solo|2|2|2|2|1|2|2|2|Estrada, terra rachada, roça e margem legíveis. Reflexos parecem riscos soltos.|
|Profundidade|2|2|1|2|1|2|1|2|Relevo e sobreposição preservados. Os planos estão próximos em luminosidade.|
|Cor|1|3|3|3|2|3|2|2|Mantidas terracota e palha. O solo tende ao oliva e perde calor em relação à referência.|
|Movimento|2|2|2|2|2|2|2|2|Projéteis, giros, impactos e golpes independentes. A amostra não comprova fluidez nem movimento secundário convincente.|
|Legibilidade|1|2|2|3|2|2|2|2|Cor e formato da base separam os exércitos. A sobreposição na massa dificulta reconhecer a arma.|

## Técnicas de realismo

|Técnica|Resultado|Evidência|
|---|---|---|
|Ruído do solo|pass|Manchas irregulares variam o chão à direita da lavoura.|
|Normais|fail|A mudança de relevo de telhas e palha no recorte é difícil de distinguir na tela inteira.|
|Rugosidade|pass|Brilho desigual nas telhas inferiores à esquerda separa os dois planos do telhado.|
|Oclusão|pass|Escurecer o vão sob a cobertura perto do açude dá espessura à fachada.|
|Sombras|fail|Pequenas sombras em beirais e bandeiras. A contribuição adicional no chão não convence.|
|Dispersão subsuperficial|na|No tamanho de jogo não há pele translúcida em primeiro plano. A arte da capa é estática.|
|Reflexo planar|na|A câmera ortográfica alta não mostra uma imagem especular de fachadas na água agitada. Um passe espelhado duplicaria o desenho da cena e exigiria outro recorte da visibilidade.|
|Cáusticas|na|Água turva com margem rasa. Não há fundo iluminado em profundidade nem cenário submerso.|
|Fresnel na água|pass|O reflexo claro destaca a superfície da água, mas as marcas continuam duras.|
|Atmosfera volumétrica|na|A câmera aponta para o terreno, sem visão do horizonte. O escuro é sigilo da partida e luz volumétrica prejudicaria a leitura tática.|
|Bloom emissivo|na|O impacto de arma dura 80 ms e as brasas são pequenas. Espalhar brilho além do objeto prejudicaria as cores de identificação.|
|Mapeamento de tons|pass|AgX reduz o excesso de amarelo e vermelho e preserva a gradação em palha, terra e telhas.|

Build de avaliação 2f14f2ab. Verificação completa aprovada. Suíte normal com 3.653 testes aprovados e 53 ignorados. Suíte transladada com 3.649 aprovados e 61 ignorados. Inclui saves, sigilo, campanha, rede com dois clientes WebSocket em servidor local e confrontos de até mil soldados na verificação de orçamento. As oito checagens de fontes também passaram. Nas capturas do jogo, arrasto pelas quatro direções, combate de 60 contra 60 e 96 contra 96, primeira onda no passo 2800 e seca no 4200.

Nos dois perfis e resoluções, a vila manteve 15 chamadas, 21 geometrias e 18 texturas, com igual contagem de triângulos por par. A variação de heap JS entre base e revisão foi de 5,3 a 8,3 MB. Em 1920, a abertura medida foi de 9.548 para 12.902 ms. Em 1366, de 8.254 para 7.859 ms. O ciclo médio ficou menor nos quatro pares. Não há repetição suficiente para isolar o custo da aplicação da disputa por CPU. O ensaio curto em SwiftShader, com outras tarefas concorrentes, não permite concluir sobre FPS, estabilidade de longo prazo ou consumo de VRAM em GPU física. Foram testadas as dez aberturas, sem completar a campanha manualmente. Vitória e derrota foram induzidas. A rede foi testada localmente, sem partida pública entre dispositivos. A fonte remota opcional falhou no ambiente. A tipografia local e a reserva permaneceram utilizáveis.

## Comparabilidade

A câmera faz parte da alteração em RV11. A galeria permite ver a abertura atual e a foto do novo jogo com posição e zoom originais. A coluna final mostra diferenças remanescentes de metadados no controle. Um traço indica igualdade dos campos registrados. Algumas fotos iniciais usam o perfil automático e não registram o nome do perfil. Não é possível atestar a igualdade desse campo nesses casos. A verificação compara posição, zoom, perfil, semente, passo e tamanho do canvas. Quando não há mundo 3D os campos da simulação não se aplicam. Fora dos ensaios técnicos com relógio fixo, vento e transições da interface podem avançar entre fotografias. A luz e os materiais são variáveis do tratamento.

|Cena|Largura|Campos diferentes|Diferenças após fixar a câmera|
|---|---:|---|---|
|livre|1366|perfil sem registro|—|
|livre|1920|perfil sem registro|—|
|ajuda|1366|perfil sem registro|—|
|ajuda|1920|perfil sem registro|—|
|vila|1366|perfil sem registro|—|
|vila|1920|perfil sem registro|—|
|armazem|1366|perfil sem registro|—|
|quartel|1366|perfil sem registro|—|
|escola|1366|perfil sem registro|—|
|opcoes|1366|perfil sem registro|—|
|distribuicao|1366|perfil sem registro|—|
|estatisticas|1366|perfil sem registro|—|
|fala|1366|cam,perfil sem registro|perfil sem registro|
|fala|1920|cam,perfil sem registro|perfil sem registro|
|clique|1366|cam,perfil sem registro|perfil sem registro|
|clique|1920|cam,perfil sem registro|perfil sem registro|
|apos|1366|cam|—|
|apos|1920|cam|—|
|onda|1366|cam|—|
|onda|1920|cam|—|
|aviso|1366|cam|—|
|aviso|1920|cam|—|
|jornal|1366|cam|—|
|jornal|1920|cam|—|
|vitoria|1366|cam|—|
|vitoria|1920|cam|—|
|derrota|1366|cam|—|
|derrota|1920|cam|—|
|fase-01-pianco|1366|cam,perfil sem registro|perfil sem registro|
|fase-01-pianco|1920|cam,perfil sem registro|perfil sem registro|
|fase-02-patos|1366|cam|—|
|fase-02-patos|1920|cam|—|
|fase-03-soledade|1366|cam|—|
|fase-03-soledade|1920|cam|—|
|fase-04-boqueirao|1366|cam|—|
|fase-04-boqueirao|1920|cam|—|
|fase-05-campina-grande|1366|cam|—|
|fase-05-campina-grande|1920|cam|—|
|fase-06-areia|1366|cam|—|
|fase-06-areia|1920|cam|—|
|fase-07-itabaiana|1366|cam|—|
|fase-07-itabaiana|1920|cam|—|
|fase-08-santa-rita|1366|cam|—|
|fase-08-santa-rita|1920|cam|—|
|fase-09-joao-pessoa|1366|cam|—|
|fase-09-joao-pessoa|1920|cam|—|
|fase-10-cabedelo|1366|cam|—|
|fase-10-cabedelo|1920|cam|—|

## Limites da evidência

Os 352 registros de catálogo identificam os arquivos. Não equivalem a 352 aprovações de arte. As sequências usam seis amostras do passo 58 ao 68, com intervalo de dois passos entre fotos. Não representam a cadência de um monitor. O teste de apoio usa o esqueleto, não todas as interações com terreno, carga e montaria. São necessários testes humanos de leitura sob pressão, em especial em zoom distante. As fotos do comparativo e o pacote gráfico acompanham a entrega. O histórico das leituras no Git inclui os índices e os hashes, sem incorporar todos os PNG à história do repositório.

## RV19 a RV28 · Piancó

23/30, resultado PASS na rubrica visual. Arte 7,7/10. Aceite do operador em aberto. Das doze técnicas, 7 aprovadas, 0 reprovadas e 5 sem aplicação nesta câmera.

[Leitura independente](evidencias/RV27/parecer.md) · [Complemento de campanha](evidencias/RV27/campanha.md) · [Resultado reproduzível](evidencias/RV27/07-visual-gate.md)

WebGL 2 no Chromium com SwiftShader. Acesso à fonte externa indisponível no ensaio. Sem medição em GPU física ou teste humano prolongado. As estratégias percorrem a simulação e o navegador carrega os estados registrados. Os desfechos fotografados não comprovam uma partida inteira por gestos.
