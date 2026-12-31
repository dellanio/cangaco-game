# RV15 · Cinco prioridades visuais

Base da comparação em e1ad266, na branch 3d/refinamento-visual-pianco. A auditoria RV14 descreveu prioridades em texto corrido. A revisão agrupa as correções de leitura num quinto item.

| Frente | Diagnóstico e decisão | Como conferir |
|---|---|---|
| Luz | A câmera vê a pessoa à frente da sombra. K-ARTE-LUZ-E-TAIPA exige sol ao sul e veda componente leste-oeste. A sombra direcional continua sob responsabilidade da luz. A mancha de contato usa o mesmo quadrilátero, estendido para o norte, com penumbra e atenuação na chuva. | Compare ref.png e ab6.png em volta das botas e construções. A ausência de projeção oblíqua é deliberada. |
| Vila | O chão puxava para o oliva. A nova cor aquece a terra. A inclinação das normais modula as faces dos telhados, e a altura separa a cumeeira da base. | A vila no passo 29.010 conserva câmera e zoom. Compare galpão, forno e palha. |
| Boqueirão | Na tela menor a vila já atingia 22 px por célula. O novo cálculo para vilas alongadas reserva o topo para a barra e considera a largura do minimapa e dos avisos. | A câmera muda na abertura. A mesa começa recolhida. A posição é calculada só com o patrimônio local. As áreas sem visão continuam ocultas. |
| Solo e vegetação | A faixa de sedimento acompanha o nível da água. A margem recebe mais juncos, o milho adulto tem apoio no chão e leve variação de giro, e o tronco seco tem base mais escura. | Confira o açude, a plantação a leste e a árvore abaixo da lavoura. Não há mudança de ocupação. |
| Leitura | O relógio cobria um canto do mapa. Fica acima dele. Aumentou o contraste do estoque. Na luta com mesa recolhida e na grade aberta, a barra vai para a esquerda quando não há objetivos ali. Na segunda rodada variam largura e postura com a mesma transformação na carga e na arma. | Verifique mapa e estoque na vila e na batalha. Nos passos 57 a 62 observe a infantaria. A cor de equipe e o instante de ataque permanecem os da partida. |

## Comparação no Chromium com SwiftShader

| Cena | Tela | Chamadas RV14 → RV15 | Triângulos RV14 → RV15 |
|---|---|---|---|
| Vila | 1366 × 768 | 15 → 15 | 142.552 → 142.744 |
| Vila | 1920 × 1080 | 15 → 15 | 183.976 → 184.168 |
| Combate | 1366 × 768 | 12 → 12 | 180.460 → 180.460 |
| Combate | 1920 × 1080 | 13 → 13 | 216.148 → 216.412 |
| Boqueirão | 1366 × 768 | 11 → 11 | 93.813 → 102.009 |
| Boqueirão | 1920 × 1080 | 11 → 11 | 104.241 → 104.289 |

O perfil leve foi usado nos seis pares. A mudança no recorte de Boqueirão também muda os setores visíveis. O navegador identificou o canvas como destino nos 24 pontos testados, um pixel para dentro dos quatro cantos. A distância vertical entre mostrador e mapa foi 14 px e 15 px. A fonte externa opcional não carregou. O teste não mede o uso em dispositivo de toque físico.

No perfil alto em 1920 × 1080, os controles isolados substituíram as normais pelas geométricas (ab2), desativaram a recepção de sombras direcionais (ab5) e removeram a extensão da mancha (ab6). O quadro de volta (ab0) diferiu de ref.png em 16 dos 2.073.600 pixels. As diferenças ficam em uma área de 16 × 35 pixels junto aos controles de tempo, com variação máxima de um nível por canal. Contagem de pixels diferentes por controle, respectivamente 1.142.035, 63.618 e 53.806. A primeira rodada tinha 38.632 pixels diferentes em ab6. A área alterada mede a presença do efeito. A qualidade é julgada à parte.

Os caminhos em pares.json e controles.json são relativos ao pacote de evidências. A sequência de 100 ms por passo mede o tempo simulado. As imagens não demonstram FPS, fluidez em GPU física ou a leitura tática sob pressão. Os resultados visuais são independentes da verificação funcional. Nenhum arquivo da simulação, mapa, gravação ou rede foi alterado.

## Parecer independente

As três leituras da RV15 somaram 19, 18 e 22 pontos de 30. A RV14 havia recebido 20. Cada avaliador viu as imagens e a referência sem as notas anteriores. As notas são julgamentos distintos e variam entre avaliadores. O limite do projeto é 23 pontos, sem zeros, sem P0 ou P1 e com aprovação das técnicas aplicáveis.

O primeiro retorno levou à redistribuição do estoque, à inclinação do tronco e à revisão das manchas. O segundo apontou halos, repetição de chapéus e margem contínua. O terceiro passe reduziu o núcleo de contato, variou as abas e o couro conforme a pessoa e quebrou a faixa escura na água. A posição do sol e os eventos da simulação foram preservados.

- **3/3** — Mesmo com o painel de recursos à esquerda, o açude acima da rua, o armazém de duas cumeeiras e a faixa de lavoura abaixo recompõem a hierarquia e a escala da vila da referência.
- **2/3** — O dorso dos cavalos se destaca entre os combatentes, mas de longe os tipos de infantaria se reduzem ao mesmo chapéu sobre os ombros e as armas quase somem.
- **2/3** — A palha fosca, as tábuas estriadas e o barro do forno se diferenciam, mas as telhas da oficina junto ao açude perdem os brilhos individuais e o relevo da cerâmica da referência.
- **2/3** — As sombras das bandeiras caem à direita e os beirais escurecem as fachadas, mas o forno e os trabalhadores projetam sombras curtas e difusas em comparação com o sol oblíquo da referência.
- **2/3** — Os atiradores recuados disparam enquanto a primeira fila golpeia em fases diferentes, mas os dois cavaleiros à direita se sobrepõem a ponto de fundir as montarias.
- **2/3** — Sulcos, torrões e cascalho têm escala coerente com os moradores, mas a faixa escura contínua da margem inferior do açude substitui as transições entre lama, capim e água da referência.
- **2/3** — As escarpas e a sobreposição das copas delimitam o campo de batalha, mas as casas ao fundo têm pouco volume e as sombras curtas separam menos os planos que na referência.
- **2/3** — O barro avermelhado, a palha dourada e a água azul-esverdeada recuperam a paleta da vila, mas os lados iluminados e sombreados da rua têm tons de areia muito próximos.
- **3/3** — Nos seis quadros de passo0 a passo5, o cavalo branco isolado à direita alterna a passada e oscila a cauda enquanto a dupla abaixo muda de rumo e os disparos surgem em tempos distintos.
- **2/3** — O objetivo de resistir a seis investidas e a casa a ligar ao armazém são identificáveis de imediato, mas a localização da tarefa depende do marcador de interrogação e do aviso textual.

## Verificação funcional

O comando `npm run verify` terminou com código 0. A validação registrou 39 arquivos e dez fases sem erros. Cada suíte passou em 510 arquivos. Na normal foram 3.655 aprovações e 53 casos ignorados. Na transladada foram 3.651 aprovações e 61 ignorados. Os novos testes de abertura cobrem as duas resoluções. A execução usou o caminho local dos navegadores do Playwright e `NODE_OPTIONS=--dns-result-order=ipv4first` para o servidor de teste. Não se alterou nenhum limite da suíte.
