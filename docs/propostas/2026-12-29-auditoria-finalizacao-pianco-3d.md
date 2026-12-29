# Piancó 3D — auditoria geral de finalização

**29 de dezembro de 2026 · dellanio/cangaco-game · 3d/reconstrucao-sertao**

Versão auditada em 29/12: `6e84d80e2e2f734bb5cce454c180485372c7e612`. A cópia local e o GitHub coincidiam. Este é um registro histórico anterior à autorização da sequência de finalização. Para mudanças posteriores, consulte [PROGRESS.md](../../PROGRESS.md) e recalcule o [placar](placar-reconstrucao.json).

## 1. Resumo executivo

O jogo tem implementação avançada. Os principais esforços restantes são estabilizar a interface, resolver problemas conhecidos, renovar as provas da versão atual e medir as duas placas. Priorize concluir os nove blocos existentes antes de ampliar o escopo.

| Indicador verificado | Resultado |
|---|---:|
| Blocos e aceites técnicos | 9 blocos, 53 aceites, 5 válidos e 48 pendentes |
| Casos automatizados | 65, dos quais 5 válidos, 58 vencidos, 1 reprovado e 1 nunca executado |
| Histórico de execuções | 275 registros |
| Pendências do placar | 154 |
| Tarefas de planejamento | 28 |
| Revisão da interface | 4 etapas implementadas, 3 restantes, 2 decisões de texto e identidade |
| Recursos do manifesto | 352 identificadores únicos |
| Texturas ausentes da página antiga | 6 |

**Hipótese de prazo.** O cenário provável soma 82,5 a 86,5 horas de esforço e processamento. Os tempos são acumulados e admitem sobreposição entre máquinas independentes. O prazo depende das aprovações, da disponibilidade das placas, do número de correções e dos participantes.

| Cenário | Trabalho ativo | Automação | Pessoas | Total | Calendário indicativo |
|---|---:|---:|---:|---:|---|
| Otimista | 26 h | 21 h | 4 h | 51 h | 4–6 dias úteis |
| Provável | 44,5 h | 30 h | 8–12 h | 82,5–86,5 h | 7–10 dias úteis |
| Conservador | 85 h | 55 h | 20 h | 160 h | 15–25 dias úteis |

Calendário estimado com jornadas de oito horas e provas automáticas noturnas. A reserva de correções pode ser insuficiente se uma mudança invalidar uma rodada inteira.

## 2. Integridade e escopo

Foram examinados AGENTS.md, CLAUDE.md, BUILD_PLAN.md, PROGRESS.md, BUGS.md, docs/HANDOFF.md, o [pedido B0–B8](prompt-goal-reconstrucao-pianco.md), os documentos de [continuidade](2026-12-29-pendencias-para-continuar.md), [revisão](2026-12-29-revisao-da-hud.md) e [direção de arte](2026-12-29-direcao-de-arte-da-hud.md), o cadastro de casos e o placar. Esses 12 documentos somavam 69.208 linhas. Também se confrontaram código, relatórios, capturas e registros de execução.

A referência fantastic-game-starter foi consultada em modo de leitura pelos métodos visual-gate, art-direction, realistic-hud e playtest-qa. Nenhum arquivo foi incorporado ao jogo. A auditoria não modificou o jogo, não instalou ferramentas, não rodou provas longas, não publicou e não gastou créditos.

| Conferência | Resultado | Saída |
|---|---|---:|
| git status nos dois repositórios | Limpos | 0 |
| Conferência remota | Mesmo commit | Confirmada |
| git ls-files -d | Zero rastreados apagados | 0 |
| node tools/sertao/placar.mjs | 154 pendências | 0 |
| node tools/sertao/placar.mjs --final | Entrega incompleta | 1 |
| node tools/sertao/manifesto.mjs --conferir | 352 recursos | 0 |
| Conferência de hashes dos arquivos das últimas execuções disponíveis | 200/200 íntegros | 0 |

## 3. Percentuais e leitura do placar

- Aceites técnicos válidos: 5/53, **9,43%**.
- Casos com prova vigente: 5/65, **7,69%**.
- Última execução registrada bem-sucedida, mesmo vencida: 63/65, **96,92%**.
- Rodadas visuais implementadas: 4/7, **57,14%**.
- Integridade dos arquivos de evidência conferidos e do manifesto: **100%** em cada conjunto.

Os 154 itens são 105 linhas de cobertura + 48 aceites técnicos + 1 fechamento. Uma execução pode atender muitas linhas. A validade depende de entradas, ancestralidade, testes, arquivos e estado observado. A integridade de um arquivo antigo não lhe devolve a validade. O percentual global de implementação permanece indeterminado por falta de pesos comparáveis para sistemas, arte, fases, desempenho e validação.

## 4. Auditoria individual dos blocos

