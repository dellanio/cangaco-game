# Execução em 3d/refinamento-visual-pianco

## RV00–03

- Base e inventário em arquitetura.md, inventario.md e auditoria-inicial.md. Critérios no plano e BUILD_PLAN.md.
- Em palco.ts o ponteiro saía do canvas ao atingir recolher-mesa. Captura na origem e cancelamento fora da área. Depois da atualização de tela, soltar no passo 4 selecionou 12 nas duas larguras, ante 0 e 12. Os quatro sentidos no passo 154 deram 13 em ambas. Estrada e obra emitiram comandos.
- Em ajuda.ts e gibao.css, a sobreposição com a mesa e a especificidade da moldura prejudicavam texto e rodapé. Foco no papel, retorno ao fechar, margem interna e indicação de Partida em Opções. Abas atenuadas na fala modal.
- Em painel-predio.ts os comandos ocupavam uma coluna independente. Agora ficam sob a identificação e os 28 itens seguem ordem fixa por uso. Captura armazem, vila no passo 29010, 22 vazios. Conferir textos longos e números grandes.

## RV04–05 · Capa

Três figuras repetidas e vale alaranjado na imagem anterior. A nova patrulha observa o vale sob luz lateral. Mesmo ID e menu. Origem e limites em capa.md. Manifesto conferido com 352 recursos.

## RV06–10

- Gente em fileiras muito regulares. corpo.ts e gente/material.ts variam porte e ritmo de espera por ID, conservam passada por distância, corrigem a normal da largura e reforçam o tecido do bando à distância. Mesmo esqueleto, carga e arma. Não há comprovação de eliminação total de deslizamento.
- Em efeitos/receitas.ts o contato ganha raio, preserva 80 ms e a poeira se dissipa mais cedo. Recuo visual varia sem mudar a recarga. Sequência mov0–5 com 120 combatentes, do passo 58 ao 68.
- materia/peca.ts diferencia desgaste por posição, oclusão da base e vegetação. mundo/contato.ts amplia a ancoragem no solo. Sem trocar malhas dos ofícios.
- mundo/terreno.ts redistribui a cor fora da rua, agua.ts varia rugosidade com o vento e acrescenta céu à rasante. luz.ts equilibra luz indireta e sol. Os novos termos reaproveitam texturas existentes. Risco de detalhes pequenos sumirem no zoom mínimo.
O primeiro ensaio de porte aumentou o pior desvio da bala para 0,089 célula, acima de 0,08. Mantida a faixa original de altura dos atiradores. Teste K-ARTE-MIRA-NO-ALVO sem alteração.

## RV11–12

- A câmera original centrava a vila sem considerar a área de cartas. partida.ts envia apenas posses locais à função aberturaDaFase na abertura da campanha fora da rede. A projeção ortográfica desconta os painéis, respeitando os limites existentes. Ensaios de ausência de posses e margens nas duas telas em abertura-da-fase.test.ts. Em mapas muito extensos prevalece o zoom mínimo.
- gibao.css mantém a família local no jornal, reforça foco e texto indisponível. O roteiro K-TELA-FONTE-NAO-PRENDE-A-PAGINA verifica os dois tipos realmente desenhados e simula tanto fontes locais presas quanto a folha externa presa. Conservar a consulta assíncrona externa por compatibilidade com o contrato do projeto. A folha externa falha nesta rede.
Na primeira inspeção de Boqueirão em 1366 o açude ainda tocava a barra. Se a altura útil não comportar a vila no afastamento máximo, recolher a mesa na abertura. O botão continua disponível.

## RV13 e RV14 · Segundo passe

O parecer independente de 19/30 reprovou o primeiro passe. Na rodada seguinte o controle de repetição ficou idêntico com o relógio visual congelado. Em 1920 os mapas de normais alteram 70.676 pixels em 6 níveis ou mais por canal máximo. A rugosidade altera 30.989 e o céu refletido na água altera 5.806. Estes números medem efeito, não gosto visual.

