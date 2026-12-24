# Relatório final da reconstrução em Three.js

HEAD do fechamento, SHA no GitHub e data: PREENCHER. Este arquivo foi escrito antes do selo; os códigos de saída do fechamento estão na conversa e em `test-output/`, não aqui.

## O que mudou para quem joga

- **Página nova, `sertao.html`.** `/` e `/three.html` continuam como estavam, e a página padrão não foi trocada. A mesma partida, com os mesmos comandos, dá o mesmo resultado nas três.
- **Mundo.** Relevo tirado da geografia de cada mapa, seis solos, ruas e roçados marcados no chão, água com margem, caatinga, seca, pancadas de chuva no inverno e um vento só. O relevo é só visual: caminho, custo e combate não mudaram.
- **Casas.** Os 30 prédios, cada um com contorno próprio, da planta à ruína, com fumaça, roda e serra andando só quando o ciclo anda. Falta de insumo, pausa, espera e saída cheia se distinguem na casa e no painel.
- **Mercadorias.** As 28, reconhecíveis na mão, na pilha dentro do lote e no painel. A porta sul fica sempre livre.
- **Gente.** As 29 unidades: 14 ofícios com chapéu de palha, 9 militares e 6 da contratação com chapéu de couro de aba virada. O cavalo é articulado. A cor do bando vem sempre com uma forma: aro redondo no pé dos seus, divisa em seta no pé dos outros.
- **Batalha.** Oito regras novas (ver abaixo), com alcance, destino, ameaça, erro, fogo amigo, conversão e fome à vista.
- **Campanha.** PREENCHER com o B7.
- **Telas e som.** PREENCHER com o B8.

## Como jogar

1. `npm run dev` e abrir `/sertao.html`; ou `npm run build:sertao` e servir a pasta `dist-sertao`.
2. No menu: jogo livre, escaramuça, campanha ou sala com amigos.
3. O jogador traça ruas, marca roças e escolhe casas; os habitantes fazem o resto. Só a tropa recebe ordem direta.

| Tecla ou gesto | O que faz |
|---|---|
| `H` ou `F1` | ajuda |
| `Esc` | larga o que está na mão e fecha o que está aberto |
| `R` | estrada |
| `P`, `+`, `-` | pausa, mais rápido, mais devagar |
| Setas ou `W` `A` `S` `D`, botão do meio, `Espaço` com o mouse | anda no mapa |
| Roda do mouse | aproxima e afasta, com o ponto do cursor parado |
| Clique num soldado, ou arrastar uma caixa | escolhe o bando, ou homem a homem |
| Botão direito | marcha, ou ataca o inimigo sob o cursor; arrastar escolhe a direção da fileira |
| `Q`, `X`, `J` | parar, dividir e juntar o bando |

## O que mudou na simulação

| Bloco | O que muda na regra | Saves, gravações e salas |
|---|---|---|
| B1 | nada: só velocidade, com os mesmos resultados de antes, passo a passo | sem efeito |
| B2 | atirar por ordem; bando permanente; parar, dividir e juntar; socorro; perseguição; recomposição da fileira; ataque da IA em formação; investida por fileiras | save versão 6 (o da 5 carrega e ganha bandos na hora), gravação versão 2, sala protocolo 2 (cliente de outra versão é recusado) |
| B2 | quem monta anda na velocidade de quem monta | sem efeito no formato |
| B5 | o golpe do soldado na obra não some com o martelo do obreiro | sem efeito no formato |
| B5 | o obreiro só trabalha na rua e na roça da própria vila; planta no meio do passo não congela mais o civil | sem efeito no formato |
| B7 | PREENCHER: fuga de Vicente, portão de Januária, embarque de Cabedelo, marcos da fase | PREENCHER |

As diferenças de propósito em relação ao KaM estão em `PROGRESS.md`, com a referência de arquivo e linha.

## Medições por placa

PREENCHER com a tabela do B8 (mediana de cinco corridas de 60 s por combinação, e a pior ao lado), as metas do §6 e o teste a 3×.

## Régua visual

PREENCHER com as dez categorias, antes e depois, nos dois perfis.

## Créditos

Meshy: **0 créditos** gastos até o B6. Todos os modelos saíram do Blender local, por script versionado em `tools/sertao/blender/`. Origem, licença, triângulos e hash de cada arquivo: `public/sertao-novo/manifesto.json`. PREENCHER se houver uso até o fim.

## Limitações e divergências

- Depois de carregar um save feito no meio de uma marcha pedida em cima de uma casa que o lado não vê, a marca do destino mostra o lugar da regra.
- Em batalhas iguais, a ordem da lista de unidades dá vantagem a um dos lados. Já era assim antes da obra, e os números estão em `BALANCE_LOG.md`.
- A Radeon é medida no Chromium completo do Playwright, porque o Windows desta máquina manda o `chrome-headless-shell` para a RTX.
- PREENCHER com o que sobrar do B7 e do B8.

## Perguntas em aberto para o operador

- Na paz, a tropa parada pode atirar sozinha? Hoje pode. A recomendação está no fim de `PROGRESS.md`.
- PREENCHER.

## Pendente do operador

- **Reconhecimento em 500 ms.** Está preparado e ninguém o fez: abrir `docs/propostas/teste-500ms/index.html` e aplicar em dez pessoas. A página mostra o catálogo, expõe cada cena por meio segundo, pergunta e guarda o resultado num arquivo.
- **Uma partida sem instruções.** Ver se a pessoa descobre por que a vila parou, se consegue reagir a uma ameaça e se explica a própria derrota.
- Dificuldade percebida e diversão. Nada do que está neste relatório responde isso: as notas da régua são do agente, não de pessoas.
- Trocar a página padrão ou publicar.
