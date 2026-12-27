import type { RawGameData } from './raw';
import type {
  CombateData, CondicaoData, ConstrucaoData, ConversaoRegistrada, EconomiaData,
  EntregaData, GameData, ModoDeTrabalho, ModosDoPredio, MovimentoData, ProducaoData, ReceitaDePredio,
  MapaData, RecursosData, RegimeDeRecurso, TerrenoData, TerrenoDeMapa, TerrenoTipo,
  LimiaresEmTicks, NumerosDaIA, Ticks, TileDeMapa, TipoDeRecurso, UnidadesData, VisaoData,
  CampanhaData, FaseData, FugaDaFaseData, LadoDaFaseData, MarcoDaFaseData, ObjetivoDaFaseData, PortaoDaFaseData, QuandoDoMarco,
} from './types';
import { TERRENOS_DE_MAPA } from './terrenos';
import { hashDeTexto } from './hash';

/**
 * F-T1 — a camada de terreno base. O carregador confere a legenda contra
 * `TERRENOS_DE_MAPA` E contra `terrain.json`: um tipo que nao tem custo de
 * movimento nem esta em `intransponivel` seria terreno mudo, e o A* descobriria
 * isso dentro do navegador. Nada aqui decodifica o mapa tile a tile — quem
 * decodifica, uma vez e em cache, e `sim/mapa.ts`.
 */
function carregarMapa(raw: RawGameData): MapaData {
  const bruto = raw.mapa;
  const { largura, altura } = raw.terrain.mapaPadrao;
  if (bruto.largura !== largura || bruto.altura !== altura) {
    throw new Error(
      `loadGameData: o mapa '${bruto.id}' e ${bruto.largura}x${bruto.altura} e `
      + `terrain.mapaPadrao e ${largura}x${altura} — o mundo teria dois tamanhos`,
    );
  }
  if (bruto.linhas.length !== altura) {
    throw new Error(`loadGameData: o mapa '${bruto.id}' tem ${bruto.linhas.length} linhas, esperado ${altura}`);
  }
  const comCusto = new Set(Object.keys(raw.terrain.custoDeMovimento).filter((k) => k !== 'estrada'));
  const intransponivel = new Set(raw.terrain.intransponivel.filter((k) => k !== 'predio'));
  const legenda: Record<string, TerrenoDeMapa> = {};
  for (const [ch, tipo] of Object.entries(bruto.legenda)) {
    const conhecido = TERRENOS_DE_MAPA.find((t) => t === tipo);
    if (conhecido === undefined) {
      throw new Error(`loadGameData: o mapa '${bruto.id}' mapeia '${ch}' para o terreno desconhecido '${tipo}'`);
    }
    if (!comCusto.has(conhecido) && !intransponivel.has(conhecido)) {
      throw new Error(
        `loadGameData: o terreno '${conhecido}' do mapa '${bruto.id}' nao tem custo de movimento `
        + 'nem esta em terrain.intransponivel',
      );
    }
    legenda[ch] = conhecido;
  }
  for (let gy = 0; gy < altura; gy += 1) {
    const linha = bruto.linhas[gy] as string;
    if (linha.length !== largura) {
      throw new Error(`loadGameData: a linha ${gy} do mapa '${bruto.id}' tem ${linha.length} chars, esperado ${largura}`);
    }
    for (let gx = 0; gx < largura; gx += 1) {
      const ch = linha[gx] as string;
      if (!(ch in legenda)) {
        throw new Error(`loadGameData: o mapa '${bruto.id}' usa o char '${ch}' em (${gx},${gy}), fora da legenda`);
      }
    }
  }
  return {
    id: bruto.id, largura, altura, linhas: bruto.linhas, legenda,
    // F23 — o hash sai daqui, UMA vez, no carregamento: o save le este campo e
    // nunca recalcula. E do objeto ja parseado, nao do texto do arquivo, porque
    // e o objeto que `resolveJsonModule` entrega a `sim/` — a ordem das chaves e
    // a do arquivo, entao o mesmo conteudo da sempre o mesmo hash, e reindentar o
    // JSON de proposito nao invalida save nenhum. O que muda o hash e o que muda
    // o mapa: um char de terreno, um tile de recurso, a largura.
    hash: hashDeTexto(JSON.stringify(bruto)),
    recursos: carregarRecursosDoMapa(bruto, largura, altura, raw.resources.tipos),
  };
}

/**
 * F-T2a — a camada esparsa de recurso do mapa. O carregador confere aqui, uma
 * vez, o que nenhum sistema deveria reconferir por tile: tipo conhecido, tile
 * dentro do mundo e NENHUM tile com dois recursos. O ultimo e o que evita um
 * desempate em tempo de jogo — `state.recursos` e chaveado por tile, entao dois
 * tipos no mesmo tile seriam um deles sumindo em silencio.
 */
/**
 * A forma CRUA de um tipo de recurso. Os campos da F18 so existem em alguns
 * tipos do JSON, e o tipo que o `resolveJsonModule` infere e a uniao dos quatro
 * — perguntar `def.terreno` na uniao nao compila. Declarar a forma aqui, com os
 * campos novos opcionais, e o mesmo contrato de `raw.ts`: campo renomeado em
 * `data/` reprova no `typecheck`, nao em tempo de execucao.
 */
interface RawTipoDeRecurso {
  readonly regime: string;
  readonly rendimentoPorTile: number;
  readonly bloqueiaPasso?: boolean;
  readonly bloqueiaConstrucao?: boolean;
  readonly terreno?: string;
  readonly quantidadeInicial?: number;
  readonly reposicao?: {
    readonly semear_segundos_base: number;
    readonly crescer_segundos_base: number;
    readonly custo: Readonly<Record<string, number>>;
    readonly replantaOQueCortou?: boolean;
    readonly chaoLimpo?: { readonly terrenos: readonly string[]; readonly folgaTiles: number; readonly limiteDeArvoresAoAlcance: number; readonly raioDaVilaTiles: number };
  };
  readonly aradura?: {
    readonly segundos_base: number;
    readonly terrenoPermitido: readonly string[];
  };
  readonly especies?: {
    readonly lista: readonly string[];
    readonly cortaveis: readonly string[];
    readonly plantada: string;
    readonly origem?: { readonly gx: number; readonly gy: number };
    readonly secagem: { readonly degraus: number; readonly semente: number };
  };
}

/** As chaves `_doc*` sao comentario do arquivo de dado, nunca conteudo. */
function semChavesDeDoc(
  bruto: Readonly<Record<string, number>>,
): Readonly<Record<string, number>> {
  const limpo: Record<string, number> = {};
  for (const [k, v] of Object.entries(bruto)) if (!k.startsWith('_')) limpo[k] = v;
  return limpo;
}

function carregarRecursosDoMapa(
  bruto: RawGameData['mapa'], largura: number, altura: number,
  tipos: RawGameData['resources']['tipos'],
): Readonly<Record<string, readonly TileDeMapa[]>> {
  const recursos: Record<string, readonly TileDeMapa[]> = {};
  const ocupado = new Map<string, string>();
  for (const [tipo, tiles] of Object.entries(bruto.recursos as Record<string, number[][]>)) {
    if (!(tipo in tipos)) {
      throw new Error(`loadGameData: o mapa '${bruto.id}' poe o recurso desconhecido '${tipo}' no mapa`);
    }
    const lista: TileDeMapa[] = [];
    for (const par of tiles) {
      const gx = par[0] as number;
      const gy = par[1] as number;
      if (!Number.isInteger(gx) || !Number.isInteger(gy) || gx < 0 || gy < 0 || gx >= largura || gy >= altura) {
        throw new Error(`loadGameData: o recurso '${tipo}' do mapa '${bruto.id}' esta em (${gx},${gy}), fora do mundo`);
      }
      const chave = `${gx},${gy}`;
      const jaTem = ocupado.get(chave);
      if (jaTem !== undefined) {
        throw new Error(
          `loadGameData: o tile (${gx},${gy}) do mapa '${bruto.id}' tem '${jaTem}' e '${tipo}' — um tile, um recurso`,
        );
      }
      ocupado.set(chave, tipo);
      lista.push([gx, gy]);
    }
    recursos[tipo] = lista;
  }
  derivarRecursosDoTerreno(bruto, tipos, recursos, ocupado);
  return recursos;
}

