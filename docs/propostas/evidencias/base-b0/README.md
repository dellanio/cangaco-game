# Base de B0: os números do ponto de partida

Item K-ENTREGA-BASE-DE-MEDIDAS (a base de medidas da reconstrução). Tudo aqui foi medido antes de mudar a simulação ou o
desenho. Tempo de relógio é evidência da rodada, nunca asserção de teste.

| Arquivo | O que guarda | Commit | Condições |
|---|---|---|---|
| `testes.json` | saída, duração e falhas de `verify`, `test:longo`, `shot:todos` e `determinismo` | `2af05d4a` | clone limpo; a sessão trabalhava ao lado, então os tempos são indicativos |
| `simulacao.json` | custo por passo (mediana, p95, máximo) e hash final com 120, 300, 600 e 1.000 unidades, três batalhas, os empates e as duas gravações | `2af05d4a` | máquina livre, 300 passos por cenário |
| `tela-three.json` | quadro, CPU, chamadas e triângulos de `/three.html` nas duas placas | desenho antigo, sem mudança desde `2af05d4a` | máquina livre, 1920 × 1080, duas corridas de 30 s por caso |

Máquina: Ryzen 7 5800H, RTX 3060 Laptop e Radeon integrada. A placa foi lida do contexto WebGL em cada corrida.

## Testes

| Comando | Saída | O que falhou |
|---|---:|---|
| `npm run verify` | 1 | 24 testes, todos na suíte transladada (o mundo deslocado 32 células); a suíte normal passou inteira |
| `npm run test:longo` | 1 | a contagem de refeições da vila de calibração (34, e o mínimo é 37), nas duas suítes, e um teste de transporte só na transladada |
| `npm run determinismo` | 0 | nada |
| `npm run shot:todos` | 1 | 31 dos 110 roteiros |

Cada falha virou item próprio no `BUILD_PLAN.md`: K-TERRENO-MUNDO-DESLOCADO, K-COMIDA-REFEICAO-GARANTIDA e
K-ENTREGA-ROTEIROS-HERDADOS.

## Desenho antigo (`/three.html`), pior das duas corridas

| Cenário | Placa | FPS | Quadro p95 | CPU p95 | Chamadas | Triângulos |
|---|---|---:|---:|---:|---:|---:|
| Vila, 116 unidades | RTX 3060 | 60 | 16,7 ms | 10,7 ms | 541 | 5,53 milhões |
| Vila, 116 unidades | Radeon | 47,9 | 33,4 ms | 34 ms | 198 | 2,39 milhões |
| 300 unidades em marcha de ataque | RTX 3060 | 38,2 | 50 ms | 25,4 ms | 1.679 | 3,48 milhões |
| 300 unidades em marcha de ataque | Radeon | 33,7 | 50,1 ms | 28,6 ms | 1.677 | 3,48 milhões |
| 600 unidades em marcha de ataque | RTX 3060 | 1,3 | 1.083 ms | 80,8 ms | 3.480 | 6,74 milhões |
| 600 unidades em marcha de ataque | Radeon | 1,3 | 1.083 ms | 76,7 ms | 3.482 | 6,73 milhões |

## Lacunas

- O contador de unidades lutando ficou em 0 no fim das corridas "combate-300" e "combate-600": a cena mede a tropa andando para o
  ataque, e não o golpe. A página antiga não aceita um estado de batalha pronto. A comparação de combate de verdade usa a página nova.
- O tempo da placa não foi medido: a página antiga não expõe consulta de tempo da GPU.
- 1.000 unidades só foram medidas na simulação. O desenho antigo já não anda com 600.
- Só há medida a 1×. Os testes a 3× entram com a página nova.
