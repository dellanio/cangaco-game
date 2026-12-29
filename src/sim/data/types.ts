import type { RawGameData } from './raw';

/** Ticks inteiros — nunca segundos, nunca ponto flutuante de runtime. */
export type Ticks = number;

/** E-TELA-CONFIGURAR-PARTIDA — uma duracao da paz da escaramuca: o valor do dado e os ticks dele. */
export interface OpcaoDePaz {
  readonly minBase: number;
  readonly ticks: Ticks;
}

/**
 * `economia | movimento | construcao | combate`, ou `null` para "esta
 * conversao declara, de proposito, que nao tem escala" (caso de
 * `delivery.alertaTarefaSemCandidato_segundos`). Nao e a union literal
 * estreita de `time.json` porque o valor nasce dinamicamente do proprio
 * dado (`raw.combat.escala`, etc) — a garantia de que so existem esses
 * quatro grupos e responsabilidade do validador (`tempo/grupo-inexistente`),
 * nao do compilador.
 */
export type GrupoDeEscala = string | null;

/** Uma linha de auditoria: toda duracao/taxa convertida no carregamento
 *  aparece aqui. E o que torna "toda conversao e inteira" e "trocar a
 *  escala de um grupo nao mexe nos outros" verificaveis em teste. */
export interface ConversaoRegistrada {
  readonly caminho: string;
  readonly grupo: GrupoDeEscala;
  readonly valorBase: number;
  readonly unidade: string;
  readonly ticks: Ticks;
}

/** `desbloqueadoPor` vem explicito porque o JSON de hoje nao tem nenhum `null`:
 *  desde que o armazem ADICIONAL passou a exigir Serraria (GDD §5.2), a arvore
 *  ficou sem raiz, e a inferencia do import estreitaria o campo para `string`.
 *  O modelo continua admitindo predio sem pai — `tools/data-rules.js` o aceita
 *  desde que a semente o alcance, e a permissao por fase da campanha (GDD §5.3)
 *  vai precisar dele. Tipo que segue o dado do dia apaga a capacidade. */
export type PredioData = Omit<RawGameData['buildings']['predios'][number], 'desbloqueadoPor'> & {
  readonly desbloqueadoPor: string | null;
};

export interface ConstrucaoData {
  readonly hpPorMaterialEntregue: number;
  readonly hpPorMartelada: number;
  readonly laborersMaximosPorObra: number;
  readonly ticksPorMartelada: Ticks;
  readonly ticksNivelamentoPorTile: Ticks;
  /** I-OBRA-RUA-TRES-BATIDAS — o tempo do obreiro em um tile de rua. */
  readonly ticksAssentarEstradaPorTile: Ticks;
  readonly devolucaoAoDemolir: number;
  /** I-OBRA-UM-TILE-ENTRE-PREDIOS — o vao minimo, em tiles, entre o lote novo e o de outro predio. */
  readonly distanciaMinimaEntrePredios: number;
}

/**
 * F15a — a receita de um predio, ja derivada em CICLO no carregamento.
 *
 * Nao guarda taxa nem ticks-por-unidade: guarda a duracao de UM ciclo e quantas
 * unidades inteiras ele consome e rende. `ticksDoCiclo` e o periodo da taxa mais
 * lenta entre `entra` e `sai`; as quantidades sao a razao dos periodos,
 * arredondada uma unica vez, aqui. E por isso que "1 tronco -> 2 timber" (GDD
 * §4.2) e consequencia das taxas, e nao um numero digitado em `.ts`.
 */
export interface ReceitaDePredio {
  readonly ticksDoCiclo: Ticks;
  /** Unidades tiradas da gaveta `entrada` no INICIO do ciclo. */
  readonly entra: Readonly<Record<string, number>>;
  /** Unidades postas na gaveta `saida` no FIM do ciclo. */
  readonly sai: Readonly<Record<string, number>>;
  /** F-T2a — de onde este predio TIRA o que produz, quando a fonte e o mapa;
   *  `null` = receita renovavel (sawmill, bakery: o insumo vem da gaveta).
   *  Substituiu `rendimentoDoVeio`, que punha o total no PREDIO e fazia com que
   *  demolir e reconstruir renovasse a fonte. */
  readonly colheita: ColheitaDeRecurso | null;
  /** F24a — cada ciclo entrega UMA das saidas de `sai`, e nao todas. Qual e a
   *  cota do predio (`Producao.escolha`). `false` e a receita de sempre: o ciclo
   *  deposita todas as saidas juntas (a granja: porco e couro). */
  readonly escolheSaida: boolean;
  /** F24c — o insumo do ciclo POR SAIDA, na receita que escolhe a saida: o ciclo cobra o
   *  da saida em curso, e nao `entra` inteiro (KaM, `WARFARE_COSTS`: gibao = 1 couro,
   *  escudo = 1 madeira). `entra` continua sendo o que o predio pede ao transporte.
   *  `null` = toda saida cobra `entra`, como sempre. */
  readonly entraPorSaida: Readonly<Record<string, Readonly<Record<string, number>>>> | null;
  /** F-REPL-b — o que o jogador escolhe neste predio (`Producao.modo`), ou `null`
   *  para quem nao escolhe nada. Hoje so o lenhador declara. */
  readonly modos: ModosDoPredio | null;
}

/**
 * F-REPL-b — os modos de um predio. O codigo le o que cada modo FAZ, nunca o nome:
 * o nome e o id que o comando `SetBuildingMode` leva e que o tema traduz.
 */
export interface ModosDoPredio {
  readonly porModo: Readonly<Record<string, ModoDeTrabalho>>;
  /** O modo de quem nasce. Esta em `porModo` (o loader recusa o contrario). */
  readonly padrao: string;
}

export interface ModoDeTrabalho {
  /** Repoe o tile que cortou (o rodizio). `false` so colhe, e o que colhe esgota. */
  readonly planta: boolean;
}

