# Diário de balanceamento

Observações sobre ritmo, custo e dificuldade. **Não são bugs** e não entram em
`BUGS.md`.

**Por que separado:** balanceamento corrigido um de cada vez nunca converge —
você ajusta o milho, quebra o pão, ajusta o pão, quebra a fome. Acumule dez
observações, ajuste os dez números juntos, rode o cenário longo uma vez.

Fechado o ciclo, arquive o lote e esvazie a seção de abertas.

---

## Modelo

```markdown
- [data] o que senti jogando | número suspeito | arquivo
- [2026-10-03] pedra acaba antes do 3º prédio | quarry 1.8/min parece baixo | production.json
```

---

## Observações abertas

- [2026-09-29] **O bodoqueiro decide qualquer luta, e o empate é caótico** | 3 bodoqueiros de defesa matam 16 de 18 cabras atacantes em ~680 ticks; 18 cabras + 10 bodoqueiros perdem por inteiro para 9 cabras + 3 bodoqueiros, e 18 + 9 vencem com 11 | units.json bowman (hp 1, attack 60), militia (hp 3, defence 1); combat.json aDistancia
  - Medido na C-IA-03b (cenário de escaramuça), sonda headless com a vila da IA do cenário.
  - Com a tática "caçar a tropa primeiro": 18 cabras vencem 9+3 com 11 de sobra e 9+5 com 5,
    e perdem de 9+9. O cenário ficou em 9+3 por isso, não por desenho.
  - Parte do massacre era defeito (BUG-P: alvo cercado e ataque a prédio sem revidar),
    corrigido antes desta medida.

- [2026-09-28] **A colisão civil ligada (D1b) atrasa a abertura em até +16% e fecha a vila 6,8% mais tarde** | F-CAL cenário fechado 7486 → 7997; pedreira 715 → 827; bodega 522 → 557; armas 2–5% mais cedo | units.json colisaoCivil
  - Medido com a chave ligada só para a medida; a chave segue desligada. Nenhum teste de
    calibração reprovou. A lista completa está no PROGRESS (D1b).
  - Entra no lote de recalibração **só se** a chave for ligada de vez (D1c/D1d). Nunca
    número a número.
  - **Depois do D1a-2:**
    - cenário fechado +9,1%, pedreira +16,5%, bodega +6,5%;
    - o machado de mão chega +48% mais tarde (1115 → 1655). Ele fica pronto no mesmo tick
      e espera um serf 887 ticks na gaveta, contra 370;
    - **as armas "2 a 5% mais cedo" do primeiro D1b viraram de sinal.** Era acaso da
      geometria do empurrão, não ganho. Fica como observação.
- [2026-09-28] **O golpe corpo a corpo (0,5 s) está abaixo do piso do KaM** | `combat.cadenciaDeAtaque_segundos_base` | combat.json
  - Achado na C1, ao medir a cadência dos atiradores. O golpe cai no quadro 5, e há pausas
    de 0–1 tick nos quadros 0, 3 e 6 (`KM_UnitActionFight.pas:50,289,309-321`). Então a
    animação de luta tem **pelo menos 7 quadros**, ou 0,7 s + ~0,15 s de pausa média nos
    ticks de 100 ms.
  - Os 0,5 s de hoje ficam abaixo desse piso. Contra prédio, o KaM dá 12 ticks (1,2 s), e o
    nosso dado bate.
  - **Não mexi:** é balanceamento, e vai no lote. O número exato depende do `unit.dat` do
    original, que não está na nuvem.
  - Quem mexer: a recarga de arco e besta (0,5 s de animação, stand-in da C1) usa o mesmo
    número e deve andar junto.

- [2026-09-28] **FASE C, COMBATE — dois números que a VARREDURA-KAM corrigiu no GDD.** Nenhum código lê esses números hoje (conferido com grep: `mercenarios.custoOuro` e `attackVsCavalo` não têm leitor em `src/sim/`). O "vs cavalo" já foi decidido e aplicado no dado (abaixo). O custo do Bárbaro continua 7 no dado e espera o primeiro item de tropa.
  - **Contra montado, o ataque SOMA.** O KaM faz `damage := Attack`; se o alvo é montado, `damage := damage + AttackHorse` (`units/actions/KM_UnitActionFight.pas:291-294`, clone reyandme 731a8a4). O GDD e a string `_doc` de `data/combat.json` modelavam substituição; os dois textos foram corrigidos para soma. **O que muda no número:** o `attackVsCavalo` de `units.json` passa a ser parcela, não total. Piqueiro contra cavaleiro fica em 35 + 80 = 115, não 80; lanceiro, 25 + 60 = 85, não 60. **Decidido pelo operador (2026-09-28): a coluna foi reduzida para manter o total antigo.**
    - Em `data/units.json`: lanceiro 60 → 35, piqueiro 80 → 45, rebelde 50 → 25. Os totais contra montado continuam 60, 80 e 50.
    - O porquê, nas palavras dele: "Piqueiro a 115 contra cavalo é muito para uma unidade que custa pouco, e os totais de hoje foram o que a gente calibrou como intenção."
    - **A soma é mecânica do KaM; o número é nosso.** O GDD (nota depois do Anexo A, §12.2) e o `_docAttackVsCavalo` de `units.json` dizem isso.
    - O rebelde entrou pelo mesmo princípio, sem ter sido citado.
  - **Bárbaro custa 8 de ouro, não 7** (`res/KM_ResUnits.pas:216`). O GDD foi corrigido. `data/units.json:44` continua `custoOuro: 7`.
- [2026-09-28] **FOME NO LIMIAR DO KaM — medido, mexe pouco; não gira.** A pergunta do operador: o civil do KaM vai comer a 13,3% e o nosso a 50%. Isso mudaria a calibração da Fase B?
  - **A premissa era do operador e caiu** (registro pedido por ele). Ele supôs "quase quatro vezes mais idas ao Inn" com 50% contra 13,3%. Medido: 146 contra 119 refeições (−18%), com produção igual.
  - **Decisão do operador (2026-09-28): o dado fica em 50% e 8 lugares.**
  - **Premissa corrigida antes da medida** (verificado no fonte, clone reyandme 731a8a4): o limiar não decide quantas vezes se come.
    - O civil do KaM come até passar de 90% (`UNIT_CONDITION_FULL_THRESHOLD = 0.9`, `common/KM_Defaults.pas:370`), com as mesmas restaurações que as nossas (`:383-386`).
    - O limiar só decide QUANDO ele sai; quanto ele come ao chegar não muda. A frequência de refeição é dreno ÷ restauração por refeição.
    - "Quase quatro vezes mais idas" não acontece.
  - **Medida:** vila da calibração F-CAL-b, 36 000 ticks, sonda `zz-` apagada depois. 26 civis no fim e 0 mortes nos quatro casos.

    | caso | refeições | 1ª refeição | comido | ticks em `indo_comer` | ticks até reocupar | % do tempo civil no ir e voltar | espera no moinho / padaria |
    |---|---|---|---|---|---|---|---|
    | hoje (50%, 8 lugares) | 146 | t7175 | 142 pães + 10 linguiças | 8 503 | 3 674 | 1,46% | 7,7% / 6,2% |
    | KaM (13,3%, 6 lugares) | 119 | t10401 | 116 pães + 10 linguiças | 6 918 | 2 601 | 1,14% | 8,1% / 6,8% |
    | só o limiar (13,3%, 8) | 119 | igual ao KaM | igual | igual | igual | igual | igual |
    | só os lugares (50%, 6) | 147 | t7175 | 144 pães + 10 linguiças | 8 455 | 3 674 | 1,45% | 7,6% / 6,1% |

  - **Produção em 36 000 ticks, hoje → KaM:**
    - pão 230 → 230; farinha 117 → 117; milho 123 → 122;
    - pedra 186 → 192; tábua 212 → 214; tronco 107 → 108.
  - **Leitura:**
    - −18% de refeições, quase tudo pela 1ª refeição mais tarde (a vila começa cheia e demora mais a cair a 13,3%). Consumo de comida −17% (152 → 126 unidades).
    - O ir e voltar da Bodega é ~1,5% do tempo civil nos dois casos; a diferença é 0,3 ponto.
    - **Os 6 lugares não mudam nada aqui:** a vila nunca enche a Bodega.
  - **LOTE3:** os três testes (`LOTE3-fases-canavial`, `LOTE3-fases-quatro`, `LOTE3-c-pedreiro-lote`) rodaram com `condition.json` trocado para 13,3% / 6 e restaurado. Os três JSON de evidência saíram **iguais byte a byte**: nenhum cenário do LOTE3 tem Bodega. Nenhuma razão medida muda.
  - **Divergências que ficam registradas, sem giro:**
    - nosso civil enche até 100% e come cada comida no máximo uma vez; o do KaM para em 90% e só come vinho e peixe se ainda não comeu duas vezes (`MAX_FEED_CNT = 2`, `units/tasks/KM_UnitTaskGoEat.pas:101`);
    - o KaM tem uma condição única de 45 min para todos (`KM_Defaults.pas:371`), contra os nossos 40 min civil / 60 min militar;
    - o KaM manda o guerreiro pedir comida abaixo de 55% (`TROOPS_FEED_MAX`, `:373`).
    - Nenhuma dessas mexe a Fase B pelo que se mediu. `civilVaiComer` 0,50 e `comensaisSimultaneos` 8 continuam no dado; se o lote da VARREDURA-KAM quiser alinhar, o custo medido é o desta tabela.
    - **PREMISSA MORTA (marcada em 2026-09-30):** `comensaisSimultaneos` **saiu do dado** (`8e58be1`, opção (A) do operador). O teto de comensais agora é `refeicoesGarantidas` (BUG-Y, viagem inútil para comer). A comparação com os 6 assentos do KaM e a opção (B) estão no `IDEIAS.md`. `civilVaiComer` 0,50 continua valendo.

