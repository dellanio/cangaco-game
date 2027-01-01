# Piancó · Rastreabilidade da revisão visual

A revisão usa como base a RV18 (fef4e3f). As evidências de execução e os pareceres visuais têm escopos distintos. O histórico está em progresso.md. Os identificadores da tabela remetem ao plano da branch.

| Etapa | Escopo e resultado | Evidência ou limite |
|---|---|---|
| RV00 | Inventário e motor conferidos. Three.js 0.180.0, WebGL 2, Vite. | arquitetura.md, inventario.md e manifesto. |
| RV01 | Preservar arrasto nos quatro sentidos, 12 ou 13 selecionados, construção e estradas. | Prova anterior em progresso.md e regressões de ponteiro e seleção. |
| RV02 | Preservar ajuda, foco, Partida, falas e rolagem. | Provas anteriores. Falta leitura humana em partidas prolongadas. |
| RV03 | Ajustar contraste, separação de quantidades e quebra nos 28 recursos. | RV25, grade real e ensaio de seis dígitos. |
| RV04 | Preservar a patrulha da capa e a anatomia da arte aprovada para comparação. | capa.md. Nenhuma substituição de imagem neste ciclo. |
| RV05 | Preservar luz, serras, igreja e área reservada ao menu. | Arte da capa mantida. A avaliação de jogo não reavalia a capa. |
| RV06 | Variar silhuetas, chapéus, lenços, montarias, couro e tecido. | RV20 e testes do esqueleto. Sem escultura facial nova. |
| RV07 | Animar focinho e cauda, variar golpes, preservar mira e apoio. | RV21. A sequência não mede FPS nem prova ausência de deslizamento em todas as cargas. |
| RV08 | Revisar o catálogo e remodelar seis oficinas com mudanças em três níveis. | RV19. Testes de lotes, danos e estados. Não há foto individual de cada estado de cada prédio. |
| RV09 | Tratar baixadas, crosta de barranco, margem, cristas e vento no açude. | RV22. Passabilidade e regras climáticas inalteradas. |
| RV10 | Avaliar doze técnicas na câmera de jogo e manter o sol da simulação. | RV23 e RV27. Sete controles e cinco exclusões com motivo específico. |
| RV11 | Abrir o mapa entre objetivos e mesa. Verificar dez cenários e desfechos. | RV24. Estados de campanha gerados por estratégia e carregados separadamente no cliente. |
| RV12 | Conferir interface Gibão, estoque, objetivos, marcadores, jornal e controles. | RV25. Menus secundários preservados, sem inspeção humana exaustiva. |
| RV13 | Perfis, saves, rede, campanha, orçamento e regressões. | RV26. GPU física e estabilidade de longa duração ainda dependem de aparelho. |
| RV14 | Aplicar o protocolo mais recente do starter sem fornecer notas passadas ao avaliador. | RV27. O resultado é o parecer gerado, sem arredondamento para cima. |
| RV15–18 | Preservar o núcleo local, telhas curvas, recortes, leitura do bando e máscaras dos juncos. | Arquivos históricos e comparativos da RV18. |
| RV19 | Pedreira com oitão, cavalete do lenhador, coberturas da fazenda, moenda e cocheira, alpendre da oficina de armas. | Fontes Blender e seis GLBs. Ícones originais mantidos. |
| RV20 | Diferenciar ombros, copa do chapéu, queda do lenço e pelagem. | Shader de gente. Sem novo esqueleto ou ID. |
| RV21 | Alternar golpes montados e aplicar gestos do animal ao reunir as poses. | Testes dos cascos, sela, instante e repetição do ciclo. |
| RV22 | Conter reflexos nas rajadas, expor o lodo, variar capim pela altura e modular encostas. | Comparação fixa e controles do perfil alto. |
| RV23 | Separar apoios da sombra do telhado, variar manchas e recuperar vigas na sombra. | Atlas com duas regiões e teste de isolamento. Movimento das peças móveis continua aproximado. |
| RV24 | Reservar espaço vertical em Soledade e Santa Rita e preservar limites de zoom. | Projeção nas duas larguras e galeria. |
| RV25 | Manter quantidades legíveis e afastar a pausa da chaminé da forja. | Testes da mesa e controles no ponto de clique. |
| RV26 | Confrontar a RV18 com o candidato e verificar desfechos de todas as missões. | desempenho.md e simulacao.json. A execução no navegador usa SwiftShader. |
| RV27 | Revisão independente de tela inteira, movimento e realismo. | Parecer e folha de notas em evidencias/RV27. |
| RV28 | Consolidar histórico, relatório, verificações e jogo para teste local. | A entrega na branch mantém a aprovação do operador em aberto. |


23/30, resultado PASS na rubrica visual. Arte 7,7/10. Aceite do operador em aberto. Das doze técnicas, 7 aprovadas, 0 reprovadas e 5 sem aplicação nesta câmera. Verificação completa aprovada. Mundo original com 3682 testes aprovados e 53 ignorados. Mundo transladado com 3678 aprovados e 61 ignorados. WebGL 2 no Chromium com SwiftShader. Acesso à fonte externa indisponível no ensaio. Sem medição em GPU física ou teste humano prolongado. As estratégias percorrem a simulação e o navegador carrega os estados registrados. Os desfechos fotografados não comprovam uma partida inteira por gestos.