/** F-T2a — a colheita de um predio: o que ele corta e ate onde alcanca. */
export interface ColheitaDeRecurso {
  /** Chave de `recursos.tipos` (`data/resources.json`). */
  readonly recurso: string;
  /** Distancia de Chebyshev a partir do TILE MAIS PROXIMO do footprint. */
  readonly alcance: number;
  /** 2026-09-26 (operador) — colhe o tile SEM sair do predio: o relogio anda la
   *  dentro e o deposito consome o tile, como a mina do jogo original. Regra de
   *  classe, nao de tipo: qualquer receita com `colheita` pode declarar. */
  readonly aDistancia: boolean;
  /** LOTE3 — o ciclo em fases, na ordem: `ticksDeDescanso` dentro do predio (o
   *  descanso do KaM, que vem DEPOIS da entrega — aqui, no comeco do ciclo seguinte),
   *  `ticksNoTile` no tile (`colhendo`) e o resto, ate `ReceitaDePredio.ticksDoCiclo`,
   *  de volta dentro do predio (o trabalho na casa; zero para quem volta e deposita).
   *  Receita sem `fases` no dado: descanso 0 e o ciclo inteiro no tile, como antes. */
  readonly ticksDeDescanso: Ticks;
  readonly ticksNoTile: Ticks;
}
export type ProducaoReceitas = Readonly<Record<string, ReceitaDePredio>>;

/** Capacidade do buffer interno de um predio de producao — quantas unidades
 *  cabem antes de bloquear (F09 reserva isto como "vaga no destino"). Numero
 *  fixo por predio, nao por mercadoria: vem de
 *  `production.json:estoqueInternoPorPredio`. */
export interface EstoqueInternoPorPredio {
  readonly entrada: number;
  readonly saida: number;
}

export interface ProducaoData {
  readonly receitas: ProducaoReceitas;
  readonly estoqueInternoPorPredio: EstoqueInternoPorPredio;
  /** D-PRODUCAO-03a — `production.json: encomenda`. `maxima` e o teto da encomenda de
   *  UMA saida no `SetProductionQuota`. */
  readonly encomenda: { readonly maxima: number };
}

export type TerrenoTipo = 'estrada' | 'grama' | 'campoArado' | 'areia';

/**
 * F-T1 — o que um TILE DO MAPA pode ser. Nao e `TerrenoTipo`: `'estrada'` sai
 * (estrada e ESTADO, o jogador a constroi e ela mora em `state.estradas`) e
 * entram os tres intransponiveis de `terrain.json`. O loader confere esta uniao
 * contra o dado no carregamento — nenhum sistema decide por conta propria o que
 * e terreno valido.
 */
export type TerrenoDeMapa =
  | Exclude<TerrenoTipo, 'estrada'>
  | 'agua' | 'rocha' | 'montanha';

/**
 * A camada de terreno base, CARREGADA E CONGELADA COM O RESTO DE `GameData` —
 * fora do `GameState` de proposito. Ela e imutavel durante a partida: por um
 * `Record` denso de 128x128 o save passaria de 29 KB para ~0,35 MB so para
 * guardar dado que nunca muda, e o que nao esta no estado nao pode divergir.
 *
 * Guardada CODIFICADA (um char por tile, a legenda ao lado) e nao decodificada:
 * e a forma que o git revisa e a que o arquivo tem. Quem decodifica — uma vez,
 * em cache — e `sim/mapa.ts`, a unica porta de leitura.
 */
export interface MapaData {
  readonly id: string;
  readonly largura: number;
  readonly altura: number;
  /** `altura` linhas de `largura` chars. */
  readonly linhas: readonly string[];
  /** char -> tipo. O loader ja garantiu que todo char usado esta aqui e que
   *  todo tipo existe em `terrain.json`. */
  readonly legenda: Readonly<Record<string, TerrenoDeMapa>>;
  /**
   * F23 — a impressao digital do arquivo de mapa, calculada uma vez no
   * carregamento (`loader.ts`, `hashDeTexto`). O save guarda `id` + `hash`, e o
   * load recusa na hora se qualquer um dos dois nao bater: o terreno nao esta no
   * `GameState` (F-T1), entao e este par que diz se o save fala do mesmo mundo.
   */
  readonly hash: string;
  /**
   * F-T2a — a camada de recurso, ESPARSA: tipo -> os tiles que o tem. Aqui esta
   * so ONDE; QUANTO cada tile rende e de `resources.json`, e a quantidade que
   * SOBRA e de `state.recursos` — esta e a semente, nao o estado.
   *
   * Esparsa e nao codificada como `linhas` porque recurso cobre ~5% do mapa: uma
   * segunda grade de 128x128 gastaria 16 KB para dizer "nao ha nada" 15 mil
   * vezes.
   */
  readonly recursos: Readonly<Record<string, readonly TileDeMapa[]>>;
}

/** Um par `[gx, gy]` do arquivo de mapa. Tupla e nao objeto: sao centenas por
 *  mapa, e `[24,31]` cabe numa linha de diff. */
export type TileDeMapa = readonly [number, number];

/** F-T2a — como um tipo de recurso se esgota. Um mecanismo, tres regimes. */
export type RegimeDeRecurso = 'nunca' | 'porAcao' | 'porTempo';

