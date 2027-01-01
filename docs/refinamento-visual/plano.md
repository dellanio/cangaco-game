# MISSÃO — REFINAMENTO VISUAL DO PIANCÓ 3D

Atue como diretor de arte, especialista em Three.js, artista
técnico 3D e engenheiro de qualidade de jogos RTS.

Responda sempre em português do Brasil.

## 1. REPOSITÓRIOS

Jogo:
https://github.com/dellanio/cangaco-game

Branch de origem:
main

Branch exclusiva de trabalho:
3d/refinamento-visual-pianco

Referências e habilidades:
https://github.com/dellanio/fantastic-game-starter
https://github.com/dellanio/dellanio-iniciar-projeto

Os repositórios de referência são somente leitura.

Confira o estado atual do GitHub antes de começar.
Preserve integralmente a main.

## 2. DOCUMENTAÇÃO OBRIGATÓRIA

Leia integralmente:

- AGENTS.md
- CLAUDE.md
- docs/HANDOFF.md
- PROGRESS.md, especialmente os registros finais
- docs/GDD.md
- BUILD_PLAN.md
- BUGS.md
- Parecer da T10 em docs/propostas/evidencias/hud-gibao/t10/
- Relatório Pianco-Revisao-Visual.html

Considere todas as fichas, fotografias, avaliações, problemas
e recomendações da auditoria.

## 3. OBJETIVO

Elevar a qualidade visual do Piancó 3D ao nível de um jogo
comercial independente de alto acabamento.

Estado de referência:

- Avaliação visual anterior T10: 1,80/3
- Última auditoria visual: 1,50/3
- Avaliação artística: 6,3/10
- Meta mínima obrigatória: 2,30/3 sem nenhum zero
- Meta artística desejada: 8,5/10
- Meta visual desejada: 2,70/3

Preservar a identidade visual do sertão paraibano de 1930,
a literatura de cordel, a caatinga, a arquitetura regional,
o couro, a madeira, a cerâmica e as cores dos bandos.

Não descaracterizar o jogo.

## 4. HABILIDADES

Instale ou atualize as habilidades necessárias dos dois
repositórios de referência.

Utilize, conforme a atividade:

- iniciar-projeto
- game-director
- game-art-audit
- art-direction
- visual-gate
- realistic-humans
- humanoit-character-modeling
- realistic-skin
- realistic-hud
- realistic-water
- ambient-occlusion
- volumetric-atmosphere
- lighting-final-image
- water-wet-surfaces
- light-assets
- gameplay-feel
- playtest-qa
- threejs-materials
- threejs-lighting
- threejs-shaders
- threejs-postprocessing
- threejs-performance
- threejs-aaa-graphics-builder
- threejs-aaa-vfx-builder

Utilize Superpowers para planejamento, execução incremental,
testes, investigação de defeitos e revisão independente.

Descubra novamente a arquitetura real do jogo antes de
implementar qualquer alteração.

## 5. REGRAS INEGOCIÁVEIS

- Não alterar as regras econômicas ou militares.
- Não alterar o balanceamento.
- Preservar o determinismo da simulação.
- Preservar saves e carregamentos.
- Preservar as dez fases da campanha.
- Preservar o multiplayer.
- Preservar os perfis gráficos alto e leve.
- Preservar a névoa de guerra e o sigilo dos adversários.
- Preservar os identificadores dos recursos existentes.
- Não modificar test-results.json.
- Não desativar ou enfraquecer testes.
- Não alterar a main diretamente.
- Não utilizar serviços pagos sem autorização.
- Não substituir personagens por primitivas improvisadas.
- Não esconder problemas gráficos com neblina, desfoque,
  escuridão ou excesso de pós-processamento.
- Não reativar automaticamente as antigas tarefas T11 a T28.

Antes de substituir qualquer modelo compartilhado, identificar
todos os elementos e fases que dependem dele.

## 6. PLANO DE EXECUÇÃO

Divida cada etapa em tarefas pequenas, independentes,
mensuráveis e verificáveis.

### RV00 — Preparação e linha de base