O sol, o alcance da sombra e a variação dos tecidos mudam em mundo/luz, mundo/contato, gente/material, materia/peca, mundo/agua e mundo/terreno. A mesa se recolhe no início de um combate de pelo menos 12 combatentes locais no recorte, com grade visível e ferramenta inativa. O usuário pode reabri-la. O limiar é só de interface. A folha do jornal, os motivos das fases trancadas e a reserva da mesa em Boqueirão ganharam uma segunda revisão. Ensaios em choque, campanha, jornal e fase-04-boqueirao.

Na primeira verificação completa a suíte normal passou 3.652 testes, 53 ignorados. Houve estouro de tempo na suíte transladada concorrendo com capturas por software. Repetir verificação sem alterar limites.

## RV14 · Terceira série de evidências

A segunda leitura independente permaneceu em 19/30. A nota de pessoas passou de 1 para 2. A de profundidade caiu de 2 para 1. O recorte de Santa Rita e a obstrução de cavalaria no zoom próximo motivaram outro passe.

- interface/gibao.css e partida.ts. A moldura ficava sobre os cantos jogáveis. O canvas passa à frente, mantendo a mesma área de clique. Sem objetivos que disputem a lateral, a barra de recursos ocupa duas colunas no canto durante combate com mesa recolhida. Avisos podem quebrar linha.
- mundo/terreno.ts e mundo/luz.ts. A variação em duas escalas distingue a terra. Declives e barrancos ganham contraste na direção do sol. Mantidos câmera, geometria e limites da sombra.
- materia/peca.ts e mundo/agua.ts. O piso de rugosidade do metal corta o excesso de brilho da chapa da oficina. A parcela de céu se concentra nas cristas para não lavar o centro do açude.
- Provas nas duas resoluções em fase-08-santa-rita, choque, mov0 a mov5 e pares do perfil alto. No zoom próximo parte da formação ultrapassa o quadro. O jogo continua permitindo ver o efetivo em visão geral.

## RV14 · Quarta rodada

Leitura cega de 22/30 e arte de 7,2. Sem P0 ou P1 observado. Reprovadas a rugosidade e a reflexão do céu. A palha e a cerâmica estavam com o mesmo limite de brilho e a faixa de cor fixa na água escondia o reflexo.

- materia/peca.ts e mundo/agua.ts. Separar o brilho da telha lisa da difusão da palha. Usar as ondulações para interromper a reflexão do céu e atenuar a faixa fixa de espuma. Comparar ab3 e ab9 com ref.
- gente/corpo.ts. O apoio voltava à fase inicial da unidade ao ganhar velocidade. Conservar a posição no ciclo quando as duas poses têm passada. Novo teste em K-ARTE-PILOTO-CORPO. Conferir mov0 a mov5.
- interface/gibao.css. Aviso de estrada com duas linhas tocando a borda. Reservar mais altura e centralizar o ícone. Conferir Boqueirão.

## RV14 · Quinta rodada

A quarta avaliação marcou 18/30. A telha passou a se distinguir da palha, mas a luz no açude ainda era discreta e apareceram três prioridades altas. Os pareceres são de avaliadores diferentes. A variação de nota não mede isoladamente a mudança do código.

- mundo/terreno.ts. Os seixos e os polígonos de barro se repetiam com bordas duras. A transição agora recebe sedimento, variação de largura e densidade, com luz e sombra assimétricas nos barrancos. Sem alterar passabilidade.
- mundo/contato.ts e mundo/agua.ts. A mancha do tronco e a da casa avançam para o norte, no rumo da sombra. O leito mais escuro separa as cristas claras. Rever ab9, ab5 e ref.
- sinais/bandos.ts e materia/marcas.ts. Um disco opaco de 26 px cobria corpos a 22 px por célula. O disco passa a 18 px com fundo translúcido. Conservados arma, borda e centro dos membros visíveis. Conferir longe e grande, incluindo a perda possível de leitura do emblema.
- visao/abertura.ts e interface/gibao.css. Mais folga junto à mesa e indicação explícita de rolagem. Conferir fase 04 e ajuda. A área descoberta depende da simulação e segue inalterada.

## RV14 · Sexta rodada