export interface TipoDeRecurso {
  readonly regime: RegimeDeRecurso;
  /** Unidades que UM tile rende quando o mapa nasce, e o teto do `porTempo`. */
  readonly rendimentoPorTile: number;
  /** F-T2b — o tile com este recurso EM PE reprova o passo, como terreno
   *  intransponivel. Por tipo e em dado: ninguem digita `'tree'` em `.ts`. */
  readonly bloqueiaPasso: boolean;
  /** BUG-F — nao se assenta predio nem estrada sobre este recurso EM PE. Por tipo
   *  e em dado, como o passo: a rocha bloqueia construcao sem bloquear passo (a
   *  pedreira lavrava o lajedo debaixo das proprias paredes), e o milho nao
   *  bloqueia nenhum dos dois, porque e tile que o jogador plantou. */
  readonly bloqueiaConstrucao: boolean;
  /** F18 — o tipo de TERRENO de onde a camada deste recurso e derivada, ou
   *  `null` para os que vem da lista esparsa do mapa (rocha, arvore, cardume).
   *  O milho nao e desenhado tile a tile no arquivo de mapa: ele EXISTE em todo
   *  tile de `campoArado`, e quem pergunta "ha campo aqui?" pergunta a camada,
   *  como pergunta pela rocha. */
  readonly terreno: string | null;
  /** F18 — quanto UM tile tem quando a partida comeca, ou `null` para "cheio".
   *  O `null` nao e detalhe: `rendimentoPorTile` e o teto do tipo e os testes o
   *  injetam para caber um esgotamento dentro de um cenario. Resolver o padrao
   *  aqui, no carregamento, congelaria o teto do dado real dentro de todo
   *  cenario injetado. Quem resolve e `recursosIniciais`, no momento de usar.
   *  Zero e o campo, que nasce em POUSIO e so rende depois que o roceiro ara. */
  readonly quantidadeInicial: number | null;
  /** F18 — o que um predio gasta e demora para repor UM tile, ou `null` para
   *  quem nao se repoe por acao nenhuma. */
  readonly reposicao: ReposicaoDeRecurso | null;
  /** F18h — como o JOGADOR cria um tile deste recurso, ou `null` para quem so
   *  vem do mapa (rocha, arvore, cardume). A presenca deste bloco e a permissao:
   *  tipo sem `aradura` nao tem ferramenta no menu e `canPlowField` o recusa. */
  readonly aradura: AraduraDeRecurso | null;
  /** I-PRODUCAO-LENHADOR-SO-CORTA-JUAZEIRO-VERDE — as especies do tipo (so a arvore), ou `null`. */
  readonly especies: EspeciesDoRecurso | null;
}

/** I-PRODUCAO-LENHADOR-SO-CORTA-JUAZEIRO-VERDE — a especie de cada tile sai de um hash do tile sobre `lista`; o
 *  tile plantado e `plantada`; so as `cortaveis`, e nao secas, sao colhidas. A secagem: cada tile seca numa ordem
 *  fixa (`semente`), em `degraus` passos ao longo da transicao para a seca. */
export interface EspeciesDoRecurso {
  readonly lista: readonly string[];
  readonly cortaveis: readonly string[];
  readonly plantada: string;
  /** O tile de onde o sorteio conta: opcional no dado, o canto do mapa quando ausente. */
  readonly origem: { readonly gx: number; readonly gy: number };
  readonly secagem: { readonly degraus: number; readonly semente: number };
}

/** F18h — o que o laborer precisa para arar UM tile deste recurso, ja em ticks.
 *  Sem custo em material: o milho nao cobra nada (GDD 5.4), e o dia em que a
 *  cana cobrar 1 timber por tile e o dia em que este bloco ganha o campo — com o
 *  Canavial ja sendo consumidor, que e o que falta (ver o item F18h da fila). */
export interface AraduraDeRecurso {
  /** Ticks de trabalho para UM tile virar campo em pousio. */
  readonly ticks: Ticks;
  /** Os terrenos do mapa em que este recurso pode ser desenhado. */
  readonly terrenoPermitido: readonly string[];
}

/** F18 — o custo de repor um tile, ja em ticks. So o regime `porAcao` tem. */
export interface ReposicaoDeRecurso {
  /** F-CAMPO-a — ticks do roceiro NO TILE para semea-lo. */
  readonly ticksDeSemear: Ticks;
  /** F-CAMPO-a — ticks do tile semeado ate maduro, sem ninguem la. Nao ha
   *  contador: o tile guarda `semeadoEm` e maduro e derivado. */
  readonly ticksDeCrescer: Ticks;
  /** Mercadoria -> quantidade que o predio gasta por tile reposto. Vazio quando
   *  a reposicao nao cobra nada (o milho de hoje: a semente vem do proprio
   *  roçado, decisao registrada no item da fila). */
  readonly custo: Readonly<Record<string, number>>;
  /** D-PRODUCAO-02 — o rodizio planta o tile que acabou de esgotar ANTES de seguir para
   *  o proximo (o lenhador "planta no toco o que cortou"). Sem isto, com toda a mata
   *  adulta no comeco, o toco so e replantado depois de uma volta inteira de cortes. */
  readonly replantaOQueCortou: boolean;
  /** I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO — o tile do plantio e sorteado entre os tocos e o chao limpo ao
   *  alcance; `null` para quem so replanta pelo rodizio (o rocado). */
  readonly chaoLimpo: ChaoLimpoDoPlantio | null;
}

/** I-PRODUCAO-LENHADOR-PLANTA-EM-CHAO-LIMPO-SORTEADO — onde o plantio pode cair alem do toco. */
export interface ChaoLimpoDoPlantio {
  /** os terrenos aceitos (grama e areia: nunca agua, rocha, montanha nem campo arado) */
  readonly terrenos: readonly string[];
  /** tiles de distancia livre de todo predio ou obra e de toda rua ou rua marcada */
  readonly folgaTiles: number;
  /** o chao limpo so recebe muda enquanto houver menos que isto de arvores da especie plantada ao alcance */
  readonly limiteDeArvoresAoAlcance: number;
  /** I-PRODUCAO-LENHADOR-NAO-PLANTA-NA-VILA — nada se planta a esta distancia (tiles) ou menos do centro de um armazem do lado */
  readonly raioDaVilaTiles: number;
}

export interface RecursosData {
  readonly tipos: Readonly<Record<string, TipoDeRecurso>>;
  /** Ticks para o regime `porTempo` repor UMA unidade. Vale para todos os tipos
   *  desse regime: a taxa e do REGIME, nao do tipo, e por isso tem caminho fixo
   *  em `data/resources.json` (e so caminho fixo se registra em
   *  `tools/data-schema.js`). Nenhum tipo de hoje usa o regime. */
  readonly ticksPorUnidadeRegenerada: Ticks;
}