- [2026-09-27] **PRÓXIMO LOTE COMEÇA AQUI — constatação do modelo, não observação do Canavial:
  o tempo de colheita é DERIVADO da taxa de saída, e isso vale para os CINCO que saem a colher.**
  - **Verificado no código:**
    - o relógio que anda no tile é o `receita.ticksDoCiclo`
      (`sim/systems/especialistas.ts:516` e `:710`);
    - o carregamento o calcula como o maior período entre as taxas da receita
      (`sim/data/loader.ts:371`); não existe número de colheita separado.
  - **Os cinco que saem a colher** (`colheita` sem `aDistancia`; colheita em ticks na escala
    2,0, igual a 300 / taxa):

    | receita | taxa | colheita |
    |---|---|---|
    | `quarry` | `stone` 1,8 | ~167 |
    | `woodcutters` | `tree_trunk` 0,71 | ~423 |
    | `farm` | `corn` 2,0 | 150 |
    | `wineyard` | `wine` 0,5 | 600 |
    | `fishermans` | `fish` 1,0 | 300 |

    - As três minas (`gold_mine`, `coal_mine`, `iron_mine`) também derivam o tempo da taxa,
      mas colhem **de dentro** (`aDistancia`, `especialistas.ts:531`). Sem viagem, tempo e
      vazão são a mesma coisa, e não há o que separar.
  - **Consequência:** nenhum dos cinco pode ser afinado sem que o outro número se mova junto.
    Encurtar a colheita acelera a vazão, e baixar a vazão alonga a colheita.
  - **O que revelou:** o Canavial. Doze tiles de cana rendem só 1,5× um (15 contra 10 em
    12 000 ticks), contra 2,9× da fazenda (sonda apagada, `cenarioDeCanavial`). A suspeita do
    operador é que a colheita de 600 sature o canavieiro com 2 a 4 tiles, e **medir isso é o
    primeiro passo do lote**. Hoje o 4× da fazenda não tem razão medida: é consequência da
    taxa 0,5.
  - **As duas saídas.** O operador decide quando o lote começar; **nenhuma foi feita**.
    - **(a) Campo novo no dado, separando o tempo de colheita da vazão.** É mudança de modelo
      e afeta os cinco.
      - Custo contado por menção (grep, 2026-09-27), não compilando:
        - na `sim/`: `ticksDoCiclo` aparece em 5 arquivos (`loader.ts`, `types.ts`,
          `producao.ts`, `state.ts`, `especialistas.ts`);
        - no `render/`: 2 arquivos (`predios.ts`, `trabalho.ts`), que é o território da
          outra sessão;
        - nos testes: 13 arquivos.
      - Mais o schema e as regras do `validate:data`, e um valor por receita.
      - **Hipótese** (não medida): com o tempo separado, a vazão dos cinco passa a
        **emergir** de colheita + viagem + semear, e a taxa `sai` perde o sentido de vazão
        para eles. O lote teria de decidir o que ela passa a significar, e o oráculo
        1:1:1 (`proporcoesDeReferencia`) seria recalculado.
      - Antes de escolher, medir o custo real compilando (acrescentar o campo, contar os
        erros, reverter).
    - **(b) Girar a taxa e aceitar que o tempo vai junto.** É barato: um número por receita,
      o mesmo caminho do `farm.sai.corn` 3,0 → 2,0.
      - O afinamento fica grosso: cada giro mexe na vazão **e** em quantos tiles saturam o
        trabalhador.
      - E cada giro remede a cadeia de quem consome (moinho, serraria, bodega).
  - `data/production.json` (`sai` dos cinco), `sim/data/loader.ts`.
  - **REFERÊNCIA — como o KaM modela isso** (medido em 2026-09-27, a pedido do operador,
    antes de escolher entre (a) e (b)).
    - **Fontes:**
      - o código de `Kromster80/kam_remake` (`b199128`, 2022-06-01), cujo README aponta
        o `reyandme/kam_remake` como a linha principal, e do `reyandme` (`731a8a4`); ambos
        lidos num clone fora do repositório;
      - `houses.dat` e `unit.dat` da instalação do operador, lidos com
        `tools/kam-medir.js` (campos `casas[].animWorkCount`, `casas[].workerRestTicks`
        e `trabalho`).
    - **1. Tempo e vazão são separados, e mais que isso: no KaM não existe taxa.**
      - Nenhum campo diz "unidades por minuto". A vazão **emerge** da soma das fases de
        uma viagem, e cada fase vem de uma fonte diferente:
        - caminhada: velocidade `Speed / 240` tiles por tick, com `Speed` = 24 nos quatro
          colhedores, ou seja, 10 ticks por tile;
        - trabalho no tile: `WorkCyc × quadros da animação` (fase 4 de
          `KM_UnitTaskMining.pas`), com o `WorkCyc` de cada profissão escrito no código
          (`FindPlan`, `KM_UnitWorkPlan.pas`);
        - trabalho dentro da casa: `SubActAdd`, que multiplica ciclos pelos quadros da
          animação da casa;
        - descanso: `WorkerRest × 10`, do `houses.dat`;
        - quantidade por viagem: `ResProductionX`, do `houses.dat`.
      - O `houses.dat` também tem um campo `WorkerWork` (Farm 2, Quarry 18, Vineyard 30).
        **Nenhum dos dois remakes o lê** (grep), e o significado dele não foi apurado.
        Fica como curiosidade: o operador pediu para **não** investigar (2026-09-27).
    - **2. O ciclo do fazendeiro** (o crescimento de 6 400 corre à parte, em paralelo, no
      tile): sai da casa, caminha até o tile (10 ticks por tile, alcance 10), corta
      **96** (6 × 16), volta, **não trabalha dentro da casa**, entrega 1 e descansa
      **50**. O "resto do ciclo" é caminhada + 50 de descanso.
    - **3. O tempo no tile varia por profissão**, e duas das cinco fazem parte do trabalho
      dentro da casa:

      | profissão | no tile | dentro da casa | descanso | por viagem | ticks por unidade, sem caminhada |
      |---|---|---|---|---|---|
      | fazendeiro (milho) | 6 × 16 = **96** | 0 | 50 | 1 | **146** |
      | fazendeiro (semear) | 10 × 10 = 100 | 0 | 50 | — | — |
      | vinhateiro | 5 × 20 = **100** | 30 + 11 × 24 + 28 ≈ **320** | 50 | 1 | **≈ 470** |
      | pedreiro | 8 × 10 = **80** | 0 + 9 × 18 + 30 ≈ **190** | 50 | 3 | **≈ 107** |
      | lenhador (corte) | 15 × 10 + 10 (queda) + 20 = **180** | 0 | 50 | 1 | **230** |
      | pescador (`reyandme`) | 13 + 10 × 30 + 15 = **328** | 0 | 50 | 1 | **378** |
      | pescador (`Kromster80`, binário cru) | 13 + 12 × 30 + 15 = 388 | 0 | 590 | 2 | 489 |

      - O "≈" vem de `TimeToWork − 1` e `− 2` nas subações da casa (fase 9).
      - O pescador difere entre os dois remakes. O `reyandme` sobrescreve o binário
        (`KM_ResHouses.pas:801-802`): 1 peixe e descanso 50.
    - **O que isto diz do Canavial:**
      - no KaM, o tempo **no tile** do vinhateiro é o do fazendeiro (100 contra 96), e o
        ciclo inteiro é ~3,2× o do fazendeiro;
      - a diferença está **dentro da casa** (≈ 320, a prensa), não no tile;
      - aqui os 600 correm todos no tile.
    - **Conta, não medida no jogo:** mesmo no KaM o vinhateiro satura com menos tiles.
      Com crescimento ÷ ciclo, ignorando a caminhada, dá 5 000 / 470 ≈ 11 tiles, contra
      6 400 / 146 ≈ 44 do fazendeiro.
    - **Consequência para (a) e (b):** o KaM **não** deriva o tempo da taxa. Nele a saída
      (a) é alinhamento com a referência, não modelo novo. E a pergunta "o que a taxa passa
      a significar" tem resposta: no KaM, nada. A vazão é resultado de caminhada +
      tile + casa + descanso, e só se mede. **Hipótese, não decidida:** aqui a taxa `sai`
      viraria o número que o oráculo confere, como o 1:1:1 da fazenda já foi conferido
      por medida.
    - **Ressalva:** o tick do KaM é tomado como 100 ms (a mesma hipótese da REFERÊNCIA
      abaixo).
      - Todo número desta subseção está em **ticks do KaM**.
      - Toda conversão para segundos, ou para ticks nossos, pressupõe os 100 ms, e é
        **HIPÓTESE**, não medida.
      - Razões entre ticks do KaM (100 : 320 : 50, ~11 contra ~44 tiles) não dependem
        dela.
    - **DECISÃO do operador (2026-09-27): saída (a).**
      - **Não é mudança de modelo.** É alinhar com a referência, que separa as fases
        desde sempre.
      - O desenho vem do KaM, com as fases medidas acima:
        - tempo no tile, por profissão;
        - tempo dentro da casa (só alguns prédios têm);
        - descanso;
        - quantidade por viagem.
      - A caminhada sai do pathfinding e não ganha campo.
      - Começa pelo Canavial, o caso que revelou o problema.
      - **Proposta, esperando revisão:** plano em `docs/planos/LOTE3-fases-de-colheita.md`.
        - A proporção vem do KaM e o total fica no de hoje: 26 / 82 / 12 s, 130 / 410 / 60
          ticks, 600 somados. Assim a vazão não se move.
        - A `sai` vira o número que o oráculo confere.
        - Os absolutos do KaM (≈ 470 ticks do KaM, ≈ 47 s **sob a HIPÓTESE dos 100 ms**)
          ficam para o lote dos cinco.
      - **Custo medido compilando** (revertido):
        - tirar `ticksDoCiclo` dá 42 erros (sim 4, render 1, testes 37);
        - um campo novo obrigatório em `ColheitaDeRecurso` dá 2 erros (`loader.ts`, um
          literal de teste).
      - **Previsão, não medida:** repartir o ciclo **não** muda a razão 12 : 1 do
        Canavial. O gargalo é o canavieiro, e o tempo dele por unidade não muda.
    - **LOTE3-b1 ENTREGUE (2026-09-27).** O Canavial está em fases: tile 26 s, casa 82 s,
      descanso 12 s, 1 por viagem, que dão 130 / 410 / 60 ticks na escala 2,0.
      - **Medido** (`test-output/LOTE3-fases.json`, 12 000 ticks, gaveta esvaziada):

        | modelo | 1 tile | 12 tiles | razão |
        |---|---|---|---|
        | em fases | 10 | 15 | 1,5 |
        | de antes (ciclo inteiro no tile) | 10 | 15 | 1,5 |

      - A previsão se confirmou: **a razão não se moveu**, e o b1 não a move por
        construção. Quem move a razão é o b2, pelo tempo total do ciclo.
      - O custo da fase da casa é +1 tick por ciclo: o tick da chegada é gasto entrando.
        Não apareceu na vazão.
      - `wineyard.sai.wine` 0,5 agora é **conferido**. A regra `producao/sai-conferido`
        reprova 0,6 contra as fases de 120 s (provado no dado real e revertido).
    - **Pausa no meio do ciclo: CARACTERÍSTICA, não bug (operador, 2026-09-27).** Quem
      pausa no meio do ciclo paga por isso, o que é coerente com a F16c cancelar a
      colheita. Fica medido aqui para o caso de alguém reclamar jogando.
      - **A premissa "perde 1 unidade" NÃO se confirmou.** Nenhuma unidade se perde.
      - **Medido** (`tests/LOTE3-fases-canavial.test.ts`, caso da pausa): com a pausa na
        fase da casa, o relógio congela e a F16c cancela a tarefa do tile. O tile ainda
        não foi consumido, porque o consumo é só no depósito. Ao despausar, o relógio
        continua de onde parou, ele reclama um tile e deposita: o mapa perde
        exatamente 1 cana e sai exatamente 1 cachaça.
      - **Medido** (`tests/F16c-pausar.test.ts`, caso 1): com a pausa na fase do CAMPO,
        o relógio zera e ele volta de mãos vazias (`voltarSemTarefa`). Com o b2, isso
        perde também o descanso, que abre o ciclo. O ciclo seguinte é inteiro.
      - O que o jogador paga, então: o tempo pausado, mais, se pausou no campo, o
        descanso e o tempo no tile já feitos. Não paga matéria-prima nem produto.
    - **LOTE3-b2 ENTREGUE (2026-09-27, noite 12).** Pedreiro, lenhador, fazendeiro e
      pescador em fases. A proporção vem do KaM e o total é o de antes (decisão do
      operador).
      - A conta: a fração do KaM × o total de hoje, em segundos na escala 1,0. A fonte
        dos números do KaM está na REFERÊNCIA acima. O pescador usa a linha do
        `reyandme` (13 + 10 × 30 + 15 = 328).

        | receita | KaM tile : casa : descanso | aqui, ticks (escala 2,0) | total |
        |---|---|---|---|
        | quarry | 80 : ~190 : 50 | 42 : 99 : 26 | 167 |
        | woodcutters | 180 : 0 : 50 | 331 : 0 : 92 | 423 |
        | farm | 96 : 0 : 50 | 99 : 0 : 51 | 150 |
        | fishermans | 328 : 0 : 50 | 260 : 0 : 40 | 300 |

      - **Ordem do ciclo:** o descanso abre o ciclo (dentro, com o tile já reclamado).
        No KaM ele vem depois da entrega. A vazão é a mesma. Só o primeiro ciclo da
        partida ganha um descanso a mais.
      - **Medido** (`test-output/LOTE3-fases-quatro.json`, 12 000 ticks, gaveta
        esvaziada). A vazão é igual ao modelo de antes em todos:

        | receita | em fases | de antes | razão N:1 em fases | de antes |
        |---|---|---|---|---|
        | quarry | 46 | 46 | — | — |
        | woodcutters | 18 | 18 | — | — |
        | farm | 46 | 46 | 46 / 16 = 2,875 | 2,875 |
        | fishermans | 26 | 26 | 26 / 20 = 1,3 | 1,3 |

        - A razão N:1 só existe onde há cenário de um tile (fazenda, pescador). Na
          pedreira e no lenhador, o recurso de um tile acaba e a razão mediria o
          esgotamento, não o modelo.
      - **O b2 também não move a razão, e isso é por construção.** Com o total mantido,
        o tempo do trabalhador por unidade não muda. O que o b2 entrega é a
        repartição no lugar: daqui em diante, girar o total de um prédio mexe só nele.
        Os totais esperam o operador.
      - Os 3 por viagem do pedreiro do KaM eram absolutos e esperavam o operador. Ele
        decidiu: ver a entrada do LOTE3-c logo abaixo.
    - **O que as razões N:1 medidas já dizem (leitura do operador, 2026-09-27).** Os
      totais **não** giram ainda: o operador quer ver as razões com o pedreiro corrigido
      antes, porque ele pode ser o caso que mostra o que os outros precisam.
      - **Fazenda 2,875×** (46 contra 16, `test-output/LOTE3-fases-quatro.json`): boa.
      - **Pescador 1,3×** (26 contra 20, mesmo arquivo): fraca.
      - **Canavial 1,5×** (15 contra 10, `test-output/LOTE3-fases.json`): fraca.
      - **Pedreira e lenhador: sem cenário de um tile.** O recurso de um tile esgota, e a
        razão mediria o veio, não o modelo.
      - **A pergunta que o lote vai responder:** uma razão de 1,3× significa que abrir
        mais tiles quase não vale para o pescador. Isso é característica dele (peixe é
        escasso) ou defeito a corrigir?
        - **RESPONDIDA (operador, 2026-09-27, noite 14): característica.** O peixe é regime
          `nunca` (`resources.json`), e 1,3× é da mesma família da pedreira. A razão
          N:1 só faz sentido para quem REPÕE: milho e cana (`corn` e `grapes`, `porAcao`
          com `reposicao`). Ver "Característica: quem esgota" logo abaixo.
    - **LOTE3-c ENTREGUE (2026-09-27, noite 13): o pedreiro traz 3 blocos por viagem.**
      - **Decisão do operador:** é peça que o KaM tem e nós não, e ela muda o que o
        pedreiro significa. Ele corta a pedra no tile e trabalha ela na casa: o lote é o
        que justifica o tempo na casa.
      - **O dado:** as fases do b2 triplicaram, e `porViagem` é 3.
        - Em segundos na escala 1,0: 25,2 no tile, 59,4 na casa e 15,6 de descanso.
        - Em ticks: 126 no tile, 297 na casa, 78 de descanso; ciclo 501.
        - `sai.stone` continua 1,8. A taxa DECLARADA é a mesma: 3 por 501 = 1 por 167.
      - **A premissa "pedra por minuto não muda" NÃO se confirmou.** A taxa ENTREGUE subiu.
        Medido em `cenarioDePedreira`, 12 000 ticks (`test-output/LOTE3-c-pedreiro-lote.json`):

        | pedreiro | ciclo | pedras entregues | ticks por pedra | ticks andando por pedra |
        |---|---|---|---|---|
        | 1 por viagem (dado do b2) | 167 | 46 | 261 | 91,4 |
        | 3 por viagem (hoje) | 501 | **60 (+30%)** | 200 | **30,2** |

        - A ida e a volta são pagas uma vez por lote, e não uma vez por pedra: a caminhada
          por pedra caiu a um terço. É exatamente o "vaivém deixa de ser proporcional à
          produção" que o operador previu. O ganho de vazão é a outra face do mesmo efeito.
        - **ALTERNATIVA MEDIDA E RECUSADA (operador, 2026-09-27, noite 14): ciclo ~690
          para manter a entregue de antes.**
          - A conta: 261 ticks por pedra × 3 = 783 por viagem, menos ~91 de caminhada
            por viagem, dá ~690 de ciclo.
          - Medido depois (sonda apagada, `cenarioDePedreira`, 12 000 ticks, fases na
            mesma proporção): ciclo 690 entrega **45**, e 700 entrega **45**, contra 46 do
            pedreiro de um bloco. A conta fecha.
          - **Motivo da recusa:** a vazão declarada é o que o dado diz. O que chega ao
            armazém depende da distância, e fixar por ela amarraria o número a uma
            geometria de cenário. E os 30% são o prêmio certo: o pedreiro que traz três
            blocos anda menos por pedra. É o jogador recompensado por um prédio que
            trabalha em lote, não inflação. **Ciclo 501, entregue +30%, fica.**
      - **A razão N:1 com rocha mede o veio, não o ciclo.** Mesmo arquivo, 12 000 ticks:
        - Com o dado de verdade: 60 contra 15, ou seja 4,0× (era 46 contra 15, 3,07×). O
          tile único de 15 esgota em 5 viagens; o 4,0 é o lajedo contra um tile vazio.
        - Com rendimento injetado grande (1500 por tile, nada esgota): 57 contra 63, ou
          seja 0,90×. Uma pedreira com um pedreiro colhe um tile por vez: tiles a mais não
          aceleram nada quando nenhum acaba.
        - **Hipótese, não medida:** o 57 < 63 viria de o lajedo farto oferecer um tile
          escolhido mais longe da porta que a rocha colada da jazida única.
        - Na pedreira, abrir mais tiles só vale como reserva de veio. É característica,
          registrada logo abaixo.
        - **Correção da noite 13:** eu tinha escrito aqui que "o cardume não esgota na
          janela". Está errado. O pescador de um cardume entregou 20, exatamente o
          `rendimentoPorTile` do peixe: o cardume esgotou. A pedreira de um tile entregou
          15, o da rocha. Os dois são o mesmo caso.
      - **Consequência na gaveta:** a saída cabe 5, e o lote é 3. Cabe um lote só; o
        segundo entra depois que o serf leva o primeiro. Medido em `tests/F15a-producao.test.ts`
        (`TETO_EM_LOTES`).
      - **Regra nova:** `producao/por-viagem-divide`. O `porViagem` de quem colhe um recurso
        `nunca` precisa dividir o `rendimentoPorTile` (rocha 15 / 3). Senão o resto fica
        preso no tile, porque o claim exige o lote inteiro. Coberta pela fixture da
        `tests/F03-dados-validados.test.ts`.
    - **Característica, não defeito: quem esgota não acelera com mais tiles (operador,
      2026-09-27, noite 14).**
      - **O que se mediu:** a pedreira com rocha farta dá 0,90× (57 contra 63, nenhum
        tile esgota, `test-output/LOTE3-c-pedreiro-lote.json`).
      - **O motivo:** o pedreiro colhe um tile por vez e a rocha não repõe. Abrir mais
        tiles não acelera nada, só estende o estoque. É diferente da fazenda por
        natureza, não por calibração.
      - **Para o jogador:** mais tiles de rocha ao alcance significam pedreira que DURA
        mais, não que produz mais rápido. Vale para todos os que esgotam:
        - pedreira (`rock`), pescador (`fish`) e minas (`coal`, `iron_ore`, `gold_ore`):
          regime `nunca`;
        - lenhador (`tree`): o regime é `porAcao`, mas a árvore não tem `reposicao` em
          `resources.json` e `modos` segue sem leitor. Hoje ninguém replanta, então ela
          esgota como as outras.
          - **Proposto (2026-09-27, noite 15), item F-REPL do BUILD_PLAN:** com o
            replantio, o lenhador sai desta lista e entra na de quem repõe, junto do
            milho e da cana. A sonda do item (dado injetado, zero código) deu 21
            troncos contra 18, e 79 ticks parado contra 2 329.
          - **Entregue (2026-09-27, noite 16), F-REPL-a:** o toco rebrota, e a linha
            de cima caiu. `tree.reposicao` tem `semear` 53 s e `crescer` 412,5 s
            (265 e 2 063 ticks), `[proposta]`, pela proporção do KaM. Números da
            corrida, 12 000 ticks, `w1` sozinho (`test-output/F-REPL-a.json`):
            - mata de 2 tiles: 16 troncos contra o teto de 8 sem replantio;
            - mata de 1 tile: 12; mata inteira (9 tiles): 21. A razão N:1 é **1,75**;
            - a mata inteira não chega a replantar em 12 000 ticks, porque o rodízio
              dá a volta na lista antes de voltar ao primeiro toco. Por isso os 21
              são os mesmos com e sem `reposicao` nessa janela.
              - Corrigido em 2026-09-27 (noite 17): antes dizia "corta a adulta
                antes". O rodízio (`proximoTrabalhoDoRodizio`) anda com cursor e
                aceita colher ou semear, o que vier primeiro depois dele. A
                observação abaixo depende disso.
            - **Observação do operador (2026-09-27, noite 16): com mata grande, o
              replantio só entra quando a mata acaba.** É o comportamento certo:
              cortar o que já está pronto vem antes. Mas o jogador não vê o
              replantio funcionar até ter problema. **Se no playtest parecer que o
              modo (F-REPL-b) não faz nada, é isso:** com 9 tiles adultos ao
              alcance, `cortar` e `cortar_e_plantar` dão a mesma corrida até a
              última adulta cair. Não é defeito, e não há número a girar.
              - **PREMISSA CORRIGIDA (2026-09-27, noite 17), vale só para lenhador
                SOZINHO na mata.**
                - Registro do operador (2026-09-28): "Eu ditei a observação errada
                  ontem, e ela valia só para um lenhador sozinho." O erro foi da
                  observação ditada por ele; a medição da F-REPL-a estava certa.
                - O mecanismo é a volta do cursor, não "adulta
                antes". Com um lenhador, dá no mesmo: o primeiro toco só volta a ser
                visitado quando a volta termina, e a volta termina quando a mata
                acaba.
              - **Com dois lenhadores na mesma mata, o replantio entra cedo.**
                - Medido por sonda apagada: no `cenarioOraculo`, `w1` e `w2` dividem
                  os mesmos 9 tiles, e o `lenhador-2` semeia a partir do t2600, com
                  7 adultas ainda ao alcance dos dois.
                - Por leitura do código, não medido: cada prédio tem o seu cursor, e
                  o de um passa pelo toco que o outro deixou.
                - É o caso da abertura real (`aberturaDaFaseA` põe os dois lenhadores
                  na mesma mata), então lá o jogador vê o replantio cedo.
            - A re-medida do lenhador (N:1 contra a serraria, o 2:1, o lote de 2)
              continua depois da F-REPL-b. Isto é medição; nada gira.
      - **Quem a razão N:1 mede:** só quem REPÕE, `corn` (fazenda 2,875×, boa) e
        `grapes` (Canavial 1,5×). O 1,3× do pescador e o 4,0× da pedreira com o dado real
        medem o tamanho do veio, não o modelo.
    - **Totais: não giram (operador, 2026-09-27, noite 14).** Com as fases separadas e o
      lote do pedreiro, o modelo está onde deveria. Os números giram quando o jogo
      mostrar problema, não porque a tabela pede.
    - **Lenhador com lote de 2: medido, NÃO proposto (2026-09-27, noite 14).**
      - **Pergunta do operador:** o lenhador tem o mesmo caso do pedreiro (331 no tile,
        nada na casa, 1 por viagem). Um lote de 2 faria por ele o que os 3 fizeram pelo
        pedreiro?
      - **Medido** (sonda apagada, `cenarioOraculo`, `w1`, 12 000 ticks, gaveta esvaziada;
        lote de 2 = fases ×2, ciclo 846, `sai` 2):

        | lenhador | troncos entregues | andando por tronco | parado sem árvore | último depósito |
        |---|---|---|---|---|
        | 1 por viagem (hoje) | 18 | 113 | 2 329 ticks (19%) | t10157 |
        | 2 por viagem | 18 | 57 | 3 350 ticks (28%) | t8649 |

      - **O que o lote faz:** a caminhada por tronco cai à metade, como no pedreiro, e o
        ritmo enquanto há árvore sobe ~16% (≈ 500 contra ≈ 581 ticks por tronco no começo
        da janela).
      - **Por que não proponho:**
        1. **Neste cenário o lenhador é limitado pela mata, não pela caminhada.** As
           árvores ao alcance de `w1` caem de 30 para 0 em 12 000 ticks (medido a cada
           2 000: 30, 24, 16, 8, 2, 0), e ninguém replanta. O lote só esgota a mata mais
           cedo: os mesmos 18 troncos, com o lenhador parado mais tempo no fim. É a
           característica de quem esgota, logo acima.
        2. **Não há casa que justifique o lote.** O argumento do operador para o pedreiro
           foi que o lote paga o tempo na casa, e o lenhador tem 0 na casa. Lote sem casa
           é só aceleração de graça.
        3. **O KaM não tem.** O lenhador do KaM traz 1 por viagem (REFERÊNCIA acima); o
           pedreiro traz 3.
        4. **Quebraria o 2:1 calibrado.** O lenhador foi calibrado para o par dar ~274,5
           ticks por tronco, o ciclo da serraria (273). Com +16% enquanto há mata, a
           serraria vira o gargalo e o tronco acumula. Isso é giro de total, e o operador
           acabou de decidir que os totais não giram sem problema na tela.
      - **O que reabriria a pergunta:** o replantio (`modos`, hoje sem leitor). Com a mata
        repondo, o lenhador deixa de esgotar e a caminhada volta a ser o custo que o lote
        corta.
        - **Reaberta pelo item F-REPL (2026-09-27, noite 15).** Depois da F-REPL-b, esta
          medição roda de novo. O motivo 1 cai; os motivos 2 e 3 continuam; o motivo 4
          é refeito, porque replantar come tempo do lenhador e muda o 2:1.
      - **RE-MEDIDO depois da F-REPL-b (2026-09-27, noite 17), a pedido do operador.
        Medição; nada girou.**
        - **Como:**
          - sonda apagada, `cenarioOraculo`, modo `cortar_e_plantar`, gaveta
            esvaziada a cada tick;
          - a condição das unidades é reposta a cada tick. O cenário não tem comida,
            e sem isso todo civil morre no t12 000;
          - regime estável: 48 000 ticks, medidos de 24 000 a 48 000. A janela de
            48 000 a 72 000 repete (w1 com 9 tiles: 40 contra 39 troncos, e o par
            igual ± 3 %);
          - "lote 2" é fases ×2 e `sai` 2, a mesma derivação da noite 14.
        - **Razão N:1 por tiles** (`w1` sozinho, `w2` pausado, mata encurtada no
          estado), em troncos por 24 000 ticks e ticks por tronco:

          | tiles | lote 1 | lote 2 |
          |---|---|---|
          | 1 | 22 (1 091) | 20 (1 200) |
          | 2 | 27 (889) | 32 (750) |
          | 3 | 32 (750) | 36 (667) |
          | 5 | 38 (632) | 40 (600) |
          | 9 | 39 (615) | 44 (545) |

          - 9:1 dá **1,77** no lote 1 e **2,2** no lote 2. Com 5 tiles o lote 1 já
            está a 97 % do teto.
          - Com 1 tile o lote 2 rende menos: ele espera o crescer, e 44 % do tempo
            do lote 1 já é espera.
        - **Onde vai o tempo por tronco** (`w1`, 9 tiles, regime estável, rótulo da
          FSM contado tick a tick):

          | | no tile | descanso | caminhada | plantio | total |
          |---|---|---|---|---|---|
          | lote 1 | 337 | 93 | 116 | **70** | 615 |
          | lote 2 | 329 | 93 | 62 | **62** | 546 |

          - **Replantar come ~70 ticks por tronco**: um plantio de 265 ticks
            repartido pelos 4 troncos da árvore, mais a ida.
          - Antes do replantio (0 a 12 000, mata em pé), o mesmo `w1` fazia 571,
            com caminhada de 141. A conta da calibração (423 + 125 + 1 = 549) já
            ficava 4 % abaixo do medido.
        - **O 2:1 com a serraria mudou sozinho.** A serraria gasta 273 ticks por
          tronco (`ticksDoCiclo` do dado), e o orçamento de cada lenhador é 546.

          | par `w1`+`w2`, a abertura real | 0–12 000 | 24 000–48 000 | 48 000–72 000 |
          |---|---|---|---|
          | lote 1, ticks por tronco do par | 308 | 304 | 312 |
          | lote 2, ticks por tronco do par | 300 | 279 | 279 |

          - Com o lote 1, o par entrega 87–90 % do que a serraria consome, em toda
            janela. A proporção que fecharia é ~2,25:1.
          - Com o lote 2, entrega 98 %: a caminhada cai à metade (116 → 62) e paga
            o plantio. `w1` sozinho fica em 545,5, o orçamento ao tick.
        - **Os quatro motivos da noite 14, de novo:**
          1. a mata acaba: **caiu**, medido. Com 5 tiles ou mais, `w1` nunca espera
             árvore (0 ticks com 9 tiles, 1 128 com 5);
          2. não há casa que justifique o lote: **continua**, argumento de desenho;
          3. o KaM traz 1 por viagem: **continua**, referência;
          4. quebraria o 2:1: **inverteu**. Quem está fora do 2:1 agora é o lote 1
             (87–90 %); o lote 2 o devolve (98 %). É o único motivo de número dos
             quatro.
        - **OBSERVAÇÃO ABERTA — decisão do operador (2026-09-28): não gira agora;
          espera a VARREDURA-KAM.** Os três números que ficam registrados:
          - **87–90 %** do consumo da serraria, com lote de 1 (o dado de hoje);
          - **98 %**, com lote de 2;
          - **~2,25:1**, a proporção que fecharia com lote de 1.
          - Os dois porquês dele:
            - 10–13 % de serraria parada não aparece na tela, e girar número sem
              sintoma é o que se combinou não fazer;
            - a varredura pode trazer informação que muda a conta. O lote por
              viagem é justamente o tipo de coisa que o KaM resolve de outro jeito.
          - Reabre quando a VARREDURA-KAM voltar, ou quando a tela mostrar serraria
            parada.
        - Histórico (noite 17, antes da decisão). Contra o lote 2 sobram só os
          motivos de desenho, 2 e 3. As saídas eram três:
          - nada: 10–13 % de serraria parada ainda não é problema na tela;
          - lote 2 no lenhador;
          - a proporção de referência para ~2,25:1.
          - Recomendo nada por ora, pela regra "número gira quando o jogo mostra
            problema". Mas a pergunta dele tem resposta: pelo número, o lote 2 volta
            a fazer sentido.
    - **REFERÊNCIA KaM — o replantio (medido no fonte do KaM Remake, clone de
      2022-06-01, só no scratchpad; nenhum arquivo entra no repositório).**
      - Crescer, em `KM_ResMapElements.pas:71-82`:
        - árvore: `TREE_AGE_1` 2 400, `TREE_AGE_2` 5 000, `TREE_AGE_FULL` 8 000;
        - milho: `CORN_AGE_FULL` 6 400, na mesma unidade;
        - a árvore leva **1,25×** o milho.
      - Tempo no tile, em `KM_Units_WorkPlan.pas:249-252`: plantar é `ua_Work` ×12;
        cortar, ×15 mais 20. Plantar ≈ **0,8×** o corte no tile.
      - Modos: `TWoodcutterMode = (wcm_Chop, wcm_ChopAndPlant)`, que são dois, sem
        "só plantar" (`KM_Houses.pas:13`).
      - Três idades antes da adulta: três estados de crescimento na arte (BRIEF-ARTE,
        `arvore`).
      - **Uso:** a proporção entra no `tree.reposicao` da F-REPL-a como `[proposta]`.
        Os números absolutos do KaM não entram.

