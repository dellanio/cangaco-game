# M3 — J-SAVE-DOIS-JOGADORES-SEM-REDE: o lockstep inteiro, num processo só

Pré-requisitos: M1 e M2 fechados.

## Objetivo
O motor de lockstep (turnos, atraso de 2 ticks, espera, hashes) funciona com duas sessões ligadas por um transporte
de mentira no mesmo processo. O código do "servidor" aqui é o **mesmo** que o servidor real do M4 vai importar.

## Modelo
- Cada cliente, ao receber um comando do jogador no tick local T, manda ao servidor `{ tick: T + atrasoTicks, comandos }`
  (o `atrasoTicks` = 2, do `data/multiplayer.json`). Manda **todo** tick, mesmo vazio.
- O servidor junta, para cada tick, o pacote de cada lado humano. Quando tem todos, emite o **turno**
  `{ tick, comandos: ComandoComLado[] }`, com os comandos ordenados por lado e, dentro do lado, na ordem de envio. O
  `lado` de cada comando é o da **conexão**, nunca o que o cliente escreveu.
- O cliente só roda o `step` do tick T quando tem o turno T. Sem ele, fica parado (a tela continua, o tempo do jogo
  não anda) e, passado `esperaAvisoMs` (dado, 1 000), mostra "Esperando <nome>…".
- Os ticks 1 e 2 têm turno vazio pronto (ninguém pode ter mandado para eles).
- A cada `hashACadaTicks`, o cliente manda `{ tick, hash }`. O servidor compara os hashes do mesmo tick; diferentes →
  emite `desync { tick }` a todos e para de emitir turnos.
- Lados de IA não mandam nada: a IA roda dentro do `step` em todas as máquinas, igual.

## Desenho
```ts
// src/rede/protocolo.ts — tipos das mensagens (compartilhados com o servidor do M4)
export type DoCliente =
  | { t: 'pacote'; tick: number; comandos: readonly Command[] }
  | { t: 'hash'; tick: number; hash: string };
export type DoServidor =
  | { t: 'turno'; tick: number; comandos: readonly ComandoComLado[] }
  | { t: 'esperando'; lados: readonly number[] }
  | { t: 'desync'; tick: number };

// src/rede/mesa-de-turnos.ts — o "servidor" puro (sem rede, sem relógio): o M4 importa este arquivo
export function criarMesaDeTurnos(lados: readonly number[], atrasoTicks: number): {
  receber(lado: number, msg: DoCliente): DoServidor[]; // devolve o que emitir a todos
};

// src/rede/sessao-em-rede.ts — mesma interface da Sessao (src/sessao.ts), para o main.ts quase não mudar
export interface Transporte { enviar(msg: DoCliente): void; aoReceber(fn: (msg: DoServidor) => void): void; }
export function criarSessaoEmRede(estado: GameState, opcoes: {
  ladoLocal: number; transporte: Transporte; atrasoTicks: number; hashACadaTicks: number;
}): Sessao & { readonly esperando: readonly number[]; readonly desync: number | null };
```
- `passo()` da sessão em rede: se tem o turno de `estado.tick + 1`, roda o `step` com ele e manda o pacote do
  `tick + 1 + atraso` (os comandos enviados desde o último passo); se não tem, devolve o estado sem mudar.
- `src/rede/` é TypeScript puro, sem DOM: roda nos testes e no servidor.
- Os números novos (`atrasoTicks`, `esperaAvisoMs`) vão para `data/multiplayer.json` com regra.

## Tarefas
1. `protocolo.ts` + `mesa-de-turnos.ts`. Pronto quando: aceites 1 e 2.
2. `sessao-em-rede.ts`. Pronto quando: aceite 3.
3. Atraso e perda simulados no transporte de teste. Pronto quando: aceites 4 e 5.
4. Desync. Pronto quando: aceite 6.

## Aceite (`tests/J-SAVE-DOIS-JOGADORES-SEM-REDE.test.ts`)
1. **Mesa, por tabela:** com os pacotes dos dois lados do tick T, emite o turno T uma vez; com só um, não emite e
   devolve `esperando` com o lado que falta; o `lado` de um comando vem da conexão mesmo que o cliente mande outro
   `lado` dentro do comando; a ordem é lado 0 antes do lado 2 e, dentro do lado, a de envio.
2. **Os dois primeiros turnos** saem vazios sem pacote nenhum.
3. **Partida espelhada:** duas sessões em rede (lados 0 e 2) + a mesa, ligadas por transporte em memória; cada lado
   com seu roteiro de comandos; 6 000 ticks (10 min); os hashes das duas são iguais em todo checkpoint, e iguais aos de
   um `step` único que recebe os mesmos turnos.
4. **Atraso:** o transporte atrasa cada mensagem de 0 a 400 ms (sorteio com o `rng.ts` semeado do teste, relógio
   simulado); os hashes continuam iguais; o número de passos parados vai para a evidência.
5. **Um lado some:** o lado 2 para de mandar no tick 300; o lado 0 não passa do tick 302 (o último turno completo
   + atraso) e a mesa devolve `esperando [2]`.
6. **Desync:** alterar o estado de uma das sessões (fora do protocolo) no tick 1 000 faz a mesa emitir `desync` no
   primeiro checkpoint seguinte, e nenhum turno depois.

## Fora do escopo
WebSocket, sala, tela de espera (M4); pausa, velocidade, reconexão (M5).

## Armadilhas
- O comando não pode entrar no `step` no mesmo tick em que o jogador clicou: no lockstep, ele entra no T+2 em todas
  as máquinas, inclusive na de quem clicou. A tela já mostra a seleção e o cursor na hora; o efeito no mundo vem 200 ms
  depois, como em todo RTS em rede.
- A mesa não pode depender de relógio: ela reage a mensagens. Quem tem relógio é o laço do cliente (`src/laco.ts`).