export interface MovimentoData {
  /** Passo reto (4 direcoes), por terreno de DESTINO. */
  readonly ticksPorTile: {
    readonly aPe: Readonly<Record<TerrenoTipo, Ticks>>;
    readonly montado: Readonly<Record<TerrenoTipo, Ticks>>;
  };
  /** Passo diagonal: `round(sqrt2 * custo)` num arredondamento so (F10, A* de vizinhanca 8). */
  readonly ticksPorTileDiagonal: {
    readonly aPe: Readonly<Record<TerrenoTipo, Ticks>>;
    readonly montado: Readonly<Record<TerrenoTipo, Ticks>>;
  };
  /** C5 — quantos ticks o militar espera um tile ocupado por outro militar antes do passo
   *  para o lado (`units.json: colisaoMilitar`). */
  readonly ticksDesvioMilitar: Ticks;
  /** BUG-TROPA-PRESA-NA-VARREDURA — quantos ticks o militar espera, com o tile seguinte tomado, antes
   *  do DODGE do KaM (`units.json: colisaoMilitar.dodgeDepois`). */
  readonly ticksDodgeMilitar: Ticks;
  /** BUG-TROPA-PRESA-NA-VARREDURA, emenda 14e — quantos ticks no mesmo tile, com o desvio falhando, antes
   *  da troca de vaga forcada (o WAITING_TIMEOUT do KaM; `units.json: colisaoMilitar.trocaForcadaDepois`). */
  readonly ticksTrocaForcadaMilitar: Ticks;
  /** C5 — a margem, em tiles, da caixa da busca local do desvio (limite de busca). */
  readonly margemDoDesvioMilitar: number;
  /** D-MOVIMENTO-01 — a colisao civil (`units.json: colisaoCivil`). `ligada` false: nada muda. */
  readonly colisaoCivil: ColisaoCivilData;
}

export interface ColisaoCivilData {
  readonly ligada: boolean;
  /** Quanto o civil bloqueado espera antes de empurrar o ocioso do tile seguinte. */
  readonly ticksEmpurrar: Ticks;
  /** I-MOVIMENTO-FILA-DE-CIVIS — quanto quem sai de casa espera a porta antes de ganhar a
   *  prioridade do tile (ninguem mais larga para ali). */
  readonly ticksPrioridadeDaPorta: Ticks;
  /** A margem, em tiles, da busca do tile livre para o ocioso empilhado por nascimento (limite de busca). */
  readonly margemDoEmpurrao: number;
  /** D-MOVIMENTO-01h — quanto um tile com outro civil custa a mais na rota que o serf
   *  planeja (o AVOID_UNIT_PENALTY do KaM), em ticks: `custoPorUnidade_tiles` vezes o passo
   *  a pe na estrada, convertido no carregamento. */
  readonly ticksPorUnidadeNaRota: Ticks;
  /** I-MOVIMENTO-COLISAO-CIVIL-LIGADA — o prazo do "nao trava" por progresso: o civil que quer
   *  andar avanca um tile dentro dele. So a invariante dos testes le; a sim nao. */
  readonly ticksPrazoDeProgresso: Ticks;
}

export interface CadenciaDoAtirador {
  /** A parte SORTEADA da mira: o sorteio vai de 0 a `miraAleatoria - 1`. */
  readonly miraAleatoria: Ticks;
  /** A animacao de luta mais a mira minima do KaM. */
  readonly recarga: Ticks;
}

/** F-IA-DIFICULDADE — os numeros da IA de um nivel. */
export interface NumerosDaIA {
  /** O tamanho da posicao de defesa e o minimo de soldados livres para atacar. */
  readonly tamanhoDoGrupo: number;
  /** A tropa atacante da escaramuca (`escaramuca.json: atacantes.quantidade`). */
  readonly atacantes: number;
  /** De quantos em quantos ticks o prefeito da IA revisa (`economy.json: prefeito`). */
  readonly ticksDaRevisao: Ticks;
}

