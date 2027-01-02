# RV57 — Guarda, coberturas e reflexos na chuva

Referências disponíveis no repositório — [fachadas da RV52](../RV52/fachadas.webp) e [cenas da RV56](../RV56/estudo.md). A comparação usa essas imagens, sem nova consulta ao ZIP original.

## O que conferir

- [Boqueirão](04.webp), [Campina Grande](05.webp) e [Itabaiana](07.webp) mostram a abertura em 1366 × 768.
- [Guarda](guarda.webp) mostra os passos 1, 13 e 25. O antebraço gira em torno do cotovelo animado junto da mão e da arma durante a espera. O braço livre responde com atraso e o lenço acompanha o vento.
- [Marcha](marcha.webp) mostra a seleção de u17 a u24 e a ordem até o passo 17. O pulso de luz marca o destino sem calcular um caminho pelo território desconhecido.
- [Chuva e seca](clima.webp) mostram a mudança de luz, umidade e contraste atmosférico. A máscara de descoberta continua limitando a visão.
- [Fachadas](fachadas.webp) reúne lenhador, estábulo, engenho e forja de armas. Para comparar as quatro construções na mesma luz, a captura usa uma cópia do estado da missão 05 com os tipos substituídos apenas na apresentação. O telheiro do lenhador tem uma água. Os outros três telhados têm quatro.
- [Poças](reflexos.webp) compara essa mesma montagem sob chuva, primeiro sem a amostra refletida e depois com ela. A câmera invertida usa um alvo de 448 × 252 e o lote de casas que inclui também objetos do cenário e mercadorias. O passe não desenha a tropa e fica desligado no seco. A resolução e a máscara de barro limitam a nitidez.

## Avaliações independentes

Cada rodada teve um avaliador diferente. As notas são julgamentos das sequências capturadas e não medem a fluidez em tempo real. A galeria mostra a última versão.

| Rodada | Visual | Arte | Parecer |
|---|---:|---:|---|
| 1 | 22/30 | 7,3 | Boa composição e luz. Contornos azuis nas poças e hachuras fortes. |
| 2 | 23/30 | 7,7 | Solo, materiais e composição com 3. Lâminas se confundiam com braços. |
| 3 | 23/30 | 7,7 | Melhor leitura das pessoas. Reflexos fracos e destino dependente do círculo. |
| 4 | 24/30 | 8,0 | Composição, materiais, luz e cor com 3. Silhueta, leitura, solo, pessoas, profundidade e movimento com 2. |

**Aceite visual pendente.** A última rodada abriu os braços da guarda, reforçou os reflexos e iluminou o ponto de chegada. Ainda há sobreposição entre capas e braços, dependência do anel branco e repetição dos gestos. O próximo passo recomendado é separar as poses no esqueleto de origem, com clipes próprios de vigia e transição para a marcha. Comparar em vídeo à escala de jogo, inclusive com a tropa agrupada.

## Verificação

Build do sertão em Chromium com WebGL2 por software e fontes externas bloqueadas. Em 1366 × 768 e 1920 × 1080 os hashes iniciais de 04, 05 e 07 são respectivamente `b4ef730f8ef2c65d`, `55740358ac5be864` e `d3a9445fbca60bd3`. Acompanhamento da marcha até o passo 42. Sem medição em GPU física ou campanha completa.

Os 20 testes focados de geometria e edifícios passaram após regenerar os quatro GLBs, sem mudar os critérios da rv19. O novo teste cobre a ausência do passe no seco, isolamento da tropa, inversão da câmera e restauração do renderizador em falha.