A quinta leitura alcançou 22/30 com as sete provas técnicas aceitas. Duas prioridades altas motivaram nova rodada.

- partida.ts. A mesa e as abas cobriam a fileira depois da obra. Ao sair da ferramenta, se a planta de fato existe como obra do lado local, comparar a posição da tropa com o painel e as abas. Recolher se houver ao menos dois militares sob a mesa. A ação não se repete ao reabrir o painel e não cancela a colocação em série.
- materia/marcas.ts. A espessura da borda e a opacidade máximas competiam com as armas. Reduzir a borda para 0,78 px e a opacidade de longe para 0,73, preservando as formas de cada lado. Risco de perda de contraste em terrenos afins.
- Evidência no passo 154 com semente 20260920. Em 1366 a mesa recolhe e ambas as fileiras aparecem. Em 1920 há espaço e a mesa permanece aberta. Conferir também grande no passo 44 e choque no 56. As mudanças se limitam às marcas e ao encerramento da colocação. As provas de material com a vila parada e a série de aberturas vêm da quinta rodada. Repetidas as cenas de construção, seleção e combate.

## RV14 · Sétima leitura

Antes da consolidação do último commit de código, a sexta leitura deu 19/30. A sombra oblíqua longa da referência não é compatível com a incidência do sol exigida por K-ARTE-LUZ-E-TAIPA. Remover as ilhas escuras de Boqueirão revelaria o mapa além da visão do jogador.

- materia/peca.ts. A resposta das normais era pouco perceptível na telha. Aumentado o relevo da cerâmica. A elevação em relação ao solo diferencia pé de parede, copa e cumeeira.
- mundo/luz.ts e terreno.ts. Céu mais frio e sombra mais definida. A face sul recebe mais luz direta e o norte preserva mais azul. A terra baixa fica mais escura. A chuva reduz o efeito. Sem tocar na altura das células e na seleção.
- visao/abertura.ts. Para povoados longos no eixo norte-sul, a mesa inicia recolhida e a margem é menor. A regra considera somente o patrimônio do jogador. Conferir a separação entre açude, moradias e campo em Boqueirão.
- Repetidas as séries em ambas as larguras, incluindo as aberturas com a câmera da base. As provas de materiais e a medição da vila a seguir correspondem ao último passe. A folha de notas separa os pareceres.

## Encerramento da série RV00–RV14

RV14 reprovada. A última leitura somou 20/30 sem zero. O mínimo é 23/30. Recomendo manter em avaliação na branch e não integrar à main. A tela passou de 1,50 para 2,00/3. Leituras intermediárias de 1,90, 1,90, 2,20, 1,80, 2,20 e 1,90. 5 de 7 comparações técnicas aprovadas. Cinco técnicas sem aplicação nesta câmera.

Nenhum P0 visual observado. P1 em ordem de prioridade — dar volume às sombras sobre o chão, separar os planos da vila e rever a área útil de Boqueirão, integrar margem, milho e árvores secas. P2 — conciliar a moldura com os cantos do minimapa, aumentar o contraste do estoque e variar a infantaria. O recorte técnico da vila mantém câmera fixa para comparação. O açude continua isolado pela visibilidade da fase. A direção oblíqua das sombras da referência contraria o teste de luz atual. A nova rodada deve começar por um estudo de luz e relevo antes de substituir modelos.

Build de avaliação 2f14f2ab. Verificação completa aprovada. Suíte normal com 3.653 testes aprovados e 53 ignorados. Suíte transladada com 3.649 aprovados e 61 ignorados. Inclui saves, sigilo, campanha, rede com dois clientes WebSocket em servidor local e confrontos de até mil soldados na verificação de orçamento. As oito checagens de fontes também passaram. Nas capturas do jogo, arrasto pelas quatro direções, combate de 60 contra 60 e 96 contra 96, primeira onda no passo 2800 e seca no 4200.

Resultados detalhados em docs/refinamento-visual/auditoria-final.md e desempenho.md. A branch principal permanece fora desta entrega.

## RV15 e RV16 · Revisões após auditoria