export interface CombateData {
  /** I-COMBATE-BENCAO / I-COMBATE-CONVERTER — os poderes do padre, com o tempo ja em ticks. */
  readonly padre: {
    readonly raioDaBencao_tiles: number;
    readonly resistencia: number;
    readonly alcance_tiles: number;
    readonly intervaloMinimo: number;
    readonly intervaloGarantido: number;
    readonly chancePorIntervalo: number;
    readonly ticksDoIntervalo: Ticks;
    readonly ticksDeRecarga: Ticks;
  };
  readonly formula: string;
  readonly attackEfetivo: string;
  readonly pisoAcerto: number;
  readonly tetoAcerto: number;
  readonly multiplicadorDirecao: RawGameData['combat']['multiplicadorDirecao'];
  readonly multiplicadorHP: RawGameData['combat']['multiplicadorHP'];
  readonly ticksCadenciaDeAtaque: Ticks;
  readonly aDistancia: RawGameData['combat']['aDistancia'];
  readonly stormAttack: Pick<RawGameData['combat']['stormAttack'], 'multiplicadorVelocidade' | 'distancia_tiles' | 'apenas' | 'incontrolavel'> & {
    /** K-COMBATE-INVESTIDA-POR-FILEIRAS — quanto cada fileira espera a da frente. */
    readonly ticksDeAtrasoPorFileira: Ticks;
  };
  /** K-COMBATE-ATIRAR-POR-ORDEM — o passo do bando (`systems/grupos.ts`), em ticks. */
  readonly grupo: { readonly ticksParaConferirAOrdem: Ticks; readonly ticksParaSocorrer: Ticks; readonly perseguicao_tilesPorEspera: number; readonly raioParaJuntar_tiles: number; readonly conferidasDaFileira: number };
  /** K-IA-ATAQUE-EM-FORMACAO — como a tropa da IA e das ondas se junta e avanca (`systems/ataque.ts`). */
  readonly ataqueDaIA: Pick<RawGameData['combat']['ataqueDaIA'], 'reuniao_tilesDoAlvo' | 'lance_tiles' | 'contato_tilesDoAlvo' | 'ameaca_tiles'> & { readonly ticksDePrazo: Ticks };
  /** Cadencia PROPRIA do golpe contra predio, ja em ticks (ver combat.json). */
  readonly ataqueAPredio: {
    readonly danoCorpoACorpo: number;
    readonly danoProjetil: number;
    readonly rolagem: boolean;
    readonly ticksCadencia: Ticks;
  };
  /** F28b + C1 — a torre, com a recarga ja em ticks. */
  readonly watchtower: RawGameData['combat']['watchtower'] & { readonly ticksRecarga: Ticks };
  /** C1 — a cadencia do atirador por projetil (`aDistancia.cadencia`), em ticks: recarga +
   *  sorteio de 0 a `miraAleatoria - 1`. */
  readonly ticksCadenciaAtirador: Readonly<Record<string, CadenciaDoAtirador>>;
  /** C2 — milesimos de tick para o projetil voar um tile, por tipo (`flecha`, `virote`,
   *  `funda`, `pedraDaTorre`). Voo = max(1, round(distancia x m / 1000)). */
  readonly milesimosDeTickPorTile: Readonly<Record<string, number>>;
  readonly formacao: RawGameData['combat']['formacao'];
  /** F28-IA — o tamanho do grupo de defesa da IA. */
  readonly ia: RawGameData['combat']['ia'];
  /**
   * F-IA-DIFICULDADE — os numeros que a IA le, ja resolvidos por nivel (`combat.json: ia.niveis`
   * por cima do valor de hoje), com o ritmo do prefeito em ticks inteiros convertidos aqui, uma
   * vez. Quem le e `numerosDaIA` (`sim/ia.ts`); `normal` e o jogo de hoje.
   */
  readonly niveisDaIA: Readonly<Record<string, NumerosDaIA>>;
  /** F28d — quem tem escudo (pelos requisitos) e a defesa extra por tipo de projetil. */
  readonly escudo: RawGameData['combat']['escudo'];
  /** F28c — quanto HP volta e de quantos em quantos ticks (ja convertido). */
  readonly regeneracao: {
    readonly hp: number;
    readonly ticksIntervalo: Ticks;
  };
}

/**
 * F20b — os limiares de `condition.json` JA EM TICKS, por classe de unidade.
 *
 * A fracao (`0.50`, `0.35`) e do dado; o que a simulacao compara e inteiro, porque
 * `Unidade.condicao` e ticks restantes. A multiplicacao acontece UMA VEZ, aqui no
 * carregamento, com `Math.round` (CLAUDE.md secao 5): fazer a conta a cada tick
 * poria ponto flutuante no caminho do determinismo sem nenhum ganho.
 */
export interface LimiaresEmTicks {
  readonly alertaVisual: Ticks;
  readonly civilVaiComer: Ticks;
  readonly morte: Ticks;
}

export interface CondicaoData {
  readonly ticksCondicaoCheia: { readonly civil: Ticks; readonly militar: Ticks };
  readonly limiares: RawGameData['condition']['limiares'];
  /** F20b — `limiares` x `ticksCondicaoCheia`, arredondado no carregamento. */
  readonly ticksNoLimiar: { readonly civil: LimiaresEmTicks; readonly militar: LimiaresEmTicks };
  readonly restauracaoPorComida: RawGameData['condition']['restauracaoPorComida'];
  /**
   * F20b — `restauracaoPorComida` x `ticksCondicaoCheia`, arredondado no
   * carregamento: quantos TICKS de condicao cada comida devolve, por classe. A
   * refeicao soma inteiro em inteiro; a fracao nunca chega a `sim/`.
   * So o CIVIL: o militar enche de uma vez pelo Feed (C-COMIDA-01b), e a linha
   * `militar` saiu por nao ter leitor (decisao do operador, 2026-09-29).
   */
  readonly ticksRestauradosPorComida: {
    readonly civil: Readonly<Record<string, Ticks>>;
  };
  readonly regraCivil: string;
  readonly regraMilitar: string;
  /** C-COMIDA-01 (fome militar com o Feed) — no Feed, o militar so pede comida com a
   *  condicao ABAIXO de `ticksPedeComida` (`condition.json: militar.pedeComidaAbaixoDe` x
   *  a cheia do militar, convertido no carregamento). */
  readonly ticksPedeComida: Ticks;
  /** C-COMIDA-01c — ANDAIME (L8): a tropa de lado com IA drena? `condition.json: militar.iaDrena`.
   *  Sai (vira true) quando a IA tiver armazem, comida e serf. */
  readonly iaDrena: boolean;
  readonly inn: RawGameData['condition']['inn'];
  /** I-COMIDA-AVISO-DA-TROPA-COM-FOME — de quantos em quantos ticks o aviso da tropa com fome se
   *  repete (`condition.json` `avisoDaTropaComFome.lembrete_segundos_base`, convertido no carregamento). */
  readonly ticksDoLembreteDaTropaComFome: Ticks;
  /** I-COMIDA-REFEICAO-COM-TEMPO — quantos ticks o civil fica `comendo` por comida servida. */
  readonly ticksComendoPorComida: Ticks;
  readonly populacao: RawGameData['condition']['populacao'];
}