A tabela detalhada associa cada aceite aos casos do apêndice. “Vencido” indica implementação com prova anterior e entradas alteradas. “Operador” requer o computador do operador. A conferência avulsa do manifesto não renova o seu registro formal.

| Bloco | Objetivo | Válidos | Pendentes |
|---|---|---:|---:|
| B0 | Base e isolamento | 2/4 | 2 |
| B1 | Simulação e desempenho | 1/2 | 1 |
| B2 | Combate e inteligência artificial | 1/4 | 3 |
| B3 | Recorte jogável e qualidade | 0/6 | 6 |
| B4 | Mundo e infraestrutura 3D | 0/5 | 5 |
| B5 | Construções e economia | 0/5 | 5 |
| B6 | Unidades e batalhas | 1/7 | 6 |
| B7 | Campanha | 0/5 | 5 |
| B8 | Acabamento e entrega | 0/15 | 15 |
| Total | | 5/53 | 48 |

| ID | Aceite do placar | Situação e ação | Provas |
|---|---|---|---|
| B0.1 | b0-mesma-partida | Vencido, repetir e conferir | P01 |
| B0.2 | b0-isolamento | Vencido, repetir e conferir | P02, P01 |
| B0.3 | b0-base-registrada | Comprovado, preservar | P03 |
| B0.4 | b0-verificador | Comprovado, preservar | P04 |
| B1.1 | b1-hashes-identicos | Vencido, repetir e conferir | P06, P05 |
| B1.2 | b1-custo-medido | Comprovado, preservar | P06 |
| B2.1 | b2-batalhas-20-60-150 | Vencido, repetir e conferir | P07 |
| B2.2 | b2-duas-partidas-em-rede | Vencido, repetir e conferir | P08 |
| B2.3 | b2-saves-antigos | Vencido, repetir e conferir | P09 |
| B2.4 | b2-fechamento | Comprovado, preservar | P19 |
| B3.1 | b3-percurso-obra | Vencido, repetir e conferir | P20 |
| B3.2 | b3-percurso-pao | Vencido, repetir e conferir | P20, P23 |
| B3.3 | b3-percurso-tropa | Vencido, repetir e conferir | P20, P21 |
| B3.4 | b3-resposta-aos-controles | Vencido, repetir e conferir | P22 |
| B3.5 | b3-doze-vistas | Vencido, repetir e conferir | P24 |
| B3.6 | b3-duas-rodadas | Vencido, repetir e conferir | P25 |
| B4.1 | b4-ponte-sem-rastro | Vencido, repetir e conferir | P27 |
| B4.2 | b4-dez-mapas-e-salas | Vencido, repetir e conferir | P28 |
| B4.3 | b4-celula-tela-celula | Vencido, repetir e conferir | P29 |
| B4.4 | b4-sigilo-e-aliados | Vencido, repetir e conferir | P30 |
| B4.5 | b4-sem-alocacao-por-ator | Vencido, repetir e conferir | P26 |
| B5.1 | b5-prancha-em-silhueta | Vencido, repetir e conferir | P31 |
| B5.2 | b5-estados-do-predio | Vencido, repetir e conferir | P31, P32 |
| B5.3 | b5-ciclo-visivel | Vencido, repetir e conferir | P33 |
| B5.4 | b5-cadeias-produtivas | Vencido, repetir e conferir | P34 |
| B5.5 | b5-porta-livre | Vencido, repetir e conferir | P31, P34 |
| B6.1 | b6-prancha-tres-zooms | Vencido, repetir e conferir | P36 |
| B6.2 | b6-animacao-em-movimento | Vencido, repetir e conferir | P39 |
| B6.3 | b6-batalha-60x60-legivel | Vencido, repetir e conferir | P38 |
| B6.4 | b6-eventos-do-golpe | Vencido, repetir e conferir | P37 |
| B6.5 | b6-lado-local | Vencido, repetir e conferir | P40 |
| B6.6 | b6-dois-clientes | Vencido, repetir e conferir | P41 |
| B6.7 | b6-fechamento | Comprovado, preservar | P42 |
| B7.1 | b7-alvos-da-campanha | Vencido, repetir e conferir | P49 |
| B7.2 | b7-campanha-pela-interface | Vencido, repetir e conferir | P54, P53 |
| B7.3 | b7-derrotas-e-reinicio | Vencido, repetir e conferir | P54, P53 |
| B7.4 | b7-regras-novas | Vencido, repetir e conferir | P50 |
| B7.5 | b7-abertura-fecho-retratos | Vencido, repetir e conferir | P51, P52, P54 |
| B8.1 | b8-desempenho-rtx-120 | Operador, renovar medição ou régua | P55 |
| B8.2 | b8-desempenho-rtx-300 | Operador, renovar medição ou régua | P56 |
| B8.3 | b8-desempenho-rtx-1000-desenho | Operador, renovar medição ou régua | P57 |
| B8.4 | b8-desempenho-radeon-120 | Operador, renovar medição ou régua | P58 |
| B8.5 | b8-desempenho-radeon-300 | Operador, renovar medição ou régua | P59 |
| B8.6 | b8-orcamento-do-quadro | Operador, renovar medição ou régua | P56, P59, P60, P61 |
| B8.7 | b8-sessenta-minutos | Operador, primeira execução | P63 |
| B8.8 | b8-telas-e-teclado | Parcial, diagnosticar interface e validar | P43 |
| B8.9 | b8-audio | Vencido, repetir e conferir | P44 |
| B8.10 | b8-regua-alto | Operador, renovar medição ou régua | P64 |
| B8.11 | b8-regua-leve | Operador, renovar medição ou régua | P65 |
| B8.12 | b8-manifesto-da-arte | Vencido, repetir e conferir | P45 |
| B8.13 | b8-paginas-antigas | Falha, recuperar madeira e repetir | P46 |
| B8.14 | b8-hud-sem-imagem-antiga | Vencido, repetir e conferir | P47 |
| B8.15 | b8-falhas-herdadas | Vencido, repetir e conferir | P48 |