- [2026-09-24] o terreno passou a existir (F-T1) e viagem deixou de ser linha reta | medido: a
  travessia de 36 tiles ao redor do lago custa **292 ticks** contra **252** no mesmo trajeto sem
  terreno (`test-output/F-T1.json`), 16% a mais só por contornar | `data/maps/sertao-128.json`,
  `terrain.json.custoDeMovimento`
- [2026-09-24] `areia 1.50` e `campoArado 1.45` saíram do papel: até a F-T1 o A* nunca os alcançava,
  e agora a faixa de areia do sul e as duas manchas de solo arado cobram de verdade | ninguém
  calibrou esses dois números contra jogo nenhum — eles vêm da proposta | `terrain.json`
- [2026-09-20] o bônus efetivo da estrada é 1,4 e não 1,30: estrada 5 ticks/tile, grama 7 (6,5 arredonda para 7)
  | `custoDeMovimento.grama` 1.30 a `tickHz` 10 e escala de movimento 2.0, com um único `Math.round`
  | data/terrain.json, data/time.json (não é bug do loader: é a granularidade de 10 Hz)
  | **decidido pelo operador: fica** — corrigir exigiria mudar `tickHz`, que mexe em tudo, e o excesso favorece a
  estrada, que é a direção certa. Só reabrir se `tickHz` mudar por outro motivo.
- [2026-09-23] a estrada PERDE para a grama acima de ~34° de inclinação, e a F18d (entrega de construção em
  modo livre) tornaria isso visível: a rua vira opcional em metade dos traçados
  | passo medido do dado: estrada reta 5 ticks, grama reta 7, grama DIAGONAL 9 — e no modo `'estrada'` a
  diagonal não liga (`tests/F10-astar.test.ts:315`), então a rua é 4-conectada. Para `dx × dy` (`dx ≥ dy`),
  estrada custa `5dx + 5dy` e a perna livre `7dx + 2dy`; empatam em `dy/dx = 2/3`. Aritmética sobre
  `terrain.json` × `time.json` × `units.json`, NÃO `npm run sim`.
  | data/terrain.json (`custoDeMovimento`), data/time.json (`escalas.movimento`)
  | **decidido pelo operador, 2026-09-23: NÃO se conserta com número.** Subir `custoDeMovimento.grama` de 1,30
  para ≥1,45 faria a rua ganhar em todo ângulo, mas desacelera serf, laborer e especialista em 15% para
  consertar geometria. A saída é a **F18e — Estrada diagonal**, promovida do `IDEIAS.md` para a fila por causa
  desta medição. Reabrir só se, com a diagonal ligada, a rua ainda perder em algum ângulo — aí sim é número.
  | **FECHADO na F18e, 2026-09-24, REMEDIDO com o A\* rodando (não mais aritmética):** `test-output/F18e.json`,
  `dx = 12`, `dy` de 0 a 12 — a estrada ganha da grama nos treze ângulos, por 24 ticks constantes (a rua anda
  os mesmos passos da grama e paga 2 ticks a menos em cada um, reto ou diagonal). Não há mais ponto de virada,
  e `custoDeMovimento.grama` fica em 1,30. O teste que mede está em `tests/F18e-diagonal.test.ts` e roda no
  `npm run verify`: se algum ângulo voltar a perder, ele acusa.

- [2026-09-20] 4 serfs levam 5538 ticks (~9 min a 1x) para entregar os 100 materiais de 20 obras de uma vez
  | logística lenta se o jogador planta muitas obras juntas; layout sintético do teste de carga, não partida
  | data/units.json (velocidade a pé 1.0 tile/s) e o número de serfs treinados
- [2026-09-22] com várias obras plantadas e NENHUM material entregue ainda, os laborers acabam todos na ÚLTIMA obra
  plantada, depois de um tempo | sugere que largam a tarefa no meio e reclamam outra — `esperando_material` é o
  único estado que libera (`'pedido-da-unidade'`, que reabre), e sem material nenhuma obra é trabalhável
  | src/sim/systems/laborers.ts, data/construcao.json (`laborersMaximosPorObra`)
  | **verificar na F17**, com estradas e serfs entregando de verdade, ANTES de decidir qualquer regra de
  prioridade — pode desaparecer sozinho quando houver material. Observação do operador; não confirmada por
  execução minha.
  | **[2026-09-23] VERIFICADO na F17, com material chegando — o efeito continua, mas a causa suposta cai.**
  Em 20 amostras seguidas (tick 50 a 1000, de 50 em 50) os DOIS laborers estavam sempre na MESMA obra: nunca
  houve 1+1, e `laborersMaximosPorObra` 4 nunca foi atingido porque só existem 2 laborers. O que NÃO se
  confirmou é "largam a tarefa no meio": cada obra vai até o fim antes de o par migrar — p15 completa no 265,
  p14 no 504, p13 no 786, p47 no 1046. Não é abandono, é atendimento em SÉRIE.
  A ordem é o inverso da ordem de plantio (as três primeiras nascem no mesmo tick 1; eles pegam a última).
  Efeito para o jogador: quem planta A, B, C vê C subir primeiro e A por último. Custo real medido: nenhum —
  serializar 2 laborers é mais rápido que dividi-los. É questão de legibilidade, não de vazão.
  | medido, `test-output/F17.json` (`amostras[].laborersPorObra`, `ordemDeConclusao`)
- [2026-09-22] o veio da Quarry rende 200 pedras: ~33400 ticks, ~55 min de produção contínua na escala 2.0
  | `quarry.veio.rendimento` 200, número de PARTIDA aprovado pelo operador, nunca medido em partida
  | data/production.json
  | **calibrar na F15b**, junto com o resto do lote. A referência é o original: constroem-se várias pedreiras e
  elas se esgotam ao longo da partida — se uma só durar a partida inteira, o número está alto. Aprovado como
  ponto de partida, não como valor final.
  | **[2026-09-23] MEDIDO no cenário oráculo (não mais aritmética):** com veio 20 a pedreira zera no tick 3340 e
  com veio 40 no tick 6680 — 167 ticks por pedra nos dois, exatamente o `ticksDoCiclo`, sem intercepto. O
  pedreiro nunca para no meio (a gaveta escoa pelo nível 6), então a taxa teórica **é** a taxa real neste
  cenário. **Extrapolação declarada:** 200 × 167 = 33400 ticks = 3340 s ≈ **55,7 min de tempo de jogo a 1x**.
  É extrapolação linear de duas medições, não uma corrida de 33 mil ticks — o operador pediu assim para não
  gastar a sessão; se o número parecer fora de escala com o jogo rodando, vale a corrida longa.
  Nenhuma taxa mudou nesta sessão: a decisão do número fica para o lote.
- [2026-09-23] **a proporção 2:1 do GDD §4.5 bate quase no tick**: 2 Woodcutter's a 545 ticks/tronco dão um tronco
  a cada 272,5 ticks, e a Sawmill consome um a cada 273 (`ticksDoCiclo`). Em 3000 ticks o carpinteiro ficou em
  `esperando_insumo` 661 ticks — todos em UMA sequência, no arranque, e zero depois que a primeira entrega
  chegou. | data/production.json | medido, `test-output/F15.json`; o atraso do arranque é logística (o primeiro
  tronco leva 628 ticks para chegar ao armazém), não taxa. Não mexer na receita por causa dele.
- [2026-09-23] **o arranque do oráculo é lento e é transporte, não produção**: primeira pedra no armazém no tick
  207, primeiro tronco no 628, primeiro timber no 968 (≈100 s de jogo até o primeiro timber existir).
  | data/units.json (velocidade a pé), quantidade de serfs | medido, `test-output/F15.json`. Com 4 serfs a fila
  do quadro NUNCA acumulou: em todas as amostras de 100 em 100 ticks havia zero tarefa `aberta`. Se houver
  ajuste a fazer, é no arranque, não na vazão.
  | **PREMISSA MORTA (marcada em 2026-09-30, lote de recalibração):** desde o T2 (D-TRANSPORTE-03,
  oferta × demanda) o tronco vai do lenhador direto à serraria e **não passa mais pelo armazém**
  (F15: "tronco no armazém" 740 → nunca). Cai o marco do tronco no armazém. Continuam válidos a 1ª
  pedra (630, igual nas quatro árvores) e a leitura "o arranque é transporte". A 1ª tábua foi de
  1081 para 1077. Medida: `PROGRESS.md`, 2026-09-30, leva 2, item 8.
- [2026-09-23] **veio esgotado deixa o especialista parado para sempre**: no tick em que o veio zera sai
  `vein-exhausted` e o pedreiro entra em `esperando_insumo` e fica — 1000 ticks depois continua lá, ocupando a
  pedreira. | src/sim/systems (ocupação), não é número | medido com veio curto (zerou no tick 835). Não quebra
  critério escrito nenhum (o aceite fala de `ocioso`), então não é bug: é buraco de desenho, registrado em
  `IDEIAS.md`. Importa para a calibração do veio — quanto mais curto o veio, mais cedo aparece.
