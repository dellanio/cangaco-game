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