export interface EntregaData {
  readonly prioridades: RawGameData['delivery']['prioridades'];
  readonly desempate: RawGameData['delivery']['desempate'];
  readonly reserva: RawGameData['delivery']['reserva'];
  /** D-TRANSPORTE-02a — o menu de distribuicao: `maximo` e o `padrao` por par mercadoria/tipo. */
  readonly distribuicao: {
    readonly maximo: number;
    readonly padrao: Readonly<Record<string, Readonly<Record<string, number>>>>;
  };
  /** D-PRODUCAO-01b — os tipos que dividem o insumo escasso, e o que e "escasso". */
  readonly divisaoDoEscasso: {
    readonly tipos: readonly string[];
    readonly ofertaMaxima: number;
    readonly gavetaMaxima: number;
  };
  /** D-TRANSPORTE-03 T2 — o que o lance do KaM soma ao caminho, ja em ticks: a multa da tarefa
   *  que sai do armazem ou entra nele, e o preco de cada unidade que o destino ja tem. */
  readonly lance: {
    readonly ticksMultaDoArmazem: number;
    /** I-TRANSPORTE-INSUMO-QUE-ESPERA — a tarefa de insumo aberta ha este tanto nao paga a multa. */
    readonly ticksEsperaSemMulta: Ticks;
    readonly ticksPorUnidadeNaEntrada: number;
  };
  readonly ticksAlertaTarefaSemCandidato: Ticks;
}

export interface TerrenoData {
  readonly tilePx: number;
  readonly estrada: RawGameData['terrain']['estrada'];
  readonly custoDeMovimento: RawGameData['terrain']['custoDeMovimento'];
  readonly intransponivel: RawGameData['terrain']['intransponivel'];
  readonly colisao: RawGameData['terrain']['colisao'];
  readonly pathfinding: RawGameData['terrain']['pathfinding'];
  readonly mapaPadrao: RawGameData['terrain']['mapaPadrao'];
  /** F18a: passos de zoom. Dado de RENDER — nenhum sistema de `sim/` le
   *  este campo; ele viaja junto so porque `data/terrain.json` e um arquivo
   *  so, e chega a `render/` pelo funil `render/mapa.ts`. */
  readonly zoom: RawGameData['terrain']['zoom'];
  /** F-D2: a navegacao por teclado da camera. Dado de RENDER pelo mesmo motivo
   *  do `zoom` acima, e com um agravante proprio: a unidade e px por segundo de
   *  RELOGIO DE PAREDE. Nao passa por `time.json`, nao vira tick, e nenhum
   *  sistema de `sim/` a le. */
  readonly camera: RawGameData['terrain']['camera'];
}

export interface EconomiaSchoolhouseData {
  readonly custoOuroPorUnidade: number;
  /** I-TRANSPORTE-OURO-SEMPRE-NA-ESCOLA — o ouro que a escola guarda com a fila vazia. */
  readonly ouroEmEstoque: number;
  readonly slotsDeFila: number;
  readonly ticksPorTreino: Ticks;
  readonly reembolsoSeNaoIniciado: boolean;
}

/** C-IA-02b — o prefeito minimo da IA (`economy.json: prefeito`). */
export interface EconomiaPrefeitoData {
  readonly serfsPorPredio: number;
  readonly filaAlvo: number;
  readonly ouroMinimoParaSerf: number;
  readonly ticksDaRevisao: Ticks;
}

export interface EconomiaData {
  readonly estadoInicial: Omit<RawGameData['economy']['estadoInicial'], 'menuBuildInicial'> & {
    /** So raiz sem pai na arvore (`tools/data-rules.js`) — e a arvore nao tem
     *  mais nenhuma (GDD §5.2), entao hoje esta lista so pode ficar vazia e quem
     *  abre a partida e `estadoInicial.predios`. E por aqui que a permissao por
     *  fase da campanha (GDD §5.3) vai entrar. Tipo explicito: um `[]` importado
     *  de JSON tipa como `never[]` e nao aceitaria nem `.includes(id)`. */
    readonly menuBuildInicial: readonly string[];
  };
  readonly schoolhouse: EconomiaSchoolhouseData;
  readonly prefeito: EconomiaPrefeitoData;
  readonly storehouse: RawGameData['economy']['storehouse'];
  readonly marketplace: RawGameData['economy']['marketplace'];
  readonly mercadorias: RawGameData['economy']['mercadorias'];
  readonly bloqueioPadraoNoArmazem: RawGameData['economy']['bloqueioPadraoNoArmazem'];
  readonly grupos: RawGameData['economy']['grupos'];
}

/**
 * F-TERRENO-NEVOA-DESCOBERTO — o raio de visao de quem enxerga (GDD 6.5), em tiles, montado
 * uma vez no carregamento a partir de `units.json` (o `visao` de cada tipo, e o do civil em
 * `civis._comum`) e de `buildings.json: visao`. Quem le e `sim/nevoa.ts`.
 */
export interface VisaoData {
  /** Tipo de unidade -> raio. Todo tipo de `units.json` tem entrada. */
  readonly porTipoDeUnidade: Readonly<Record<string, number>>;
  /** O raio do predio completo, alem do proprio footprint. */
  readonly predio: number;
  /** Tipo de predio -> raio, para quem difere de `predio` (a torre de vigia). */
  readonly porTipoDePredio: Readonly<Record<string, number>>;
}

export interface UnidadesData {
  readonly civis: RawGameData['units']['civis'];
  readonly militares: RawGameData['units']['militares'];
  readonly mercenarios: RawGameData['units']['mercenarios'];
}

export interface TempoData {
  readonly tickHz: number;
  readonly tickMs: number;
  readonly velocidadeDeJogo: RawGameData['time']['velocidadeDeJogo'];
}

/**
 * A forma carregada e convertida dos nove arquivos de `data/`.
 * Deliberadamente NAO tem `escalas`: nenhum sistema de `sim/` pode ler um
 * multiplicador de escala em tempo de execucao porque nao ha de onde tirar
 * o numero. Ver `loader.ts`.
 */