Em B1 a simulação conta com comparação determinística e medições anteriores. Não há base para uma reescrita. Em B3, atualizar as imagens antes de registrar as pranchas que reaproveitam capturas. Registrar os percursos de obra, pão e tropa sem depender de rótulos e as sete notas finais de pelo menos 8. B4 reúne terreno, vegetação, água, iluminação, relevo, névoa, câmera e interação. B5 inclui a prova complementar da pele. B8 concentra o maior risco de prazo.

## 5. Interface da partida (HUD)

| Rodada | Implementação verificada | Fotos |
|---|---|---:|
| Armazém | 28 controles, seis mercadorias destacadas | 6 |
| Dica | Faixa compacta e localização da casa | 4 |
| Quartel | Nove cartas e painel de aproximadamente 215 px | 4 |
| Abas e Cartas | Seleção destacada, 30 construções verificadas | 4 |

As 18 capturas foram conferidas em [evidências da interface](evidencias/hud-gibao/). Cada nova etapa exige antes e depois em 1366×768 e 1920×1080, inspeção e aprovação.

- **Papel e Botões, 4 h.** Melhorar pergaminhos de diálogo e opções, cantoneiras e ornamentos. Uniformizar ações secundárias. Rever ícones pequenos e armas, repouso, seleção, foco e bloqueio. Preservar couro e terracota, texto mínimo de 14 px, margens de 16 px e contraste de leitura.
- **Minimapa, 3 h.** Identificar estação, conferir estradas reais já lidas do estado, cantos, tropas, ameaças, nevoeiro, visibilidade do lado e cliques nos extremos.
- **Menu, 3 h.** Rever placa, título, hierarquia, acabamento da folha, botões e navegação por teclado. Conferir campanha, carga, ajuda, som e relação com a capa.
- **Estabilização.** Reexaminar sobreposições entre ilhas e amostras abaixo da margem. Repetir contraste, foco, teclado e movimento. Verificar recolhimento e velocidade nos limites de tempo originais. Renovar a mesa no perfil leve após a integração.

| Avaliação independente | Tela inteira | Só interface |
|---|---:|---:|
| 1ª | 1,2 | 1,2 |
| 2ª | 1,4 | 1,5 |
| 3ª | 1,4 | 1,5 |
| Após as quatro etapas | Sem julgamento | Sem julgamento |

Meta de 2,3 sem zero. Entregar somente capturas, referências e rubrica a uma sessão independente. Não entregar este relatório ao avaliador. Registrar a nota que sair.

## 6. Mundo 3D e qualidade

| Avaliação | Alto | Leve |
|---|---:|---:|
| 1ª | 1,9 | 1,9 |
| 2ª | 2,2 | 2,1 |
| 3ª | 2,1 | 2,0 |
| 4ª | 2,3 | 2,3 |
| 5ª | 2,3 | 2,3 |
| 6ª | 2,3 | 2,3 |

A sexta avaliação do código `00b4dc3d` alcançou a média mínima de 2,3 nos dois perfis e nenhuma categoria abaixo de 2. A integração posterior exige nova comprovação.

| Componente implementado | Renovar ou conferir |
|---|---|
| Terreno, água, relevo e vegetação | Evidências, contraste, leitura das paisagens |
| Iluminação | Direção das sombras, contato, chuva e seca |
| Personagens | Variedade, silhueta, ofício e identificação do lado |
| Construções e materiais | Pranchas, acabamento, taipa, telha, palha e couro |
| Animações, combate e armas | Deslocamento, reconhecimento e leitura próxima e distante |
| Efeitos | Comparar o mesmo passo com e sem enfeites |
| Câmera | Três zooms, bordas e identificação dos alvos |
| Sertão e capa | Identidade, atmosfera e personagens |

