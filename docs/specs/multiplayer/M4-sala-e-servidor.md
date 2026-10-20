# M4 — a sala por link e o servidor: o 1x1 jogável

Três itens, nesta ordem: **J-ENTREGA-SERVIDOR-DE-SALA** (o servidor e o protocolo), **J-TELA-SALA-POR-LINK** (as telas
no jogo) e **J-ENTREGA-SERVIDOR-NA-OCI** (a publicação). Pré-requisito: M3 fechado.

## Objetivo
Quem quer jogar cria uma sala, recebe `https://<domínio>/sala/<CÓDIGO>`, manda aos amigos; quem abre o link entra
direto na sala. O dono escolhe o mapa e o que é cada vaga (humano ou IA); todos ficam prontos; a partida começa nos
dois navegadores e vai até a vitória.

## Decisões fixas
- Servidor Node na máquina OCI do operador. Pacote novo: **`ws`** (servidor WebSocket; registrar o motivo no
  `PROGRESS.md`, CLAUDE.md §4). Nada mais de dependência.
- Caddy na frente: entrega os arquivos do jogo e repassa `/ws` ao Node. Certificado automático.
- Código da sala: 4 caracteres de `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (sem 0/O, 1/I), sorteado com `crypto.randomInt`
  no servidor (o servidor não é a sim: ali pode). Nunca reaproveita um código de sala viva.
- Números em `data/multiplayer.json`: `salaOciosaMinutos` 120, `salaDepoisDoFimMinutos` 10, `mensagemMaxBytes` 16384,
  `mensagensPorSegundoMax` 40, `quedaToleradaSegundos` 60.

## Protocolo (JSON sobre WebSocket, `v: 1` em toda mensagem)
Cliente → servidor:
| `t` | campos | quem pode |
|---|---|---|
| `criar` | `nome` | qualquer um |
| `entrar` | `codigo`, `nome`, `token?` | qualquer um com o link |
| `vaga` | `indice`, `tipo: 'aberta' \| 'ia-facil' \| 'ia-medio' \| 'ia-dificil' \| 'fechada'` | só o dono, antes do início |
| `mapa` | `id` | só o dono, antes do início |
| `faccao` | `id` | o próprio jogador |
| `pronto` | `sim: boolean` | o próprio jogador |
| `iniciar` | — | só o dono; todos os humanos prontos e ≥ 2 lados |
| `pacote`, `hash` | (do M3) | durante a partida |
| `sair` | — | qualquer um |

Servidor → cliente:
| `t` | campos |
|---|---|
| `sala` | `codigo`, `dono`, `mapa`, `vagas: [{ indice, tipo, nome?, faccao?, pronto, conectado }]`, `voceE: indice`, `token` |
| `inicio` | `semente`, `mapa`, `lados: [{ lado, tipo: 'humano' \| 'ia', dificuldade?, nome, faccao }]`, `ladoLocal`, `atrasoTicks`, `hashACadaTicks` |
| `turno`, `esperando`, `desync` | (do M3) |
| `caiu` | `lado`, `segundosParaDerrota` |
| `fim` | `resultado` por lado |
| `erro` | `codigo: 'sala-inexistente' \| 'sala-cheia' \| 'ja-comecou' \| 'nao-e-o-dono' \| 'mensagem-invalida' \| 'versao'`, `texto` |

- O servidor **ignora** qualquer `lado` que o cliente mande: o lado é o da vaga da conexão.
- Mensagem acima do tamanho, de formato inválido ou acima da taxa: `erro mensagem-invalida`; três seguidas fecham a
  conexão.
- O `token` (sorteado pelo servidor, 128 bits) identifica o jogador na sala; o cliente guarda em
  `localStorage['sala:<codigo>']` e o reenvia no `entrar` (no M4 só para recuperar a vaga no saguão; voltar no meio da
  partida é o M5).
- **Início:** o servidor sorteia a `semente` e manda `inicio`. Todo cliente monta o estado inicial com uma função pura
  nova na sim, `criarPartidaEmRede(mapaId, semente, lados, dados)`, que reaproveita a montagem da escaramuça
  (`src/sim/cenario.ts:123,202`), e põe `ladosHumanos` (M1) e as vagas de IA em `state.ia`, com a dificuldade
  (a da F-IA-DIFICULDADE).
- **Queda no M4:** os outros recebem `caiu`; a partida espera (é o `esperando` do M3); passados
  `quedaToleradaSegundos`, o servidor manda, no turno seguinte, um comando de sistema que faz o lado cair. Esse
  comando é novo na sim: `{ type: 'Surrender' }`, aplicado ao `lado` do turno (o servidor o carimba com o lado de
  quem caiu). Também serve para o "Desistir" do M5.

## Desenho do servidor
```
server/
  package.json        (ws; scripts: build, start)
  tsconfig.json       (compila server/ e importa ../src/rede e ../src/sim)
  src/principal.ts    (HTTP só para /saude; WebSocket em /ws)
  src/salas.ts        (Map<codigo, Sala>; regras do saguão: funções puras testáveis)
  src/conexao.ts      (validação, taxa, carimbo do lado)
  DEPLOY.md           (o passo a passo da OCI)