export interface GameData {
  readonly tempo: TempoData;
  readonly predios: readonly PredioData[];
  readonly construcao: ConstrucaoData;
  readonly producao: ProducaoData;
  readonly unidades: UnidadesData;
  /** F-TERRENO-NEVOA-DESCOBERTO — os raios de visao. Leia por `sim/nevoa.ts`. */
  readonly visao: VisaoData;
  readonly movimento: MovimentoData;
  readonly combate: CombateData;
  readonly condicao: CondicaoData;
  readonly entrega: EntregaData;
  readonly terreno: TerrenoData;
  /** F-T1 — a camada de terreno do mapa em jogo. Leia por `sim/mapa.ts`. */
  readonly mapa: MapaData;
  /** F-T2a — regime e rendimento por TIPO de recurso. Leia por `sim/recursos.ts`. */
  readonly recursos: RecursosData;
  readonly economia: EconomiaData;
  /** C-IA-03a — o cenario de escaramuca (`data/escaramuca.json`): a vila e a tropa
   *  iniciais da IA. Sem duracao nem taxa: posicoes, quantidades e estoque, lidos como vem. */
  readonly escaramuca: RawGameData['escaramuca'] & {
    /** C-IA-03b — `peacetime_min_base` x escala, em ticks, convertido no carregamento. */
    readonly ticksDePaz: Ticks;
    /** E-TELA-CONFIGURAR-PARTIDA — cada opcao de `peacetime_opcoes_min_base`, em ticks (0 = sem paz). */
    readonly opcoesDePaz: readonly OpcaoDePaz[];
  };
  readonly conversoes: readonly ConversaoRegistrada[];
  /** I-CLIMA-ESTACAO — o ciclo das estacoes, ja em ticks (`data/clima.json`). Leia por `sim/clima.ts`. */
  readonly clima: ClimaData;
  /** I-PRODUCAO-ACUDE-AGUA — a agua do Acude e a irrigacao, com os tempos ja em ticks (`data/acude.json`). */
  readonly acude: AcudeData;
  /** I-TERRENO-FASE-NA-SIM — as dez fases da campanha em ordem e os numeros da missao, com os tempos
   *  ja em ticks. O MAPA de cada fase nao vem aqui: quem o poe no lugar do sertao-128 e o
   *  `dadosDaFase` (`src/sim/fase.ts`). */
  readonly campanha: CampanhaData;
}

/** I-TERRENO-FASE-NA-SIM — um ponto da fase, em tiles. */
export interface PontoDaFase { readonly gx: number; readonly gy: number }

/** I-TERRENO-FASE-NA-SIM — o que um lado tem no comeco da fase (`SET_HOUSE`, `SET_GROUP`, `SET_STOCK`). */
export interface LadoDaFaseData {
  readonly lado: number;
  readonly nome: string;
  readonly estoque: Readonly<Record<string, number>>;
  readonly predios: readonly { readonly id: string; readonly gx: number; readonly gy: number }[];
  readonly unidades: readonly { readonly tipo: string; readonly quantidade: number; readonly gx: number; readonly gy: number }[];
  /** I-IA-CAMPANHA — o roteiro da IA deste lado na fase (o SET_AI_* / ADD_AI_ATTACK da missao do KaM),
   *  com os tempos ja em ticks. AUSENTE: a IA so defende e ataca com a sobra (a de sempre). */
  readonly ia?: IADaFaseData;
}

/** I-IA-CAMPANHA — o que a IA de um lado faz na fase. Cada parte e opcional no dado. */
export interface IADaFaseData {
  /** O `EquipRate` + `MaxSoldiers` do KaM (KM_AISetup.pas:26-27): cada quartel completo do lado equipa um
   *  soldado a cada `ticks`. O soldado novo completa primeiro as posicoes de defesa; o teto `maximoDaSobra`
   *  conta so os militares FORA das posicoes (a retaguarda do KaM, de onde sai o ataque). O tipo roda pela
   *  lista `tipos`. Derrubar o quartel corta o reforco. */
  readonly reforco?: { readonly ticks: Ticks; readonly maximoDaSobra: number; readonly tipos: readonly string[] };
  /** O ADD_AI_ATTACK do KaM (KM_AIAttacks.pas:19-20, 74-75): o ataque sai quando a fase passou de
   *  `aPartirDoTick` E o lado tem pelo menos `homens` militares livres (fora das posicoes). `repetir`
   *  volta depois de `intervaloTicks`. Com ataques no roteiro, o ataque guloso dos 9 nao vale. */
  readonly ataques: readonly AtaqueDaFaseData[];
  /** A expansao: a IA poe a planta (`PlaceBlueprint`, o mesmo do jogador) a partir de `tick`, e os
   *  trabalhadores dela constroem. Lugar ocupado: tenta de novo na proxima revisao. */
  readonly obras: readonly ObraDaFaseData[];
  /** K-IA-INVESTIDA-FINAL: com o jogador sem tropa e sem ouro para formar mais, a guarda larga os postos e vai a vila. O teto do reforco
   *  passa a ser este, e conta todo militar do lado. Sem o campo, ela nunca sai. */
  readonly investidaFinal?: { readonly maximoDaSobra: number };
}
export interface AtaqueDaFaseData { readonly repetir: boolean; readonly aPartirDoTick: Ticks; readonly homens: number; readonly intervaloTicks: Ticks }
export interface ObraDaFaseData { readonly id: string; readonly gx: number; readonly gy: number; readonly tick: Ticks }

/** I-COMBATE-FASE-ONDAS-E-OBJETIVOS — uma onda, com o momento ja em ticks desde o comeco da fase. */
export interface OndaDaFaseData {
  readonly tick: Ticks;
  readonly lado: number;
  readonly de: PontoDaFase;
  readonly tropas: readonly { readonly tipo: string; readonly quantidade: number }[];
}

/** I-COMBATE-FASE-ONDAS-E-OBJETIVOS — uma condicao de vitoria ou derrota (o vocabulario do desenho,
 *  secao 2), com o tempo ja em ticks. */