- Criar a branch exclusiva.
- Instalar as dependências.
- Compilar o jogo.
- Executar os testes existentes.
- Identificar falhas preexistentes.
- Registrar a arquitetura gráfica.
- Inventariar os 352 recursos identificados na auditoria,
  reconciliando eventuais mudanças posteriores.
- Registrar desempenho, memória, draw calls e triângulos.
- Capturar todas as cenas de referência.
- Criar o planejamento detalhado e critérios de aceite.

### RV01 — Seleção militar e interação

Corrigir a seleção de soldados em 1366x768.

Problema identificado:

O arrasto iniciado no mapa termina sobre o botão de
recolhimento da mesa, fazendo a seleção retornar zero.

Investigar captura do ponteiro, eventos de mouse,
coordenadas e sobreposição da interface.

Critérios:

- Selecionar corretamente os 12 soldados a pé.
- Selecionar os 13 integrantes incluindo o cavaleiro.
- Testar arrasto em todas as direções.
- Não ativar botões atravessados pelo arrasto.
- Não prejudicar estradas, construção ou câmera.

### RV02 — Ajuda e sobreposições

- Corrigir o conteúdo da ajuda encoberto pela mesa.
- Revisar as camadas de interface e foco.
- Garantir acesso ao último conteúdo durante a rolagem.
- Revisar a localização da seção Partida.
- Melhorar a indicação de comandos temporariamente
  indisponíveis durante diálogos.
- Preservar o comportamento modal das falas.

### RV03 — Hierarquia do armazém

Reorganizar o painel dos 28 recursos.

- Aproveitar o espaço ocioso da lateral esquerda.
- Reposicionar vida e reparo.
- Agrupar mercadorias por função.
- Melhorar números, nomes, ícones e contrastes.
- Diferenciar estoque zerado, disponível e bloqueado.
- Facilitar a identificação de recursos em falta.
- Evitar aumento desnecessário da cobertura do mapa.

Preservar a identidade visual da interface Gibão.

### RV04 — Personagens da capa

Revisar integralmente os três personagens da apresentação.

- Melhorar anatomia e proporções.
- Melhorar mãos, rostos e expressões.
- Trabalhar chapéus, armas, couro, tecidos e acessórios.
- Diferenciar alturas, poses e características físicas.
- Eliminar a aparência de personagens clonados.
- Melhorar o contato dos pés com o terreno.
- Criar uma composição narrativa de patrulha observando
  a vila.

Utilizar a imagem de referência aprovada pelo operador.

Produzir comparação visual antes da substituição definitiva.

### RV05 — Cor e atmosfera da capa

- Reduzir a dominante excessivamente alaranjada.
- Recuperar verdes naturais da caatinga.
- Recuperar os tons claros da igreja e das construções.
- Melhorar a definição da vegetação.
- Melhorar as serras e o relevo distante.
- Preservar a luz dourada do sertão.
- Melhorar a separação entre primeiro, segundo e
  terceiro planos.
- Preservar a legibilidade do menu.

### RV06 — Personagens durante a partida

Auditar todas as unidades civis e militares.

- Proporções e anatomia.
- Silhuetas por profissão.
- Variações corporais e de vestuário.
- Distinção das classes militares.
- Armas e ferramentas.
- Cavalos e cavaleiros.
- Poses de trabalho.
- Transporte de mercadorias.
- Contato dos pés.
- Legibilidade nas diferentes distâncias.

Priorizar melhorias perceptíveis na câmera real do jogador.

### RV07 — Animações e combate

- Melhorar caminhada e corrida.
- Corrigir deslizamento dos pés.
- Variar ciclos de espera e deslocamento.
- Evitar movimentos sincronizados artificialmente.
- Melhorar antecipação, contato e recuperação dos golpes.
- Melhorar reações de dano.
- Refinar poeira, impactos, projéteis e partículas.
- Melhorar leitura das formações durante confrontos.
- Evitar que a interface esconda tropas importantes.

Validar confrontos de 60 contra 60 e cenários maiores.

Não modificar a duração lógica dos ataques.

### RV08 — Construções e arquitetura

Revisar todos os edifícios do catálogo.

