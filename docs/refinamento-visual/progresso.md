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