export interface ObjetivoDaFaseData {
  readonly tipo: 'destruir' | 'perder' | 'proteger' | 'prazo' | 'sobreviver' | 'manter' | 'capturar' | 'fugir';
  readonly lado?: number;
  readonly alvo?: 'predios' | 'tropas';
  readonly predios?: readonly string[];
  readonly unidade?: string;
  readonly ticks?: Ticks;
  readonly ondas?: number;
}

/** K-COMBATE-FASE-COM-MARCOS — quando um marco da fase acontece. Cada marco acontece uma vez. */
export type QuandoDoMarco =
  | { readonly tipo: 'tempo'; readonly tick: Ticks }
  /** Ja cairam `quantos` predios desse tipo, dos que a fase poe no comeco. */
  | { readonly tipo: 'predio-caido'; readonly lado: number; readonly predio: string; readonly quantos: number }
  /** Algum predio pronto desse tipo ficou com ate `porcento` da vida. */
  | { readonly tipo: 'predio-ferido'; readonly lado: number; readonly predio: string; readonly porcento: number }
  /** A onda `onda` (a primeira e 1) ja nasceu, e nao ha tropa de onda viva. */
  | { readonly tipo: 'onda-vencida'; readonly onda: number }
  /** Um militar do lado chegou a ate `raio_tiles` do ponto. */
  | { readonly tipo: 'area-alcancada'; readonly lado: number; readonly gx: number; readonly gy: number; readonly raio_tiles: number }
  | { readonly tipo: 'fuga'; readonly momento: MomentoDaFuga }
  | { readonly tipo: 'portao'; readonly momento: MomentoDoPortao }
  /** A guarda do lado largou os postos e vem para a vila. */
  | { readonly tipo: 'investida-final'; readonly lado: number };
export type MomentoDaFuga = 'preparo' | 'correndo' | 'cercada' | 'escapou';
export type MomentoDoPortao = 'aviso' | 'aberto' | 'fechando' | 'fechado';
export interface MarcoDaFaseData { readonly id: string; readonly quando: QuandoDoMarco }

/** K-COMBATE-FASE-COM-MARCOS — a unidade que a fase manda capturar foge quando a tropa do jogador chega perto. */
export interface FugaDaFaseData {
  readonly lado: number;
  readonly unidade: string;
  /** A tropa do jogador a ate esta distancia dela comeca o preparo. */
  readonly raioDaAmeaca_tiles: number;
  /** O aviso: quanto ela leva entre a ameaca e a partida. */
  readonly preparo: Ticks;
  /** Com tropa do jogador a ate esta distancia, ela nao segue: para onde esta. */
  readonly raioDoCerco_tiles: number;
  /** Por onde ela foge, ponto a ponto: o ultimo e a saida. Ela nao inventa outro caminho, e por isso da para corta-lo. */
  readonly rota: readonly PontoDaFase[];
  /** A ate esta distancia de um ponto, ela segue para o proximo; no ultimo, escapou. */
  readonly raioDoPonto_tiles: number;
}

/** K-COMBATE-FASE-COM-MARCOS — um portao que abre por um tempo. Fechado, cada tile dele tem um recurso que nao deixa passar. */
export interface PortaoDaFaseData {
  readonly tiles: readonly (readonly [number, number])[];
  readonly recurso: string;
  readonly avisa: Ticks;
  readonly abre: Ticks;
  /** O segundo aviso, antes de fechar. */
  readonly vaiFechar: Ticks;
  readonly fecha: Ticks;
}

/** I-TERRENO-FASE-NA-SIM — uma fase da campanha, sem o mapa. */
export interface FaseData {
  readonly id: string;
  readonly numero: number;
  readonly modo: 'construir' | 'lutar';
  readonly semente: number;
  readonly libera: { readonly predios: readonly string[]; readonly tropas: readonly string[] };
  readonly objetivos: { readonly vitoria: readonly ObjetivoDaFaseData[]; readonly derrota: readonly ObjetivoDaFaseData[] };
  readonly ondas: readonly OndaDaFaseData[];
  readonly lados: readonly LadoDaFaseData[];
  readonly marcos: readonly MarcoDaFaseData[];
  readonly fuga?: FugaDaFaseData;
  readonly portao?: PortaoDaFaseData;
}

/** I-TERRENO-FASE-NA-SIM — a campanha inteira (`data/campanha/` e `data/missao.json`). */
export interface CampanhaData {
  readonly fases: readonly FaseData[];
  readonly captura: { readonly ticks: Ticks; readonly raio_tiles: number; readonly raioDaEscolta_tiles: number };
  /** I-COMBATE-FASE-INIMIGO-DEFENDE — o raio das posicoes de defesa do inimigo da fase. */
  readonly defesa: { readonly raio_tiles: number };
}

/** I-CLIMA-ESTACAO — uma fase do ciclo, com a duracao ja em ticks. */
export interface FaseDoCicloData {
  readonly id: string;
  readonly ticks: Ticks;
  readonly multiplicadorDeCrescimento: number;
  readonly multiplicadorVelocidade?: number;
  /** Custos em ticks, convertidos pelo loader, indexados pelo custo base. */
  readonly custosDeMovimento?: Readonly<Record<number, { readonly normal: number; readonly investida: number }>>;
}

/** I-PRODUCAO-ACUDE-AGUA — o Acude (`data/acude.json`), com os tempos em ticks. */
export interface AcudeData {
  readonly capacidade: number;
  readonly estacoesDeEntrada: readonly string[];
  readonly ticksPorEntrada: Ticks;
  readonly ticksPorEvaporacao: Ticks;
  readonly ticksPorConsumo: Ticks;
  readonly raio_tiles: number;
  readonly aguaMinimaParaIrrigar: number;
  readonly bonusDeCrescimento: number;
  readonly tetoDoMultiplicador: number;
}

export interface ClimaData {
  readonly ligado: boolean;
  readonly culturas: readonly string[];
  readonly ciclo: readonly FaseDoCicloData[];
}