/**
 * F18 — as camadas DERIVADAS do terreno. Um tipo com `terreno` em
 * `resources.json` existe em todo tile daquele terreno: o milho nao aparece
 * tile a tile no arquivo de mapa, ele E o campo arado. Sem isto o roçado teria
 * de ser uma lista de 130 pares copiada do mapa, que sairia do ar no dia em que
 * o gerador emitisse um mapa novo.
 *
 * Vem DEPOIS das listas esparsas e respeita o mesmo `ocupado`: se um dia um
 * lajedo cair sobre campo arado, o conflito reprova o carregamento aqui — nao
 * vira um dos dois sumindo em silencio dentro da partida.
 *
 * A ordem e a de leitura do mapa (norte→sul, oeste→leste), fixa: e ela que
 * decide qual tile o roceiro trabalha primeiro, e o teste de determinismo
 * compara byte a byte.
 */
function derivarRecursosDoTerreno(
  bruto: RawGameData['mapa'], tipos: RawGameData['resources']['tipos'],
  recursos: Record<string, readonly TileDeMapa[]>, ocupado: Map<string, string>,
): void {
  const legenda = bruto.legenda as Record<string, string>;
  const porTerreno = new Map<string, string>();
  for (const [id, def] of Object.entries(tipos)) {
    const terreno = (def as RawTipoDeRecurso).terreno;
    if (terreno === undefined) continue;
    const jaTem = porTerreno.get(terreno);
    if (jaTem !== undefined) {
      throw new Error(
        `loadGameData: '${jaTem}' e '${id}' derivam do mesmo terreno '${terreno}' — um tile, um recurso`,
      );
    }
    porTerreno.set(terreno, id);
  }
  if (porTerreno.size === 0) return;

  const listas = new Map<string, TileDeMapa[]>();
  for (const id of porTerreno.values()) listas.set(id, []);
  for (let gy = 0; gy < bruto.linhas.length; gy += 1) {
    const linha = bruto.linhas[gy] as string;
    for (let gx = 0; gx < linha.length; gx += 1) {
      const id = porTerreno.get(legenda[linha[gx] as string] as string);
      if (id === undefined) continue;
      const chave = `${gx},${gy}`;
      const jaTem = ocupado.get(chave);
      if (jaTem !== undefined) {
        throw new Error(
          `loadGameData: o tile (${gx},${gy}) do mapa '${bruto.id}' tem '${jaTem}' e '${id}' — um tile, um recurso`,
        );
      }
      ocupado.set(chave, id);
      (listas.get(id) as TileDeMapa[]).push([gx, gy]);
    }
  }
  for (const [id, lista] of listas) recursos[id] = lista;
}

/**
 * F20b — os limiares de condicao em TICKS, a partir da fracao do dado e da duracao
 * ja convertida. `Math.round` como toda conversao do carregador: o que a simulacao
 * compara e inteiro contra inteiro.
 *
 * `morte: 0.0` vira 0, que e o que `Unidade.condicao` alcanca por decremento — nao
 * ha arredondamento que possa transformar a morte num numero inalcancavel.
 */
/**
 * F20b — quanto cada comida devolve, em TICKS, para uma condicao cheia de `cheia`.
 * Mesmo motivo e mesma regra de `limiaresEmTicks`: a conta e do carregamento.
 *
 * `Math.round` por comida, e nao a soma arredondada no fim: a refeicao pode
 * consumir dois tipos (`loaves + sausages`), e arredondar duas vezes o mesmo
 * numero em dois momentos diferentes daria dois resultados.
 */
function restauracaoEmTicks(
  restauracao: RawGameData['condition']['restauracaoPorComida'], cheia: Ticks,
): Readonly<Record<string, Ticks>> {
  const porComida: Record<string, Ticks> = {};
  for (const [comida, fracao] of Object.entries(restauracao)) {
    porComida[comida] = Math.round(fracao * cheia);
  }
  return porComida;
}

function limiaresEmTicks(
  limiares: RawGameData['condition']['limiares'], cheia: Ticks,
): LimiaresEmTicks {
  return {
    alertaVisual: Math.round(limiares.alertaVisual * cheia),
    civilVaiComer: Math.round(limiares.civilVaiComer * cheia),
    morte: Math.round(limiares.morte * cheia),
  };
}

/**
 * Converte para ticks inteiros UMA vez. Nenhum sistema repete isto.
 * `escala === null` significa "deliberadamente sem escala": o valor em
 * segundos vira tick direto, sem dividir por nada (caso de
 * `delivery.alertaTarefaSemCandidato_segundos`).
 */
function paraTicksDeDuracao(
  valor: number, unidade: 'segundos' | 'min', escala: number | null, tickHz: number,
): Ticks {
  const segundos = unidade === 'min' ? valor * 60 : valor;
  const base = escala === null ? segundos : segundos / escala;
  const ticks = Math.round(base * tickHz);
  if (!Number.isFinite(ticks) || ticks < 1) {
    throw new Error(
      `loadGameData: duracao invalida apos conversao (${ticks} ticks; valor=${valor} ${unidade}, escala=${escala}) — deveria ter sido pega pelo validador`,
    );
  }
  return ticks;
}

/** Taxa (unidades por minuto) vira PERIODO em ticks — nunca taxa em float
 *  guardada para dividir depois em tempo de execucao. */
/** LOTE3 — as fases da colheita como o JSON as escreve (`production.json`,
 *  `colheita.fases`). Duracao em segundos na escala 1,0; `porViagem` em unidades. */
/** C2 — `round(1000 x tickHz / (v x escala))`: milesimos de tick para voar um tile. */
function milesimosDeTickPorTile(tilesPorSegundo: number, escala: number, tickHz: number): Ticks {
  const m = Math.round((1000 * tickHz) / (tilesPorSegundo * escala));
  if (!Number.isFinite(m) || m < 1) throw new Error(`loadGameData: velocidade de projetil invalida (${tilesPorSegundo} tiles/s)`);
  return m;
}

/** C1 — uma entrada de `combat.aDistancia.cadencia` (as outras chaves sao `_doc`). */
interface CadenciaDeProjetilCrua {
  readonly miraAleatoria_segundos_base: number;
  readonly recarga_segundos_base: number;
}

interface FasesNoDado {
  readonly noTile_segundos_base: number;
  readonly naCasa_segundos_base: number;
  readonly descanso_segundos_base: number;
  readonly porViagem: number;
}

/** Estreita a `colheita.fases` que o `resolveJsonModule` tipa como uniao das
 *  receitas, conferindo campo a campo. O validate:data ja reprova a forma errada
 *  (`producao/fases`); aqui a falha e lancar, como nas outras receitas. */
function fasesDaColheita(predioId: string, colheita: object): FasesNoDado | null {
  if (!('fases' in colheita)) return null;
  const f: unknown = colheita.fases;
  if (typeof f !== 'object' || f === null) {
    throw new Error(`loadGameData: a receita '${predioId}' declara fases que nao sao objeto`);
  }
  const numero = (nome: keyof FasesNoDado): number => {
    const v: unknown = (f as Record<string, unknown>)[nome];
    if (typeof v !== 'number') throw new Error(`loadGameData: a receita '${predioId}' nao declara fases.${nome}`);
    return v;
  };
  return {
    noTile_segundos_base: numero('noTile_segundos_base'),
    naCasa_segundos_base: numero('naCasa_segundos_base'),
    descanso_segundos_base: numero('descanso_segundos_base'),
    porViagem: numero('porViagem'),
  };
}

/** F-REPL-b — estreita `modos` e `modoPadrao` do JSON, campo a campo, no molde de
 *  `fasesDaColheita`. O validate:data ja reprova a forma errada (`producao/modos`). */
function modosDaReceita(predioId: string, modos: unknown, padrao: unknown): ModosDoPredio {
  if (typeof modos !== 'object' || modos === null || Array.isArray(modos)) {
    throw new Error(`loadGameData: a receita '${predioId}' declara modos que nao sao objeto`);
  }
  const porModo: Record<string, ModoDeTrabalho> = {};
  for (const [nome, def] of Object.entries(modos as Record<string, unknown>)) {
    const planta: unknown = typeof def === 'object' && def !== null ? (def as Record<string, unknown>).planta : undefined;
    if (typeof planta !== 'boolean') {
      throw new Error(`loadGameData: o modo '${nome}' da receita '${predioId}' nao declara planta`);
    }
    porModo[nome] = { planta };
  }
  if (typeof padrao !== 'string' || !(padrao in porModo)) {
    throw new Error(`loadGameData: a receita '${predioId}' tem modoPadrao fora de modos`);
  }
  return { porModo, padrao };
}

function taxaParaTicksPorUnidade(taxaPorMinuto: number, escala: number, tickHz: number): Ticks {
  const ticks = Math.round((60 * tickHz) / (taxaPorMinuto * escala));
  if (!Number.isFinite(ticks) || ticks < 1) {
    throw new Error(
      `loadGameData: taxa invalida apos conversao (${ticks} ticks; taxa=${taxaPorMinuto}/min, escala=${escala}) — deveria ter sido pega pelo validador`,
    );
  }
  return ticks;
}

