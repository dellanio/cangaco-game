# Plano: modo multiplayer (1x1 primeiro, até 4 depois)

Pedido do operador (2026-10-18): "montar um planejamento para a construção do modo multiplayer. A ideia inicial é 1x1,
mas futuramente, se não pesar muito, permitir até 4 jogadores."

As decisões do operador estão na seção 6 (2026-10-18). A especificação para construir está em `docs/specs/multiplayer/`, e os itens (fase J) já estão no `BUILD_PLAN.md`.

## 1. O modelo: lockstep de comandos

Cada máquina roda a simulação inteira. Pela rede só passam os **comandos** dos jogadores, nunca o estado. Todos aplicam
os mesmos comandos no mesmo tick e chegam ao mesmo estado. É o modelo dos RTS clássicos (Age of Empires, StarCraft, o
KaM Remake) e o único que cabe num RTS com centenas de unidades: mandar o estado a cada tick custaria megabytes por
segundo; mandar comandos custa alguns bytes por clique.

**O projeto já nasceu para isso.** As três invariantes do CLAUDE.md §2 são exatamente o que o lockstep exige:

| O lockstep exige | O que já existe (conferido no código) |
|---|---|
| tick fixo | 10 Hz, `data/time.json`; acumulador em `src/laco.ts:81-104` |
| a entrada só por comando | 23 tipos em `src/sim/commands.ts`; todo clique passa por `sessao.enviar` (`src/main.ts:184`) e cai numa fila drenada por tick (`src/sessao.ts:43-60`) |
| aleatório igual em todas as máquinas | RNG semeado no próprio estado (`GameState.rng`, mulberry32); nada de `Math.random`/`Date.now` em `sim/` |
| a IA também determinística | `sistemaDaIA` roda dentro do `step` (`src/sim/tick.ts:245`), na ordem fixa dos lados |
| estado serializável | `src/sim/save.ts` |

## 2. O que falta (as lacunas, medidas)

1. **O comando não diz de quem é.** Nenhum dos 23 tipos carrega o lado do autor. `PlaceBlueprint` põe o prédio sempre
   no `LADO_DO_JOGADOR` (`src/sim/systems/build.ts:51`); `MoveUnits` não confere de quem é a tropa (quem filtra é a UI,
   `src/main.ts:256,287`). No multiplayer, o lado do autor entra no envelope do comando e **a sim** recusa mexer no que
   não é dele.
2. **"O jogador" é uma constante.** `LADO_DO_JOGADOR = 0` aparece ~55 vezes em `src/sim` (mais em `nevoa.ts`,
   `selectors.ts`, `systems/fase.ts`, `partida.ts`, `quartel.ts`). Ela vira duas coisas: dentro da sim, um parâmetro (o
   lado do comando, o lado da névoa); fora dela, o "lado local" de cada máquina, que só a tela e a UI usam.
3. **Matemática que pode divergir entre navegadores.** `Math.cos` e `Math.hypot` **não** têm resultado garantido igual
   entre motores (V8 no Chrome/Edge, SpiderMonkey no Firefox, JavaScriptCore no Safari); `Math.sqrt` tem (é IEEE,
   arredondamento exato). São só 5 chamadas, todas em combate e marcha (`src/sim/combate.ts:128,153,156`,
   `src/sim/systems/marcha.ts:56`), mas uma delas decide se o tiro acerta. Trocam-se por `sqrt` e por comparação sem
   trigonometria (ou tabela fixa). Diferença de um bit no acerto de uma flecha vira, 10 minutos depois, duas partidas
   diferentes.
4. **Não há hash do estado, nem gravação de comandos.** Existe hash só dos dados e do mapa. Sem hash periódico, uma
   divergência (desync) aparece como "a tropa dele está num lugar e a minha noutro", sem como achar o tick.
5. **A névoa e a vitória assumem um humano.** A névoa tem estrutura por lado, mas só o jogador ganha entrada
   (`src/sim/nevoa.ts:248,263`); a vitória é "o jogador caiu / todos os lados da IA caíram" (`src/sim/partida.ts:36-43`).
6. **Não há rede.** A única dependência é o Phaser.

## 3. As fases

Cada fase fecha sozinha, com aceite verificável sem humano olhando (como o resto do projeto). As fases M0 a M3 **não
precisam de rede** e já servem ao jogo solo.

### M0 — Gravação de partida e hash do estado (vale para o solo também)
- O laço grava `(tick, comandos)` de toda a partida; um `replay` roda a sim de novo a partir da semente e da gravação.
- Um hash do estado (FNV-1a sobre a serialização canônica) a cada N ticks.
- **Aceite:** uma partida jogada por roteiro, gravada e reproduzida, dá o mesmo hash em todo checkpoint; e a mudança de
  um comando gravado muda o hash (a guarda acusa).