A [RV15](evidencias/RV15/estudo.md) reuniu as cinco prioridades e recebeu 22/30. A [RV16](evidencias/RV16/estudo.md) teve sete leituras. A última obteve 20/30, com 2 nos dez critérios e sem falha grave observada. As sete técnicas aplicáveis mostraram benefício no [parecer final](evidencias/RV16/tecnicas-7.md). O mínimo continua em 23/30. A integração permanece reprovada. A próxima rodada deve verificar o enquadramento com o menu aberto, o perfil das oficinas e as marcas de uso nas superfícies.

## RV17 · Vila e oficinas

[Estudo e medições](evidencias/RV17/estudo.md). Enquadramento inicial da vila com mesa aberta, cinco modelos e ícones novos, telhas e palha, luz sob beirais e juncos do açude. Preservadas a câmera manual e a simulação. A leitura final recebeu 20/30. Aprovação visual pendente. As sete técnicas passaram, sem P0 ou P1. Restam três P2 sobre as telhas, a margem e o enquadramento.

A verificação completa passou. A suíte principal teve 3.662 testes aprovados e 53 ignorados. Com mapas deslocados, foram 3.658 aprovados e 61 ignorados. Campanha verificada apenas na abertura das dez fases em duas resoluções. O ensaio usou SwiftShader, sem medição em placa física.

## RV18 · Telhas e margens

[Estudo e auditorias](evidencias/RV18/estudo.md). Curvatura nos GLBs de 16 prédios, sombras por geometria, reflexos dos juncos e limites de enquadramento. Referência e simulação preservadas. Nota final de 20/30. Aprovação visual pendente. A revisão independente não encontrou P0 ou P1. Permanecem ajustes de prioridade P2.

Verificação completa aprovada. No mundo original, 3668 testes passaram e 53 foram ignorados. No mundo transladado, 3664 passaram e 61 foram ignorados. O teste manual preservou o zoom de 50 pixels por célula e o ponteiro alcançou os 15 controles nas duas resoluções. O ensaio de navegador usou SwiftShader. A galeria avalia as aberturas das missões.

## RV19 a RV28 · Piancó

[Matriz](matriz-rv28.md) · [Avaliação](evidencias/RV27/07-visual-gate.md) · [Custos](desempenho.md)

Seis malhas refeitas no Blender, variações de roupa e gesto, água e contato dos apoios, visibilidade dos objetivos e do estoque. Dez vitórias e dez derrotas por simulação, com imagens dos estados no cliente. Sem alteração da lógica. 23/30, resultado PASS na rubrica visual. Arte 7,7/10. Aceite do operador em aberto. Das doze técnicas, 7 aprovadas, 0 reprovadas e 5 sem aplicação nesta câmera.

Verificação completa aprovada. Mundo original com 3682 testes aprovados e 53 ignorados. Mundo transladado com 3678 aprovados e 61 ignorados. WebGL 2 no Chromium com SwiftShader. Acesso à fonte externa indisponível no ensaio. Sem medição em GPU física ou teste humano prolongado. As estratégias percorrem a simulação e o navegador carrega os estados registrados. Os desfechos fotografados não comprovam uma partida inteira por gestos.

## RV29 · Luz, caatinga e mesa de Piancó

A referência do operador e a simulação permanecem iguais. O sol continua ao sul, com sombras para o norte. O enquadramento automático reserva espaço para a faixa de recursos e para a mesa de construção. A câmera manual continua livre.

A rodada A recebeu 22/30 e 7,3 em arte. Reduzi o halo de contato e variei o porte, a inclinação dos galhos e a presença de macambiras no mesmo terreno. A faixa horizontal devolveu espaço ao mapa. O parecer apontou pouco volume nas oficinas, reflexo excessivo no ferro e sobreposição na luta.

A rodada B recebeu 23/30 e 7,8 em arte. Atenuei o brilho do ferro, refinei o sombreado sob os beirais e destaquei ombros e chapéus. O combate, a projeção sobre a água e a leitura do minimapa ainda pediam ajustes.