/** Velocidade (tiles/segundo) + custo de terreno viram ticks por tile, num
 *  unico arredondamento — nao arredondar a velocidade e depois multiplicar
 *  pelo terreno, que arredondaria duas vezes. */
function ticksParaTile(
  velocidadeTilesPorSegundo: number, custoDeTerreno: number, escala: number, tickHz: number,
): Ticks {
  const ticks = Math.round((tickHz * custoDeTerreno) / (velocidadeTilesPorSegundo * escala));
  if (!Number.isFinite(ticks) || ticks < 1) {
    throw new Error(
      `loadGameData: movimento invalido apos conversao (${ticks} ticks; velocidade=${velocidadeTilesPorSegundo}, custo=${custoDeTerreno}, escala=${escala})`,
    );
  }
  return ticks;
}

/** Ticks do passo DIAGONAL: o passo reto vezes a raiz de 2 (geometria do grid, nao
 *  balanceamento), num unico arredondamento — `round(sqrt2 * x)`, nunca
 *  `round(sqrt2 * round(x))`, que arredondaria duas vezes (com custo 1.3, 9 e nao 10). */
function ticksParaTileDiagonal(
  velocidadeTilesPorSegundo: number, custoDeTerreno: number, escala: number, tickHz: number,
): Ticks {
  const ticks = Math.round((Math.SQRT2 * tickHz * custoDeTerreno) / (velocidadeTilesPorSegundo * escala));
  if (!Number.isFinite(ticks) || ticks < 1) {
    throw new Error(
      `loadGameData: movimento diagonal invalido apos conversao (${ticks} ticks; velocidade=${velocidadeTilesPorSegundo}, custo=${custoDeTerreno}, escala=${escala})`,
    );
  }
  return ticks;
}

/**
 * Busca o multiplicador de um grupo em `time.escalas` pelo nome que o
 * proprio arquivo declara (`raw.combat.escala`, `raw.units.escalaVelocidade`,
 * etc). O indexamento dinamico exige um `as`, mas o contrato e o mesmo de
 * `raw.ts`: `validate:data` (tempo/grupo-inexistente) ja garantiu que todo
 * nome declarado existe em `escalas` ou e `null` antes de `loadGameData`
 * rodar dentro de `npm run verify`.
 */
function escalaDe(escalas: RawGameData['time']['escalas'], nome: string | null): number | null {
  if (nome === null) return null;
  const valor = (escalas as unknown as Record<string, number>)[nome];
  if (typeof valor !== 'number') {
    throw new Error(`loadGameData: grupo de escala '${nome}' nao existe em time.escalas`);
  }
  return valor;
}

/** I-TERRENO-FASE-NA-SIM — as fases da campanha em ordem de numero, com `aos_segundos` e `segundos`
 *  convertidos em ticks pela escala que cada fase declara (CLAUDE.md §5: uma vez, aqui). */
/** I-IA-CAMPANHA — o bloco `ia` de um lado da fase como o JSON o escreve (segundos na escala da fase). */
interface IADaFaseCru {
  readonly reforco?: { readonly segundos: number; readonly maximoDaSobra: number; readonly tipos: readonly string[] };
  readonly ataques?: readonly { readonly repetir?: boolean; readonly aPartirDe_segundos: number; readonly homens: number; readonly intervalo_segundos?: number }[];
  readonly obras?: readonly { readonly id: string; readonly gx: number; readonly gy: number; readonly aPartirDe_segundos: number }[];
  readonly investidaFinal?: { readonly maximoDaSobra: number };
}

/** K-COMBATE-FASE-COM-MARCOS — os marcos, a fuga e o portao como o JSON da fase os escreve. */
interface RoteiroCru {
  readonly marcos?: readonly { readonly id: string; readonly quando: Exclude<QuandoDoMarco, { readonly tipo: 'tempo' }> | { readonly tipo: 'tempo'; readonly aos_segundos: number } }[];
  readonly fuga?: Omit<FugaDaFaseData, 'preparo'> & { readonly preparo_segundos: number };
  readonly portao?: Pick<PortaoDaFaseData, 'tiles' | 'recurso'> & { readonly avisa_segundos: number; readonly abre_segundos: number; readonly vaiFechar_segundos: number; readonly fecha_segundos: number };
}

function roteiroDaFase(f: RoteiroCru, emTicks: (caminho: string, segundos: number) => Ticks): Pick<FaseData, 'marcos' | 'fuga' | 'portao'> {
  const marcos = (f.marcos ?? []).map((m, i): MarcoDaFaseData => ({
    id: m.id, quando: m.quando.tipo === 'tempo' ? { tipo: 'tempo', tick: emTicks(`marcos[${i}].aos_segundos`, m.quando.aos_segundos) } : m.quando,
  }));
  const fuga = f.fuga === undefined ? {} : { fuga: ((): FugaDaFaseData => {
    const { preparo_segundos, ...resto } = f.fuga;
    return { ...resto, preparo: emTicks('fuga.preparo_segundos', preparo_segundos) };
  })() };
  const portao = f.portao === undefined ? {} : { portao: {
    tiles: f.portao.tiles, recurso: f.portao.recurso,
    avisa: emTicks('portao.avisa_segundos', f.portao.avisa_segundos), abre: emTicks('portao.abre_segundos', f.portao.abre_segundos),
    vaiFechar: emTicks('portao.vaiFechar_segundos', f.portao.vaiFechar_segundos), fecha: emTicks('portao.fecha_segundos', f.portao.fecha_segundos),
  } };
  return { marcos, ...fuga, ...portao };
}

function carregarCampanha(
  raw: RawGameData, escalas: RawGameData['time']['escalas'], tickHz: number,
  registrar: (caminho: string, grupo: string | null, valorBase: number, unidade: string, ticks: Ticks) => Ticks,
): CampanhaData {
  const fases = [...raw.fases].sort((a, b) => a.fase - b.fase).map((f): FaseData => {
    const escala = escalaDe(escalas, f.escala) as number;
    const emTicks = (caminho: string, segundos: number): Ticks =>
      registrar(`campanha.${f.id}.${caminho}`, f.escala, segundos, 'segundos', paraTicksDeDuracao(segundos, 'segundos', escala, tickHz));
    const objetivo = (o: object, caminho: string): ObjetivoDaFaseData => {
      const { segundos, ...resto } = o as { segundos?: number } & Omit<ObjetivoDaFaseData, 'ticks'>;
      return segundos === undefined ? resto : { ...resto, ticks: emTicks(`${caminho}.segundos`, segundos) };
    };
    return {
      id: f.id,
      numero: f.fase,
      modo: f.modo as FaseData['modo'],
      semente: f.semente,
      libera: f.libera,
      objetivos: {
        vitoria: f.objetivos.vitoria.map((o, i) => objetivo(o, `objetivos.vitoria[${i}]`)),
        derrota: f.objetivos.derrota.map((o, i) => objetivo(o, `objetivos.derrota[${i}]`)),
      },
      ondas: f.ondas.map((o, i) => ({ tick: emTicks(`ondas[${i}].aos_segundos`, o.aos_segundos), lado: o.lado, de: o.de, tropas: o.tropas })),
      ...roteiroDaFase(f as RoteiroCru, emTicks),
      lados: f.lados.map((l, li) => {
        const ia = (l as { ia?: IADaFaseCru }).ia;
        if (ia === undefined) return l as LadoDaFaseData;
        const c = `lados[${li}].ia`;
        const reforco = ia.reforco === undefined ? {} : { reforco: {
          ticks: emTicks(`${c}.reforco.segundos`, ia.reforco.segundos),
          maximoDaSobra: ia.reforco.maximoDaSobra, tipos: ia.reforco.tipos } };
        return { ...(l as LadoDaFaseData), ia: {
          ...reforco,
          ...(ia.investidaFinal === undefined ? {} : { investidaFinal: ia.investidaFinal }),
          ataques: (ia.ataques ?? []).map((a, i) => ({
            repetir: a.repetir === true, homens: a.homens,
            aPartirDoTick: emTicks(`${c}.ataques[${i}].aPartirDe_segundos`, a.aPartirDe_segundos),
            intervaloTicks: a.intervalo_segundos === undefined ? 0 : emTicks(`${c}.ataques[${i}].intervalo_segundos`, a.intervalo_segundos),
          })),
          obras: (ia.obras ?? []).map((o, i) => ({ id: o.id, gx: o.gx, gy: o.gy, tick: emTicks(`${c}.obras[${i}].aPartirDe_segundos`, o.aPartirDe_segundos) })),
        } };
      }),
    };
  });
  fases.forEach((f, i) => {
    if (f.numero !== i + 1) throw new Error(`loadGameData: a campanha precisa das fases 1..${fases.length} sem buraco (achou ${f.numero} na posicao ${i + 1})`);
  });
  const m = raw.missao;
  return {
    fases,
    captura: {
      ticks: registrar('missao.captura.segundos_base', m.escala, m.captura.segundos_base, 'segundos',
        paraTicksDeDuracao(m.captura.segundos_base, 'segundos', escalaDe(escalas, m.escala) as number, tickHz)),
      raio_tiles: m.captura.raio_tiles,
      raioDaEscolta_tiles: m.captura.raioDaEscolta_tiles,
    },
    defesa: { raio_tiles: m.defesa.raio_tiles },
  };
}