- **Ganho imediato:** relato de bug vira um arquivo de replay, e o "não reproduzo" acaba.

### M1 — O comando com autor, e o lado como parâmetro (sim)
- Envelope `{ lado, comando }`. A sim confere a posse: tropa, prédio e distribuição só do próprio lado.
- `LADO_DO_JOGADOR` sai das regras da sim (fica como padrão do jogo solo). A névoa ganha entrada por lado humano.
- **Aceite:** num `step` com dois lados humanos, cada um constrói, treina e marcha só o que é seu; o comando com lado
  alheio é recusado; o jogo solo dá o mesmo hash de antes (o replay do M0 é a prova de não-regressão).

### M2 — Determinismo entre navegadores
- Troca das 5 chamadas de `Math`; revisão das ordenações (`sort` de string sem comparador é estável e igual em todos
  os motores, mas a revisão confirma) e da ordem de iteração.
- **Aceite:** o mesmo replay roda no Chromium, no Firefox e no WebKit (os três vêm com o Playwright, que o projeto já
  usa) e o hash bate em todos os checkpoints, numa partida de 20 min de jogo com combate.

### M3 — Dois jogadores no mesmo processo (sem rede)
- Um transporte "de mentira" liga duas sessões na mesma página: cada uma manda seus comandos para a outra, com atraso
  de entrada (os comandos do tick T valem no tick T+2, ou seja, 200 ms, que num RTS não se sente).
- **Aceite:** duas sessões, cada uma com seu lado, jogam 10 min por roteiro e terminam com o mesmo hash; com um atraso
  artificial de rede, o jogo espera em vez de divergir.

### M4 — Rede e sala (o 1x1 jogável)
- Um servidor pequeno de **retransmissão** (Node + WebSocket): ele não decide nada da partida, só ordena e repassa os
  comandos e marca o tick. O mesmo servidor entrega o jogo (o build do Vite), então jogo e sala ficam num endereço só.
- **A sala por link (pedido do operador, 2026-10-18).** Quem quer jogar aperta "Criar sala" e recebe um endereço
  próprio, `https://<domínio>/sala/4F2K`, com um botão "Copiar link". Manda o link aos amigos (WhatsApp, Discord);
  quem abre cai direto na sala, só escolhe um nome e entra. Na sala:
  - o **dono** (quem criou) escolhe o mapa e o tamanho (1x1 agora; até 4 no M6) e começa a partida quando todos
    estiverem prontos;
  - cada **vaga** é "aberta" (espera um humano pelo link), "IA" (fácil/médio/difícil) ou "fechada" (decisão do
    operador: o jogador escolhe humano ou IA em cada vaga);
  - cada jogador escolhe a facção e aperta "Pronto";
  - o link vale enquanto a sala existe: até a partida acabar, ou 2 h parada, sem ninguém (os números ficam em dado).
    Link de sala que já fechou mostra "Esta sala não existe mais", com o botão de criar outra;
  - o código é curto, sem letras que se confundem (sem 0/O, 1/I), e o servidor nunca reaproveita um código vivo.
  - **Fora do escopo agora:** lista pública de salas, conta de usuário, ranking. A sala é privada: só entra quem tem
    o link.
- **Aceite:** (1) por roteiro, um navegador cria a sala e recebe o link; um segundo navegador abre o link, entra, os
  dois ficam prontos e a partida começa nos dois; (2) uma escaramuça 1x1 entre duas máquinas diferentes vai até a
  vitória sem desync, com os hashes conferidos; (3) o link de uma sala fechada mostra a mensagem, e não um erro.

### M5 — Robustez
- Desync detectado: o servidor compara os hashes e, se divergirem, para a partida e salva os dois replays para análise.
- **O servidor como juiz.** A sim é TypeScript puro e roda no Node (é assim que os testes rodam). Com a máquina da
  OCI (4 vCPU, 24 GB), o servidor pode rodar a própria cópia de cada partida: ele sabe quem divergiu (em vez de só
  "divergiu"), e o jogador que cai recebe o estado dele na hora. Uma partida 1x1 usa uma fração de um núcleo; a
  máquina aguenta dezenas de salas ao mesmo tempo (hipótese, a medir no M5).
- Queda de conexão: o jogador volta pelo mesmo link da sala e recebe o save + os comandos desde então (o M0 dá isso
  de graça).