Na rodada C, descartada após a revisão, diferenciei as duas faces dos telhados, reduzi a mancha escura sobre o açude e clareei as estradas do minimapa onde o terreno já foi descoberto. Também testei reduzir as barras de ferimentos leves à distância. A avaliação caiu para 21/30 e 7,5. Essas mudanças experimentais ficaram fora da entrega.

Também conferi o inverno com a vila de teste no passo 840, sob chuva, na mesma câmera da seca no passo 29010. O açude ganha contraste e as fachadas escurecem. Os beirais permanecem visíveis. Essa comparação altera apenas o passo no cenário de teste e não mede a evolução de uma partida.

A versão escolhida é a B. Em relação à RV28, a pontuação permanece em 23/30 e a nota de arte passa de 7,7 a 7,8. As notas são opiniões de avaliadores independentes. A versão passa pelo mínimo técnico com sete técnicas aprovadas, cinco inaplicáveis e nenhum zero. A aprovação visual continua pendente. Faltam quatro pontos na rubrica e 0,7 na arte. Permanecem dois problemas P1, o volume das oficinas e a leitura do choque, além de um P2 no minimapa.

Os dois problemas P1 se repetiram nas três avaliações. Para manter a referência e o sol ao sul, proponho rever a geometria dos beirais e o espaço entre armas e chapéus nas poses de combate antes de outra rodada. A mudança de técnica fica para decisão com o operador.

Mundo original com 3685 testes aprovados e 53 ignorados. Mundo transladado com 3681 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

[Estudo e comparativo](evidencias/RV29/estudo.md)

## RV30 · Beirais, combate e minimapa de Piancó

A referência artística, a simulação e a direção do sol permanecem iguais. A RV30 altera as malhas de seis edifícios, as poses e o desenho do minimapa. O servidor e os dados de partidas não mudaram.

Na rodada A, as testeiras e pontas de caibro passaram a integrar os modelos. O armazém de duas empenas conserva a calha entre as águas. A guarda recolhe as armas em torno da empunhadura. A estrada ganhou borda e a janela da câmera ganhou contraste. A revisão independente deu 23/30 e 7,7 em arte, com dificuldade para distinguir funções na luta à distância.

Na rodada B, preservei os dois quadros que cercam cada contato das armas, acrescentei uma correia aos gibões e diferenciei as faces das coberturas. O minimapa passou a usar o relevo da geografia original e a distinguir margem de água funda. A camada de descoberta continua sobre as estradas e a vegetação. A revisão deu 23/30 e 7,8. As barras sobre as fileiras e a sombra das oficinas foram os principais problemas.

A verificação detectou parte do telhado do roçado na área de passagem da porta. As rodadas A e B documentam o processo e não são candidatas à publicação. Recuar o beiral sobre a verga liberou a entrada. Também elevei a cobertura da serraria, separei a guarda das lâminas e das hastes em repouso e ajustei a penumbra em função da distância ao apoio. Os testes das 30 construções e das poses passaram após a correção.

A faixa de identificação da serraria agora acompanha a face frontal da testeira. A captura ampliada confirmou que não atravessa as telhas. O teste de integridade do manifesto coincidiu com a regeneração das malhas na primeira execução. Repeti a conferência e os 30 testes focados com os arquivos finais.

A rodada C, pasta rv30d nas evidências, recebeu 23/30 e 7,7 em arte. Composição, silhueta e cor receberam 3/3. Os sete controles aplicáveis passaram, cinco ficaram fora do escopo e nenhum critério recebeu zero. A nota visual é a mesma da RV29 e a nota artística ficou 0,1 abaixo. O mínimo técnico foi cumprido, mas faltam quatro pontos na rubrica e 0,8 em arte para a meta de 27/30 e 8,5. Aprovação visual pendente.

Por decisão do operador, a rodada D mantém todas as barras. Quem está selecionado ou sob a mira recebe prioridade na distribuição. A cada quadro, a posição considera a altura do chão, a inclinação da câmera e a fração de movimento. Quando dois indicadores colidem, a barra procura espaço na mesma vertical e um traço liga a nova posição à origem. O cálculo também tenta desviar das abas dos chapéus. As barras conservam a cor e a fração de vida.