- Telhados de palha e cerâmica.
- Madeira, pedra, reboco e barro.
- Portas, janelas, cercas e estruturas.
- Variação de desgaste.
- Sombras de contato.
- Identificação visual de cada profissão.
- Construção, alicerce, danos, incêndio e ruína.
- Integração entre construções e terreno.

Reduzir a repetição visual sem comprometer o desempenho.

### RV09 — Terreno, vegetação e água

- Revisar solo, estradas, lavouras e pedras.
- Melhorar transições entre materiais.
- Reduzir repetição perceptível de texturas.
- Melhorar a distribuição da vegetação.
- Trabalhar mandacarus e espécies regionais.
- Revisar rios, açudes e margens.
- Diferenciar seca e inverno.
- Melhorar variações ambientais e movimento natural.
- Preservar a leitura dos caminhos transitáveis.

### RV10 — Iluminação e materiais

Avaliar e aplicar, quando tecnicamente pertinente:

1. Ruído procedural.
2. Mapeamento de normais.
3. Mapas de rugosidade.
4. Oclusão ambiental.
5. Sombras suaves.
6. Dispersão subsuperficial.
7. Reflexos planares.
8. Cáusticas de água.
9. Efeito Fresnel.
10. Atmosfera volumétrica.
11. Bloom emissivo controlado.
12. Tone mapping.

Comparar o AgX atual com alternativas apenas mediante
evidência visual e técnica.

Criar comparações controladas antes e depois de cada
técnica aplicável.

Justificar individualmente as técnicas não aplicáveis.

### RV11 — Câmera e composição das dez fases

Revisar individualmente:

01. Piancó
02. Patos
03. Soledade
04. Boqueirão
05. Campina Grande
06. Areia
07. Itabaiana
08. Santa Rita
09. João Pessoa
10. Cabedelo

Corrigir especialmente:

- Fase 4: enquadramento do açude e das construções.
- Fase 5: povoado cortado e tropas próximas da mesa.
- Fase 7: unidades encobertas pela barra superior.
- Fase 9: tropas cortadas e conflito com objetivos.
- Fase 10: identidade visual costeira e leitura das
  duas frentes de combate.

Experimentar um sistema de enquadramento inicial baseado
na área útil disponível entre os painéis da interface.

Não revelar áreas que deveriam permanecer ocultas.

### RV12 — Acabamento da interface

Revisar:

- Menu principal.
- Escolha da campanha.
- Carregamento.
- Construção.
- Quartel.
- Escola.
- Estatísticas.
- Distribuição.
- Jornal.
- Opções.
- Minimapа.
- Objetivos.
- Falas.
- Vitória.
- Derrota.
- Encerramento.

Corrigir inconsistências tipográficas e alinhar os testes
à identidade atual, preservando a cobertura funcional.

Conferir especificamente a manchete da primeira onda no
passo 2800 e sua substituição posterior.

### RV13 — Desempenho e regressões

- Comparar a versão inicial e a versão modificada.
- Executar os testes obrigatórios do projeto.
- Validar os perfis alto e leve.
- Verificar memória, carregamento e estabilidade.
- Verificar as campanhas e os saves.
- Verificar multiplayer.
- Verificar combate em grandes formações.
- Investigar regressões de CPU e GPU.
- Preservar os orçamentos gráficos definidos pelo projeto.

Não apresentar desempenho de renderização por software
como desempenho de uma GPU física.

### RV14 — Auditoria visual final independente

Executar novamente:

- game-art-audit
- visual-gate
- playtest-qa

Utilizar um avaliador independente que não tenha participado
da implementação e não receba as notas anteriores.

Avaliar a tela inteira:

1. Composição.
2. Silhueta.
3. Materiais.
4. Iluminação.
5. Personagens.
6. Solo.
7. Profundidade.
8. Cor.
9. Movimento.
10. Legibilidade.

Cada critério recebe uma nota inteira de 0 a 3.

Critérios mínimos:

- Média igual ou superior a 2,30.
- Nenhuma nota zero.
- Todas as verificações de realismo aplicáveis aprovadas.
- Nenhuma regressão funcional relevante.
- Nenhum problema P0 ou P1 aberto.

Se reprovar, corrigir os critérios de menor nota e repetir
a avaliação com novas evidências.