export function loadGameData(raw: RawGameData): GameData {
  const { tickHz } = raw.time;
  const tickMs = Math.round(1000 / tickHz);
  const { escalas } = raw.time; // consumido aqui, nunca reexportado em GameData

  const conversoes: ConversaoRegistrada[] = [];
  function registrar(
    caminho: string, grupo: string | null, valorBase: number, unidade: string, ticks: Ticks,
  ): Ticks {
    conversoes.push({ caminho, grupo, valorBase, unidade, ticks });
    return ticks;
  }

  // --- F-IA-DIFICULDADE: cada nivel por cima do valor de hoje; o ritmo do prefeito vira tick aqui ---
  function niveisDaIA(): Record<string, NumerosDaIA> {
    const prefeito = raw.economy.prefeito;
    const escalaDoPrefeito = escalaDe(escalas, prefeito.escala) as number;
    const niveis: Readonly<Record<string, unknown>> = raw.combat.ia.niveis;
    const r: Record<string, NumerosDaIA> = {};
    for (const [nome, cru] of Object.entries(niveis)) {
      if (nome.startsWith('_')) continue;
      const nivel = cru as { readonly tamanhoDoGrupo?: number; readonly atacantes?: number; readonly revisaoDoPrefeito_fator?: number };
      const segundos = prefeito.revisao_segundos_base * (nivel.revisaoDoPrefeito_fator ?? 1);
      r[nome] = {
        tamanhoDoGrupo: nivel.tamanhoDoGrupo ?? raw.combat.ia.tamanhoDoGrupo,
        atacantes: nivel.atacantes ?? raw.escaramuca.atacantes.quantidade,
        ticksDaRevisao: registrar(
          `combat.ia.niveis.${nome}.revisaoDoPrefeito`, prefeito.escala, segundos, 'segundos',
          paraTicksDeDuracao(segundos, 'segundos', escalaDoPrefeito, tickHz),
        ),
      };
    }
    return r;
  }

  // --- construcao ---
  const escalaConstrucaoNome = raw.buildings.construcao.escala;
  const escalaConstrucao = escalaDe(escalas, escalaConstrucaoNome);
  const construcao: ConstrucaoData = {
    hpPorMaterialEntregue: raw.buildings.construcao.hpPorMaterialEntregue,
    hpPorMartelada: raw.buildings.construcao.hpPorMartelada,
    laborersMaximosPorObra: raw.buildings.construcao.laborersMaximosPorObra,
    ticksPorMartelada: registrar(
      'buildings.construcao.segundosPorMartelada_base', escalaConstrucaoNome,
      raw.buildings.construcao.segundosPorMartelada_base, 'segundos',
      paraTicksDeDuracao(raw.buildings.construcao.segundosPorMartelada_base, 'segundos', escalaConstrucao, tickHz),
    ),
    ticksNivelamentoPorTile: registrar(
      'buildings.construcao.segundosNivelamentoPorTile_base', escalaConstrucaoNome,
      raw.buildings.construcao.segundosNivelamentoPorTile_base, 'segundos',
      paraTicksDeDuracao(raw.buildings.construcao.segundosNivelamentoPorTile_base, 'segundos', escalaConstrucao, tickHz),
    ),
    ticksAssentarEstradaPorTile: registrar(
      'buildings.construcao.segundosAssentarEstradaPorTile_base', escalaConstrucaoNome,
      raw.buildings.construcao.segundosAssentarEstradaPorTile_base, 'segundos',
      paraTicksDeDuracao(raw.buildings.construcao.segundosAssentarEstradaPorTile_base, 'segundos', escalaConstrucao, tickHz),
    ),
    devolucaoAoDemolir: raw.buildings.construcao.devolucaoAoDemolir,
    distanciaMinimaEntrePredios: raw.buildings.construcao.distanciaMinimaEntrePredios_tiles,
  };

  // --- producao: a receita vira um CICLO (F15a) ---
  // Cada taxa vira um periodo em ticks, como antes — a auditoria de conversao da
  // F03 continua registrando linha a linha. O CICLO e o periodo mais LENTO entre
  // entra e sai; as quantidades sao a razao dos periodos, arredondada UMA vez,
  // aqui. E isso que reproduz "1 tronco -> 2 timber" sem a quantidade estar
  // digitada em lugar nenhum: ela e a razao de duas taxas.
  const escalaEconomiaProducao = escalaDe(escalas, raw.production.escala);
  const receitas: Record<string, ReceitaDePredio> = {};
  for (const [predioId, def] of Object.entries(raw.production.predios)) {
    const periodos: { entra: Record<string, Ticks>; sai: Record<string, Ticks> } = { entra: {}, sai: {} };
    for (const grupo of ['entra', 'sai'] as const) {
      for (const [mercadoria, taxa] of Object.entries(def[grupo] as Record<string, number>)) {
        periodos[grupo][mercadoria] = registrar(
          `production.predios.${predioId}.${grupo}.${mercadoria}`, raw.production.escala,
          taxa, 'unidadesPorMinuto',
          taxaParaTicksPorUnidade(taxa, escalaEconomiaProducao as number, tickHz),
        );
      }
    }
    // F24c — o insumo por saida: periodos na mesma conversao de `entra`, e entram no ciclo
    const porSaidaNoDado: Record<string, Record<string, number>> = 'entraPorSaida' in def ? def.entraPorSaida : {};
    const periodosPorSaida: Record<string, Record<string, Ticks>> = {};
    for (const [saida, insumos] of Object.entries(porSaidaNoDado)) {
      if (!(saida in periodos.sai)) {
        throw new Error(`loadGameData: a receita '${predioId}' cobra insumo da saida '${saida}', que ela nao declara`);
      }
      periodosPorSaida[saida] = {};
      for (const [mercadoria, taxa] of Object.entries(insumos)) {
        if (!(mercadoria in periodos.entra)) {
          throw new Error(`loadGameData: a receita '${predioId}' cobra '${mercadoria}' por saida, fora de 'entra'`);
        }
        (periodosPorSaida[saida] as Record<string, Ticks>)[mercadoria] = registrar(
          `production.predios.${predioId}.entraPorSaida.${saida}.${mercadoria}`, raw.production.escala,
          taxa, 'unidadesPorMinuto',
          taxaParaTicksPorUnidade(taxa, escalaEconomiaProducao as number, tickHz),
        );
      }
    }
    const todos = [
      ...Object.values(periodos.entra), ...Object.values(periodos.sai),
      ...Object.values(periodosPorSaida).flatMap((p) => Object.values(p)),
    ];
    if (todos.length === 0) {
      throw new Error(`loadGameData: receita '${predioId}' nao declara nem entrada nem saida`);
    }
    // `colheita` e opcional no JSON e so a quarry a declara hoje: `in` estreita a
    // uniao que o `resolveJsonModule` produz, sem `any` e sem campo inventado.
    const colheita = 'colheita' in def ? def.colheita : null;
    // LOTE3 — quem declara `fases` tem o ciclo SOMADO delas, como no KaM: a taxa `sai`
    // deixa de ser entrada e vira o numero que o oraculo confere (validate:data,
    // `producao/sai-conferido`). Sem `fases`, o ciclo e o de sempre, inteiro no tile.
    const fases = colheita === null ? null : fasesDaColheita(predioId, colheita);
    const saidas = Object.keys(periodos.sai);
    if (fases !== null && (Object.keys(periodos.entra).length > 0 || saidas.length !== 1)) {
      throw new Error(`loadGameData: a receita '${predioId}' declara fases, e fases pedem uma saida e nenhuma entrada`);
    }
    const fase = (f: FasesNoDado, nome: 'noTile' | 'naCasa' | 'descanso'): Ticks => {
      const segundos = f[`${nome}_segundos_base`];
      // naCasa e descanso podem ser 0 (o fazendeiro do KaM nao trabalha na casa): fase
      // ausente, nao uma duracao, e fica fora das conversoes (todas >= 1 tick)
      if (segundos === 0) return 0;
      return registrar(
        `production.predios.${predioId}.colheita.fases.${nome}_segundos_base`, raw.production.escala,
        segundos, 'segundos', paraTicksDeDuracao(segundos, 'segundos', escalaEconomiaProducao, tickHz),
      );
    };
    const ticksDeDescanso = fases === null ? 0 : fase(fases, 'descanso');
    const ticksNoTile = fases === null ? null : fase(fases, 'noTile');
    const ticksDoCiclo = fases === null || ticksNoTile === null
      ? Math.max(...todos)
      : ticksDeDescanso + ticksNoTile + fase(fases, 'naCasa');
    const quantidades = (p: Record<string, Ticks>): Record<string, number> => {
      const q: Record<string, number> = {};
      for (const [mercadoria, periodo] of Object.entries(p)) q[mercadoria] = Math.round(ticksDoCiclo / periodo);
      return q;
    };
    if (colheita !== null && !(colheita.recurso in raw.resources.tipos)) {
      throw new Error(
        `loadGameData: a receita '${predioId}' colhe '${colheita.recurso}', que nao existe em resources.tipos`,
      );
    }
    // F24a — a marca de escolha so tem sentido com duas saidas ou mais: com uma,
    // "escolher" e o ciclo de sempre, e o dado estaria dizendo outra coisa.
    const escolheSaida = 'escolheSaida' in def && def.escolheSaida === true;
    if (escolheSaida && Object.keys(periodos.sai).length < 2) {
      throw new Error(`loadGameData: a receita '${predioId}' escolhe a saida, mas declara menos de duas`);
    }
    if (!escolheSaida && Object.keys(periodosPorSaida).length > 0) {
      throw new Error(`loadGameData: a receita '${predioId}' cobra insumo por saida, mas nao escolhe a saida`);
    }
    // F-REPL-b — os modos so tem leitor no rodizio, e o rodizio so existe para quem
    // colhe. O padrao fora da lista seria um predio que nasce num modo que nenhum
    // comando consegue pedir de volta.
    const modos = 'modos' in def ? modosDaReceita(predioId, def.modos, def.modoPadrao) : null;
    if (modos !== null && colheita === null) {
      throw new Error(`loadGameData: a receita '${predioId}' declara modos, e modos pedem colheita`);
    }
    receitas[predioId] = {
      ticksDoCiclo,
      escolheSaida,
      modos,
      entra: quantidades(periodos.entra),
      entraPorSaida: Object.keys(periodosPorSaida).length === 0 ? null
        : Object.fromEntries(Object.entries(periodosPorSaida).map(([s, p]) => [s, quantidades(p)])),
      sai: fases === null ? quantidades(periodos.sai) : { [saidas[0] ?? '']: fases.porViagem },
      colheita: colheita === null ? null : {
        recurso: colheita.recurso,
        alcance: colheita.alcance_tiles,
        aDistancia: 'aDistancia' in colheita && colheita.aDistancia === true,
        ticksDeDescanso,
        ticksNoTile: ticksNoTile ?? ticksDoCiclo,
      },
    };
  }
  const producao: ProducaoData = {
    receitas,
    estoqueInternoPorPredio: raw.production.estoqueInternoPorPredio,
    encomenda: { maxima: raw.production.encomenda.maxima },
  };

  // --- movimento (velocidade x custo de terreno, matriz) ---
  const escalaMovimento = escalaDe(escalas, raw.units.escalaVelocidade) as number;
  const terrenos: readonly TerrenoTipo[] = ['estrada', 'grama', 'campoArado', 'areia'];
  function matrizPorModo(modo: 'aPe' | 'montado', velocidade: number): Record<TerrenoTipo, Ticks> {
    const linha = {} as Record<TerrenoTipo, Ticks>;
    for (const terreno of terrenos) {
      const custo = raw.terrain.custoDeMovimento[terreno];
      linha[terreno] = registrar(
        `movimento.ticksPorTile.${modo}.${terreno}`, raw.units.escalaVelocidade,
        custo / velocidade, 'segundosPorTile',
        ticksParaTile(velocidade, custo, escalaMovimento, tickHz),
      );
    }
    return linha;
  }
  function matrizDiagonalPorModo(modo: 'aPe' | 'montado', velocidade: number): Record<TerrenoTipo, Ticks> {
    const linha = {} as Record<TerrenoTipo, Ticks>;
    for (const terreno of terrenos) {
      const custo = raw.terrain.custoDeMovimento[terreno];
      linha[terreno] = registrar(
        `movimento.ticksPorTileDiagonal.${modo}.${terreno}`, raw.units.escalaVelocidade,
        (Math.SQRT2 * custo) / velocidade, 'segundosPorTile',
        ticksParaTileDiagonal(velocidade, custo, escalaMovimento, tickHz),
      );
    }
    return linha;
  }
  const ticksPorTileAPe = matrizPorModo('aPe', raw.units.velocidadeBase_tilesPorSegundo.aPe);
  const movimento: MovimentoData = {
    ticksPorTile: {
      aPe: ticksPorTileAPe,
      montado: matrizPorModo('montado', raw.units.velocidadeBase_tilesPorSegundo.montado),
    },
    ticksPorTileDiagonal: {
      aPe: matrizDiagonalPorModo('aPe', raw.units.velocidadeBase_tilesPorSegundo.aPe),
      montado: matrizDiagonalPorModo('montado', raw.units.velocidadeBase_tilesPorSegundo.montado),
    },
    ticksDesvioMilitar: registrar(
      'units.colisaoMilitar.desviarDepois_segundos_base', raw.units.escalaVelocidade,
      raw.units.colisaoMilitar.desviarDepois_segundos_base, 'segundos',
      paraTicksDeDuracao(raw.units.colisaoMilitar.desviarDepois_segundos_base, 'segundos', escalaMovimento, tickHz),
    ),
    ticksDodgeMilitar: registrar(
      'units.colisaoMilitar.dodgeDepois_segundos_base', raw.units.escalaVelocidade,
      raw.units.colisaoMilitar.dodgeDepois_segundos_base, 'segundos',
      paraTicksDeDuracao(raw.units.colisaoMilitar.dodgeDepois_segundos_base, 'segundos', escalaMovimento, tickHz),
    ),
    ticksTrocaForcadaMilitar: registrar(
      'units.colisaoMilitar.trocaForcadaDepois_segundos_base', raw.units.escalaVelocidade,
      raw.units.colisaoMilitar.trocaForcadaDepois_segundos_base, 'segundos',
      paraTicksDeDuracao(raw.units.colisaoMilitar.trocaForcadaDepois_segundos_base, 'segundos', escalaMovimento, tickHz),
    ),
    margemDoDesvioMilitar: raw.units.colisaoMilitar.margemDoDesvio_tiles,
    colisaoCivil: {
      ligada: raw.units.colisaoCivil.ligada,
      ticksEmpurrar: registrar(
        'units.colisaoCivil.empurrarDepois_segundos_base', raw.units.escalaVelocidade,
        raw.units.colisaoCivil.empurrarDepois_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.units.colisaoCivil.empurrarDepois_segundos_base, 'segundos', escalaMovimento, tickHz),
      ),
      ticksPrioridadeDaPorta: registrar(
        'units.colisaoCivil.prioridadeDaPortaDepois_segundos_base', raw.units.escalaVelocidade,
        raw.units.colisaoCivil.prioridadeDaPortaDepois_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.units.colisaoCivil.prioridadeDaPortaDepois_segundos_base, 'segundos', escalaMovimento, tickHz),
      ),
      margemDoEmpurrao: raw.units.colisaoCivil.margemDoEmpurrao_tiles,
      ticksPorUnidadeNaRota: Math.round(
        raw.units.colisaoCivil.custoPorUnidade_tiles * ticksPorTileAPe.estrada,
      ),
      ticksPrazoDeProgresso: registrar(
        'units.colisaoCivil.prazoDeProgresso_segundos_base', raw.units.escalaVelocidade,
        raw.units.colisaoCivil.prazoDeProgresso_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.units.colisaoCivil.prazoDeProgresso_segundos_base, 'segundos', escalaMovimento, tickHz),
      ),
    },
  };

  // --- combate ---
  const escalaCombate = escalaDe(escalas, raw.combat.escala) as number;
  const combate: CombateData = {
    formula: raw.combat.formula,
    attackEfetivo: raw.combat.attackEfetivo,
    pisoAcerto: raw.combat.pisoAcerto,
    tetoAcerto: raw.combat.tetoAcerto,
    multiplicadorDirecao: raw.combat.multiplicadorDirecao,
    multiplicadorHP: raw.combat.multiplicadorHP,
    ticksCadenciaDeAtaque: registrar(
      'combat.cadenciaDeAtaque_segundos_base', raw.combat.escala,
      raw.combat.cadenciaDeAtaque_segundos_base, 'segundos',
      paraTicksDeDuracao(raw.combat.cadenciaDeAtaque_segundos_base, 'segundos', escalaCombate, tickHz),
    ),
    aDistancia: raw.combat.aDistancia,
    // I-COMBATE-BENCAO / I-COMBATE-CONVERTER: o intervalo e a recarga do padre em ticks, aqui
    padre: {
      raioDaBencao_tiles: raw.combat.padre.raioDaBencao_tiles,
      resistencia: raw.combat.padre.resistencia,
      alcance_tiles: raw.combat.padre.alcance_tiles,
      intervaloMinimo: raw.combat.padre.intervaloMinimo,
      intervaloGarantido: raw.combat.padre.intervaloGarantido,
      chancePorIntervalo: raw.combat.padre.chancePorIntervalo,
      ticksDoIntervalo: registrar(
        'combat.padre.intervalo_segundos_base', raw.combat.escala, raw.combat.padre.intervalo_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.combat.padre.intervalo_segundos_base, 'segundos', escalaCombate, tickHz),
      ),
      ticksDeRecarga: registrar(
        'combat.padre.recarga_segundos_base', raw.combat.escala, raw.combat.padre.recarga_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.combat.padre.recarga_segundos_base, 'segundos', escalaCombate, tickHz),
      ),
    },
    stormAttack: {
      multiplicadorVelocidade: raw.combat.stormAttack.multiplicadorVelocidade,
      distancia_tiles: raw.combat.stormAttack.distancia_tiles,
      apenas: raw.combat.stormAttack.apenas,
      incontrolavel: raw.combat.stormAttack.incontrolavel,
      ticksDeAtrasoPorFileira: registrar(
        'combat.stormAttack.atrasoPorFileira_segundos_base', raw.combat.escala, raw.combat.stormAttack.atrasoPorFileira_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.combat.stormAttack.atrasoPorFileira_segundos_base, 'segundos', escalaCombate, tickHz),
      ),
    },
    // K-COMBATE-ATIRAR-POR-ORDEM: o passo do bando, em ticks
    grupo: {
      raioParaJuntar_tiles: raw.combat.grupo.raioParaJuntar_tiles,
      perseguicao_tilesPorEspera: raw.combat.grupo.perseguicao_tilesPorEspera,
      conferidasDaFileira: raw.combat.grupo.conferidasDaFileira,
      ticksParaConferirAOrdem: registrar(
        'combat.grupo.conferirOrdem_segundos_base', raw.combat.escala, raw.combat.grupo.conferirOrdem_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.combat.grupo.conferirOrdem_segundos_base, 'segundos', escalaCombate, tickHz),
      ),
      ticksParaSocorrer: registrar(
        'combat.grupo.socorro_segundos_base', raw.combat.escala, raw.combat.grupo.socorro_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.combat.grupo.socorro_segundos_base, 'segundos', escalaCombate, tickHz),
      ),
    },
    ataqueDaIA: {
      reuniao_tilesDoAlvo: raw.combat.ataqueDaIA.reuniao_tilesDoAlvo,
      lance_tiles: raw.combat.ataqueDaIA.lance_tiles,
      contato_tilesDoAlvo: raw.combat.ataqueDaIA.contato_tilesDoAlvo,
      ameaca_tiles: raw.combat.ataqueDaIA.ameaca_tiles,
      ticksDePrazo: registrar(
        'combat.ataqueDaIA.prazo_segundos_base', raw.combat.escala, raw.combat.ataqueDaIA.prazo_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.combat.ataqueDaIA.prazo_segundos_base, 'segundos', escalaCombate, tickHz),
      ),
    },
    ataqueAPredio: {
      danoCorpoACorpo: raw.combat.ataqueAPredio.danoCorpoACorpo,
      danoProjetil: raw.combat.ataqueAPredio.danoProjetil,
      rolagem: raw.combat.ataqueAPredio.rolagem,
      ticksCadencia: registrar(
        'combat.ataqueAPredio.cadencia_segundos_base', raw.combat.escala,
        raw.combat.ataqueAPredio.cadencia_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.combat.ataqueAPredio.cadencia_segundos_base, 'segundos', escalaCombate, tickHz),
      ),
    },
    watchtower: {
      ...raw.combat.watchtower,
      ticksRecarga: registrar(
        'combat.watchtower.recarga_segundos_base', raw.combat.escala,
        raw.combat.watchtower.recarga_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.combat.watchtower.recarga_segundos_base, 'segundos', escalaCombate, tickHz),
      ),
    },
    // C1 — a cadencia do atirador por projetil, em ticks (recarga e parte sorteada da mira)
    ticksCadenciaAtirador: Object.fromEntries(
      Object.entries(raw.combat.aDistancia.cadencia)
        .filter((e): e is [string, CadenciaDeProjetilCrua] => typeof e[1] === 'object')
        .map(([projetil, c]) => {
          const t = (campo: keyof CadenciaDeProjetilCrua): Ticks => registrar(
            `combat.aDistancia.cadencia.${projetil}.${campo}`, raw.combat.escala, c[campo], 'segundos',
            paraTicksDeDuracao(c[campo], 'segundos', escalaCombate, tickHz),
          );
          return [projetil, { miraAleatoria: t('miraAleatoria_segundos_base'), recarga: t('recarga_segundos_base') }];
        }),
    ),
    // C2 — o voo de cada projetil em MILESIMOS de tick por tile, inteiro: arredondar para
    // ticks por tile daria 1 para todos e apagaria a diferenca entre eles.
    milesimosDeTickPorTile: Object.fromEntries(
      Object.entries(raw.combat.aDistancia.velocidade_tilesPorSegundo_base)
        .filter((e): e is [string, number] => typeof e[1] === 'number')
        .map(([projetil, v]) => [projetil, registrar(
          `combat.aDistancia.velocidade_tilesPorSegundo_base.${projetil}`, raw.combat.escala, v, 'tilesPorSegundo',
          milesimosDeTickPorTile(v, escalaCombate, tickHz),
        )]),
    ),
    formacao: raw.combat.formacao,
    escudo: raw.combat.escudo,
    ia: raw.combat.ia,
    niveisDaIA: niveisDaIA(),
    regeneracao: {
      hp: raw.combat.regeneracao.hp,
      ticksIntervalo: registrar(
        'combat.regeneracao.intervalo_segundos_base', raw.combat.escala,
        raw.combat.regeneracao.intervalo_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.combat.regeneracao.intervalo_segundos_base, 'segundos', escalaCombate, tickHz),
      ),
    },
  };

  // --- escaramuca (C-IA-03b): o peacetime, convertido uma vez aqui ---
  const escalaDaEscaramucaNome = raw.escaramuca.escala;
  const ticksDePaz = registrar(
    'escaramuca.peacetime_min_base', escalaDaEscaramucaNome, raw.escaramuca.peacetime_min_base, 'min',
    paraTicksDeDuracao(raw.escaramuca.peacetime_min_base, 'min', escalaDe(escalas, escalaDaEscaramucaNome) as number, tickHz),
  );
  // E-TELA-CONFIGURAR-PARTIDA: cada opcao da paz, convertida uma vez aqui. 0 e sem paz em qualquer
  // escala e nao vira conversao (toda conversao registrada tem ao menos 1 tick).
  const opcoesDePaz = raw.escaramuca.peacetime_opcoes_min_base.map((minBase, i) => ({
    minBase,
    ticks: minBase === 0 ? 0 : registrar(
      `escaramuca.peacetime_opcoes_min_base[${i}]`, escalaDaEscaramucaNome, minBase, 'min',
      paraTicksDeDuracao(minBase, 'min', escalaDe(escalas, escalaDaEscaramucaNome) as number, tickHz),
    ),
  }));

  // --- condicao ---
  const escalaCondicaoNome = raw.condition.escala;
  const escalaCondicao = escalaDe(escalas, escalaCondicaoNome) as number;
  const ticksCondicaoCheiaCivil = registrar(
    'condition.duracaoCondicaoCheia_min_base.civil', escalaCondicaoNome,
    raw.condition.duracaoCondicaoCheia_min_base.civil, 'min',
    paraTicksDeDuracao(raw.condition.duracaoCondicaoCheia_min_base.civil, 'min', escalaCondicao, tickHz),
  );
  const ticksCondicaoCheiaMilitar = registrar(
    'condition.duracaoCondicaoCheia_min_base.militar', escalaCondicaoNome,
    raw.condition.duracaoCondicaoCheia_min_base.militar, 'min',
    paraTicksDeDuracao(raw.condition.duracaoCondicaoCheia_min_base.militar, 'min', escalaCondicao, tickHz),
  );
  const condicao: CondicaoData = {
    ticksCondicaoCheia: { civil: ticksCondicaoCheiaCivil, militar: ticksCondicaoCheiaMilitar },
    limiares: raw.condition.limiares,
    // F20b — os mesmos limiares JA EM TICKS, por classe. A conta acontece aqui e
    // so aqui (CLAUDE.md secao 5: converter em tempo de execucao quebra o
    // determinismo). NAO entra em `conversoes`: aquela tabela registra base ->
    // tick com unidade de tempo, e isto e fracao x duracao ja convertida.
    ticksNoLimiar: {
      civil: limiaresEmTicks(raw.condition.limiares, ticksCondicaoCheiaCivil),
      militar: limiaresEmTicks(raw.condition.limiares, ticksCondicaoCheiaMilitar),
    },
    restauracaoPorComida: raw.condition.restauracaoPorComida,
    ticksRestauradosPorComida: {
      civil: restauracaoEmTicks(raw.condition.restauracaoPorComida, ticksCondicaoCheiaCivil),
    },
    regraCivil: raw.condition.regraCivil,
    regraMilitar: raw.condition.regraMilitar,
    // C-COMIDA-01 — fracao x cheia do militar, arredondada aqui e so aqui (como os limiares)
    ticksPedeComida: Math.round(raw.condition.militar.pedeComidaAbaixoDe * ticksCondicaoCheiaMilitar),
    iaDrena: raw.condition.militar.iaDrena,
    inn: raw.condition.inn,
    populacao: raw.condition.populacao,
    ticksDoLembreteDaTropaComFome: registrar(
      'condition.avisoDaTropaComFome.lembrete_segundos_base', escalaCondicaoNome,
      raw.condition.avisoDaTropaComFome.lembrete_segundos_base, 'segundos',
      paraTicksDeDuracao(raw.condition.avisoDaTropaComFome.lembrete_segundos_base, 'segundos', escalaCondicao, tickHz),
    ),
    ticksComendoPorComida: registrar(
      'condition.inn.segundosComendoPorComida_base', escalaCondicaoNome,
      raw.condition.inn.segundosComendoPorComida_base, 'segundos',
      paraTicksDeDuracao(raw.condition.inn.segundosComendoPorComida_base, 'segundos', escalaCondicao, tickHz),
    ),
  };

  // --- entrega (delivery) — escala null e decisao explicita, nao ausencia ---
  const entrega: EntregaData = {
    prioridades: raw.delivery.prioridades,
    desempate: raw.delivery.desempate,
    reserva: raw.delivery.reserva,
    distribuicao: { maximo: raw.delivery.distribuicao.maximo, padrao: raw.delivery.distribuicao.padrao },
    divisaoDoEscasso: {
      tipos: raw.delivery.divisaoDoEscasso.tipos,
      ofertaMaxima: raw.delivery.divisaoDoEscasso.ofertaMaxima,
      gavetaMaxima: raw.delivery.divisaoDoEscasso.gavetaMaxima,
    },
    // D-TRANSPORTE-03 T2 — tiles do lance do KaM, em ticks do passo a pe na estrada, uma vez aqui
    lance: {
      ticksMultaDoArmazem: Math.round(raw.delivery.lance.multaDoArmazem_tiles * ticksPorTileAPe.estrada),
      ticksPorUnidadeNaEntrada: Math.round(raw.delivery.lance.porUnidadeNaEntrada_tiles * ticksPorTileAPe.estrada),
      // I-TRANSPORTE-INSUMO-QUE-ESPERA — o prazo da espera sem multa
      ticksEsperaSemMulta: registrar(
        'delivery.lance.esperaSemMulta_segundos_base', raw.delivery.lance.escalaDaEspera,
        raw.delivery.lance.esperaSemMulta_segundos_base, 'segundos',
        paraTicksDeDuracao(raw.delivery.lance.esperaSemMulta_segundos_base, 'segundos', escalaDe(escalas, raw.delivery.lance.escalaDaEspera) as number, tickHz),
      ),
    },
    ticksAlertaTarefaSemCandidato: registrar(
      'delivery.alertaTarefaSemCandidato_segundos', raw.delivery.escala,
      raw.delivery.alertaTarefaSemCandidato_segundos, 'segundos',
      paraTicksDeDuracao(
        raw.delivery.alertaTarefaSemCandidato_segundos, 'segundos',
        escalaDe(escalas, raw.delivery.escala), tickHz,
      ),
    ),
  };

  // --- terreno (sem duracao — custos sao multiplicadores adimensionais) ---
  const terreno: TerrenoData = {
    tilePx: raw.terrain.tile_px,
    estrada: raw.terrain.estrada,
    custoDeMovimento: raw.terrain.custoDeMovimento,
    intransponivel: raw.terrain.intransponivel,
    colisao: raw.terrain.colisao,
    pathfinding: raw.terrain.pathfinding,
    mapaPadrao: raw.terrain.mapaPadrao,
    zoom: raw.terrain.zoom,
    camera: raw.terrain.camera,
  };

  // --- recursos (resources.json): regime e rendimento por TIPO ---------------
  // O regime vem do dado como string e e conferido contra a uniao aqui, uma vez:
  // um regime novo em `data/` sem sistema que o entenda reprova o carregamento,
  // e nao vira "nao acontece nada" dentro da partida.
  const REGIMES: readonly RegimeDeRecurso[] = ['nunca', 'porAcao', 'porTempo'];
  const tiposDeRecurso: Record<string, TipoDeRecurso> = {};
  for (const [id, def] of Object.entries(raw.resources.tipos)) {
    const regime = REGIMES.find((r) => r === def.regime);
    if (regime === undefined) {
      throw new Error(`loadGameData: o recurso '${id}' declara o regime desconhecido '${def.regime}'`);
    }
    // F-T2b: `=== true` e nao coercao. Campo ausente ou `"true"` de string tem
    // de virar `false` aqui e ser acusado pelo `validate:data`, nao virar
    // "bloqueia" por acidente de tipo — o dado e a fonte, e ele e booleano.
    // F18: `terreno` diz que a camada deste tipo e DERIVADA do mapa base em vez
    // de vir da lista esparsa (ver `carregarRecursosDoMapa`), e `reposicao` e o
    // que um predio gasta para repor um tile. A duracao vira tick AQUI, uma vez,
    // como toda duracao — o caminho e por tipo e esta registrado em
    // `tools/data-schema.js`, um por linha, de proposito.
    const cru = def as RawTipoDeRecurso;
    const reposicao = cru.reposicao;
    const aradura = cru.aradura;
    tiposDeRecurso[id] = {
      regime, rendimentoPorTile: def.rendimentoPorTile, bloqueiaPasso: def.bloqueiaPasso === true,
      bloqueiaConstrucao: cru.bloqueiaConstrucao === true,
      terreno: cru.terreno ?? null,
      quantidadeInicial: cru.quantidadeInicial ?? null,
      especies: cru.especies === undefined ? null : {
        lista: cru.especies.lista, cortaveis: cru.especies.cortaveis, plantada: cru.especies.plantada,
        origem: { gx: cru.especies.origem?.gx ?? 0, gy: cru.especies.origem?.gy ?? 0 },
        secagem: { degraus: cru.especies.secagem.degraus, semente: cru.especies.secagem.semente },
      },
      // F-CAMPO-a — dois tempos, dois caminhos registrados: semear (o roceiro no
      // tile) e crescer (o tile sozinho).
      reposicao: reposicao === undefined ? null : {
        ticksDeSemear: registrar(
          `resources.tipos.${id}.reposicao.semear_segundos_base`, raw.resources.escala,
          reposicao.semear_segundos_base, 'segundos',
          paraTicksDeDuracao(
            reposicao.semear_segundos_base, 'segundos', escalaDe(escalas, raw.resources.escala), tickHz,
          ),
        ),
        ticksDeCrescer: registrar(
          `resources.tipos.${id}.reposicao.crescer_segundos_base`, raw.resources.escala,
          reposicao.crescer_segundos_base, 'segundos',
          paraTicksDeDuracao(
            reposicao.crescer_segundos_base, 'segundos', escalaDe(escalas, raw.resources.escala), tickHz,
          ),
        ),
        custo: semChavesDeDoc(reposicao.custo),
        // D-PRODUCAO-02: `=== true`, como o `bloqueiaPasso`; o `validate:data` acusa o resto
        replantaOQueCortou: reposicao.replantaOQueCortou === true,
        chaoLimpo: reposicao.chaoLimpo === undefined ? null : {
          terrenos: reposicao.chaoLimpo.terrenos, folgaTiles: reposicao.chaoLimpo.folgaTiles,
          limiteDeArvoresAoAlcance: reposicao.chaoLimpo.limiteDeArvoresAoAlcance,
          raioDaVilaTiles: reposicao.chaoLimpo.raioDaVilaTiles,
        },
      },
      // F18h — arar e a outra ponta do mesmo ciclo: `reposicao` diz o que custa
      // REPOR um tile que ja e campo, `aradura` diz o que custa CRIAR o campo.
      // A duracao vira tick aqui, uma vez, pelo caminho registrado por tipo.
      aradura: aradura === undefined ? null : {
        ticks: registrar(
          `resources.tipos.${id}.aradura.segundos_base`, raw.resources.escala,
          aradura.segundos_base, 'segundos',
          paraTicksDeDuracao(
            aradura.segundos_base, 'segundos', escalaDe(escalas, raw.resources.escala), tickHz,
          ),
        ),
        terrenoPermitido: [...aradura.terrenoPermitido],
      },
    };
  }
  const recursos: RecursosData = {
    tipos: tiposDeRecurso,
    ticksPorUnidadeRegenerada: registrar(
      'resources.regimes.porTempo.segundosPorUnidade_base', raw.resources.escala,
      raw.resources.regimes.porTempo.segundosPorUnidade_base, 'segundos',
      paraTicksDeDuracao(
        raw.resources.regimes.porTempo.segundosPorUnidade_base, 'segundos',
        escalaDe(escalas, raw.resources.escala), tickHz,
      ),
    ),
  };

  // --- economia (economy.json) ---
  const escalaSchoolhouseNome = raw.economy.schoolhouse.escala;
  const escalaSchoolhouse = escalaDe(escalas, escalaSchoolhouseNome) as number;
  const economia: EconomiaData = {
    estadoInicial: raw.economy.estadoInicial,
    schoolhouse: {
      custoOuroPorUnidade: raw.economy.schoolhouse.custoOuroPorUnidade,
      ouroEmEstoque: raw.economy.schoolhouse.ouroEmEstoque,
      slotsDeFila: raw.economy.schoolhouse.slotsDeFila,
      ticksPorTreino: registrar(
        'economy.schoolhouse.segundosPorTreino_base', escalaSchoolhouseNome,
        raw.economy.schoolhouse.segundosPorTreino_base, 'segundos',
        paraTicksDeDuracao(raw.economy.schoolhouse.segundosPorTreino_base, 'segundos', escalaSchoolhouse, tickHz),
      ),
      reembolsoSeNaoIniciado: raw.economy.schoolhouse.reembolsoSeNaoIniciado,
    },
    prefeito: {
      serfsPorPredio: raw.economy.prefeito.serfsPorPredio,
      filaAlvo: raw.economy.prefeito.filaAlvo,
      ouroMinimoParaSerf: raw.economy.prefeito.ouroMinimoParaSerf,
      ticksDaRevisao: registrar(
        'economy.prefeito.revisao_segundos_base', raw.economy.prefeito.escala,
        raw.economy.prefeito.revisao_segundos_base, 'segundos',
        paraTicksDeDuracao(
          raw.economy.prefeito.revisao_segundos_base, 'segundos',
          escalaDe(escalas, raw.economy.prefeito.escala) as number, tickHz,
        ),
      ),
    },
    storehouse: raw.economy.storehouse,
    marketplace: raw.economy.marketplace,
    mercadorias: raw.economy.mercadorias,
    bloqueioPadraoNoArmazem: raw.economy.bloqueioPadraoNoArmazem,
    grupos: raw.economy.grupos,
  };

  // --- unidades (civis/militares/mercenarios — sem campo de tempo aqui;
  //     velocidade ja foi consumida pela matriz de movimento acima) ---
  const unidades: UnidadesData = {
    civis: raw.units.civis,
    militares: raw.units.militares,
    mercenarios: raw.units.mercenarios,
  };

  // --- F-TERRENO-NEVOA-DESCOBERTO: os raios de visao, em tiles (sem escala de tempo) ---
  const visao: VisaoData = {
    porTipoDeUnidade: Object.fromEntries([
      ...raw.units.civis.tipos.map((t) => [t.id, raw.units.civis._comum.visao] as const),
      ...raw.units.militares.tipos.map((t) => [t.id, t.visao] as const),
      ...raw.units.mercenarios.tipos.map((t) => [t.id, t.visao] as const),
    ]),
    predio: raw.buildings.visao.predio_tiles,
    porTipoDePredio: raw.buildings.visao.porTipo,
  };

  return {
    tempo: { tickHz, tickMs, velocidadeDeJogo: raw.time.velocidadeDeJogo },
    predios: raw.buildings.predios,
    construcao,
    producao,
    unidades,
    visao,
    movimento,
    combate,
    condicao,
    entrega,
    terreno,
    mapa: carregarMapa(raw),
    recursos,
    economia,
    escaramuca: { ...raw.escaramuca, ticksDePaz, opcoesDePaz },
    conversoes,
    // I-PRODUCAO-ACUDE-AGUA: os tempos do Acude em ticks, uma vez, aqui
    acude: {
      capacidade: raw.acude.capacidade,
      estacoesDeEntrada: raw.acude.estacoesDeEntrada,
      raio_tiles: raw.acude.raio_tiles,
      aguaMinimaParaIrrigar: raw.acude.aguaMinimaParaIrrigar,
      bonusDeCrescimento: raw.acude.bonusDeCrescimento,
      tetoDoMultiplicador: raw.acude.tetoDoMultiplicador,
      ticksPorEntrada: registrar('acude.entrada_segundosPorUnidade_base', raw.acude.escala, raw.acude.entrada_segundosPorUnidade_base, 'segundos',
        paraTicksDeDuracao(raw.acude.entrada_segundosPorUnidade_base, 'segundos', escalaDe(escalas, raw.acude.escala), tickHz)),
      ticksPorEvaporacao: registrar('acude.evaporacao_segundosPorUnidade_base', raw.acude.escala, raw.acude.evaporacao_segundosPorUnidade_base, 'segundos',
        paraTicksDeDuracao(raw.acude.evaporacao_segundosPorUnidade_base, 'segundos', escalaDe(escalas, raw.acude.escala), tickHz)),
      ticksPorConsumo: registrar('acude.consumo_segundosPorUnidadePorFazenda_base', raw.acude.escala, raw.acude.consumo_segundosPorUnidadePorFazenda_base, 'segundos',
        paraTicksDeDuracao(raw.acude.consumo_segundosPorUnidadePorFazenda_base, 'segundos', escalaDe(escalas, raw.acude.escala), tickHz)),
    },
    // I-TERRENO-FASE-NA-SIM: as fases em ordem, com os tempos em ticks pela escala de cada uma
    campanha: carregarCampanha(raw, escalas, tickHz, registrar),
    // I-CLIMA-ESTACAO: cada fase do ciclo em ticks, uma vez, aqui
    clima: {
      ligado: raw.clima.ligado,
      culturas: raw.clima.culturas,
      ciclo: raw.clima.ciclo.map((fase, i) => ({
        id: fase.id,
        multiplicadorDeCrescimento: fase.multiplicadorDeCrescimento,
        multiplicadorVelocidade: fase.multiplicadorVelocidade,
        custosDeMovimento: Object.fromEntries(
          [movimento.ticksPorTile, movimento.ticksPorTileDiagonal].flatMap((m) => [...Object.values(m.aPe), ...Object.values(m.montado)])
            .map(custo => [custo, {
              normal: Math.max(1, Math.round(custo / fase.multiplicadorVelocidade)),
              investida: Math.max(1, Math.round(custo / (fase.multiplicadorVelocidade * combate.stormAttack.multiplicadorVelocidade))),
            }]),
        ),
        ticks: registrar(
          `clima.ciclo[${i}].duracao_segundos_base`, raw.clima.escala, fase.duracao_segundos_base, 'segundos',
          paraTicksDeDuracao(fase.duracao_segundos_base, 'segundos', escalaDe(escalas, raw.clima.escala), tickHz),
        ),
      })),
    },
  };
}