As dez cenas por perfil são vila, cadeia do pão, obra, batalha 60 × 60, forte, feira, cidade, chuva, seca e fim de partida. Há ainda quatro enquadramentos adicionais de batalha e quatro comparações sem enfeites no conjunto dos perfis. Os registros de vila e batalha preservaram a assinatura da partida e as informações com e sem enfeites. Foram conferidos 12 filmes de perto em VP9, 800×600, 25 quadros/s, e quatro filmes gerais. Essas provas são históricas.

**Acabamento opcional.** Variedade corporal, roupas e chapéus, sombras, riqueza do chão, personagens da capa e menor uniformidade da névoa laranja. Reabrir apenas com autorização e aceite próprio ou por reprovação demonstrada.

## 7. Funcionalidades e campanha

| Cobertura implementada | Validade no recorte | Evidência a renovar |
|---|---:|---|
| Prédios | 0/30 | Silhuetas, estados, obras, acesso |
| Unidades | 0/29 | Elenco, zooms, animação |
| Mercadorias | 0/28 | Casas e cadeias produtivas |
| Batalha | 0/8 | Ordens, comportamento individual e coletivo |
| Fases | 0/10 | Campanha no build e paisagens |

As oito regras militares são atirar por ordem, grupo permanente, parar/dividir/juntar, socorro, perseguição, recomposição, inteligência artificial em formação e investida por fileiras. Existem testes e casos compartilhados. Renovar economia, transporte, produção, inteligência artificial, formação, combate, rede, salvamentos, replay, vitória, derrota, objetivos, tutoriais e áudio. Comprovar o determinismo no fechamento e separar eventos sonoros de escuta humana.

| Fase | Localidade | Histórico |
|---:|---|---|
| 1 | Piancó | Vitória e derrota |
| 2 | Patos | Vitória e derrota |
| 3 | Soledade | Vitória e derrota |
| 4 | Boqueirão | Vitória e derrota |
| 5 | Campina Grande | Vitória e derrota |
| 6 | Areia | Vitória e derrota |
| 7 | Itabaiana | Vitória e derrota |
| 8 | Santa Rita | Vitória e derrota |
| 9 | João Pessoa | Vitória e derrota |
| 10 | Cabedelo | Vitória e derrota |

Há 44 capturas e um relatório de 10 vitórias e 10 derrotas sem erros. As quatro execuções completas bem-sucedidas duraram aproximadamente 7 h 14, 5 h 45, 10 h 09 e 9 h 14. A tentativa posterior à revisão da interface foi interrompida. Repetir com perfil novo, mouse e teclado pela interface, sem injetar ordens.

## 8. Problemas identificados em 6e84d80e

**Verificado.** BUGS.md não tinha bugs formalmente abertos. A inspeção encontrou dois problemas técnicos, duas investigações e um risco de infraestrutura.

1. **Texturas ausentes, alta.** Os três mapas de granito e a licença já estavam versionados. Faltavam os seis JPEGs 1k da madeira em public/textures/wood. O relatório registrou 404 para weathered_planks_diff_1k.jpg, weathered_planks_nor_gl_1k.jpg e weathered_planks_rough_1k.jpg. O código da cabana do lenhador também solicita bark_brown_02_diff_1k.jpg, bark_brown_02_nor_gl_1k.jpg e bark_brown_02_rough_1k.jpg. Recuperar os originais Poly Haven CC0 com autorização e revalidar as páginas antigas sem alterar sua aparência.
2. **Medição de movimento, média.** Em 1920×1080 o roteiro abre sem parâmetros e espera a partida por 90 s, mas a entrada abre o menu. Corrigir a entrada e manter as exigências.
3. **Mesa, média, hipótese.** A consulta imediata de visibilidade pode ocorrer durante a animação de saída. Sondas após a transição funcionaram. Reproduzir antes de atribuir defeito ao jogo.
4. **Velocidade, média, hipótese.** Indicador e simulação divergiram temporariamente. Investigar sincronização, inclusive com pausa e 1× após 3×.
5. **Espaço local, alta.** Havia cerca de 23 MB livres e 272 MB de evidências existentes. Preparar espaço para capturas, filmes e instalações sem perder arquivos.

## 9. Inventário de validação

Último registro de cada caso, sem somar repetições. As cinco provas válidas eram base, verificador, custo antes/depois e fechamentos B2 e B6. A única reprovação vigente era b8-paginas. b8-sessenta-minutos nunca rodou. Os grupos abaixo refinam a divisão anterior de 15/34/11 conforme os comandos cadastrados.