No teste sintético com oito lanceiros feridos no mesmo ponto, a cena manteve as 17 barras e deslocou sete. Os 28 pares sobrepostos caíram para zero em cada escala testada, com 22, 44 e 64 pixels por célula. A contagem usa os retângulos das barras que chegaram ao renderizador, sem contar fios, chapéus ou armas. No choque, nos sete quadros de movimento e na vista distante, não havia colisões entre retângulos. Na formação grande, uma barra foi deslocada. Se uma coluna inteira ficar sem espaço, o sistema ainda desenha a barra na origem e pode restar sobreposição.

O parecer independente da rodada D manteve 23/30 e 7,7 em arte. Composição, materiais e pessoas receberam 3/3. Sem zeros e sem P0, com um P1 na associação entre indicadores e soldados à distância e dois P2 nas sombras sobre a água e na repetição de tufos. As sete técnicas aplicáveis passaram e cinco foram excluídas conforme a direção de arte. A meta visual permanece em aberto. O deslocamento resolve colisões entre barras nos ensaios, mas a leitura conjunta com insígnias e armas ainda exige atenção.

### Perguntas em aberto

Como tratar as insígnias que disputam o mesmo espaço das armas e das barras no zoom distante? A rodada D manteve as insígnias em suas posições originais. Uma direção para avaliação é dar a cada grupo uma área própria para o símbolo de classe, com um traço curto até a formação, preservando as informações individuais.

Mundo original com 3696 testes aprovados e 53 ignorados. Mundo transladado com 3692 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

[Estudo e comparativo](evidencias/RV30/estudo.md)

## RV31 · Insígnias, açude e vegetação de Piancó

Na RV31, a versão D aplica a decisão do jogador de mostrar a vida somente na seleção. A referência artística continua sendo a imagem do operador. A RV30 publicada teve 23/30 e arte 7,7.

Seleção · Um militar selecionado mostra a vida atual, inclusive quando está com a saúde cheia. A seleção múltipla segue a mesma regra para cada integrante. Passar o mouse, mirar, sofrer dano ou estar na linha de frente não cria barras. Desmarcar remove a indicação no quadro seguinte, mesmo com o jogo pausado. A seleção real da partida e a visibilidade local determinam quais soldados entram no desenho.

Teste de sobreposição · Com oito lanceiros feridos na mesma posição, a cena começou sem barras. A seleção por arrasto exibiu oito e deslocou sete. As 28 interseções caíram para zero nas escalas de 22, 44 e 64 pixels por célula. Ao clicar no chão, todas sumiram. Selecionar só um lanceiro exibiu uma barra. Na luta normal, o mesmo enquadramento passou por zero, uma, oito e zero barras ao selecionar, ampliar a seleção e desmarcar. As dez capturas instrumentadas do combate sem seleção mantiveram a contagem em zero.

Insígnias · Cada bando conserva o centro dos membros visíveis como âncora. Um disco que encontra uma barra, um corpo ou outra insígnia procura uma posição livre em 16 direções, até 90 pixels. Uma linha afina em direção ao grupo. A busca prioriza a separação dos indicadores e escolhe a menor penalidade quando falta espaço.

Água · A superfície sombreada recebe parte da luz do céu conforme a profundidade e a ondulação. O efeito diminui sobre as folhas e junto aos juncos. A direção solar foi preservada. Em detalhe-1920, o retângulo de 10 × 4 pixels a partir de (986, 287), sob a bandeira, passou de 34 para 86 na média de cinza de 0 a 255. O retângulo de controle ao lado em (1022, 287) passou de 101 para 110. A medição compara duas capturas, sujeitas à fase das ondas.

Vegetação · Duas escalas de variação espacial formam moitas e claros. A altura acompanha a baixada e os tufos menores se concentram junto aos maiores. O sorteio usa as coordenadas da célula descoberta. A vila em 1920 manteve 15 chamadas de desenho e passou de 184.923 para 183.219 triângulos. Recursos, caminhos e simulação permanecem iguais.

