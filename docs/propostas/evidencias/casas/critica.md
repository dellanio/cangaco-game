# Crítica das pranchas dos prédios e das mercadorias (B5)

Abertas em 23/12/2026: contorno, chuva e seca a 80, 44 e 22 px por célula, os sete estados a 44 px, as mercadorias na mão, na pilha e no painel.
"Em comum" é a área que dois contornos dividem sobre a área somada, medida por `tests/sertao/K-ARTE-TRINTA-PREDIOS.test.ts` entre casas do mesmo
lote; o teto do aceite é 0,88. O número é o maior dos três zooms.

## O que separa cada par parecido

| Par | Em comum | O que separa, sem cor nem texto |
|---|---:|---|
| Armazém × Casa do Coronel | 0,877 | O armazém tem **dois bicos** no telhado e o tablado de carga na frente. A do Coronel tem o topo reto, com platibanda, e o alpendre corrido. |
| Bodega × Cocheira | 0,81 | A bodega tem a **ponta avançada** à esquerda e o vão aberto à direita. A cocheira é uma barra só, com a manjedoura e o cocho soltos no sul. |
| Cocheira × Casa do Ferro | 0,80 | A Casa do Ferro tem o **degrau alto** da forja à direita, com a chapa clara, e três couraças em fila no chão. |
| Casa do Coronel × Igreja | 0,76 | A igreja é um **bico único** com a torre sineira à esquerda e a cruz. |
| Roçado de Milho × Cocheira | 0,75 | O roçado são **dois corpos** com fresta entre eles: o paiol comprido e o jirau das espigas, ambos sobre pernas. |
| Bodega × Casa do Ferro | 0,75 | Ponta à esquerda na bodega, degrau à direita na outra. |
| Roçado × Casa do Ferro | 0,75 | Pernas e fresta no roçado; na outra, parede cheia até o chão e o degrau da forja. |
| Armazém × Moinho | 0,73 | Bico único, puxado baixo e a **roda de raios** no moinho. |
| Bodega × Roçado | 0,73 | A ponta avançada da bodega contra a fresta entre os dois corpos do roçado. |
| Roçado × Mercenários | 0,73 | A casa dos mercenários tem a tenda de lona **em cunha** e a bandeira caída do meio. |
| Armazém × Igreja | 0,72 | Dois bicos contra um bico com torre. |
| Cocheira × Mercenários | 0,72 | Barra inteira contra casa com a tenda separada. |
| Igreja × Padaria | 0,72 | A padaria tem a **meia-laranja do forno** e a chaminé, à direita. |
| Casa do Coronel × Padaria | 0,72 | Topo largo e simétrico contra topo estreito com chaminé e forno. |
| Casa de Carne × Fundição | 0,72 | Na casa de carne, o varal quadrado de mantas; na fundição, o **cone do alto-forno**. |
| Igreja × Casa do Gibão | 0,71 | A casa do gibão é larga e baixa, sem torre, com dois couros esticados no chão. |
| Moinho × Casa do Gibão | 0,70 | Bico alto e estreito com roda contra bico largo e baixo com os couros. |
| Moinho × Padaria | abaixo de 0,70 | Bico, roda e puxado de um lado; topo reto, chaminé e forno redondo do outro. |

O par mais apertado, Armazém × Casa do Coronel, fica a 0,003 do teto. A 22 px os dois bicos do armazém ainda aparecem inteiros no contorno, e é
esse o sinal que decide; a cor (platibanda azul) só confirma.

## Defeitos achados nas pranchas, e o que se fez

1. **Piso da Feira e água do Açude cobertos de terra.** O retalho do relevo ia para o lugar errado da textura (o Three conta de quatro em quatro). Corrigido em
   `materia/retalho.ts`, com teste e leitura de volta da placa.
2. **Fogo que era só fumaça; depois, labareda na ponta do mastro e em cima da água.** A chama nasce agora em três lugares do telhado, tirados do modelo.
   Na mina de ferro, dois focos caíam no trilho, rente ao chão, a menos de um palmo um do outro: abaixo de 0,25 de altura já não nasce fogo.
3. **Ruína como borrão preto.** Cinza e carvão no chão, brasa na beira enquanto cai, entulho claro por cima.
4. **Facão e Peixeira pretos, os dois gibões iguais.** Lâmina clara e deitada; o gibão reforçado é escuro, com ombreiras de aço e tiras em X.
5. **Nomes cortados no painel** ("Couro" e "Couro cru" viravam a mesma palavra). Ícone do modelo e nome inteiro.
6. **Fio claro no alto da palha a 22 px.** As duas águas não se encontravam no nível mais longe. Corrigido no kit (`casa.py`).
7. **Bode e Cavalo minúsculos no ícone.** Passaram a ser fotografados de perfil; lança e ferrão mostram a ponta.

## O que ainda é fraco

- A avaria a 44 px se lê pela fuligem e pelo rombo no telhado, mas é discreta nas casas de palha (4, 5, 9, 10, 24): ali o painel e o alerta ajudam.
- Garimpo e Mina de Ferro ocupam lote de uma célula de fundo: a 22 px o que se reconhece é a bandeira, o tripé e o monte de minério, não a boca da mina.