| Grupo | Casos pendentes | Tempo histórico aproximado |
|---|---:|---:|
| Verificações sem navegador | 18 | 6 min |
| Build e conferência de pranchas já produzidas | 3 | 13 s |
| Mundo, economia, interação e combate | 20 | 50 min |
| Interface, áudio, páginas, regressões | 5 | 1 h 58 min |
| Roteiro e paisagens da campanha | 2 | 43 min |
| Campanha completa | 1 | 9 h 14 min |
| Desempenho nas placas | 8 | 1 h 18 min |
| Sessão contínua | 1 | Pelo menos 1 h |
| Régua nos dois perfis | 2 | 7 min |
| **Total** | **60** | **Cerca de 15 h 16 min** |

Inclui a duração da tentativa reprovada e uma hora mínima estimada para a sessão inédita. Exclui fechamento, preparação, avaliações e repetições. b5-pele-no-build e b8-desempenho-3x são complementares e não alimentam diretamente as 53 linhas de aceite. A suíte transladada já integra o verify completo.

## 10. Desempenho no computador do operador

| Cenário | Meta | Histórico, quadros/s |
|---|---:|---:|
| RTX 3060, vila com 120 | 60 | 60 |
| RTX 3060, combate com 300 | 60 | 60 |
| RTX 3060, 600 | 45, esforço | 60 |
| RTX 3060, 1.000 só desenho | 60 | 60 |
| Radeon, vila viva com 120 | 45 | 75 |
| Radeon, combate com 300 | 30 | 45,1 |
| Radeon, 600 | Registrar | 76,4 |
| Radeon, 1.000 só desenho | Registrar | 88,9 |

São resultados de diferentes commits. O percentil 95 do tempo de processador para 300 na RTX foi 8,4 ms, abaixo dos 12 ms. A meta de esforço de 600 na RTX foi atingida historicamente e continuava como não medida no placar. Reconciliar com medição atual. Limites para todos os passes do quadro denso: 150 chamadas, 1,2 milhão de triângulos e 256 MiB de texturas.

As 11 provas locais incluem os quatro casos RTX, dois casos Radeon de 120 e 300, registro complementar Radeon, velocidade 3×, duas réguas e uma sessão contínua. Usar build de produção, 1920×1080, mesma semente, aquecimento, cinco corridas de 60 s por combinação da matriz principal. Identificar a placa real do contexto, perfil, resolução interna, zoom, fila, tempos e unidades. Preservar amostras, mediana e pior corrida. Separar 1× e 3×. A nuvem não valida as placas.

Uma hora a 3× com dez trocas pelo menu. Comparar memória, geometrias, texturas, programas, canais e elementos da página no mesmo estado estabilizado. A memória final não pode superar em mais de 10% a segunda medição nem crescer sempre. Conferir igualdade dos recursos prevista no plano.

## 11. Validação humana

O roteiro de 500 ms existe. O pacote de cenas previsto não estava presente. Preparar catálogo separado, exposição de meio segundo, máscara e opção “não sei”. Dez participantes, duas amostras por tipo e condição principal, em ordem aleatória. Registrar exposição, resposta, confusões e condição. Não preencher acertos por conta própria.

| Avaliação | Critério ou observação |
|---|---|
| Prédio e classe militar | 90% cada, 18 de 20 |
| Bando | 95%, 19 de 20 |
| Carga | 85%, 17 de 20 |
| Partida sem instruções | Autonomia e descoberta das mecânicas |
| Produção parada e ameaça | Descobrir a causa e reagir |
| Derrota | Explicar o que ocorreu |
| Dificuldade e diversão | Registrar percepção e experiência |
| Som | Clareza, equilíbrio, alertas e compreensão |

O pedido principal permite a entrega técnica com observação humana pendente do operador. Recomenda-se fazê-la antes de publicar.

## 12. Plano de 28 tarefas

Estimativas prováveis em horas. N = nuvem, O = operador, I = avaliador independente, J = jogadores. Complexidade e risco: B baixo, M médio, A alto. P0 bloqueador, P1 entrega, P2 complementar. O esforço em pessoas é contabilizado à parte. A reserva T21 é condicional.