Histórico · Antes da nova regra, as rodadas A, B e C tiveram 23/30, com notas artísticas de 8,0, 7,5 e 7,8. A rodada B ampliou as reservas em torno dos soldados e acrescentou rosetas. C testou posições persistentes e barras mais curtas para unidades sem seleção. A versão D parte da direção visual da rodada A e substitui a exibição permanente pela seleção. As avaliações são independentes, feitas por agentes. O aceite do operador continua separado.

Resultado da rodada D · 24/30 e arte 8,0/10. A avaliação visual básica passou sem zeros, com sete técnicas aprovadas e cinco exclusões justificadas. Ainda faltam três pontos no total e meio ponto em arte para as metas do operador. A principal pendência é a silhueta das armas atrás dos chapéus da primeira fileira. Também restam sombras largas sob apoios finos e textura regular nos campos. A próxima proposta é variar a inclinação de repouso das armas para separar suas pontas das abas dos chapéus sem alterar a simulação.

Mundo original com 3700 testes aprovados e 53 ignorados. Mundo transladado com 3696 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

[Estudo e comparativo](evidencias/RV31/estudo.md)

## RV32 · Silhuetas das armas de Piancó

A RV32 trabalha a principal pendência da RV31, a sobreposição entre as armas e as abas dos chapéus em formação. A referência do operador continua a mesma. Não houve mudança na simulação, no alcance dos golpes ou nas condições de seleção.

Como funciona · A infantaria a pé ganhou uma segunda guarda para lanças e lâminas. O identificador do soldado determina a postura durante o repouso e o recolhimento. Na transição entre animações, a escolha acompanha o soldado. A rotação acontece no ponto de empunhadura e poupa as amostras dos contatos. A cavalaria e os atiradores conservam os movimentos originais.

Conferência · A leitura da rodada A na textura de instâncias da luta a 22 pixels por célula encontrou 30 registros da guarda original e 30 da alternativa, com as duas presentes nos quatro clipes. Foram acrescentadas 112 linhas à textura de poses, cerca de 89 KiB de dados brutos. Os testes verificam a continuidade no fechamento do ciclo, a posição da mão, a empunhadura e os contatos. O comparativo inclui sete momentos do golpe e a vista distante.

Seleção · A vida permanece oculta sem seleção. Na luta, a contagem observada passou de zero para uma, oito e zero barras. Na prova de oito soldados sobrepostos, os indicadores foram separados em três escalas.

Rodadas · A recebeu 23/30 e 7,7 em arte com as duas guardas. B teve 23/30 e 7,7, reduziu o diâmetro dos emblemas de 18 para 16 pixels e estreitou as abas na vista distante. Uma insígnia vermelha apareceu atrás da fileira azul. A rodada C reduziu a margem adicional e passou a dar preferência ao lado oposto aos soldados visíveis de outra cor. Na mesma captura, a insígnia voltou para junto de seu bando.

Resultado · A rodada C obteve 23/30 e 8,0 em arte. As 16 vistas mantiveram as mesmas contagens de chamadas de desenho, triângulos e texturas. A avaliação básica passou com sete técnicas aplicáveis e cinco exclusões. A referência anterior, RV31, obteve 24/30 e 8,0. A meta de 27/30 e 8,5 continua pendente. A primeira fila ainda perde definição nas grandes concentrações. Permanecem também sombras muito marcadas nos apoios finos e repetição dos tufos no campo distante. O aceite visual cabe ao operador.

Próximo experimento proposto · Aplicar um contorno fino só ao soldado selecionado quando outro corpo o encobrir. Comparar sequências com e sem seleção e manter as barras de vida restritas aos selecionados.

Mundo original com 3706 testes aprovados e 53 ignorados. Mundo transladado com 3702 aprovados e 61 ignorados. Testes de ponteiro nos 15 controles da construção, zoom manual preservado, 28 quantidades no estoque normal e com seis dígitos, quatro cantos do mapa e abertura da missão Piancó nas duas resoluções. Chromium com WebGL 2 por SwiftShader, sem a fonte externa e sem teste em GPU física. As contagens de desenho não medem FPS.

[Estudo e comparativo](evidencias/RV32/estudo.md)