Não elevar notas sem novas capturas.

## 7. EVIDÊNCIAS OBRIGATÓRIAS

Em todas as etapas visuais, capturar antes e depois em:

- 1366x768
- 1920x1080

Utilizar as mesmas condições:

- Câmera.
- Zoom.
- Semente.
- Fase.
- Passo da simulação.
- Iluminação.
- Perfil gráfico.

Registrar também:

- Vista normal.
- Vista próxima.
- Vista distante.
- Cena mais carregada.
- Pior enquadramento.
- Seis quadros consecutivos de movimento.
- Comparações das técnicas de realismo.

Não utilizar imagens conceituais como prova de implementação.

## 8. ORGANIZAÇÃO E DOCUMENTAÇÃO

Criar:

docs/refinamento-visual/
  plano.md
  arquitetura.md
  inventario.md
  progresso.md
  decisoes.md
  desempenho.md
  auditoria-inicial.md
  auditoria-final.md
  evidencias/
    RV00/
    RV01/
    ...
    RV14/

Manter commits pequenos e descritivos.

Registrar em cada atividade:

- Problema.
- Causa confirmada.
- Solução adotada.
- Arquivos alterados.
- Evidências.
- Testes realizados.
- Resultado.
- Pendências.
- Riscos.

## 9. RELATÓRIO HTML INTERATIVO

Ao final, gerar um novo relatório HTML independente contendo:

- Resumo executivo.
- Notas anteriores e atuais.
- Comparação visual lado a lado.
- Controle deslizante antes e depois.
- Galeria das dez fases.
- Inventário dos recursos.
- Ampliação das imagens.
- Sequências de animação.
- Filtros por categoria e gravidade.
- Evolução das notas.
- Resultados das verificações de realismo.
- Desempenho.
- Problemas restantes.
- Exportação das decisões em JSON.

O relatório deve funcionar offline.

## 10. AUTONOMIA E ENTREGA

Execute as atividades sequencialmente.

Não interrompa a execução para decisões técnicas rotineiras.

Solicite aprovação para mudanças de direção artística,
substituição definitiva da identidade dos personagens,
uso de serviços pagos ou alterações que afetem as regras
do jogo.

Envie os commits exclusivamente para:

3d/refinamento-visual-pianco

Nunca faça merge na main sem autorização expressa do operador.

Ao final, entregue:

- Link da branch.
- Último commit.
- Jogo compilado para avaliação.
- Relatório HTML interativo.
- Comparações antes e depois.
- Notas finais.
- Testes e limitações.
- Recomendação de aprovação ou nova rodada de melhorias.

Comece pela RV00.

## K-TELA-RV19–RV28 · Candidato visual de Piancó

Uma entrega visual integrada, comparada com fef4e3f. Preservar a imagem do operador, o sol, o WebGL 2, o sigilo, a simulação e o custo por nível. Avaliar em 1366 × 768 e 1920 × 1080.

| Etapa | Prova de aceite |
|---|---|
| RV19 | Diferenciar oficinas por contorno e desgaste. Conferir níveis, estados e orçamento. |
| RV20 | Diferenciar pessoas e montarias sem deslocar a mira ou a carga. |
| RV21 | Variar movimentos e ler a luta sem alterar a cadência. Comparar seis quadros ou mais. |
| RV22 | Romper a repetição do açude e das margens sem mudar o trânsito. |
| RV23 | Recuperar detalhe sob os beirais e nas bases. Isolar os efeitos e verificar doze técnicas. |
| RV24 | Conferir área útil e sigilo nas dez missões, incluindo a navegação manual. |
| RV25 | Verificar a mesa, o armazém, o jornal, a seleção e as sobreposições. |
| RV26 | Comparar os perfis, recursos, estabilidade, rede, saves e regressões nas duas suítes. |
| RV27 | Parecer cego sobre novas imagens. Mínimo 23/30, sem zero, P0 ou P1, com todas as técnicas aplicáveis aprovadas. Buscar 27 e arte 8,5/10. |
| RV28 | Matriz de requisitos, relatório offline, evidências, pacote testado e conferência da branch. Separar pendências de aceite. |