| ID | Tarefa | Pri. | Estado | Dependência | Resp. | Complex. | Trabalho | Auto. | Risco | Aceite e evidência |
|---|---|---|---|---|---|---|---:|---:|---|---|
| T01 | Preparar espaço | P0 | Bloqueio | — | N | B | 1 | 0 | M | Capacidade disponível |
| T02 | Recuperar madeira | P0 | Ausente | T01 | N/O | M | 2 | 0,25 | M | Seis originais conferidos |
| T03 | Medição de movimento | P1 | Defeito | T01 | N | M | 2 | 0,25 | B | Seis quadros válidos |
| T04 | Mesa e velocidade | P1 | Investigação | T01 | N | M | 2 | 0,25 | A | Estados e transições coerentes |
| T05 | Decisões e ferramentas | P1 | Aprovação | — | N/O | M | 2 | 0,25 | M | Legenda e placa definidas |
| T06 | Papel e Botões | P1 | Pendente | T05 | N | A | 4 | 0,5 | A | Pares aprovados nas duas resoluções |
| T07 | Minimapa | P1 | Parcial | T06 | N | A | 3 | 0,5 | M | Estação, caminhos, interação |
| T08 | Menu principal | P1 | Parcial | T07 | N | A | 3 | 0,5 | M | Fluxos e acabamento aprovados |
| T09 | Estabilizar interface | P1 | Parcial | T03–08 | N | A | 2 | 0,5 | A | Margens, contraste, movimento |
| T10 | Julgamento da interface | P1 | Pendente | T09 | I | M | 1 | 0,25 | A | Média ≥ 2,3 sem zero |
| T11 | Provas sem navegador | P1 | Vencidas | T01 | N | M | 1 | 0,25 | B | 18 casos renovados |
| T12 | Base, isolamento, pranchas | P1 | Vencidas | Congelamento | N | M | 1 | 1 | M | Capturas atuais e comparações |
| T13 | Mundo, economia, combate | P1 | Vencidas | T12 | N | A | 1 | 2 | A | B0–B6 revalidados |
| T14 | Campanha e paisagens | P1 | Vencidas | T13 | N | M | 1 | 1 | M | Roteiro e dez cenários |
| T15 | Campanha integral | P1 | Vencida | T14 | N | A | 1 | 10 | A | Dez vitórias e dez derrotas |
| T16 | Interface, páginas e regressões | P1 | Parcial | T02–10 e congelamento | N | A | 2 | 2,25 | A | Cinco casos aprovados |
| T17 | Matriz de placas | P1 | Vencida | Congelamento | O | A | 1 | 1,5 | A | Oito registros |
| T18 | Sessão contínua | P1 | Nunca rodada | T17 | O | A | 1 | 1,25 | A | Estabilidade e dez trocas |
| T19 | Régua e filmes | P1 | Vencidos | T17 | O | M | 1 | 0,5 | M | Dois perfis completos |
| T20 | Avaliação do mundo | P1 | Pendente | T19 | I | A | 1 | 0,5 | A | Média ≥ 2,3 e mínimo 2 |
| T21 | Correções e repetições | P1 | Condicional | T10–20 | N/O | A | 4 | 2 | A | Falhas reproduzidas resolvidas |
| T22 | Preparar teste de 500 ms | P2 | Parcial | T19 | N/O | M | 1 | 0,25 | M | Pacote aplicável |
| T23 | Reconhecimento | P2 | Pendente | T22 | O/J | M | 1 | 0 | M | Respostas e confusões |
| T24 | Partida livre e áudio | P2 | Pendente | T22 | O/J | M | 1 | 0 | M | Relatório de experiência |
| T25 | Manual, créditos, relatório | P1 | Pendente | T16–21 | N | M | 2 | 0 | B | Relatório de entrega |
| T26 | Consolidar placar e progresso | P1 | Pendente | T25 | N | M | 1 | 0 | M | Registros reconciliados |
| T27 | Fechamento integral | P1 | Pendente | T26 | O | A | 1 | 4 | A | Seis comandos aprovados |
| T28 | Placar final e GitHub | P1 | Pendente | T27 | N/O | B | 0,5 | 0,25 | B | Ponta limpa e envio confirmado |

## 13. Cronograma provável

| Frente | Ativo | Automação | Entrega |
|---|---:|---:|---|
| T01–05 | 9 h | 1 h | Ambiente e diagnóstico |
| T06–10 | 13 h | 2,25 h | Interface pronta para congelamento |
| T11–16 | 7 h | 16,5 h | Provas funcionais |
| T17–21 | 8 h | 5,75 h | Hardware, avaliação e reserva |
| T22–28 | 7,5 h | 4,5 h | Pessoas, documentação e fechamento |
| **Total** | **44,5 h** | **30 h** | Acrescentar 8–12 h de avaliação humana |

## 14. Caminho crítico

Preparação → diagnóstico → Papel e Botões → Minimapa → Menu → julgamento independente. Se houver reprovação, remediar e repetir. Após congelamento autorizado, renovar provas técnicas e campanha na nuvem e validar hardware, estabilidade e régua no computador do operador. Reunir resultados, corrigir e repetir os casos afetados. Finalizar relatório e placar antes do fechamento. Campanha, acesso a placas e correções visuais são as maiores incertezas.

## 15. Fechamento definitivo

Preparar docs/propostas/relatorio-final-reconstrucao.md com alterações, como jogar, controles, campanha, requisitos, tabela de desempenho, créditos e licenças, consumo de arte, limitações, divergências, avaliações, provas, pendências humanas e envios. O manifesto registrava zero créditos nos 352 recursos. Reconciliar custos históricos à parte. O campo de envio do placar indicava 50724a69, anterior à ponta remota.