- [2026-09-23] **a regra da porta proíbe empilhar prédios em coluna**: a checagem é simétrica (a borda sul precisa
  estar no mapa e livre), então o de baixo cobriria a porta do de cima e o de cima teria a própria porta coberta
  — dois prédios não podem se encostar na vertical, nos dois sentidos. Encostar na horizontal continua valendo.
  A vila pode sair mais esparsa do que o GDD §1.3 sugere. | não é número: é a regra `porta-sem-saida`
  | src/sim/placement.ts, docs/GDD.md §1.3 e §5.1
  | **decidido pelo operador (2026-09-23): a regra fica.** Razão dele: encostar na vertical de fato quebraria a
  entrega, e recusar no clique é melhor que o jogador descobrir que o prédio nunca recebe material — é fiel ao
  original, porta ao sul e estrada obrigatória.
  | **verificar na F17**, montando a abertura recomendada (2 Woodcutter's, 1 Quarry, 1 Sawmill) e vendo se cabe
  confortavelmente. **Se ficar apertado, a saída é reduzir a porta a UMA coluna em vez da borda sul inteira —
  não afrouxar a regra.** Nota pareada no item F17 do `BUILD_PLAN.md`.
  | **[2026-09-23] MEDIDO na F17: coube, e a regra da porta não custou um tile sequer.** Os quatro prédios
  ficaram ENCOSTADOS na horizontal, em fila única — (16,31), (19,31), (22,31), (25,31) — terminando colados no
  armazém, com uma rua reta só na linha de porta (y=33, 19 tiles). A regra proíbe empilhar em coluna, e a
  abertura recomendada não pede coluna nenhuma: uma fila na linha de porta é o arranjo natural e também o mais
  barato em estrada. **Não medi o caso apertado de verdade** (vila grande, várias fileiras) — isso só aparece
  na Fase B, com fazenda e minas. A redução da porta a uma coluna continua sendo a saída SE aparecer; nada
  nesta medição pede que ela aconteça agora.
  O que ficou apertado foi a PEDRA, não o espaço: 19 (rua) + 9 (plantas) = 28 das 30 iniciais.
  | medido, `test-output/F17.json` (`geometria`)
- [2026-09-23] **o ritmo da abertura não é a construção, é a REPOSIÇÃO de pedra**: os quatro prédios da Fase A
  sobem, ocupados, em 1077 ticks (~1,8 min a 1x) — dentro folgado dos 8–10 min que o GDD §1.3 dá para a abertura
  INTEIRA (16 prédios). Mas no tick 917 o armazém chegou a **3 pedras**, com 2 de folga sobre o que a vila gastou,
  e a pedreira repõe uma a cada ~162 ticks (bate com o `ticksDoCiclo` 167 do item do veio). Continuar o §1.3 a
  partir daqui (3 Quarries, mais Woodcutter's) é esperar pedra, não plantar.
  | `quarry` (produção por minuto), `custoStonePorTile` da estrada 1, `estadoInicial.stone` 30
  | data/production.json, data/terrain.json, data/economy.json | medido, `test-output/F17.json`
  (`menorNoArmazem`, `marcos`). A serraria só desbloqueia no tick 504 (precisa de um Woodcutter's COMPLETO),
  então a cadeia da madeira é serial por desenho — isso não é o gargalo; a pedra é.
  | **[2026-09-23] confirmado por sonda:** em 4000 ticks da abertura, os serfs fizeram 88 escolhas e em
  **zero** tick havia tarefa de obra E tarefa para o armazém abertas ao mesmo tempo. A escada de
  `delivery.json` está certa e é inerte na Fase A: nunca há o que desempatar. Ver `PROGRESS.md`,
  "Sonda do operador — prioridade do serf ocioso".
- [2026-09-23] **"timber acima do inicial" demora 3184 ticks, e quase tudo é a dívida das plantas**: as quatro
  plantas debitam 13 timber ANTES de qualquer produção, então o saldo só passa os 40 iniciais depois de 14
  tábuas entregues. A primeira tábua chega no tick 1488 e a serraria entrega ~1 a cada 120 ticks a partir daí.
  | não é número errado: é o custo de reconstituir o estoque | data/buildings.json, data/production.json
  | medido, `test-output/F17.json`. Registrado porque a leitura ingênua ("a vila levou 5 min para produzir
  madeira") é falsa: a vila produziu a primeira tábua em 2,5 min; os outros 2,8 min foram pagar as plantas.

- [2026-09-23] **o enquadramento dos roteiros poe a obra parcialmente ATRAS do painel "Construir"**: foi validado
  na F16b, quando a obra era um retangulo simples e a sobreposicao nao escondia informacao nenhuma. Depois disso
  a obra ganhou o medidor de material (F17b) e o canteiro de nivelamento (F17d), e a F17e acrescenta cinco
  estagios visuais — o mesmo canto da tela passou a carregar quatro leituras em vez de uma.
  | nao e numero: e a geometria do cenario dos roteiros (posicao das plantas em relacao ao painel lateral)
  | tools/shots/F16b.js, tools/shots/F17b.js, tools/shots/F17d.js
  | **se a F17e precisar mostrar os seis estagios num screenshot, o enquadramento e o primeiro lugar a olhar.**
  Observacao do operador a partir do que relatei ao fechar a F17d; a evidencia ate aqui afirma sobre NUMERO
  (dataset e `window.__cangaco`), nao sobre pixel, entao nenhum aceite escrito depende da sobreposicao hoje.

- [2026-09-24] a pedreira deixou de render o mesmo em qualquer lugar (F-T2a) | medido: `200` fixo
  virou **195** numa jazida densa e **15** numa ponta de rocha isolada, com
  `resources.json.tipos.rock.rendimentoPorTile = 15` e `quarry.colheita.alcance = 6`
  (`test-output/F-T2a.json`) | `data/resources.json`, `data/production.json`
- [2026-09-24] o alcance 6 da pedreira é o número que decide se o lugar importa, e ele nunca foi
  calibrado | com alcance 6 a caixa de colheita tem 13×13 tiles e o melhor sítio do mapa padrão dá
  13 tiles de rocha; alcance menor estreita a escolha, maior a apaga | `data/production.json`
  (`quarry.colheita.alcance`) — **não mexer sozinho**: anda junto com `rendimentoPorTile` e com a
  densidade que `tools/gerar-mapa.js` semeia
- [2026-09-24] `ticksPorUnidadeRegenerada = 3000` (5 min de jogo) está no dado e **nenhum tipo o
  usa**: os três são `nunca`. Número sem efeito hoje | quando o primeiro `porTempo` nascer, é o
  primeiro a conferir | `data/resources.json`

- [2026-09-24] a floresta do mundo foi **re-limitada de 14 para 10 aglomerados** (F-D3) | a faixa
  `LIVRE_A_PARTIR_DE = 72` descartava em silencio os aglomerados que caiam no quadrante noroeste —
  quatro dos catorze, na semente 20260924. Sem a faixa, os catorze passaram a pegar e a camada de
  recurso saltou para **1133 tiles / 44,1 KB**, acima do teto de 40 KB que a F-T2a mede. O teto
  existia, era o descarte que o cumpria sem ninguem saber. Com 10, a camada fica em **935 tiles**
  (`rock 311 · tree 350 · fish 274`) | `tools/gerar-mapa.js` (`for (let i = 0; i < 10 ...)`) —
  **o numero e limite de tamanho de arquivo, nao de densidade de floresta**: o dia em que o teto da
  F-T2a subir, ele volta a ser escolha de paisagem

- [2026-09-24] **duas pedreiras que dividem o mesmo lajedo nao se revezam: uma produz e a outra
  parece parada sem motivo** | nao e numero errado e nao e pendencia tecnica — e o que o jogador ve.
  Desde a F-T2c o tile e reserva exclusiva de quem esta cavando nele (o aceite pede isso), e o
  desempate e a ordem de `unidades.ordem`: o mesmo pedreiro pede primeiro a cada ciclo, entao a
  segunda pedreira fica em `esperando_insumo` ate o tile secar, sem alerta e sem explicacao na tela.
  Nao e espera indefinida (o tile seca e as duas passam a esgotadas pelo mesmo predicado), e por isso
  nao e bug: e leitura. | `data/production.json` (`quarry.colheita.alcance` 6),
  `data/resources.json` (`rock.rendimentoPorTile`) e a densidade que `tools/gerar-mapa.js` semeia —
  **os tres decidem com que frequencia dois alcances se sobrepoem com UM unico tile em comum**
  | **round-robin entre predios fica FORA**: e mudanca de design, nao ajuste de numero.
  **Verificar no playtest, antes de qualquer coisa:** com a densidade de rocha que o gerador produz
  hoje (311 tiles de rock no mapa padrao) o caso pode ser raro — duas pedreiras vizinhas costumam ter
  varios tiles proprios, e o desempate so aparece quando a intersecao e de um tile so. Se for raro,
  nao se mexe em nada. Se for comum, o primeiro numero a olhar e o alcance, que ja esta neste diario
  como nao calibrado. | observado no aceite da F-T2c (`test-output/F-T2c.json`), em cenario montado
  de proposito para forcar a disputa; **nao medido em partida**

- [2026-09-24] **a terra arável do mapa é pouca e fica longe da vila** | medido: **130 tiles** de
  `campoArado` no mapa inteiro (0,8% de 128²), em dois blocos, o maior com 65 tiles no nordeste —
  a **~80 tiles** da vila de abertura (`tools/shots/F18.js`, `test-output/F18-shot.json`). Toda
  fazenda vai nascer longe, e a estrada até ela é o custo real da comida. É o mesmo formato do
  problema da rocha que virou a F-TP (11 lajedos, 85,5% do mapa sem nenhum ao alcance), e o número
  a olhar é do **gerador de mapa**, não da receita | `data/maps/sertao-128.json`
- [2026-09-25] **o número acima, refinado, e a conclusão dele é mais dura: não existe fazenda
  possível perto da vila** | medido nesta sessão varrendo as 16 384 posições do mapa com o alcance
  real da receita (`farm.colheita.alcance_tiles = 4`, do footprint): **748 posições** (4,6 %) têm
  ao menos um tile arável ao alcance, e a mais próxima do armazém da abertura está a **37 tiles**
  (Chebyshev; a mancha mais próxima começa em 42). A fazenda posta na aldeia, ocupada e ligada por
  estrada, fica **3000 ticks com as gavetas vazias** e o alerta `sem-campo`. O ajuste aqui não é de
  número de receita: ou o gerador espalha terra arável, ou o jogador ganha ferramenta para criá-la —
  e o operador já decidiu pela segunda (`docs/planos/campo-desenhado-pelo-jogador.md`) |
  `data/maps/sertao-128.json`, `tools/gerar-mapa.js`
- [2026-09-25] **a mesma queda, medida no oráculo e não só no cenário de teste** | `npm run sim --
  oraculo --ticks 3000/6000/9000`: o estoque de `stone` sai de **30** no tick 1 (linha de base, não
  zero) e sobe **+11, +12, +12** por bloco de 3 000 ticks, ou seja **~250 ticks por pedra** —
  2,4 pedras por minuto com uma pedreira. Contra os **167** de `ticksDoCiclo` é **1,50×**, e a
  diferença para o 1,59× do cenário de teste é exatamente o que o item acima diz: a viagem é
  geografia. O número "antes" **não existe medido** neste cenário — o plano supunha um "pedra por
  minuto da F19" e o `grep` não achou nenhum —, então o par honesto é
  `ticksDoCiclo` (dado) contra intervalo de entrega (medido), e não uma corrida velha contra uma
  nova | `production.json:predios.quarry`
- [2026-09-25] **o oráculo não serve para medição longa: a população morre de fome nele** | medido
  na mesma corrida: aos **11 500** ticks os quatro ocupantes estão nos prédios; aos **12 000** não
  há um civil vivo e as quatro tarefas de `ocupar` estão abertas, com **15 pães e 10 carnes
  paradas no armazém**. Não é bug da F20 nem da F-T3: `cenarioOraculo`
  (`tests/helpers/producao-cenario.ts`) **não tem Bodega**, e desde a F20a comer exige `inn`
  completa (`src/sim/systems/fome.ts`, `ehBodegaCompleta`) — comida em armazém sem Bodega é comida
  que ninguém alcança. A consequência prática é de medição: **12 000 ticks de oráculo medem uma
  aldeia que morreu no meio**, e foi por isso que a medida acima para em 9 000. O aviso está escrito
  também no próprio `cenarioOraculo`, que é onde a próxima sessão vai medir | `condition.json:inn`,
  `tests/helpers/producao-cenario.ts:cenarioOraculo`
- [2026-09-25] **a metalurgia é o gargalo da cadeia do ouro, e o minério empilha no armazém** |
  medido na F21 (`test-output/F21.json` e `test-output/zz-probe-F21.json`, cenário
  `cenarioDaCadeiaDoOuro`): `gold_mine` entrega 1 minério a cada **300** ticks e `coal_mine` 1
  carvão a cada **250**, mas `metallurgists` consome 1 de cada a cada **600** e devolve 2 de ouro.
  A razão de produção para consumo fica em ~**2:1** nos dois insumos, e o excedente **não some**:
  aos 8 000 ticks o armazém tinha `coal 15, gold_ore 11, gold 24` — onze minérios parados que a
  metalurgia nunca vai alcançar. Ou as minas são lentas demais para justificar duas, ou falta uma
  segunda metalurgia no aceite do jogador. **Não mexi em número nenhum** (Fase B congelada desde a
  F18) | `production.json:predios.{gold_mine,coal_mine,metallurgists}`
  **Resolvido pelo operador em 2026-09-25, e não é defeito**: duas minas para uma metalurgia **é o
  desenho**, e vem do GDD §4.5 — a fundição consome minério **E** carvão, então precisa das duas
  alimentando; a mesma seção já prevê *"+1 Farm cada 5 prédios que consomem milho; idem Coal
  mine"*. Os 11 minérios parados aos 8 000 ticks são **proporção a calibrar**, e ficam aqui com o
  resto até o ajuste em lote. Nada a corrigir item a item
- [2026-09-25] **a primeira moeda de ouro só chega ao armazém no tick 1030** | medido na F21: carvão
  em 250, minério em 300, os dois na metalurgia em 362 e 697, primeiro ouro fundido em **981**,
  primeiro ouro guardado em **1030**. A 10 Hz e na escala `economia` 2.0 isso é ~1 min 43 s de
  relógio para a primeira moeda com a cadeia inteira já construída e abastecida — sem contar o
  tempo de construir os quatro prédios. Como a escola cobra **1 de ouro por unidade**
  (`economy.schoolhouse.custoOuroPorUnidade`), o ouro de abertura (20) é que sustenta a aldeia
  inteira até lá; a cadeia não é alternativa ao estoque inicial no começo de partida |
  `production.json`, `economy.json:schoolhouse`
- [2026-09-25] **alcance 6 do pescador: o açude da vila dura 620 ciclos, e o lago grande é quase
  todo enfeite** | `fishermans.colheita.alcance_tiles` nasceu **6** na F-T4a, e o número é *a
  calibrar*, não medido contra nada. O que está medido: a cabana em (31,27), na margem sul do açude
  da vila, vê **31 tiles** ao alcance — os 31 do açude inteiro — e a linha do painel abre em **620
  unidades** (31 × `fish.rendimentoPorTile` 20). Um ciclo tira **1** unidade e entrega 1 peixe
  (620 → 619 na captura `F-T4a-2`), então **uma cabana leva 620 ciclos para secar o açude da
  vila**. No mapa inteiro há **274 tiles de cardume / 5 480 unidades nominais**, mas só **95 tiles
  / 1 900 unidades** são alcançáveis por qualquer cabana: o cardume mora em **2 lagos** (243 e 31
  tiles) e o grande tem **70 tiles de margem em 243**. Água nunca vira andável (`fish.regime:
  nunca` apaga a entrada), então o interior do lago grande é **permanentemente** inútil — ao
  contrário da árvore, que ao ser cortada abre o anel seguinte (350 tiles, 12 capoeiras, **301
  alcançáveis hoje e 350 no fim**). Os dois parafusos, quando o lote for ajustado: `alcance_tiles`
  (mais alcance = mais margem, não mais lago) e `fish.rendimentoPorTile` (20). Alcance menor que 6
  não é neutro: a **margem** é que limita a cabana, não o lago |
  `production.json:fishermans`, `resources.json:fish`, `test-output/F-T4a.json`

- [2026-09-25] **o minério do mapa inteiro cabe em 56 tiles, e uma mina alcança no máximo 12
  deles** | os três `rendimentoPorTile` da F21b (carvão 15, ferro 12, ouro 8) nasceram *a
  calibrar*: são proporção entre si (o carvão é o que mais se gasta, o ouro o mais raro), medida
  contra nada. O que está medido: o gerador semeia **25 tiles de carvão / 375 unidades**, **20 de
  ferro / 240** e **11 de ouro / 88** (`test-output/F21b-veios-no-mapa.json`), e **100 % deles são
  alcançáveis** — o veio nasce na saia da serra, nunca no miolo. Isso é o mundo **inteiro**: não há
  segundo depósito. Um ciclo da mina de carvão leva **300 ticks** (4 ciclos em 1 200,
  `test-output/F21b-mina-esgota.json`) e consome **1** unidade do tile, e o melhor ponto legal de
  cada mina alcança **12 tiles de carvão (180 unidades), 10 de ferro (120) e 10 de ouro (80)**.
  Logo **uma mina de carvão bem plantada seca o que alcança em ~54 000 ticks — 1 h 30 de relógio a
  1x** —, e o mapa todo dá 375 ciclos de carvão para a partida inteira. Se isso for curto demais,
  os dois parafusos são `rendimentoPorTile` (multiplica o estoque sem mexer no mapa) e o tamanho
  do veio em `tools/gerar-mapa.js:VEIOS_DE_MINERIO` (muda o mapa e exige regerar). O terceiro,
  `alcance_tiles` 6, não ajuda: a encosta é que limita, como no açude do pescador |
  `resources.json:coal,iron_ore,gold_ore`, `tools/gerar-mapa.js`, `test-output/F21b-*.json`

- [2026-09-25] **46 tiles de rocha viraram veio, e a pedra do mapa caiu de 311 para 265** | o
  minério nasce na saia da serra, e tile de saia já tinha `rock`. Nenhuma pedreira da abertura
  perde nada (o lajedo da vila está intocado, e as duas contagens de `tree`/`fish` saíram idênticas
  byte a byte), mas o estoque de pedra **do mapa inteiro** é 15 % menor do que era antes da F21b.
  Não mexi em nada por isso: entra aqui para o lote, junto com `rock.rendimentoPorTile` (15) |
  `data/maps/sertao-128.json:contagemDeRecursos`
- [2026-09-25] **FORMA dos lajedos depois do veio: nenhum ficou pequeno demais para uma pedreira
  de alcance 6** | pedido do operador no mesmo dia, com o argumento certo — "pedreira depende de
  lajedo aglomerado, e a medição do BUG-C mostrou que **forma decide, não média**", então a queda
  de 311 para 265 não responde sozinha. Medido no mapa inteiro, versão de antes contra a de agora
  (`test-output/F21b-lajedos-depois-do-veio.json`): dos **11** aglomerados de rocha, **9 estão
  intocados** (inclusive o da vila); só o 1 (88 tiles, 26 viraram veio) e o 2 (74, 20 viraram) foram
  atingidos, e o veio os **fragmentou**, não os encolheu por igual — 11 aglomerados viraram **25**,
  o 1 quebrando em 24/8/8/6/6/4/2/2/2 e o 2 em 19/10/9/8/4/2/2. O que importa para o jogo é a
  posição da pedreira, e por ela nada morreu: das **13 964** posições legais do mapa, as que têm
  ao menos uma rocha alcançável em 6 caíram de **1 737 para 1 736** — **uma única** posição,
  (87,106), perdeu a última rocha, e ela tinha exatamente 1. A melhor pedreira do mapa foi de
  **56 para 55 tiles** (840 → 825 unidades) e 549 posições perderam alguma rocha (pior caso −15,
  em (106,94)). A média por posição com rocha caiu de 14,7 para 12,8 — e é justamente a média que
  o BUG-C ensinou a não usar sozinha. **Conclusão: nada a ajustar.** Fica registrado porque o
  fragmento de 2 tiles é pedreira que esgota em 30 unidades, e isso é do lote de
  `rock.rendimentoPorTile` | `tools/gerar-mapa.js:VEIOS_DE_MINERIO`, `data/resources.json`
- [2026-09-25] **a folga de 4 de pedra na abertura é TENSÃO, não acaso — o número
  fica, e o que estava errado era a pergunta** | pedido do operador no mesmo dia:
  *"folga de 4 é acaso ou é tensão de design? Meça: com os 30 de pedra e rua de 26,
  quantos tiles de estrada sobram para o jogador ligar o quinto prédio que ele
  construir? Se for zero, o número está errado."* **A resposta da pergunta como ele a
  escreveu é ZERO** (`test-output/F-T4b-folga-de-pedra.json`): `custoStonePorTile` 1,
  estoque inicial 30, a rua da abertura 26 tiles = 26 de pedra, e o arranque mínimo
  (woodcutters 2 + quarry 2, as duas únicas que não dependem de nada) come os 4 que
  sobram — `tilesDeRuaQueSobramNoTick0: 0`. **Mas esse zero é o da rua INTEIRA de uma
  vez, que é a ponta cara de uma escolha que existe.** Medido contra a regra da sim, e
  não por conta minha (`test-output/F-T4b-escalonado.json`, sonda desta sessão): ligar só
  a pedreira (que produz pedra) e a PRIMEIRA casa de lenhador (que desbloqueia a
  serraria) custa **18 tiles**, e `predioLigadoAoArmazem` devolve `true` para as duas
  no **tick 168** — sobram **8** de pedra, ou seja 8 tiles para o quinto prédio, sem
  esperar produção nenhuma. Ligar tudo no tick 0 deixa 0; ligar em duas etapas deixa
  8. **É exatamente a tensão do KaM que o operador descreveu: o jogador escolhe entre
  ligar tudo agora e guardar pedra, e as duas pontas estão medidas.** E a vila NÃO
  perde antes do primeiro clique: mesmo na ponta cara ela se liga (a F17 fecha a Fase
  A no tick 4266), o estoque toca 0 no tick 617, fica em 0 de ~750 a ~2000 e volta a
  subir com a pedreira — 19 no tick 6000. **Conclusão: nada a ajustar em
  `estadoInicial.estoque.stone`.** — **SUPERADA no mesmo dia pela decisão do
  operador (entrada abaixo): o número virou 34.** A medida acima continua válida como
  descrição do que 30 fazia; a conclusão "nada a ajustar", não. O que fica de dívida é que a folga de 4 é IGUAL ao
  arranque mínimo de 4: é fio de navalha, não ladeira. Um tile a mais na rua, ou 1 de
  pedra a mais em quarry/woodcutters, torna a abertura impossível — e é por isso que o
  orçamento agora estoura no gerador com as duas medidas na mensagem
  (`tools/geometria-da-abertura.mjs`), em vez de sair `sem-pedra` três passos depois.
  **Como refazer as duas medidas:** as sondas eram testes temporários e saíram no
  mesmo commit — o que fica é o JSON. A da folga percorre 6 000 ticks da abertura
  amostrando `estoqueDosArmazens(s)['stone']`; a do escalonado emite um `PlaceRoad`
  com os 18 tiles (`21,33`..`29,33` mais o ramo `30,33`..`34,29`), planta quarry e
  woodcutters, roda até `predioLigadoAoArmazem` devolver `true` para as duas e lê o
  estoque. **Cuidado medido na sessão:** `PlaceRoad` deixa a rua *planejada*, não
  assentada — perguntar a ligação no tick 1 devolve `false` para tudo e parece
  resposta. Se um dia o lote mexer aqui, mexa nos três juntos: estoque inicial,
  `custoStonePorTile` e o `stone` das duas casas do arranque | **nada girado** |
  `data/economy.json:estadoInicial.estoque.stone`,
  `data/terrain.json:estrada.custoStonePorTile`, `data/buildings.json`
  (quarry.stone, woodcutters.stone)

- [2026-09-25] **a folga da abertura subiu de 4 para 8 de pedra por decisão do
  operador: 30 → 34 em `estadoInicial.estoque.stone`** | ele decidiu contra a conclusão
  da entrada acima, e o motivo dele não é ritmo: *"a tensão que você mediu continua
  existindo — as duas pontas passam a ser 4 e 12... O que some é o fio de navalha: hoje
  um tile a mais na rua torna a abertura impossível, e isso é ausência de margem, não
  decisão."* É o único item deste diário girado fora de lote, e de propósito: o que ele
  ajustou foi a **margem** do fio de navalha que a medida anterior apontou como dívida,
  não um número de ritmo. **Medido depois de mexer** (`test-output/F-T4b-folga-8.json`,
  sonda desta sessão, janela de 5 300 ticks, critério de Fase A igual ao da F17 — quatro
  prédios completos, ocupados, ligados e o timber acima da linha do tick 0):
  · **ponta A, ligar tudo no tick 0** — rua de 26 tiles, sobram **4** para o quinto
  prédio, a Fase A fecha no **tick 3992**, o estoque toca **0 no tick 875**, fica em 0
  por **367 ticks** e volta ao positivo no **1023**, nenhuma recusa;
  · **ponta B, escalonar** (18 tiles: pedreira + primeira casa de lenhador) — sobram
  **12**, a Fase A fecha no **4741**, toca 0 no **968**, fica em 0 por **1311 ticks**,
  volta no **2060**, nenhuma recusa.
  **A escolha continua existindo** (4 contra 12, e a ponta que guarda pedra paga 749
  ticks de Fase A mais lenta), então não volto para 6. O que mudou de qualidade: a ponta
  A deixou de ser zero — quem liga tudo ainda tem 4 tiles de rua na mão.
  **Ressalva medida, e ela enfraquece a tensão:** rodei uma terceira ponta que escalona
  **e guarda** margem de 8 antes de comprar o resto da rua, e saiu **idêntica à B**
  (`tickDoRestoDaRua: 1` nas duas) — com 34 de pedra os 8 tiles restantes já cabem no
  tick 1 mesmo guardando 8, ou seja "escalonar" virou questão de um tick, não uma
  aposta. A tensão sobrevive na escolha de **geometria** (quanto de rua comprar), não
  mais numa espera. Se o lote quiser a aposta de volta, o parafuso é o mesmo trio da
  entrada acima | **girado: `stone` 30 → 34** |
  `data/economy.json:estadoInicial.estoque.stone`

- [2026-09-25] **HIPÓTESE, registrada a pedido do operador ao fechar o Lote 1: pedreira,
  lenhador e minas têm o mesmo padrão da fazenda, e o conserto deve ser o mesmo** | as taxas
  de `quarry` (1,8/min → 167 ticks), `woodcutters` (0,55 → 545), `gold_mine`, `coal_mine`,
  `iron_mine` e `fishermans` foram calibradas antes de a caminhada existir (F-T3), e desde
  então o intervalo de entrega é `1 + ida + ticksDoCiclo + volta` — pedreira **~250-266**
  medido contra 167 do dado (entradas acima, 2026-09-25). Na fazenda, o diagnóstico foi que a
  colheita sozinha já ocupava o orçamento inteiro de quem consome (moinho 246), e por isso
  nenhum outro parafuso fechava; o conserto foi recalibrar a COLHEITA para que colheita +
  viagem + plantio diluído coubessem no ciclo do consumidor, com a viagem dentro da conta de
  propósito. **A hipótese:** se a colheita da pedreira também ocupa o orçamento inteiro de quem
  consome pedra (obra e estrada não têm ciclo de consumo fixo, então o "consumidor" ali é o
  ritmo de abertura do GDD §1.3 — 8 a 10 min para os 16 prédios), o conserto é o mesmo:
  encurtar `ticksDoCiclo` de modo que ciclo + viagem devolva o intervalo de entrega que o
  número original descrevia. Para a madeira, o consumidor É fixo (serraria 273), e a proporção
  2:1 da F15b foi medida antes da F-T4b pôr o lenhador para andar: é o primeiro lugar a
  re-medir. **Não medido; não é decisão.** *(MEDIDA no mesmo dia, na entrada seguinte: de pé para a
  MADEIRA, e CAI para a pedra — a viagem da pedreira depende do lugar, não do prédio.)*
  Entra no próximo lote junto com
  `rock.rendimentoPorTile`, `alcance` e o resto das entradas de pedreira e minas acima |
  `production.json:predios.{quarry,woodcutters,gold_mine,coal_mine,iron_mine,fishermans}`,
  `docs/calibracao-fase-b.md` (o método)

- [2026-09-25] **MEDIDO, a pedido do operador: a hipótese acima vale para a MADEIRA e não
  vale para a PEDRA — e o que ela erra é achar que existe um número por prédio** | sonda
  temporária na **abertura de verdade** (`aberturaDaFaseA`, a mesma do F17, semente do
  dado), 12 000 ticks, intervalo entre eventos `goods-produced` do mesmo prédio, já
  descontada a rampa (o primeiro evento de cada um é o marco, não entra em intervalo):
  **pedreira 211,2** (204–222, 53 entregas) contra **167** do `ticksDoCiclo` = **1,26×**;
  **lenhador 690,3 e 652,6** (dois prédios) contra **545** = **1,27× e 1,20×**; **serraria
  341,8** contra **273**, com **mínimo exatamente 273** e máximo 512.
  **(1) A pedra não repete o caso da fazenda.** A hipótese esperava a viagem comendo o
  orçamento inteiro; ela come **26 %**, não os ~60 % que o número antigo sugeria (266
  contra 167, medido na fixture da F15a). A diferença **não é do prédio, é do LUGAR**: na
  fixture a pedreira estava a 7 tiles do lajedo; na abertura ela nasce **colada** nele,
  pela regra de posição da F-T4b. Um `ticksDoCiclo` calibrado para "ciclo + viagem" ficaria
  certo num mapa e errado no outro, e é isso que o `alcance_tiles: 6` já queria dizer.
  **Girar `quarry.sai.stone` não está justificado por esta medida.**
  **(2) O que a medida ACUSA é a proporção 2:1 da madeira**, e esse sim é o padrão da
  fazenda: a serraria consome uma tora a cada **273** e os dois lenhadores entregam uma a
  cada **~335** (dois fluxos de ~670 intercalados). O mínimo 273 é a serraria andando
  cheia; a média 341,8 é ela **esperando insumo ~20 % do tempo**, e é isso que o
  `esperando_insumo` do painel mostra hoje na abertura. **2:1 não sobrevive à caminhada
  do lenhador (F-T4b): o par entrega 81 % de uma serraria.** O parafuso é `woodcutters.sai
  .tree_trunk` (ou a proporção), não `sawmill`, que já anda no ciclo do dado quando tem
  tora. | **não girei nada** — é medição, e o lote 2 ajusta em bloco; a hipótese acima fica
  de pé para a madeira e **cai para a pedra**, com o motivo escrito | `production.json`:
  `quarry.sai.stone`, `woodcutters.sai.tree_trunk`, `proporcoesDeReferencia`;
  sonda em `test-output/zz-pedreira.json` (temporária, apagada — o que ficou são estes números)

- [2026-09-25] **A calibração do lote 1 medida NA ABERTURA (F-CAL-b): a fazenda entrega 1,7×
  o que o moinho mói, e o milho sobe sem parar** | `test-output/F-CAL.json` (guarda permanente:
  `tests/F-CAL-b-calibracao.test.ts`), 36 000 ticks da vila da F-CAL-a, 26 civis (6 + 20 do
  ouro). Milho no armazém a cada 1000 ticks, do 12 000 ao 36 000: 29, 34, 40, 46, 51, 58, 63,
  70, 76, 82, 87, 94, **99** — **+3 por 1000, constante**; é regime, não rampa (o Moinho ocupa
  em 4062 e de 12 000 em diante fica **100 %** em `trabalhando`, zero `esperando_insumo`).
  Intervalo entre milhos **143** (padrão 103, 103, 103, 253) contra **246** do ciclo do moinho:
  a afirmação (a) do aceite reprova por 42 % e a (c) por 99 contra 1. As (b) e (d) passam com
  folga: moinho 0,2 % e padaria 0,15 % em espera, zero morte, 110 loaves sobrando. **O termo
  que mudou é a caminhada, e só ela** — a tabela do doc refeita nos dois cenários:

  | fase por milho | longe (`cenarioDaCadeiaDoPao`) | abertura (`vilaDaCalibracao`) |
  |---|---|---|
  | colhendo | 100 | 100 |
  | ida (`indo_colher`) | 54 | **1** |
  | volta (`voltando`) | 50 | **1** |
  | plantando (150 ÷ 4) | 36 | 37 |
  | **total** | **247** | **143** |

  **A causa está em `src/sim/aproximacao.ts:43-53`, e é regra, não defeito:** o alvo da colheita
  é *"o próprio tile primeiro (custo zero para quem já está nele), depois os oito vizinhos
  andáveis"*, e o A* escolhe o mais barato. Na abertura o campo começa em y=34, a Chebyshev 1
  da porta (37,33): o roceiro fica em `colhendo (37,33)`, **na rua, sem dar um passo** (traço
  tick a tick na sonda). No cenário longe o campo fica ao NORTE e ele contorna o footprint (7
  tiles, 54 ticks por perna). A frase do doc *"a caminhada é a mesma com o campo colado e com
  o campo longe: é a saída pela porta e o contorno do footprint, não a distância"* está
  **falsa** e foi marcada lá: o `farm.sai.corn 3,0` foi calibrado com ~105 ticks de caminhada
  na conta, e o campo na porta — que é o que todo jogador vai fazer — tem caminhada zero.
  | **Nenhum número girado, por ordem do operador** ("se crescer sem parar... eu decido. Não gire
  número sem eu ver"). As saídas que a medição deixa prontas, para ele escolher: **(i)** girar
  `farm.sai.corn` de 3,0 para ~1,46 (colheita 100 → ~205 ticks; 205 + 37 + 2 + 2 ≈ 246 com o
  campo na porta) — aí o campo longe volta a ~350 por milho e a fazenda do norte fica 43 % mais
  lenta que o moinho: a conta só fecha para UMA geometria, qualquer que seja o número; **(ii)** mudar a regra de aproximação
  para tile pisável (rocha, milho): o alvo é **só o tile**, os vizinhos ficam para o que
  bloqueia (árvore, água) — a caminhada passa a ser ≥ 2 tiles em qualquer geometria e o doc
  volta a valer, mas é `sim/`, e a F-T3 escreveu a regra atual de propósito ("uma regra só para
  os dois casos"); **(iii)** aceitar que 1 Roçado alimenta 1,7 Moinho quando o campo é colado e
  reescrever (a) e (c) com a medição ao lado, deixando `proporcoesDeReferencia` dizer isso. A
  (b) e a (d) passam em qualquer das três. | `production.json:farm.sai.corn`,
  `production.json:proporcoesDeReferencia`, `src/sim/aproximacao.ts`,
  `docs/calibracao-fase-b.md`

- [2026-09-25] **A folga de pedra da abertura, remedida com a pedra viajando por tile
  (F18g): o limiar é 27 para 26 tiles, e o guarda do gerador ficou pessimista por 3** |
  `test-output/F18g-sonda-pontas.json` (sonda temporária, apagada; os números ficaram).
  A abertura com a rua de 26 tiles, estoque inicial variado e o guarda desligado: **34
  fecha a Fase A em 1319** (estoque toca 0 no tick 1012), 30 em 2129, 28 em 2563, **27 em
  2691, 26 TRAVA** — 23 tiles de pé, pedreira e segunda casa de lenhador em obra aos
  12 000 ticks, zero recusa de comando. O mecanismo: a carga de pedra da rua (nível 8)
  nasce no tick do comando, e o material da obra (nível 3) só nasce depois do
  nivelamento; nesse intervalo os serfs levam a pedra para o canteiro, e a pedreira —
  que é quem produziria o resto — nunca recebe as 2 dela. A "folga de 4" da entrada de
  2026-09-25 (34 − 26 − 4) media uma **recusa** que não existe mais; o que ela mede agora
  é a distância ao **travamento**, e a conta `rua + 4` está 3 acima do limiar medido. |
  **Nenhum número girado.** O guarda fica como está, de propósito: o limiar de 1 é de
  ordem de tick (a obra da pedreira ganha a corrida por uma pedra), e um guarda no fio
  da navalha não é guarda; a mensagem dele passou a dizer o que protege. A ponta
  "escalonado" (18 tiles, 12 de folga) não foi remedida — a tensão entre as duas
  escolhas deixou de ser "cabe / não cabe" e virou "quanto tempo a vila fica sem pedra",
  que é balanceamento do lote 2 (pedreira, lenhador, minas). | `data/economy.json:
  estadoInicial.estoque.stone`, `tools/geometria-da-abertura.mjs`, `data/delivery.json`
  (o nível da `pedra-para-canteiro`)

- [2026-09-26] **As pontas da abertura remedidas depois da F18g: a escolha NÃO
  sobreviveu — ligar tudo no tick 0 domina toda ponta escalonada** | sonda temporária
  (`tests/zz-sonda-pontas-pos-f18g.test.ts`, apagada no commit que registra isto; os
  números ficaram). Estoque de pedra varrido de 34 para baixo até travar, janela de
  12 000 ticks, critério igual ao da tabela de 2026-09-25 (F17 `criterio-fechado` mais
  os quatro ligados). Controle: a ponta A trava em 26 e fecha em 27, como a F18g mediu.
  · **A, rua inteira no tick 0** (26 tiles): com 34 fecha no **4208** (era 3992); limiar **27**.
  · **B, escalonar pela pedra disponível** (15 tiles — a poda desta sonda achou uma rua
    mínima 3 tiles menor que os 18 de antes; o resto quando `pedraDisponivel` cobre):
    o resto entra no **tick 1** — o comando não desconta mais pedra, então não há o que
    esperar. Fecha no **4891**; limiar **28**. **C** (guarda 8) é idêntica à B.
  · **D, escalonar de verdade**: o resto só quando os 15 tiles estão de pé (tick 206).
    Fecha no **4856**; limiar **27**.
  O "4 contra 12" deixou de existir: nada é pago no tick 0, então nada "sobra na mão".
  Nenhuma ponta escalonada compra margem (limiar 27 ou 28, contra 27) nem tempo (≥ 648
  ticks mais lenta). A tensão que motivou o 30 → 34 sumiu com a F18g; o que resta é o
  limiar, e ele é o mesmo nas pontas. **Os 1319 ticks da entrada da F18g não se comparam
  com esta tabela** — lidos do texto dela, eles medem a última ligação, não o critério
  da F17 (hipótese pela redação, a sonda dela foi apagada). | **Nenhum número girado.**
  Se o lote quiser a escolha de volta, o parafuso é o mesmo trio de antes | 
  `data/economy.json:estadoInicial.estoque.stone`, `data/delivery.json`

- [2026-09-26] **Pedra inicial 34 → 30, POR DECISÃO DO OPERADOR, e as três pontas fecham
  com 30** | O operador escreveu: "a tensão que eu defendi dependia do pagamento à vista, e o
  pagamento à vista era o defeito". A sonda temporária foi a das pontas pós-F18g, reconstruída
  e apagada no mesmo commit. Janela de 12 000, critério da F17 mais os quatro ligados,
  varrida de 30 para baixo.
  · **A**, a rua inteira no tick 0: fecha no **4404** (com 34 era 4208), e o limiar é **27**.
  · **B**, 15 tiles, e o resto entra no tick 1: fecha no **5193**, limiar **28**.
  · **D**, o resto só com os 15 de pé (tick 206): fecha no **5158**, limiar **27**.
  Os limiares são os mesmos de antes. A margem ficou em 3 (A e D) e 2 (B). O guarda de
  `tools/geometria-da-abertura.mjs` exige 30 (rua 26 + reserva 4) e passa no limite exato.
  **Ressalva:** a Fase A demora ~200 ticks a mais na ponta A com 30. Nenhum outro número foi girado. |
  `data/economy.json:estadoInicial.estoque.stone`

- [2026-10-01] **A ponta A remedida (a rua inteira no tick 0): a rua tem hoje 24 tiles, e o limiar é
  28** | sonda temporária (apagada; os números ficaram). Critério da F17 (`criterio-fechado`) e os
  quatro prédios completos e ligados, numa janela de 12 000 ticks, com a pedra inicial varrida. A
  geometria é a de hoje, montada uma vez com o dado de hoje.

  | pedra inicial | F17 fecha | os quatro ligados | menor pedra no armazém |
  |---|---|---|---|
  | 34 | 3 724 | 1 183 | 1 (tick 1 047) |
  | **30 (o dado)** | **3 825** | **1 591** | 0 (tick 716) |
  | 28 | 4 363 | 2 140 | 0 (tick 563) |
  | 27 | **trava** (nada fecha em 12 000) | — | 0 (tick 517) |
  | 26, 25, 24 | trava | — | 0 |

  - Rua de **24** tiles, e não 26: o limiar caiu de 27 para **28** com a rua 2 tiles menor. A medida
    não separa por quê (hipótese, não medida: a geometria da abertura mudou depois da entrada de
    2026-09-26).
  - O guarda de `tools/geometria-da-abertura.mjs` exige rua + 4 = **28**, que agora é o limiar
    exato, e não "3 acima". A margem do dado (30) é **2**. Zero recusa de comando em toda corrida.
  - **As pontas B e D não foram remedidas:** dependem da regra da rua mínima (15 tiles na sonda
    apagada de 2026-09-26), que não está escrita. **Decisão do operador (2026-10-01):** ficam
    registradas como dependentes dessa regra.
  - **Nenhum número girado.** | `data/economy.json:estadoInicial.estoque.stone`,
    `tools/geometria-da-abertura.mjs`

- [2026-09-25] **A faixa da fazenda nas geometrias do jogador: 143 a 346 ticks por milho,
  e no alcance máximo a fazenda NÃO sustenta o moinho** | `test-output/F-CAL-b2-sonda.json`
  (sonda apagada), a vila da F-CAL-a por 36 000 ticks, só o campo mudando de lugar.
  Pedido do operador ao escolher a saída (iii): o aceite descreveria a FAIXA — a fazenda
  sustenta o moinho com o campo colado e no alcance máximo, e o milho não cresce sem
  limite no segundo. Medido:

  | campo | ticks por milho | 1 Roçado alimenta | moinho esperando | milho máx. | mortes |
  |---|---|---|---|---|---|
  | colado à porta (sul) | 143 | 1,72 moinho | 0,1 % | 98, subindo | 0 |
  | atrás, a 1 tile | 299 | 0,82 moinho | 10,1 % | 5 | 0 |
  | atrás, a 4 tiles (alcance máx.) | 346 | 0,71 moinho | 22,5 % | 4 | 0 |

  **A metade "sustenta nas duas" é FALSA, não vazia**: no alcance máximo o moinho fica
  22,5 % esperando (o critério (b) é 10 %), e já a 1 tile atrás passa do limite. A
  metade do milho vale nas duas (no longe ele fica em 0 a 4, porque o moinho come tudo)
  e a da fome também (26 civis, zero morte). A faixa é de **2,4×**, e o que a abre não
  é a distância, é o LADO da porta: a 1 tile atrás o roceiro já contorna o footprint
  (156 de caminhada contra 2). As distâncias 2 e 3 não mediram calibração — a vila
  morreu por um travamento de regra (BUG-G, `BUGS.md`), e os números delas estão fora.
  | **Nenhum número girado; o número volta à mesa, pela regra que o operador deixou**
  ("se 'sustenta nas duas' virar afirmação vazia, pare e me diga"). O que a medida dá
  para ele decidir: a colheita é o único termo livre (100 ticks); para o alcance máximo
  fechar em 246 ela teria de cair para ~0, então nenhum `farm.sai.corn` faz as duas
  pontas sustentarem o moinho — ou o aceite aceita que o campo mal posto não sustenta
  (e (b) vale só para o campo do lado da porta), ou o termo que muda é a caminhada.
  | `production.json:farm.sai.corn`, `production.json:proporcoesDeReferencia`,
  `docs/calibracao-fase-b.md`
- [2026-09-26] o Canavial deixou de fazer cachaça do nada (F-CANA). Agora ele precisa de
  partido de cana arado, planta, anda e colhe, com os números do milho copiados de
  propósito. | medido (`test-output/F-CANA.json`): **791 ticks** até a primeira cachaça,
  com dois partidos colados na porta; antes era um ciclo de receita, sem campo. A cachaça é
  comida (`economy.comida`, `condition.restauracaoPorComida.wine 0.30`), e o efeito na
  bodega não foi medido. | `production.json:wineyard.sai.wine`,
  `resources.json:tipos.grapes.reposicao`, `resources.json:tipos.grapes.rendimentoPorTile`
- [2026-09-26] o `timber: 1` por plantio da videira (antigo `timberPorCampo`, guardado nas
  notas do `wineyard`) **não entrou** em `grapes.reposicao.custo`. O custo sai da gaveta de
  entrada, e o Canavial não tem `entra`, então ninguém entregaria a tábua e o plantio
  esperaria para sempre. Pôr o custo exige `wineyard.entra.timber` junto. **Fechado (operador,
  2026-09-26): o custo fica fora, em definitivo, e está revogado no GDD §5.4.** | `production.json:wineyard`
- [2026-09-26] a mina colhe sem sair (`colheita.aDistancia`, F-CANA). O ciclo do minério
  ficou mais curto pelo tempo da ida e da volta ao veio, que não foi medido. | `production.json:*_mine.sai`
- [2026-09-27] **LOTE 2 MEDIDO — o padrão da fazenda só se repete na MADEIRA; proposta com
  a conta, nada girado** | pedido do operador: *"para cada um, quanto do ciclo é colheita,
  quanto é caminhada, e se a colheita sozinha já ocupa o orçamento de quem consome a saída"*.
  Sonda temporária (apagada), 12 000 ticks, rótulo da FSM do especialista contado tick a
  tick, gaveta `saida` esvaziada a cada tick (isola o campo da logística), intervalo entre
  `goods-produced` do mesmo prédio. Cenários de `tests/helpers/producao-cenario.ts`.

  | prédio | cenário | colheita | caminhada | espera | intervalo medido | `ticksDoCiclo` | quem consome, e o orçamento |
  |---|---|---|---|---|---|---|---|
  | pedreira | `cenarioDePedreira` (7 tiles do lajedo) | 65 % | 35 % | 0 | 257,7 | 167 | obra/estrada: sem ciclo fixo |
  | pedreira | `cenarioOraculo` (colada) | 67 % | 32 % | 0 | 247,4 | 167 | idem |
  | lenhador w1 / w2 | `cenarioOraculo` | 78 % / 77 % | 17 % / 18,5 % | 5 % / 4 % | 660,9 / 697,1 | 545 | serraria, 273 por tora; 2:1 → **272,5 por lenhador** |
  | serraria | `cenarioOraculo`, sem drenar | — | — | **25 %** `esperando_insumo` | 330,6 (mín. 273) | 273 | — |
  | mina de ouro | `cenarioDaCadeiaDoOuro` | 100 % | 0 (`aDistancia`) | 0 | 300 exato | 300 | metalurgia, 600 por minério |
  | mina de carvão | idem | 100 % | 0 | 0 | 250 exato | 250 | metalurgia 600, ferraria 300, oficinas 375 |
  | mina de ferro | não medida: `aDistancia`, mesmo código do ouro | 100 % (derivado) | 0 | — | = 300 (derivado) | 300 | ferraria, 300 por minério (1:1) |
  | pescador | `cenarioDePescador` (açude da vila) | 67 % | 33 % | 0 | 450,3 | 300 | Bodega: sem ciclo fixo |
  | pescador | `cenarioDePescadorNoLagoGrande` | 93 % | 7 % | 0 | 322,4 | 300 | idem |

  **Leitura (verificado nas linhas acima):**
  - **Madeira: o padrão se repete.** A colheita sozinha (545) já é o orçamento inteiro que a
    proporção 2:1 dá a cada lenhador (2 × 273 = 546). A caminhada (~125 por tora: w1 2024 ÷ 17,
    w2 2218 ÷ 17) fica fora do orçamento, e a serraria espera 25 % do tempo. É a entrada de
    2026-09-25 (par = 81 % de uma serraria), agora com a divisão por fase.
  - **Pedreira e pescador: sem consumidor de ciclo fixo, então a pergunta não tem orçamento
    para comparar.** A caminhada pesa 32–35 % na pedreira e 7–33 % no pescador conforme o
    lugar, e é o que a entrada de 2026-09-25 já dizia: número por prédio não existe quando a
    viagem é geografia. **Não proponho giro.** Nota não resolvida: a pedreira colada deu
    247,4 aqui e 211,2 na medida de 2026-09-25 (`aberturaDaFaseA`). **Hipótese não conferida:**
    em 12 000 ticks o lajedo mais perto se esgota e a escolha anda para tiles mais longe.
  - **Minas: o padrão não se repete.** Desde a F-CANA não andam, e o intervalo é o ciclo do dado
    ao tick. Ouro 300 contra 600 da metalurgia (sobra); ferro 300 contra 300 da ferraria (1:1,
    sem folga, mas sem perda). Não há proporção de mina em `proporcoesDeReferencia`.

  **Proposta (não girada), só a madeira:**
  - `production.json:woodcutters.sai.tree_trunk` **0,55 → 0,71/min**. Conta: o lenhador tem
    546 ticks por tora (2 × 273); desconta-se a caminhada medida (~125) e a transição (1), e
    sobram **420** para a colheita. 0,71/min = 84,5 s × 5 ticks/s (`economia` 2,0) = **423**
    ticks, o que dá 423 + 125 + 1 = 549 por lenhador e 274,5 pelo par, ou seja, a serraria
    anda cheia. É o mesmo conserto do lote 1: a caminhada fica dentro da conta, de propósito.
  - Fora da conta, de propósito: a **espera** do lenhador (4–5 %, ~32 ticks por tora) é árvore
    faltando ao alcance, não colheita. Se entrasse, o número seria 0,77/min (388 ticks). Ela
    é parafuso de outro eixo (replantio, `tree` e regeneração) e fica para o lote com eles.
  - Alternativa: a proporção 2:1 → 2,5:1 e o número intocado (680 ÷ 2,5 = 272). Recomendo a
    taxa: o 2:1 é a referência do GDD §4.5, e o lote 1 abriu o precedente de ajustar a colheita
    e não a proporção.
  - **Pergunta ao operador:** gira a madeira sozinha ou espera o lote com a espera do lenhador?
  | `production.json:woodcutters.sai.tree_trunk`, `production.json:proporcoesDeReferencia`
- [2026-09-27] **LOTE 2 — decisão do operador: gira a madeira agora, 0,55 → 0,71/min.
  Pedreira, minas e pescador ficam.** Girada na branch `lote2-madeira` (commit `9578276`,
  `wip`: `production.json` + `F15a` 545 → 423). **Não entrou na `main`: a F-CAL-a
  reprova.** O que as sondas mostraram (temporárias, apagadas):
  - a vila da calibração (`cal-vila`, 4 carregadores iniciais) morre de fome no tick
    12 000 (condição cheia de 20 min efetivos, `condition.json`) sem a Bodega pronta;
  - causa: com mais tora, a serraria enche a saída, e o transporte `saida-cheia-para-armazem`
    (nível 6 em `delivery.json`) passa na frente da `pedra-para-canteiro` (nível 8) da
    estrada da Bodega. Os 4 carregadores não chegam lá;
  - a linha de base (0,55) passa com **957 ticks de folga**: Bodega pronta no 11 043.
    Com +1 carregador inicial e 0,55, ela fica pronta no 7 892.
  Não afrouxei o TETO nem mexi no cenário. **Espera o operador**, uma de três: (a) mais
  carregador inicial na `cal-vila`, o que muda a vila que a F-CAL-b calibra; (b) mexer na
  escada de prioridade do `delivery.json`; (c) a Bodega mais cedo na ordem da cal-vila.
  A folga de 957 é o dado que pesa: a vila já passava no limite antes do giro.
  | `production.json:woodcutters.sai.tree_trunk`, `delivery.json`, `tests/F-CAL-a-cenario.test.ts`
- [2026-09-27] **LOTE 2 FECHADO — madeira 0,55 → 0,71/min na `main`, com a escada consertada**
  | decisão do operador: "os carregadores largarem pedra da estrada para levar madeira que
  sobra é o defeito — material para obra tem de vir antes de excedente para o armazém". Mais
  carregador inicial foi recusado: muda a vila da F-CAL-b e esconde o problema.
  - **O que a escada tinha:** o excedente já tinha nível próprio (7), e a saída cheia também
    (6). A pedra do canteiro estava em 8 **de propósito**, desde a F18g ("o produto escoa
    antes de a rua crescer"). Era ordem errada por decisão, não nível faltando.
  - **Conserto:** `pedra-para-canteiro` 8 → **6**, saída cheia 6 → 7, excedente 7 → 8. Os
    insumos (4, 5) ficam acima da pedra: é a leitura mais conservadora da decisão, que só
    fala de excedente.
  - **Medido (F-CAL-a, `test-output/F-CAL-cenario.json`):** com 0,71 e a escada nova, a
    Bodega fica pronta no tick **8 009**, com teto de 12 000. Antes: 0,55 e a escada velha
    davam 11 043 (folga de 957); 0,71 e a escada velha, fome no 12 000. O `npm run verify`
    inteiro passou com as duas mudanças juntas.
  | `delivery.json:prioridades`, `production.json:woodcutters.sai.tree_trunk`
- [2026-09-27] **REFERÊNCIA — números do KaM original, lidos do binário** | fonte:
  `data/defines/houses.dat` e `unit.dat` da instalação do operador
  (`D:\SteamLibrary\steamapps\common\Knights and Merchants Historical Version`), lidos por
  script com o layout do `kam_remake` (`TKMHouseSpecLegacy` em `KM_ResHouses.pas`,
  `TKMUnitSpecLegacy` e `TKMUnitSprite` em `KM_ResUnits.pas`). O layout está conferido pelo
  tamanho: 51 052 = 2 100 + 29 × 1 688, e 339 498 = 15 680 + 41 × 7 898. **Só os números
  entram aqui**: nenhum arquivo do KaM entra no repositório.

  Como se leem as colunas:
  - **ResProductionX** é a quantidade entregue por ciclo (`KM_UnitWorkPlan.pas:128`).
  - **Trabalho** é `ciclos da ação × quadros da animação` (`KM_UnitTaskMining.pas:296`),
    em ticks.
  - **Descanso** é `WorkerRest × 10` (`KM_UnitWorkPlan.pas:250`), em ticks.

  | prédio | ResProductionX | trabalho (ticks) | descanso (ticks) | crescimento do tile |
  |---|---|---|---|---|
  | farm (corte) | **1** | 6 × 16 = **96** | 50 | milho: **6 400 ticks** (`CORN_AGE_FULL`) |
  | farm (plantio) | — | 10 × 10 = **100** | 50 | — |
  | vineyard | **1** | 5 × 20 = **100** (a uva só tem animação virada ao norte) | 50 | uva: **5 000 ticks** (`WINE_AGE_FULL`) |
  | woodcutters | 1 | 15 × 10 = 150, + 10 da queda + 20 de espera | 50 | árvore: 8 000 ticks (`TREE_AGE_FULL`) |
  | quarry | **3** | 8 × 10 = 80 | 50 | — |
  | sawmill | 2 | — | 50 | — |
  | bakery | 2 | — | 50 | — |
  | butchers | 3 | — | 50 | — |
  | tannery | 2 | — | 50 | — |
  | metallurgists | 2 | — | 50 | — |
  | fishermans | 2 no binário, **1** no Remake (override em `KM_ResHouses.pas:801`) | 13 + 10 × 30 + 15 = 328 | **590 no binário**, 50 no `reyandme` (override em `:802`; corrigido em 2026-09-27, a linha dizia só 50) | — |

  Leitura:
  - **A premissa do fazendeiro está fechada:** o KaM entrega **1 milho por viagem**, um
    tile por corte. Antes era `[Provável]`; agora é número lido.
  - O corte do KaM (96 ticks) é quase o nosso (`farm.sai.corn` 3,0 = 100).
  - O que separa os dois jogos é o crescimento: 6 400 lá, 150 aqui.
  - A quarry do KaM entrega **3** por ciclo, contra 1 aqui. Anotado, **não** é pedido de
    giro.

  Duas ressalvas:
  - O tick do KaM é tomado como 100 ms. Isso é **hipótese**: o código só diz, em
    comentário, que `CORN_AGE_1` = 1 400 ticks "≈ 150 s".
  - A pasta `hd/` da instalação tem outro `houses.dat`. Nele, fazenda, vinhedo e quarry
    têm os mesmos números, e o pescador (1, trabalho 60) e alguns prédios militares mudam.
  | referência, sem arquivo nosso alterado

---

## Ciclos fechados

### Característica, não defeito: fazenda grande atrasa o 1º milho (decisão do operador, 2026-09-27)
- **Medido:** com alcance 2 e o rodízio, o 1º milho sai no 1 949 com 14 tiles, no 2 464 com
  20, no 3 205 com 30 e no **3 791** com 40, que é o anel inteiro. Acima de ~15 tiles, cada
  tile soma ~115 ticks. No longo prazo mais tiles rendem mais: **135 contra 113** até o tick
  30 000. A tabela está no `BUILD_PLAN.md`, F-CAMPO.
- **Decisão:** aceito. É o "semeia tudo e espera" que o próprio KaM faz. O jogador que ara
  quarenta campos está investindo no longo prazo, e a espera é o preço.
- **Recusado:** colher o maduro antes de semear o resto na primeira volta. Parece atalho, mas
  cria o defeito oposto: o roceiro nunca termina de semear enquanto houver algo maduro.
  **Não reabrir** sem medida nova.

### `farm.sai.corn` 3.0 → 2.0 — o 1:1:1 no modelo do campo crescendo (fechado em 2026-09-27, `main`)
- **Aberta como:** com crescer 1 650 e alcance 2, a entrada do moinho da F19 terminava
  cheia (m1 5 de 5) e o cuscuz ficava em 74. A hipótese, depois confirmada pela
  medida abaixo: o 3.0 foi fechado no modelo antigo, com o plantio de 150 ticks dentro
  do prédio.
- **Decisão do operador:** girar agora, fora do lote, porque a F19 estava vermelha e o
  crescer 1 650 dependia dela. *"A taxa foi calibrada num modelo que mudou."*
- **Conta:** 150 da colheita + 69 da viagem + 28,5 da viagem de semear rateada pelos 4
  do tile = 247,5 ticks por milho, contra 246 do ciclo do moinho.
- **Medida** (branch `f-campo-a`, sonda apagada), em ticks por milho entregue:

  | `farm.sai.corn` | ticks/milho | F19 |
  |---|---|---|
  | 3.0 (antes) | 214,3 | represa |
  | 2.4 | 235,3 | represa |
  | 2.2 | 244,9 | represa |
  | 2.1 | 250,0 | ainda represa a gaveta |
  | **2.0** | **260,9** | passa: moinho 1,8 % ocioso, entrada 4; 74 cuscuz de 77,2 (95,8 %) |

- **Fonte:** `data/production.json` (`farm.notes`, com a tabela) e
  `tests/F19-cadeia-do-pao.test.ts` (`TICKS_POR_GRAO` com a viagem de semear).

### Lote 1 — cadeia de comida (fechado em 2026-09-25, branch `calibracao-fase-b`)

**O diário deste lote vive em `docs/calibracao-fase-b.md`**, arquivo próprio porque foi escrito
enquanto outra sessão editava este aqui; ficou como arquivo, com este ponteiro, do mesmo jeito
que o histórico das features ficou em `docs/historico/`. Lá estão a medição por fase do
roceiro, a conta dos dois números, a tabela de antes e depois e o que NÃO mudou.

- **Números girados:** `production.json:farm.sai.corn` 1,22 → 3,0 e
  `resources.json:corn.reposicao.segundos_base` 60 → 30. **A frase:** a taxa de 2014 pressupunha
  que colher era o ciclo todo; desde a F18 (plantio) e a F-T3 (caminhada) a colheita sozinha
  (246) ocupava o ciclo inteiro do moinho (246), e a fazenda entregava um milho a cada 432 ticks.
  Depois: 249 (campo longe) / 243 (campo colado) ticks por milho, moinho 2 % em
  `esperando_insumo`, milho nunca acima de 1 no armazém.
- **[2026-09-25] a vila agora sustenta ~35 civis só com cuscuz, contra o colapso total de
  antes.** Medido em 36 000 ticks numa vila 1 Roçado : 1 Moinho : 1 Padaria com Bodega: antes,
  20 civis viviam e 27 morriam TODOS (o roceiro primeiro, no tick 26 400); depois, 27 vivem com
  cuscuz sobrando e 39 vivem com a Bodega vazia 22 % do tempo — o teto por conta é 4 800 ÷ ~130
  ≈ 37. **É o primeiro número que diz que o jogo é jogável até o fim de uma partida:** os 26
  civis que o ouro inicial treina cabem numa cadeia só.
- **Não mudou, e por quê:** `corn.aradura` (20 ticks, uma vez na vida do tile), `alcance_tiles`
  e o número de tiles (o roceiro é serial e usa 1 tile de 37) **[2026-09-26: classificação errada — não é característica, é o BUG-O; serial seria percorrer um tile por vez, e o roceiro fica preso em um. Ver F-CAMPO no BUILD_PLAN]**, `rendimentoPorTile` (4), moinho,
  padaria e `condition.json`. A caminhada (~100 ticks por milho, igual com o campo colado ou
  longe) fica na conta de propósito: o original também tinha fazendeiro andando.
- **Ainda aberto, do mesmo padrão:** pedreira, lenhador e minas também ganharam a viagem em cima
  de `ticksDoCiclo` (pedreira 167 → ~250 medido). Fora deste lote; as entradas deles continuam
  em "Observações abertas".

<details>
<summary>Observações arquivadas deste lote (texto original, na ordem em que entraram)</summary>

- [2026-09-24] **a fazenda ficou ~30% mais lenta, e o plantio é ~23% do tempo dela** | medido no
  aceite (`test-output/F18.json`), em ticks e não em minutos, porque a escala `economia: 2` de
  `time.json` já está dentro dos dois números: plantar um tile custa **300 ticks**
  (`corn.reposicao`) e cada colheita **246** (`farm.ticksDoCiclo`), com `rendimentoPorTile: 4` — o
  ciclo fechado de um tile é 300 + 4×246 = **1284 ticks por 4 milhos**, ou **321 ticks/milho** contra
  os **246** de antes da F18. A taxa declarada (`sai: { corn: 1.22 }`) continua valendo *durante* a
  colheita; o que a derruba é o plantio, que é tempo que não existia. **Meu palpite no plano era
  "metade do tempo"; a medição diz 23%** — fica registrado para não virar folclore.
  Nota do formato: como o roceiro replanta **o mesmo tile** assim que ele seca (a varredura do
  plantio tem a mesma ordem da colheita, de propósito), a fazenda alterna 300 parada / 984
  produzindo para sempre e **nunca encadeia** os outros ~36 tiles aráveis ao alcance. **Não mexi em
  número nenhum**: os três candidatos (`reposicao.segundos_base`, `rendimentoPorTile` e a ordem da
  varredura do plantio) mudam a comida, e comida é a F20 — o lote se ajusta lá, com o pão junto |
  `resources.json:tipos.corn.reposicao`, `production.json:receitas.farm`

- [2026-09-24] **a proporção 1 Fazenda : 1 Moinho : 1 Padaria deixa os dois últimos ociosos, e a
  culpa é do plantio** | medido em 12 000 ticks no cenário da F19
  (`test-output/F19.json`): o moinho passa **26,2 %** e a padaria **28,8 %** do tempo em
  `esperando_insumo`; a fazenda, **0 %**. A conta fecha e não é logística: a fazenda entrega um
  milho a cada **321** ticks (246 do ciclo + os 300 do plantio diluídos nas 4 colheitas do tile) e o
  moinho consome um a cada **246** — ocioso previsto de 23,4 %, mais ~3 % de viagem do serf. O
  oráculo do próprio dado (`production.json:proporcoesDeReferencia`, com `_doc` dizendo que um
  cenário que as respeite *"não pode … deixar prédio ocioso"*) **é o que está desatualizado**, e
  desatualizou na F18, quando o campo passou a exigir aração. Dois caminhos, e os dois mexem em
  comida: subir `farm_por_mill` para ~1,3 (mais fazendas por moinho) ou baixar o custo do plantio.
  **Não mexi em nada** — é o mesmo lote da entrada acima e da F20. **A premissa morta está marcada
  no próprio dado** (`proporcoesDeReferencia._aviso`, decisão do operador em 2026-09-24): quem
  abrir o arquivo para calibrar precisa ver ali que a tabela descreve o jogo de 1998, não este, e
  que só os ramos que dependem da fazenda foram afetados — `woodcutters_por_sawmill`, calibrado na
  F15b, continua de pé | `production.json:proporcoesDeReferencia`,
  `resources.json:tipos.corn.reposicao`
  | **PREMISSA MORTA (marcada em 2026-09-30, lote de recalibração):** os 26,2 % / 28,8 % são de antes
  da F-T3 (fases da colheita). No cenário da F19 de hoje o ocioso é **16,7 %** no moinho e **19,3 %**
  na padaria (`test-output/F19.json`, `fracaoOciosa` m1/b1, na `main` com o T2). Continua valendo a
  causa (o plantio dilui a entrega da fazenda), e o 1:1:1 segue deixando os dois ociosos, só que
  menos. Medida: `PROGRESS.md`, 2026-09-30, leva 2, item 8.

- [2026-09-24] **a cadeia da carne é mais faminta de milho do que o oráculo diz, e o elo que não
  depende da fazenda está certo** | medido em 20 000 ticks no cenário 1 Fazenda : 1 Malhada : 1 Casa
  de Carne (`test-output/F19b.json`): a fazenda entrega um milho a cada **328** ticks (61 em 20 000),
  a Malhada quer **4 milhos por 600 ticks** — um a cada 150 —, e a razão real fica em **2,19
  fazendas por Malhada** contra o **1,63** que `proporcoesDeReferencia` publica. Consequência no
  cenário mínimo: o criador passa **55 %** e o carneador **86 %** do tempo em `esperando_insumo`
  (o roceiro, 0 %). A causa é a MESMA das duas entradas acima — o custo do plantio que a F18
  introduziu —, e por isso esta entrada não é um problema novo: é o terceiro ramo do mesmo. Já o
  elo que **não** passa pela fazenda bate: o açougue consome um bode a cada 200 ticks e a Malhada
  entrega um a cada 600, exatamente os **3** de `swine_farm_por_butchers`. **Não mexi em número
  nenhum** — o operador fechou o lote: *"a Fase B inteira está com proporções desatualizadas desde
  a F18, e vale calibrar de uma vez quando a cadeia de comida fechar"* | `production.json:predios.swine_farm`,
  `production.json:proporcoesDeReferencia`, `resources.json:tipos.corn.reposicao`

- [2026-09-25] **a F-T3 cortou a vazão de todo prédio de colheita, e o corte é a viagem** | com o
  especialista saindo do prédio, o intervalo entre duas entregas deixou de ser `ticksDoCiclo` e
  passou a ser `1 (transição) + ida + ticksDoCiclo + volta`. Medido: a **pedreira** do cenário de
  teste entrega uma pedra a cada **266** ticks contra os **167** de `ticksDoCiclo` — **1,59×** mais
  lento (`test-output/F-T3.json`, transições em 1 / 50 / 217 / 266); a **fazenda**, cujo tile fica
  mais longe, sobe de **246** para **351** ticks por colheita, e sobre isso ainda pesam os **300**
  ticks de plantio a cada quatro colheitas (`test-output/F-T3-ciclo-do-rocado.json`,
  `tests/F18-rocado.test.ts`). A distância é geografia, não dado: mesma receita, cenários
  diferentes, intervalos diferentes — o que antes era um número do arquivo agora depende de onde o
  jogador põe o prédio, e **essa é a mecânica pretendida** (*"colher pedra de dentro do prédio é a
  mesma coisa que me incomodou na estrada instantânea: o jogo esconde o trabalho"*). O efeito no
  balanceamento é que toda proporção da Fase B ficou **mais** desatualizada do que as três entradas
  acima já diziam: elas mediam a fazenda antes da caminhada. **Não mexi em número nenhum**, pelo
  mesmo fechamento de lote do operador (2026-09-24): *"a Fase B inteira está com proporções
  desatualizadas desde a F18, e vale calibrar de uma vez quando a cadeia de comida fechar"*.
  Quando o lote for calibrado, a conta nova tem de incluir a viagem — corrigir `ticksDoCiclo` para
  compensar distância seria esconder de novo o trabalho que a feature existe para mostrar |
  `production.json:predios.quarry`, `production.json:predios.farm`,
  `production.json:proporcoesDeReferencia`

- [2026-09-25] **arar três tiles e esperar o primeiro milho custa 706 ticks** | medido na F18h
  (`test-output/F18h.json`): `PlowField` de três tiles de grama no tick 1, primeiro tile arado e
  alerta `sem-campo` sumindo no tick **79** (20 ticks de aradura por tile + ida do laborer),
  primeiro milho na gaveta no tick **706**. O grosso não é arar — é o ciclo do roceiro sobre terra
  em pousio: o campo nasce com `quantidade: 0` e a `reposicao` do milho é de 300 ticks. A 10 Hz
  isso é ~1 min 10 s entre o gesto do jogador e o primeiro grão, com um laborer só e a fazenda já
  de pé. Se o número incomodar, os dois parafusos são `corn.aradura.segundos_base` (4,0) e
  `corn.reposicao.segundos_base` (60) — e o segundo pesa 15× mais que o primeiro |
  `resources.json:corn`

- [2026-09-25] **A vazão do campo é o gargalo da cadeia de comida, e agora está medida ponta a
  ponta** | o operador mandou juntar três medidas que estavam soltas em três sessões, porque
  contam a mesma história: (1) **706 ticks** da ordem de arar até o primeiro milho na gaveta
  (F18h, entrada de 2026-09-25 acima) — o grosso não é arar (alerta `sem-campo` some no tick 79),
  é o campo nascer com `quantidade: 0` e esperar a `reposicao`; (2) `corn.reposicao.segundos_base`
  (60) pesa **15×** `corn.aradura.segundos_base` (4,0) — é o parafuso que manda; (3) **o milho no
  armazém nunca passou de 1 em 6 000 ticks** (`test-output/minimo-de-estoque.json`), e o moinho
  ficou **6 000 de 6 000 ticks com a gaveta vazia**, pedindo 5. O milho não se acumula em lugar
  nenhum: ele é consumido no instante em que chega, e o moinho passa a partida inteira em
  `esperando_insumo`. **Isso mata a hipótese de que o sintoma do Moinho e da Padaria (26 % e 29 %
  em `esperando_insumo`) fosse alvo de pedido baixo** — o alvo já é 5 pela regra de classe, e o que
  falta é milho existir. Por isso o estoque mínimo de ouro foi recusado e foi para `IDEIAS.md` em
  vez de virar feature. **Nenhum número girado**, por ordem do operador: a cadeia se calibra
  inteira quando fechar | `resources.json:tipos.corn.reposicao`, `production.json:predios.farm`,
  `resources.json:tipos.corn.aradura`

</details>

---

## Oráculo de calibração

Antes de mexer em qualquer taxa, rode o cenário longo e confira contra as
proporções da seção 4.5 do GDD. Um cenário que as respeite **não pode**:

- acumular fila infinita em nenhum prédio
- deixar trabalhador ocioso por muito tempo
- ter `saida_cheia` persistente (isso é logística, não produção — a correção é
  mais serfs ou mais estrada, não mexer na taxa)
- [2026-09-27] **F-CAMPO: crescer 30 → 330 s girado na branch `f-campo-a`, não na `main`**
  | decisão do operador ("um campo que demora é jogo; um campo inútil é bug"). A suíte dá
  12 reprovações: 11 do modelo, que já caíam com 30, e várias afirmam comportamento; 1
  nova, a janela de 1º milho da F18h. Pela regra do operador, parou antes de commitar na
  `main`. F-CAL-a com 1 650: 1ª comida na Bodega no 8 421 (8 327 com 30), sem morte até
  16 000. Detalhe no item F-CAMPO do `BUILD_PLAN.md`.
  | `resources.json:corn/grapes.reposicao.crescer_segundos_base` (só na branch)
- [2026-09-27] **Fonte de proporção: sprites do KaM medidos** | os números de altura,
  largura, lote e âncora estão no `docs/BRIEF-ARTE.md` ("MEDIDO NO KAM"), lidos por
  `tools/kam-medir.js` (README em `tools/kam-medir.md`). O leitor também refaz a tabela
  "REFERÊNCIA" acima (ritmo e `ResProductionX`).

## 2026-09-28 (sessão autônoma, F28a) — o piso de acerto nunca age

- **Observação, não mudança:** `combat.json: pisoAcerto = 0.08`. Com o `units.json` de
  hoje, o menor golpe possível é lanceiro (25) contra espadachim, piqueiro ou cavaleiro
  (defesa 3), de frente: 25/300 = 0,083. O multiplicador de direção só sobe a chance.
  Então o piso é número sem efeito.
  - Se a intenção for proteger o golpe fraco, ele precisa ficar acima de 0,083.
  - Se for só guarda para dado futuro, pode ficar.
  - Medido em `tests/F28a-corpo-a-corpo.test.ts`.

## 2026-09-29 — a escaramuça com o terceiro grupo da IA (C-IA-04, andaime)

- **Observação, não mudança.** Com os 9 atacantes, a IA tem 21 militares contra os 18
  cabras do jogador.
  - Partida headless da C-IA-03b (caçar a tropa primeiro): a vitória passou do tick 7307
    para o 8231, e os cabras vivos no fim caíram de 14 para 9.
  - Roteiro da C-IA-03c (pela tela, caçando o bodoqueiro mais perto): vitória no tick
    10928, com 2 de 18 cabras vivos.
  - O andaime vale até a C-IA-02 (economia da IA). A margem apertada é a primeira coisa a
    olhar se a partida do operador sair perdida.

## 2026-09-29 — C-TELA-04 (atacar unidade pelo mouse): o ataque dirigido custa caro

O botão direito sobre um inimigo virou `AttackUnit`; antes era uma marcha até o tile dele.
Medi o mesmo roteiro, o da C-IA-03c (jogar pela tela), contra a mesma IA:

| estratégia | resultado |
|---|---|
| antes: clicar no arqueiro, que era marcha até ele | vitória no tick 8527, 9 de 18 vivos |
| agora: clicar no arqueiro atrás da linha | **derrota**: os 18 morrem, e a IA perde só 4 |
| agora: clicar no inimigo mais perto | vitória no tick 15327, **1 de 18** vivo |

- A causa não é número. Os 18 perseguem **um** alvo e, quando ele morre, ficam ociosos
  enquanto os outros chegam. A marcha chegava em formação e revidava tudo pelo caminho.
- Proposta registrada no item da C-TELA-04 no BUILD_PLAN: "o grupo procura o próximo
  inimigo perto".
- A marcha continua disponível: botão direito no chão ao lado do inimigo.

## 2026-09-30 — `inn.comensaisSimultaneos` sem efeito depois do BUG-Y (viagem inútil para comer)

- Observado (medido em `tests/F20b-fome.test.ts`, F20b-4): desde a emenda da D5 da F20b, o
  teto de comensais é `min(comensaisSimultaneos, refeicoesGarantidas)`. A garantia é o máximo
  por tipo da gaveta, ≤ `inn.estoquePorTipoDeComida` (5), e o assento é 8: o assento nunca
  limita com o dado de hoje.
- Proposta: nenhuma agora. Para o lote: decidir se o assento baixa até a gaveta, ou se a
  gaveta sobe. Nenhum número mudou.

## 2026-09-30 — `inn.comensaisSimultaneos` contra o KaM (medido no clone 731a8a4): proposta, nada mudou

- **KaM:** 6 assentos (`src/houses/KM_HouseInn.pas:11`, `INN_MAX_EATERS = 6`); teto de 5 por
  comida (`src/houses/KM_Houses.pas:1666-1673`, `GetMaxInWare` → `MAX_WARES_IN_HOUSE`,
  `src/common/KM_Defaults.pas:299`). O nosso `estoquePorTipoDeComida` 5 bate.
- **Por que lá o assento limita e aqui não:** no KaM o assento só é tomado DENTRO da Inn
  (`src/units/tasks/KM_UnitTaskGoEat.pas:123`), e cada comida prende o comensal `29*4` ticks
  (`:139`, e o mesmo nas outras comidas). A escolha da Inn olha "tem comida e tem assento" na
  hora de sair (`src/hands/KM_Hand.pas:1461`), sem reservar nada: quem chega sem assento sai com
  fome (`KM_UnitTaskGoEat.pas:125-128`). Aqui a refeição dura 1 tick (D6 da F20b), e desde o
  BUG-Y a garantia (≤ 5) é o teto. Qualquer assento ≥ 5 fica sem efeito, e isso inclui o 6 do KaM.
- **Proposta (espera o operador):**
  - (A) **tirar o campo:** `comensaisSimultaneos` sai de `condition.json`, e o teto é só
    `refeicoesGarantidas`. É o modelo de hoje dito com honestidade. Muda F20b-4 e o BUG-Y aceite 3.
  - (B) **alinhar ao KaM de fato:** duração da refeição no dado (grupo `economia`, `29*4` ticks
    por comida como referência no `_doc`), assento 6 contado só por quem está `comendo`, e a
    garantia continua valendo para quem anda. Revoga a D6 da F20b, e muda o tempo que o
    especialista passa fora da casa: pede o cenário longo antes.
  - Trocar só 8 → 6 **não** resolve: continua sem efeito.
  - **Decidido (operador, 2026-09-30): (A).** O campo saiu de `condition.json`; a (B) está no
    `IDEIAS.md`.

## 2026-10-03 — F-COMBATE-ALVO-NA-VISTA: com a névoa, a vitória da escaramuça vira cara ou coroa

- A tropa inicial (18 cabras) contra a defesa e o terceiro grupo da IA vence por pouco, e o
  resultado depende de como ela se aproxima. Sem névoa, a ordem de ataque dada de longe (o
  roteiro C-IA-03c) vence com 6 vivos. Com névoa a ordem de longe é recusada, e o jogador marcha
  até ver o inimigo.
- Medido sem tela (sonda apagada), a mesma largada do roteiro (a tropa 16 tiles ao sul na paz) e
  seis jeitos de chegar: marchar a 8, 4, 2 ou 1 tile do inimigo e atacar quando ele aparece,
  esperar quem vem, ou marchar até o próprio tile dele. **Só o último vence (5 vivos); os outros
  cinco perdem a tropa inteira.** Sem a largada ao sul, a marcha a 8 tiles vence com 4.
- Não é número para girar sozinho: é a margem da tropa do jogador (`escaramuca.tropaDoJogador`)
  contra a IA, que também entra na F-IA-DIFICULDADE (o nível normal é o jogo de hoje). Junta ao
  lote do combate ("o empate é caótico", 2026-09-29).

## 2026-10-03 — F-IA-DIFICULDADE: fácil e difícil são primeira proposta

- `combat.json: ia.niveis`. Normal vazio (o jogo de hoje). Fácil: `tamanhoDoGrupo` 12,
  `atacantes` 6, prefeito duas vezes mais lento. Difícil: `atacantes` 12, prefeito duas vezes mais
  rápido.
- Medido com o jogador parado e paz de 10 min base (`test-output/F-IA-DIFICULDADE-primeiro-ataque.json`):
  normal ataca no tick 3001 com 9; difícil no tick 3001 com 12; fácil não ataca em 2 000 ticks
  depois da paz. **Com o quartel da IA vazio, nada muda o tick do ataque**: ele sai quando a paz
  acaba, e o nível só muda o tamanho. No fácil, o grupo de 12 nunca se forma com 6 atacantes, e a
  IA só defende.
- A conferir no lote de balanceamento: se "fácil só defende" é o fácil que se quer; o difícil
  contra a margem da tropa do jogador (18), que já perde por pouco no normal (C-IA-03c,
  2026-10-03 acima).

## 2026-10-04 — I-COMBATE-ESCARAMUCA-GANHAVEL: a tropa da escaramuça de teste sobe para 24

- Decisão do operador: a escaramuça é cenário de teste, e o número da tropa é dado do cenário, não
  balanceamento. Medido 18, 21 e 24 nos seis jeitos de chegar (tabela no PROGRESS): 24 é o menor
  que vence nos seis. Fecha a entrada de 2026-10-03 ("com a névoa, a vitória vira cara ou coroa").
- O "difícil contra a margem da tropa" da F-IA-DIFICULDADE (entrada acima) continua em aberto: a
  tropa de 24 não foi medida contra o difícil.

## 2026-10-06 — o clima (I-CLIMA-CRESCIMENTO), números do pedido do operador, [proposta]
- Inverno ×1,20, seca ×0,65 e transições ×1,0 no tempo de crescer do milho e da cana
  (`data/clima.json`), com 5 + 1 + 6 + 1 min de relógio por ciclo.
- **Medido (F-CAL-b, a vila da calibração, 24 000 ticks, com o clima ligado):** o moinho passa 14,5 % dos
  ticks esperando insumo, contra o teto de 10 % da calibração sem clima. A seca atrasa o milho, como o
  pedido quer. A calibração passou a medir a economia base com o clima desligado. Se o efeito for forte
  demais, os números a girar juntos são o multiplicador da seca e o número de roças por moinho.
- Sem irrigação ainda: o Açude (que devolve 25 pontos na seca) vem em itens próprios.

## 2026-10-06 — a Igreja e o padre, [proposta] da sessão (pesquisa em docs/pesquisas/2026-10-05-igreja-e-padre.md)
- Igreja 3×3, 5 de madeira e 5 de pedra (hp 500), desbloqueada pela Escola; o padre custa 2 de ouro, hp 2,
  não luta. A bênção (+20 % de resistência, 8 tiles) e a conversão (7 tiles, intervalos de 1,2 s, do 5º ao
  9º com 38 %, recarga de 30 s) seguem em itens próprios.

## 2026-10-10 — o clima e o Açude medidos na economia (I-PRODUCAO-BALANCO-DO-CLIMA), e o lote proposto
**Medido**, numa sonda já apagada:
- a vila da calibração (a do F-CAL-b, tudo por comando), por 36 000 ticks (≈ 4,6 ciclos de estação), no
  commit `39a1d50f`. A evidência da corrida está em `test-output/I-PRODUCAO-BALANCO-DO-CLIMA.json`;
- na corrida C, o Açude foi **injetado** cheio no tick 5 555 (quando a vila fechou), no lugar válido mais
  perto da roça, fora dos tiles de cultura;
- 0 mortes de fome e 26 unidades no fim, nas três.

```text
corrida                       milho   farinha  pão   moinho esperando   padaria esperando   no seco irrigado
A  clima desligado             128     121     119        5,3 %              3,2 %                —
B  clima ligado                114     112     111       11,6 %              9,6 %             0 %
C  clima + Açude perto         128     122     120        4,3 %              2,4 %            87 % (13 646 de 15 601)
```
- **B contra A:** o clima custa cerca de 11 % de milho e 7 % de pão, e dobra a espera do moinho. A seca é
  sentida, mas é branda: ninguém passa fome.
- **C contra A:** o Açude **apaga a seca inteira**. A produção volta à de sem clima (o inverno ×1,2
  compensa o resto), e a água quase não é gasta: sobram 84 de 100 no fim, com uma roça. A restrição de
  água nunca aperta numa vila de uma roça só.

**Proposta de lote** (os números giram juntos, só com a aprovação do operador; nada mudou em `data/`):
- `clima.json` seca `multiplicadorDeCrescimento` 0,65 → **0,55**: a seca passa a pedir preparo (estoque do
  inverno ou Açude), em vez de ser um desconto de 7 % no pão;
- `acude.json` `tetoDoMultiplicador` 1,0 → **0,85** e `bonusDeCrescimento` 0,25 → **0,30**: a roça
  irrigada na seca vai de 0,55 a 0,85. O Açude **alivia** a seca sem anulá-la, e continua valendo a pena;
- o consumo (`consumo_segundosPorUnidadePorFazenda_base` 30) e a capacidade (100) **ficam**. Pela conta,
  três roças tiram ~72 da água na seca, mais ~12 de evaporação, e cabem num Açude cheio, que é o "2 a 3
  roças" do plano. A sonda só tinha uma roça e não exercita esse teto;
- depois de aplicado, roda-se a mesma medida (A/B/C) uma vez e o F-CAL-b, que segue com o clima desligado.

## 2026-10-15 — o tile de rua mais lento (I-OBRA-RUA-TRES-BATIDAS) e o estoque das fases

- **Rua.** Pedido do operador, pela animação: o obreiro pregava o tile em 0,5 s (uma martelada, 5 ticks), antes de
  um ciclo inteiro da animação de trabalho (0,8 s). O tile passa a durar `segundosAssentarEstradaPorTile_base` 5,
  ou 25 ticks na escala 2 (2,5 s, 3,1 ciclos). **Efeito esperado, não medido:** uma rua de 20 tiles com um obreiro
  sobe de ~10 s para ~50 s de martelo, sem contar o transporte da pedra. Observar no playtest se a abertura das
  fases (a rua até o lajedo) fica lenta demais; a saída é baixar o número, nunca abaixo de 3 ciclos (2,4 s).
- **Estoque das fases** (I-TERRENO-PEDRA-EM-TODAS-AS-FASES): pedra 20/25/30/30/30/30/25, madeira
  25/30/30/30/35/35/35 e uma refeição por unidade inicial, nas fases de construir. Critério no
  `docs/planos/2026-10-15-pedra-e-estoque-das-fases.md` §4.

## 2026-12-22 — a batalha com bandos (Fase K, bloco B2), antes e depois

Um lote só: ordem de tiro, bandos permanentes, socorro, perseguição, recomposição, investida por fileiras, cavalo na velocidade dele
e ataque da IA em formação. Vida, chance de acerto, dano e cadência não mudaram. "Antes" é a simulação de `5f53e92a`.

**A gravação de 20 minutos (`gravacao-combate-20min.json`, os mesmos comandos do jogador):**

| medida | antes | depois |
|---|---:|---:|
| golpes que contaram (`unit-struck`) | 773 | 602 |
| mortes | 39 | 33 |
| projéteis | 115 | 60 |
| batidas em prédio | 484 | 544 |
| sobreviventes, jogador / IA | 0 / 9 | 15 / 0 |
| comandos recusados | 19 | 27 |

- O jogador roteirizado passou a vencer. O bando dele responde junto a quem ataca um dos homens; antes cada um só reagia ao inimigo encostado.
- As recusas a mais são `alvo-fora-da-vista` (5 → 16): o roteiro manda atacar quem já saiu da vista, porque a luta anda por outro caminho.

**O primeiro ataque da IA no jogo livre, com o jogador parado (27 cabras em casa):**

| dificuldade | quantos atacam | passos até o contato | baixas do jogador | baixas da IA |
|---|---:|---:|---:|---:|
| fácil | 6 | não ataca em 4.000 passos | 0 | 0 |
| normal | 9 | 463 | 4 | 9 |
| difícil | 12 | 483 | 6 | 12 |

- Antes, na mesma situação, os nove do normal passavam ao lado da tropa sem um golpe e queimavam o armazém. Agora lutam e perdem para os 27
  da casa. **Observação para o próximo lote, sem mudar nada agora:** contra um jogador que só guarda a tropa em casa, o primeiro ataque
  ficou fraco. Se a partida ficar fácil demais, mexer junto no tamanho do grupo (`ia.niveis`) e na paz, medindo as três dificuldades.

**Batalhas iguais até o fim (`tests/K-COMBATE-FECHO-DA-BATALHA*.test.ts`):** 20 × 20 acabam em 291 a 543 passos (29 a 54 s de jogo), 60 × 60
em 389 e 615, 150 × 150 em 600 e 1.538. O bando que mais ficou parado com ordem que dava para cumprir ficou 22 passos; o teto é 200.

**A ordem da lista pesa (já era assim):** em 100 batalhas de 20 cabras contra 20, com sementes diferentes, quem vem primeiro em
`unidades.ordem` venceu 18 antes e vence 58 agora; com vaqueiros, 58 antes e 33 agora. Trocar a ordem da lista inverte o resultado, então não é
o lado nem o lugar. Vale olhar antes de um campeonato entre pessoas; a saída provável é alternar o sentido da varredura a cada passo, o que
muda todos os hashes.

## 2026-12-22 — Soledade (3) e Areia (6) para quem monta vila (Fase K, bloco B7), antes e depois

Um lote só, nas duas fases. O jogador automático que monta vila (`tests/helpers/jogador-da-vila.ts`) usa os mesmos comandos do mouse e não
recebe nada de graça. Com os números antigos ele perdia as duas: o ouro acabava antes de a tropa passar a guarda, e o reforço do inimigo
repunha mais do que ele formava. Nenhuma regra de luta, custo ou tempo mudou; só estoque inicial, guarda e reforço destas duas fases.

| fase | número | antes | depois |
|---|---|---:|---:|
| 3 Soledade | ouro no começo | 20 | 28 |
| 3 Soledade | guarda: cabras / bodoqueiros / cabras de gibão | 16 / 8 / 6 | 14 / 7 / 5 |
| 3 Soledade | reforço: intervalo, teto da sobra | 110 s, 20 | 200 s, 8 |
| 6 Areia | ouro / madeira / pedra no começo | 30 / 40 / 35 | 36 / 60 / 50 (tábua e pedra voltaram a 40 / 35 no lote de 2026-12-24) |
| 6 Areia | guarda: valentes / cabras de fogo / cabras / cabras de gibão | 8 / 6 / 10 / 4 | 7 / 4 / 8 / 3 |
| 6 Areia | reforço: intervalo, teto da sobra | 90 s, 24 | 180 s, 8 |

| quem joga | Soledade antes | Soledade depois | Areia antes | Areia depois |
|---|---|---|---|---|
| monta vila e sai com a tropa formada | derrota, passo 8.608 | vitória, 8.258, com 14 | derrota, 13.553 | vitória, 15.772, com 24 |
| parado | — | derrota, 10.606 | — | derrota, 18.000 |
| ataca logo com a tropa inicial | — | derrota, 556 | — | derrota, 751 |

- Os alvos da campanha continuam valendo: parado perde, atacar na hora perde, e com o reforço do roteiro as duas são vencidas (passos 1.536 e 1.131).
- Em Areia, uma guarda de 20 deixava a tropa inicial vencer sozinha, sem vila; por isso ficou em 22.
- "—" não foi medido neste lote. Os números são de sonda em Node, no mesmo dia; a prova permanente é a do item da campanha.

## 2026-12-24 — As fases da campanha depois da quina fechada e do posto alcançável (Fase K, bloco B7), antes e depois

Três consertos da simulação mudaram a campanha: nenhum passo corta a quina fechada (K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA), o obreiro só escolhe posto aonde chega (K-OBRA-POSTO-ONDE-SE-CHEGA) e três soldados não se prendem mais em roda (K-MOVIMENTO-RODA-FECHADA). Seis fases erraram o
alvo ou deixaram de se vencer montando vila. Um lote só. Nenhuma regra de luta, custo ou tempo mudou; só tropa, estoque inicial, leva e reforço destas fases.

**Como se mediu, daqui em diante:** cada caso é jogado com oito sorteios de golpe (o mesmo começo, outra semente no RNG do estado), porque uma partida só engana. A primeira das partidas é a oficial, com a semente do dado.

| fase | número | antes | depois |
|---|---|---:|---:|
| 1 Piancó | moedas no começo | 10 | 18 |
| 1 Piancó | guarda do acampamento, em cabras | 6 + 7 | 8 + 8 |
| 1 Piancó | teto da sobra do inimigo | 4 | 0 (só repõe a guarda) |
| 2 Patos | moedas, cuscuz e cabras do jogador | 15, 12, 8 | 20, 14, 10 |
| 2 Patos | guarda: cabras / bodoqueiros | 8 / 4 | 7 / 4 |
| 2 Patos | reforço: intervalo, teto da sobra | 140 s, 8 | 180 s, 5 |
| 2 Patos | segunda torre do inimigo, aos 1.000 s | sim | não |
| 4 Boqueirão | cabras do jogador; cabras de gibão na última leva | 8; 3 | 10; 2 |
| 6 Areia | cabras da guarda de cima; facões no armazém | 8; 0 | 7; 6 |
| 8 Santa Rita | obreiros do jogador | 0 | 3 |
| 8 Santa Rita | facões no armazém | 0 | 14 |
| 8 Santa Rita | lanças em cada um dos quatro lugares | 5 | 6 |
| 10 Cabedelo | ferrões na guarda da frente | 3 | 2 |

Vitórias em oito partidas ("—": a fase não usa essa estratégia como alvo):

| fase | ataca logo, antes → depois | com o reforço do roteiro, antes → depois | monta vila, antes → depois |
|---|---|---|---|
| 1 Piancó | 2 → 0 | 8 → 8 | 1 → 8 |
| 2 Patos | 0 → 1 | 2 → 6 | 1 → 8 |
| 4 Boqueirão | — | 2 → 7 | 8 → 8 |
| 6 Areia | 0 → 0 | 7 → 8 | 5 → 8 |
| 8 Santa Rita | 2 → 0 | 8 → 8 | não montava → 8 |
| 10 Cabedelo | 7 → 8 | — | — |

- **Pedra e tábua não mudam.** O estoque por fase é pedido do operador (I-TERRENO-ESTOQUE-POR-DIFICULDADE, 2026-10-16): cai de fase em fase, com 35 e 40 em Areia e 30 e 35 em Santa Rita. Um ensaio deste lote subia as duas para 50 e 60, e o
  teste daquele item recusou. O equilíbrio veio de facões no armazém, que armam gente mas não levantam casa.
- **Santa Rita não se construía.** A fase é de construir, mas começava sem obreiro e sem rua: nada saía do chão, e o ouro não chegava à escola que formaria o obreiro. Agora tem três obreiros. Os 14 facões armam a primeira turma, que vai pelo sul;
  a pedreira e uma oficina armam a segunda, que derruba o moinho do leste. O ritmo do inimigo não mudou.
- **Boqueirão:** os dois cabras a mais nascem perto do quartel, longe da entrada do sul. Junto dos outros, ficavam no alcance do bodoque da última leva, e ela perdia a formação antes de avançar.
- **O teto da sobra não pode ficar abaixo da investida.** Um ensaio com teto 4 em Patos deixava a investida de cinco homens impossível, e ninguém avisava. Agora um teste compara os dois números nas dez fases.
- **Patos** sai no passo 9.000, e não no 8.000: com a investida do inimigo já rebatida em casa, a vila vence oito de oito; saindo antes, seis.
- O jogador automático mudou em duas coisas, sem receber nada de graça: a folga da tropa "junta" cresce com o tamanho dela, e o plano pode dizer a ordem dos alvos, a passada longa e a segunda turma.

**Conferência das dez fases com os números finais** (oito sorteios por caso; 264 partidas, e as fases 2, 4, 6 e 8 jogadas de novo depois do último ajuste, mais 120):

| fase | parado | ataca logo | reforço | monta vila ou plano da fase |
|---|---:|---:|---:|---:|
| 1 Piancó | 0 | 0 | 8 | 8 |
| 2 Patos | 0 | 1 | 6 | 8 |
| 3 Soledade | 0 | 1 | 8 | 6 |
| 4 Boqueirão | 0 | — | 7 | 8 |
| 5 Campina Grande | 0 | — | 8 | 8 |
| 6 Areia | 0 | 0 | 8 | 8 |
| 7 Itabaiana | 0 | 8 | — | 8 |
| 8 Santa Rita | 0 | 0 | 8 | 8 |
| 9 João Pessoa | 0 | 8 | — | — |
| 10 Cabedelo | 0 | 8 | — | — |

Parado, ninguém vence fase nenhuma. A partida de Boqueirão que falta não foi perdida: acabou o tempo da medida com um inimigo vivo e nenhum soldado nosso. Nas fases 7, 9 e 10 atacar é a resposta certa, com o corte da rota, a espera do portão e os dois alvos.
