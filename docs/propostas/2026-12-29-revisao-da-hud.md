# Revisão da HUD de gibão: onde parou e o que falta

Parada em 29/12/2026, a pedido do operador, que segue a revisão de melhorias por outro caminho. Ramo: `3d/reconstrucao-sertao`.
Fotos da versão atual: `docs/propostas/evidencias/hud-gibao/`. Direção de arte: `docs/propostas/2026-12-29-direcao-de-arte-da-hud.md`. Aceites: `K-TELA-HUD-GIBAO`, `-REFINO` e `-ENTALHE`, no `BUILD_PLAN.md`.

## Notas dos avaliadores independentes (0 a 3; a skill visual-gate pede 2,3 sem nenhum zero)

| Rodada | Tela inteira | Só a interface |
|---|---|---|
| 1ª | 1,2 | 1,2 |
| 2ª | 1,4 | 1,5 |
| 3ª | 1,4 | 1,5 |

As três reprovaram. Na 3ª, a interface saiu assim: materiais 2, hierarquia 1, legibilidade 2, alinhamento 1, cobertura do mapa 1, coerência entre telas 2.

## As dez mudanças pedidas pelo 3º avaliador, por ganho visual

O lote de correções entrou depois do julgamento e ninguém de fora o avaliou.

| # | Pedido | Situação |
|---|---|---|
| 1 | Armazém: etiquetas creme iguais; destacar só o que tem estoque | Feito em parte: o zerado recua e o que existe fica claro; o número continua na mesma coluna |
| 2 | Dica recolhida por padrão, com uma frase e a casa marcada no mapa | Não feito: é regra de `src/ui/dicas.ts`, com aceite próprio |
| 3 | Quartel: recrutas em cartas claras com retrato, insumos discretos, painel de 220 px | Feito em parte: insumos sem etiqueta creme; os recrutas seguem em couro e o painel tem 302 px |
| 4 | Botão de recolher em cima do conteúdo, em 1366 | Feito |
| 5 | Número dos recursos maior, em serifa; zero que trava obra em outra cor | Feito |
| 6 | Menu: letra maior, placa mais larga que os botões, furos da folha | Feito |
| 7 | Ferramentas em 1366: ícone em cima do texto; "Apagar" no lugar de "Apagar roça" | Ícone ao lado, porque em cima ficava minúsculo; o nome não mudou |
| 8 | Fala e Opções: papel rasgado, arabesco em baixo-relevo, cantoneira maior; fala mais curta | Só a fala encolheu |
| 9 | Abas juntas, com a ativa fundida ao painel e volutas nas pontas | Vão menor; falta fundir a ativa e as volutas |
| 10 | Minimapa: tom da estação, estradas, arabesco nos cantos | Mata e ruas entraram; faltam o tom da estação e o arabesco |

Outros achados dele: papel liso demais, cantoneira das cartas pequena, botão secundário com três formas, arma ilegível a 25 px.

**Não é da HUD e segura a nota da tela inteira:** sombra sem direção no mapa, gente com o mesmo corpo e chapéu, cangaceiros de blocos na capa, névoa laranja uniforme, chão lavado.

**O que ele mandou não copiar da referência:** relógio "Rosa · 0:44", caixa alta em rótulo pequeno, volutas e sóis da folha dentro da partida, moldura ornada em barra de vida pequena.

## Medidas da versão atual

- Cobertura em 1366×768: 35,8% com a construção aberta e 41,0% com as estatísticas. Pior contraste: 5,3:1 em 1366 e 5,1:1 em 1920. Nenhuma letra abaixo de 14 px.
- Ferramentas em `tools/sertao/hud/`: `servir.mjs` (deixar aberto), `medir.mjs`, `contraste.mjs`, `fotos.mjs` e `montar-kit.sh` (precisa do Blender; o kit foi feito no 5.2.6). O `montar-kit.sh` reúne os comandos usados na sessão, mas nunca rodou inteiro neste formato.
- A HUD mora em `src/three/sertao/interface/` (`gibao.css`, `arrumacao.ts`, `arte-do-minimapa.ts`); as peças, em `public/sertao-novo/gibao/`, saem de `tools/sertao/blender/gerar_hud.py`. `src/ui/` também serve `/` e `/three.html`, que não podem mudar.

## Provas

- **Valem sobre a versão atual:** `b8-manifesto`, `b8-hud`, `b8-som-da-partida`, `b7-regras-novas`, `b7-alvos-sem-tela`, `b7-campanha-sem-tela`, `b7-roteiro-na-tela`, `b7-paisagens-no-build`.
- **Interrompida, sem resultado:** `b7-campanha-no-build` (a campanha inteira pela interface). Parou na fase 1; as evidências em `evidencias/campanha/` são de antes da HUD nova.
- **Não refeitas:** falhas herdadas e telas com teclado. Medidas da RTX e da Radeon só valem no computador do operador e ficaram antigas com a HUD nova.
- Qualquer mudança na HUD derruba as provas de tela. Vale refazê-las uma vez só, depois da revisão.