Só na etapa final, preparar Firefox, WebKit e suporte a VP9. Após os commits de documentação, usar um único commit limpo. O orquestrador `node tools/sertao/fechar.mjs` executa em série os seis primeiros comandos.

```sh
npm run verify
npm run build:sertao
npm run shot:todos
npm run determinismo -- tests/fixtures/gravacao-combate-20min.json --ate 12000
npm run test:longo
npm run selo:longo
node tools/sertao/placar.mjs --final
```

Exigir código zero. O último comando retornou 1 na auditoria. Se a ponta mudar, renovar o fechamento. Rodar verify:rapido antes de cada commit e envio em avanço direto. Conferir a ponta remota separadamente. Se um requisito continuar bloqueado após três correções distintas e medidas ou depender de algo externo, documentar a entrega parcial e a reprodução.

## 16. Decisões e autorizações à data da auditoria

- Autorizar recuperação dos seis originais, preparação de espaço, correção do movimento e diagnóstico da mesa e velocidade.
- Recomenda-se manter “Apagar roça” até testar compreensão. Comparar a placa do nome antes de decidir pela remoção.
- Obter OK a cada rodada visual. Congelamento explícito antes das provas longas. Medidas RTX e Radeon apenas no computador do operador.
- Participantes reais para avaliação humana. Publicação e troca da página padrão são decisões separadas. Nenhum gasto de créditos sem autorização.

## 17. Próximas dez tarefas à data da auditoria

1. Resolver a limitação de espaço.
2. Recuperar seis texturas originais de madeira.
3. Corrigir a entrada no roteiro de movimento.
4. Investigar recolhimento e velocidade.
5. Resolver legenda e placa do nome.
6. Finalizar Papel e Botões.
7. Finalizar Minimapa.
8. Finalizar Menu.
9. Conferir a interface nas duas resoluções.
10. Solicitar julgamento independente e decidir sobre o congelamento.

Provas sem navegador podem ser renovadas quando suas entradas estiverem estáveis. Executar uma prova por vez e versionar resultados sem provas em andamento.

## 18. Conclusão

**Verificado.** Sistemas centrais implementados, campanha completa com aprovação histórica, 352 recursos conferidos, combate, economia, rede, salvamento e resultados anteriores de desempenho favoráveis. O mundo já atingiu a meta. A nova interface aguarda julgamento.

**Hipótese.** A entrega pode exigir 44,5 horas de trabalho ativo, 30 de processamento e 8 a 12 de avaliação humana, se não ocorrerem regressões significativas.

**Falta.** Concluir acabamento, resolver problemas conhecidos e renovar a comprovação numa versão estável. Evitar novas funcionalidades durante a finalização.

## Apêndice — rastreabilidade dos 65 casos

IDs P01–P65 atribuídos para esta edição. Os nomes oficiais são os do [cadastro](../../tools/sertao/casos.json). Duração em segundos da última execução registrada, inclusive quando reprovada. Uma interrupção posterior sem registro não substitui o último resultado.

