# RV55 — Reconhecer a milícia e encontrar Vicente

Referências usadas nesta sessão: [fachadas RV52](../RV52/fachadas.webp) e [partidas RV54](../RV54/estudo.md). Sem o ZIP original, a comparação é com as capturas do projeto. A telha, a terra, o couro e a identificação de equipe seguem a mesma paleta.

## Enquadramento e luz

[Boqueirão](04.webp) · [Campina Grande](05.webp) · [Itabaiana](07.webp)

Mudamos o ângulo da câmera nas vilas compridas e baixamos a inclinação na abertura sem vila. A luz simula claros entre nuvens por coordenadas do mundo. O contraste se perde gradualmente ao fundo e a chuva reduz o efeito. A milícia recebe menos variação para manter a leitura da equipe.

## Personagens

Os perfis da milícia são variações esculpidas proceduralmente sobre uma base comum. Projeção do abdome e mandíbula, panturrilhas, cintura, ombros, postura e roupa variam. Preservamos a arma, o esqueleto e a topologia dos modelos originais. A ponta do lenço acompanha o vento também na passagem de sombras. Estas variações não equivalem a novos personagens modelados do zero.

![RV54 acima, RV55 abaixo](perfis.webp)

[Seleção e marcha em cinco instantes](marcha.webp)

## Localizar Vicente sem revelar a movimentação inimiga

O [posto](posto.webp) é um ponto público da missão 07. O indicador de retorno usa a direção projetada e a distância em linha reta até o militar aliado mais próximo do posto. [Voltar à tropa](retorno.webp) move a câmera sem emitir ordem de marcha. A direção não representa uma rota transitável.

[Identificação de Vicente](vicente.webp) em um teste controlado. Em cópia da partida, posicionamos um aliado junto ao posto e marcamos o entorno como explorado para exercitar o encontro sem jogar a missão inteira. A etiqueta consulta a visibilidade local do cavaleiro inimigo. O estado modificado existe apenas no navegador do teste. As capturas de abertura usam as missões originais.

## Pareceres independentes

| Estudo | Visual | Arte | Observação |
| --- | --- | --- | --- |
| 1 | 18/30 | 6/10 | A placa destaca o posto, mas as roupas se repetem e falta contraste entre planos. |
| 2 | 20/30 | 6,7/10 | Melhor leitura de materiais e pessoas. Há espadas sobrepostas e falta orientação ao focar o posto na névoa. |
| 3 | 19/30 | 6,3/10 | A composição da feira chegou a 3/3. Os discos nos pés e braços sobrepostos prejudicam a leitura. |

A última avaliação deu 1/3 em luz e legibilidade, 3/3 em composição e 2/3 nos outros sete critérios. Cada rodada teve um avaliador diferente. A variação de nota pode refletir diferenças de julgamento. A meta de 27/30 e 8,5/10 permanece aberta. A orientação de retorno não mostra um trajeto por terreno desconhecido. Evitamos representar uma estrada ou passagem inexistente.

## Validação

Build de produção. Chromium com WebGL2 via SwiftShader e fonte externa bloqueada. Aberturas em 1366 × 768 e 1920 × 1080. Os hashes iniciais de 04, 05 e 07 coincidiram com a RV54 em ambas as resoluções. Em 1366 × 768, o nome esteve ausente no posto oculto, o retorno recentrou a câmera e a etiqueta apareceu uma vez no encontro controlado. A marcha de oito soldados preservou 36 px entre o centro do destino e o painel. Um teste de sigilo excedeu cinco segundos durante capturas simultâneas. A verificação rápida passou na repetição sem alterar o limite. Sem medição de GPU física ou campanha completa.
