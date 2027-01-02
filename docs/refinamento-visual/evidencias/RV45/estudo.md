# RV45 · Abertura da campanha

**Aprovação visual pendente.** Mantivemos a referência da vila e a de madeira do Armazém. A RV45 modifica a apresentação. As distâncias entre postos, o alcance da visão, o sol ao norte e a posição das unidades seguem as regras anteriores.

## Comparação com a RV44

Cada prancha traz a RV44 (8341306) acima e a terceira rodada da RV45 abaixo. Entradas reais das fases após fechar o diálogo, sem posicionar a câmera para a foto.

| Prancha | O que mudou | Limite observado |
|---|---|---|
| [04 Boqueirão](04.webp) | O açude, o casario e as tropas cabem no enquadramento de abertura. O papel recebe cor pela máscara de exploração. | As três áreas continuam separadas. |
| [05 Campina Grande](05.webp) | A câmera prioriza o núcleo local. O botão lateral leva à feira distante. | A feira deixou de aparecer no mesmo quadro inicial. |
| [07 Itabaiana](07.webp) | Os dois grupos militares permanecem em quadro. Os números e as placas indicam os lugares do roteiro. | A posição atual do adversário permanece oculta. As placas indicam direção, sem calcular caminho. |

[Campina Grande no passo 650](feira.webp) · [Seis quadros da rua](rua.webp)

A abertura agrupa pontos locais próximos e aproxima o núcleo se ele reunir pelo menos 80% dos pontos da vila. A tropa sem vila conserva todas as formações. A câmera continua livre. Os sulcos do papel vêm de ruído. A cor da orla depende da máscara conhecida, sem buscar dados do terreno oculto. No mesmo lote de sombras, o tronco ganhou contato separado da projeção da copa. O tamanho da projeção depende do porte e da elevação solar. A luz lateral das fachadas é indireta.

## Três avaliações independentes

Cada avaliador recebeu as imagens da sua rodada e referências, sem as notas anteriores. A nota de arte é separada da soma. A variação entre avaliadores não mede por si só o efeito de cada alteração.

| Critério | 1 | 2 | 3 | Observação da terceira rodada |
|---|---:|---:|---:|---|
| Composição | 1 | 1 | 1 | Os agrupamentos aparecem isolados em 04 e 07. |
| Silhueta | 2 | 2 | 2 | As coberturas se distinguem. Vários civis dependem da carga e da cor. |
| Materiais | 2 | 2 | 2 | O desgaste e as ferragens perdem força à distância. |
| Luz | 1 | 1 | 1 | A projeção ainda parece curta em parte da mata. |
| Pessoas | 3 | 3 | 2 | Carregadores se cruzam e às vezes se sobrepõem. |
| Chão | 2 | 2 | 2 | A umidade se distingue pouco da terra seca. |
| Profundidade | 1 | 2 | 1 | Em 04 os planos visíveis conservam contraste parecido. |
| Cor | 2 | 2 | 2 | Na estação chuvosa predomina o verde. |
| Movimento | 2 | 3 | 2 | A marcha alterna com espera e trabalho. |
| Leitura | 1 | 1 | 1 | O minimapa ainda oferece pouco contexto para os postos remotos. |
| **Total** | **17** | **19** | **16** | Meta de 27/30 pendente. |
| **Arte** | **7,0** | **6,5** | **6,5** | Meta de 8,5/10 pendente. |

A primeira rodada alterou a abertura, o papel, as sombras, o relevo das fachadas e o agrupamento do capim. A segunda acrescentou luz lateral, perspectiva atmosférica do solo, selos no minimapa e setas. A terceira incluiu placas acionáveis para destinos laterais, transição mais clara do papel e continuidade da sombra do caule. A recomendação é comparar alternativas de implantação da vila em protótipo separado antes de alterar a campanha.

## Verificações

Cliente Three.js 0.180.0 compilado, Chromium com WebGL 2 via ANGLE/SwiftShader, 1920 × 1080. A fonte externa foi bloqueada durante a captura. Em 1366 × 768, testei os cliques no açude, na feira e no posto, conferindo a mudança de câmera. O teste compacto inclui a atualização das placas na troca de fase. Não houve teste de troca entre dois saves. A verificação rápida passou em 410 testes de 58 arquivos.

Hashes, passos, gestos, postos e ruas coincidiram nas oito comparações com a RV44. O contador abaixo é da última passagem de desenho e não mede tempo de GPU.

| Cena | Passo | Hash | Chamadas RV44 → RV45 |
|---|---:|---|---|
| 04 | 0 | b4ef730f8ef2c65d | 11 → 11 |
| 04 | 25 | a825f5761cc5bc6d | 11 → 11 |
| 05 | 0 | 55740358ac5be864 | 12 → 10 |
| 05 | 650 | 0c89eb6748415a19 | 16 → 13 |
| 05 balcões | 650 | 0c89eb6748415a19 | 13 → 13 |
| 07 | 0 | d3a9445fbca60bd3 | 7 → 7 |
| 07 | 25 | 48c1733475f49b61 | 7 → 7 |
| 07 mata | 25 | 48c1733475f49b61 | 7 → 7 |

A rua de 05 foi solicitada de (14,61) a (29,61) e de (29,62) a (31,62). A sequência cobre os passos 652–662 a cada 200 ms. Não mede fluidez contínua. São trechos das missões. Sem pares isolados para as doze técnicas de realismo, há evidência parcial de ruído, oclusão e penumbra. Normais, rugosidade, translucidez, reflexos, cáusticas, Fresnel, névoa volumétrica, bloom e mapeamento de tons não foram certificados.