| ID | Caso | Validade em 6e84d80e | Commit | Saída | Segundos |
|---|---|---|---|---:|---:|
| P01 | b0-mesma-partida | Vencida | 433e36d5 | 0 | 303 |
| P02 | b0-isolamento | Vencida | a955ba53 | 0 | 6 |
| P03 | b0-base-registrada | Válida | c20dbc62 | 0 | 0 |
| P04 | b0-verificador | Válida | a955ba53 | 0 | 8 |
| P05 | b1-busca-igual-a-varredura | Vencida | 8c02ffe5 | 0 | 8 |
| P06 | b1-antes-e-depois | Válida | c20dbc62 | 0 | 0 |
| P07 | b2-batalhas-ate-o-fim | Vencida | 8c02ffe5 | 0 | 11 |
| P08 | b2-rede-com-ordens-da-batalha | Vencida | 8c02ffe5 | 0 | 19 |
| P09 | b2-save-e-versao | Vencida | 8c02ffe5 | 0 | 9 |
| P10 | b2-atirar-por-ordem | Vencida | 8c02ffe5 | 0 | 3 |
| P11 | b2-grupo-permanente | Vencida | 8c02ffe5 | 0 | 3 |
| P12 | b2-parar-dividir-juntar | Vencida | de973fee | 0 | 4 |
| P13 | b2-socorro | Vencida | 8c02ffe5 | 0 | 2 |
| P14 | b2-perseguicao | Vencida | 8c02ffe5 | 0 | 2 |
| P15 | b2-recomposicao | Vencida | 8c02ffe5 | 0 | 3 |
| P16 | b2-ia-em-formacao | Vencida | 8c02ffe5 | 0 | 11 |
| P17 | b2-investida-por-fileiras | Vencida | 8c02ffe5 | 0 | 2 |
| P18 | b2-bando-na-tela | Vencida | ef67e15e | 0 | 383 |
| P19 | b2-fechamento-rodado | Válida | c33819aa | 0 | 0 |
| P20 | b3-percursos-na-tela | Vencida | 4a3f7f56 | 0 | 626 |
| P21 | b3-percurso-tropa-depois-da-batalha | Vencida | ef67e15e | 0 | 361 |
| P22 | b3-resposta-aos-controles | Vencida | ef67e15e | 0 | 37 |
| P23 | b3-sem-texto | Vencida | ef67e15e | 0 | 33 |
| P24 | b3-doze-vistas-da-vila | Vencida | a955ba53 | 0 | 3 |
| P25 | b3-duas-rodadas-comparadas | Vencida | a955ba53 | 0 | 4 |
| P26 | b4-sem-alocacao-por-ator-no-navegador | Vencida | 433e36d5 | 0 | 48 |
| P27 | b4-ponte-sem-rastro-no-build | Vencida | ef67e15e | 0 | 48 |
| P28 | b4-dez-mapas-e-salas-no-build | Vencida | ef67e15e | 0 | 85 |
| P29 | b4-celula-tela-celula-no-build | Vencida | ef67e15e | 0 | 55 |
| P30 | b4-sigilo-e-aliados-no-build | Vencida | ef67e15e | 0 | 110 |
| P31 | b5-casas-no-build | Vencida | a955ba53 | 0 | 48 |
| P32 | b5-golpe-na-obra | Vencida | 8c02ffe5 | 0 | 3 |
| P33 | b5-ciclo-no-build | Vencida | a955ba53 | 0 | 43 |
| P34 | b5-cadeias-no-build | Vencida | 0ccad903 | 0 | 188 |
| P35 | b5-pele-no-build | Vencida | a955ba53 | 0 | 33 |
| P36 | b6-elenco-no-build | Vencida | ef67e15e | 0 | 86 |
| P37 | b6-golpes-no-build | Vencida | ef67e15e | 0 | 133 |
| P38 | b6-batalha-no-build | Vencida | ef67e15e | 0 | 56 |
| P39 | b6-movimento-no-build | Vencida | 00b4dc3d | 0 | 73 |
| P40 | b6-lado-local | Vencida | a955ba53 | 0 | 5 |
| P41 | b6-dois-clientes-no-build | Vencida | ef67e15e | 0 | 230 |
| P42 | b6-fechamento-rodado | Válida | c08fa96d | 0 | 0 |
| P43 | b8-telas-e-teclado | Vencida | 7cb3688d | 0 | 4751 |
| P44 | b8-som-da-partida | Vencida | 58701bc7 | 0 | 129 |
| P45 | b8-manifesto | Vencida | 58701bc7 | 0 | 3 |
| P46 | b8-paginas | Reprovada | 4535fb65 | 1 | 615 |
| P47 | b8-hud | Vencida | 58701bc7 | 0 | 207 |
| P48 | b8-falhas-herdadas | Vencida | 7cb3688d | 0 | 1367 |
| P49 | b7-alvos-sem-tela | Vencida | 58701bc7 | 0 | 141 |
| P50 | b7-regras-novas | Vencida | 58701bc7 | 0 | 7 |
| P51 | b7-roteiro-na-tela | Vencida | 58701bc7 | 0 | 471 |
| P52 | b7-paisagens-no-build | Vencida | 58701bc7 | 0 | 2109 |
| P53 | b7-campanha-sem-tela | Vencida | 58701bc7 | 0 | 146 |
| P54 | b7-campanha-no-build | Vencida | 7cb3688d | 0 | 33216 |
| P55 | b8-desempenho-rtx-120 | Vencida | 00b4dc3d | 0 | 737 |
| P56 | b8-desempenho-rtx-300 | Vencida | 00b4dc3d | 0 | 376 |
| P57 | b8-desempenho-rtx-1000 | Vencida | 4ff9376f | 0 | 347 |
| P58 | b8-desempenho-radeon-120 | Vencida | 00b4dc3d | 0 | 748 |
| P59 | b8-desempenho-radeon-300 | Vencida | 00b4dc3d | 0 | 399 |
| P60 | b8-desempenho-rtx-600 | Vencida | 00b4dc3d | 0 | 399 |
| P61 | b8-desempenho-radeon-registro | Vencida | 4ff9376f | 0 | 706 |
| P62 | b8-desempenho-3x | Vencida | 4ff9376f | 0 | 968 |
| P63 | b8-sessenta-minutos | Nunca executada | — | — | — |
| P64 | b8-regua-cenas-alto | Vencida | 00b4dc3d | 0 | 212 |
| P65 | b8-regua-cenas-leve | Vencida | 00b4dc3d | 0 | 220 |