```
- As regras do saguão (`podeIniciar`, `aplicarMensagemDoSaguao`) são funções puras em `salas.ts`, testadas por
  tabela sem abrir socket.
- A partida usa a `criarMesaDeTurnos` do M3 sem cópia.

## Telas (J-TELA-SALA-POR-LINK)
- Menu inicial: botão **"Jogar com amigos"** → pede o nome → **"Criar sala"**.
- Abrir `/sala/<CÓDIGO>` pula o menu e vai para o saguão dessa sala (pede o nome se não houver).
- **Saguão** (HTML/CSS em `src/ui/`, no estilo do menu do jogo; textos em `data/theme-sertao.json`):
  - o link grande com **"Copiar link"** (`navigator.clipboard.writeText`; avisa "Copiado!");
  - a lista de vagas: nome, facção, pronto/não; para o dono, cada vaga vazia tem o seletor Aberta / IA fácil / IA
    média / IA difícil / Fechada;
  - o mapa (só os de escaramuça com vagas suficientes); o dono troca, os outros veem;
  - "Pronto" para cada um; "Começar" só para o dono, desabilitado com o motivo ("falta 1 jogador ficar pronto");
  - "Sair da sala".
- Link de sala que não existe: **"Esta sala não existe mais"**, com "Criar outra sala".
- Na partida: o aviso "Esperando <nome>…" (M3); no fim, a tela de vitória ou derrota do lado local.
- Build: o jogo publicado em `/` e aberto em `/sala/X` precisa de caminhos **absolutos**. O `npm run build` atual usa
  `--base=./`; acrescente `build:servidor` com `--base=/` (e mantenha o atual para o jogo solo).

## Publicação (J-ENTREGA-SERVIDOR-NA-OCI)
`server/DEPLOY.md`, para o **operador** executar (o agente escreve e testa localmente; não publica sozinho):
1. DNS: um registro A do domínio para o IP público da máquina.
2. OCI → a VCN → a *security list* (ou NSG): entrada TCP 80 e 443 de `0.0.0.0/0`.
3. Na máquina (Ubuntu da OCI): `sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT`, o mesmo
   para 443, e `sudo netfilter-persistent save`. (As imagens Ubuntu da OCI fecham tudo menos a 22.)
4. Node 22 LTS e Caddy pelos repositórios oficiais.
5. `Caddyfile`: o domínio; `root * /srv/cangaco/dist`; `file_server`; `try_files {path} /index.html`;
   `reverse_proxy /ws localhost:8787`.
6. `systemd`: `cangaco-servidor.service` rodando `node server/dist/principal.js`, `Restart=always`.
7. Atualizar: `git pull`, `npm ci`, `npm run build:servidor`, `npm --prefix server run build`,
   `sudo systemctl restart cangaco-servidor`.
8. Conferir: `https://<domínio>/saude` responde `ok`.

## Tarefas
1. `Surrender` na sim, com o teste por `step`.
2. `criarPartidaEmRede` na sim. Pronto quando: aceite 2.
3. `server/salas.ts` puro. Pronto quando: aceite 1.
4. `server/conexao.ts` e `principal.ts`. Pronto quando: aceite 3.
5. Cliente WebSocket (`src/rede/transporte-ws.ts`, implementa o `Transporte` do M3) e o roteamento `/sala/X`.
6. Saguão e mensagens. Pronto quando: aceite 4.
7. `build:servidor`, `DEPLOY.md`. Pronto quando: aceite 5.

## Aceite
1. (`tests/J-ENTREGA-SERVIDOR-DE-SALA.test.ts`) regras do saguão por tabela: só o dono muda vaga e mapa e inicia; não
   inicia com humano não pronto, nem com menos de 2 lados; a vaga de IA conta como pronta; entrar em sala cheia,
   começada ou inexistente devolve o erro certo; o código gerado só usa o alfabeto e não repete um vivo (10 000
   sorteios com o gerador semeado no teste).
2. `criarPartidaEmRede` é pura: mesma entrada, mesmo hash (M0); `ladosHumanos` e `state.ia` batem com as vagas.
3. **Servidor de verdade:** o teste sobe o servidor numa porta livre; dois clientes `ws` no Node criam e entram na
   sala, ficam prontos, o dono inicia; cada cliente roda a sim com a `criarSessaoEmRede` e um roteiro de comandos por
   2 000 ticks; os hashes são iguais; um cliente que manda `lado: 2` sendo o lado 0 não move nada do lado 2; um
   cliente que cai é dado como derrotado depois do tempo (com o tempo reduzido no teste).
4. **Roteiro** (`tools/shots/J-TELA-SALA-POR-LINK.js`, sobe o servidor local e o jogo com `build:servidor`): o contexto A
   cria a sala e lê o link do saguão; o contexto B abre o link, põe o nome, fica pronto; A põe a vaga 3 como "IA média"
   (num mapa de 3 vagas, se houver; senão pula essa parte) e começa; os dois canvases mostram a partida; depois de
   30 s de jogo os hashes das duas páginas (ponte `__cangaco.hashDoEstado()`) são iguais no mesmo tick; abrir
   `/sala/ZZZZ` mostra "Esta sala não existe mais". Capturas do saguão e da partida abertas. Um passo despausado e
   clique com `mouse.down` / 150 ms / `mouse.up` (CLAUDE.md §8).
5. `npm run build:servidor` gera `dist/` com caminhos absolutos (o teste lê o `index.html` e confere `src="/`), e
   `server` compila sem erro.
6. **Aceite do operador** (fora do agente): dois computadores em redes diferentes jogam uma partida 1x1 completa no
   domínio publicado.

## Fora do escopo
Voltar à partida depois de cair, pausa, velocidade combinada, desistir pelo menu, servidor como juiz (M5); lista
pública de salas, conta, ranking, chat.