- Pausa por pedido, velocidade combinada (1x/2x/3x igual para todos), desistência.

### M6 — Até 4 jogadores
- Mapas para 3–4 vilas, times (2x2) ou todos contra todos, vagas de IA para completar a sala.
- **O peso:** no lockstep, a rede não cresce com o número de unidades, só com o de cliques. O que pesa é a sim, que
  cada máquina roda inteira: 4 vilas são ~2x a carga de hoje (jogador + IA). Antes de abrir o M6, mede-se o tempo de
  tick com 4 vilas cheias na máquina mais fraca que se quer suportar. A máquina mais lenta dita o ritmo de todos.

## 4. Riscos

| Risco | Tamanho | Mitigação |
|---|---|---|
| Desync por algo não previsto (float, ordem de iteração, código novo que esquece a regra) | o maior | hash por checkpoint desde o M0; o teste dos três navegadores fica no `verify` |
| Código novo voltar a usar `LADO_DO_JOGADOR` dentro da sim | médio | guarda automática, como as que proíbem `Math.random` em `sim/` |
| Máquina lenta segurando a partida | médio | medir no M6; limitar o tamanho do mapa para 4 |
| Trapaça | baixo para jogo entre amigos | no lockstep cada máquina tem o estado inteiro: dá para revelar o mapa. Proteção séria pede servidor autoritativo, que é outro projeto; não recomendo agora |
| A campanha | — | fica solo; multiplayer é escaramuça |

## 5. Tamanho estimado

Em sessões de trabalho de agente, no ritmo deste projeto (hipótese, não medida):

| Fase | Estimativa |
|---|---|
| M0 gravação + hash | 1–2 |
| M1 autor + lado como parâmetro | 3–5 (a maior: mexe na sim inteira) |
| M2 determinismo entre navegadores | 1–2 |
| M3 dois jogadores sem rede | 2 |
| M4 rede + sala por link + servidor na OCI | 4–5 |
| M5 robustez | 2–3 |
| **1x1 completo** | **~13–19** |
| M6 até 4 jogadores | 3–5, mais os mapas |

## 6. Decisões do operador (2026-10-18)

1. **Rede:** servidor próprio de retransmissão, numa máquina do operador na OCI (Oracle Cloud), 4 vCPU e 24 GB.
2. **Hospedagem:** na OCI. O que a fase M4 precisa preparar lá:
   - **um domínio** (ou subdomínio) apontando para o IP da máquina. O navegador só abre WebSocket seguro (`wss://`) a
     partir de página `https://`, e o certificado gratuito (Let's Encrypt) pede um nome; um subdomínio grátis serve;
   - **as portas 80 e 443 abertas** nos dois lugares: na *security list* (ou NSG) da rede virtual da OCI **e** no
     firewall da própria máquina. As imagens Ubuntu da OCI vêm com regras de `iptables` que fecham tudo menos a 22: é
     a armadilha mais comum (conferir na máquina; é o comportamento conhecido das imagens, não medido aqui);
   - Node e um proxy na frente (Caddy, que tira o certificado sozinho, ou nginx + certbot), com o servidor do jogo
     rodando como serviço (`systemd`), para voltar sozinho depois de reiniciar.
3. **Atraso de entrada:** 200 ms (o comando do tick T vale no T+2).
4. **IA:** o jogador escolhe, vaga a vaga, se ela é humano ou IA (ver a sala no M4).
5. **Ordem com o redesenho dos sprites:** não é preciso esperar (ver a seção 7).
6. **Sala por link**, acrescentada ao M4.

## 7. O multiplayer e o redesenho dos sprites

O redesenho mexe em `assets/` e no desenho (`src/render/`); o multiplayer, nas fases M0–M2, mexe só na simulação
(`src/sim/`) e no laço. Eles quase não se tocam:

| Fase | Conflita com o redesenho? |
|---|---|
| M0 gravação + hash | não (sim e laço) |
| M1 autor + lado | pouco: a sim inteira, mais umas 15 linhas da tela e da UI que usam "o jogador" (`render/nevoa.ts`, `ui/dicas.ts`, `main.ts`) |
| M2 determinismo | não (5 linhas de combate e marcha) |
| M3 dois jogadores sem rede | pouco (o laço e o `main.ts`) |
| M4 sala e rede | não (servidor novo e telas novas de sala) |

Recomendação: começar pelo M0 e pelo M2 já, em paralelo ao redesenho. O M1 e o M3 tocam o `src/main.ts`, que a branch
dos civis pintados também mexe: fazê-los depois que essa branch entrar na `main` evita conflito.
