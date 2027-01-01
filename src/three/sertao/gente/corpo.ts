// O corpo na tela: a memoria de uma pessoa entre dois passos da simulacao. Diz de onde a onde ela vai, em que ponto da passada
// esta e que clipe entra no lugar de qual. Aritmetica pura: o teste roda em Node, sem placa.
import type { Clipe } from './poses';
import type { Gesto } from './gesto';
import { MOSTRA } from './material';

/** Quanto o giro vence por passo, em radianos: meia-volta em quatro passos. */
const GIRO_POR_PASSO = Math.PI / 4;
/** A montaria faz a curva em seis passos. O golpe continua preso ao passo da regra. */
const GIRO_MONTADO = Math.PI / 6;
/** Quem atira ja saiu virado para o alvo: no passo do tiro o corpo termina a volta que faltava, ate um quarto de volta. */
const GIRO_DO_TIRO = Math.PI / 2;
const ATIRA: ReadonlySet<string> = new Set(['cano', 'bodoque', 'funda']);
/** Um salto maior que isto (carregar partida, sair de casa longe) assenta em vez de deslizar. */
const SALTO = 2.5;
/** O desenho anda sozinho ate o ponto do trabalho nesta velocidade, em celulas por passo. */
const AJUSTE = 0.16;
const PASSOS_DA_TROCA = 2;
/** Celulas por segundo a partir das quais o corpo troca de andadura. */
/** O maior passo desenhado, em celulas: folga sobre a carreira mais rapida de cada familia. */
const PASSO_MAXIMO = { pe: 0.36, montado: 0.5 } as const;
const ANDADURA = { pe: { marchar: 1.0, correr: 2.7 }, montado: { marchar: 1.6, correr: 1.6 } } as const;

export interface Corpo {
  readonly id: string; readonly tipo: string; readonly lado: number;
  readonly familia: 'pe' | 'montado'; readonly jeito: string;
  readonly acaso: number; readonly tamanho: number;
  r: number; g: number; b: number;
  x0: number; z0: number; g0: number; x1: number; z1: number; g1: number;
  clipe: Clipe; nome: string; fase0: number; fase1: number;
  outro: Clipe; outraFase0: number; outraFase1: number; outroRitmo: number;
  peso0: number; peso1: number;
  mostra: number; afundou: number; clarao: number;
  /** Quanto o corpo sai do lugar para escapar de um golpe, em celulas, no comeco e no fim do passo. So desenho. */
  dx0: number; dz0: number; dx1: number; dz1: number;
  carga: string | null;
  recarga: number | null;
  /** Passos desde o ultimo golpe dado, e desde o ultimo levado. */
  desdeOGolpe: number; desdeAPancada: number;
  /** Quantos passos a regra deu entre o ultimo golpe e o proximo, e quantos golpes ele ja deu nesta luta. */
  ciclo: number; vez: number;
  /** Passos desde que um golpe passou por ele sem pegar, e para que lado ele fugiu (1 ou -1). */
  desdeOSusto: number; fuga: number;
  /** Para onde a ultima pancada o empurrou. */
  rx: number; rz: number;
  /** Em que passo da reacao ele esta (`REACAO`), e quanto a fase do clipe andou no ultimo passo. */
  reacao: number; ritmo: number;
}

export function acasoDe(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 9973) / 9973;
}

export type Clipes = Readonly<Record<string, Clipe>>;
/** O clipe do jeito da pessoa; quem nao tem um proprio usa o da lamina (militar) ou o do civil. */
export function clipeDe(clipes: Clipes, jeito: string, acao: string): { readonly nome: string; readonly clipe: Clipe } {
  for (const nome of [`${jeito}.${acao}`, ...(jeito === 'padre' ? [] : jeito === 'funda' ? [`lamina.${acao}`] : []), `civil.${acao}`, ...(jeito === 'monta' ? ['monta.parado'] : [])]) {
    const clipe = clipes[nome];
    if (clipe !== undefined) return { nome, clipe };
  }
  throw new Error(`gente: sem clipe '${acao}' para '${jeito}'`);
}

/** Desloca apenas a amostragem da pose. O contador de golpes sempre começa
 * em zero. O segundo contato em um clipe duplo fica a meia volta do primeiro. */
export function deslocamentoDaGuarda(c: Corpo, clipe: Clipe): number {
  if (clipe.golpes !== 2 || (c.jeito !== 'lamina' && c.jeito !== 'haste' && c.jeito !== 'monta')) return 0;
  return (c.id.charCodeAt(c.id.length - 1) & 1) * 0.5;
}

export function nascer(id: string, tipo: string, lado: number, familia: 'pe' | 'montado', jeito: string, g: Gesto, clipes: Clipes): Corpo {
  const { nome, clipe } = clipeDe(clipes, jeito, 'parado');
  const acaso = acasoDe(id);
  const giro = g.giro ?? acaso * Math.PI * 2;
  return {
    id, tipo, lado, familia, jeito, acaso, tamanho: ATIRA.has(jeito) ? 0.96 + 0.09 * ((acaso * 17) % 1) : 0.94 + 0.13 * ((acaso * 17) % 1), r: 1, g: 1, b: 1,
    x0: g.x, z0: g.z, g0: giro, x1: g.x, z1: g.z, g1: giro,
    clipe, nome, fase0: acaso, fase1: acaso, outro: clipe, outraFase0: 0, outraFase1: 0, outroRitmo: 0, peso0: 1, peso1: 1,
    mostra: 0, afundou: 0, clarao: 0, dx0: 0, dz0: 0, dx1: 0, dz1: 0, carga: g.carga, recarga: null, ciclo: 1, vez: 0, desdeOGolpe: 999, desdeAPancada: 999, desdeOSusto: 999, fuga: 1, rx: 0, rz: 0, reacao: 999, ritmo: 0,
  };
}

/** A fase do clipe de luta: o golpe da malha pega no passo em que a regra bate. Os golpes de uma volta se dividem por igual, e o
 *  tempo de um ao outro se estica ou se aperta ate a cadencia dela (`ciclo`), entao a arma nunca para nem recomeca. */
export function faseDoGolpe(clipe: Clipe, recarga: number, ciclo: number, vez: number): number {
  const golpes = clipe.golpes ?? 1;
  return ((clipe.golpe ?? 0.5) + 1 + ((vez % golpes) - Math.min(1, recarga / ciclo)) / golpes) % 1;
}

/** Quanto o corpo se afasta nos passos depois de um golpe que nao pegou: sai num passo e volta em tres. */
const ESQUIVA = [0.15, 0.11, 0.05, 0] as const;
/** E quanto a pancada o empurra. */
const RECUO = [0.16, 0.12, 0.05, 0] as const;
/** Somadas a pancada e a esquiva, o corpo nunca sai mais que isto do lugar da regra, em celulas. */
const FORA_DO_LUGAR = 0.25;
/** O peso do clipe de baixo no fim de cada passo da reacao: ela entra e sai aos poucos. */
const REACAO = [0.4, 0.65, 1] as const;

function trocar(c: Corpo, nome: string, clipe: Clipe, fase0: number, fase1: number): void {
  if (nome === c.nome) { c.fase0 = fase0; c.fase1 = fase1; return; }
  // a placa so mistura dois clipes: o terceiro espera a mistura de agora acabar, senao o corpo pularia de uma pose para a outra
  if (c.peso0 > 0 && c.peso0 < 1) { c.fase1 = c.fase0 + c.ritmo; return; }
  c.outro = c.clipe; c.outraFase0 = c.fase1; c.outroRitmo = c.fase1 - c.fase0; c.outraFase1 = c.fase1 + c.outroRitmo;
  c.nome = nome; c.clipe = clipe; c.fase0 = fase0; c.fase1 = fase1;
  c.peso0 = 0; c.peso1 = 1 / PASSOS_DA_TROCA;
}

/** Um passo da simulacao. `apanhou`: levou golpe agora. `escapou`: um golpe passou por ele agora. `rumo`: de onde a pancada veio para onde foi. */
export function andar(c: Corpo, g: Gesto, clipes: Clipes, tickHz: number, apanhou: boolean, escapou = false, rumo: { readonly dx: number; readonly dz: number } | null = null): void {
  // o passo anterior acabou: o fim dele e o comeco deste
  c.x0 = c.x1; c.z0 = c.z1; c.g0 = c.g1; c.fase0 = c.fase1; c.outraFase0 = c.outraFase1; c.outraFase1 += c.outroRitmo;
  c.peso0 = c.peso1; c.peso1 = Math.min(1, c.peso1 + 1 / PASSOS_DA_TROCA);
  const base = Math.floor(c.fase0);
  if (base !== 0 && c.clipe.laco) { c.fase0 -= base; c.fase1 -= base; }
  const dx = g.x - c.x0; const dz = g.z - c.z0; const d = Math.hypot(dx, dz);
  if (d > SALTO) { c.x0 = c.x1 = g.x; c.z0 = c.z1 = g.z; }
  else {
    // do posto de trabalho para a rua o corpo alcanca a regra em poucos passos: nunca teleporta nem dispara
    const teto = g.clipe !== null ? AJUSTE : PASSO_MAXIMO[c.familia];
    const k = d > teto ? teto / d : 1;
    c.x1 = c.x0 + dx * k; c.z1 = c.z0 + dz * k;
  }
  const andou = d > SALTO ? 0 : Math.hypot(c.x1 - c.x0, c.z1 - c.z0);
  const move = andou > 0.012;
  const giro = move && !(g.clipe === 'atacar') ? Math.atan2(c.x1 - c.x0, c.z1 - c.z0) : g.giro ?? c.g0;
  let falta = (giro - c.g0) % (Math.PI * 2);
  if (falta > Math.PI) falta -= Math.PI * 2; else if (falta < -Math.PI) falta += Math.PI * 2;
  const bateu = g.recarga !== null && c.recarga !== null && g.recarga > c.recarga;
  const atirou = bateu && ATIRA.has(c.jeito);
  const emCurva = c.familia === 'montado' && !bateu;
  const vence = atirou ? GIRO_DO_TIRO : emCurva ? GIRO_MONTADO : GIRO_POR_PASSO;
  const vira = Math.max(-vence, Math.min(vence, falta));
  c.g1 = c.g0 + vira;
  c.g0 = c.g1 - vira;

  c.desdeOGolpe = bateu ? 0 : c.desdeOGolpe + 1;
  if (bateu) c.vez += 1;
  if (g.recarga !== null && (bateu || c.recarga === null)) c.ciclo = Math.max(1, g.recarga);
  c.recarga = g.recarga;
  c.desdeAPancada = apanhou ? 0 : c.desdeAPancada + 1;
  c.clarao = Math.max(0, 1 - c.desdeAPancada / 3);
  if (escapou) { c.desdeOSusto = 0; c.fuga = -c.fuga; } else c.desdeOSusto += 1;
  const fora = (ESQUIVA[c.desdeOSusto] ?? 0) * c.fuga;
  if (apanhou) { c.rx = rumo?.dx ?? 0; c.rz = rumo?.dz ?? 0; }
  const recuo = (RECUO[c.desdeAPancada] ?? 0) * (0.88 + 0.12 * c.acaso);
  c.dx0 = c.dx1; c.dz0 = c.dz1; c.dx1 = Math.cos(c.g1) * fora + c.rx * recuo; c.dz1 = -Math.sin(c.g1) * fora + c.rz * recuo;
  const saiu = Math.hypot(c.dx1, c.dz1);
  // quem atira esta de pe firme: o fogo nasce onde a boca da arma esta
  if (atirou) { c.dx1 = 0; c.dz1 = 0; } else if (saiu > FORA_DO_LUGAR) { c.dx1 *= FORA_DO_LUGAR / saiu; c.dz1 *= FORA_DO_LUGAR / saiu; }
  c.carga = g.carga;

  if (g.clipe !== null && !move) {
    const { nome, clipe } = clipeDe(clipes, c.jeito, g.clipe);
    if (g.recarga !== null) {
      // O braço volta em ritmos pessoais. A curva é crescente, com extremos
      // fixos, e o instante do golpe é preservado em clipes de dois golpes.
      const corpoACorpo = c.jeito === 'lamina' || c.jeito === 'haste' || c.jeito === 'monta';
      const volta = Math.min(1, g.recarga / c.ciclo);
      const apoio = (c.acaso - 0.5) * 1.10 + ((c.vez + 2 * deslocamentoDaGuarda(c, clipe)) % 2 === 0 ? 0.33 : -0.33);
      const desvio = corpoACorpo ? apoio * volta * (1 - volta) : 0;
      const agora = faseDoGolpe(clipe, g.recarga + desvio * c.ciclo, c.ciclo, c.vez);
      // quem ja batia segue da pose em que estava, sempre para a frente; quem chega entra na mistura
      const falta = nome === c.nome ? (agora - c.fase0 + 2) % 1 : 1 / (c.ciclo * (clipe.golpes ?? 1));
      const anda = falta > 0.98 ? 0 : falta;
      trocar(c, nome, clipe, nome === c.nome ? c.fase0 : agora - anda, nome === c.nome ? c.fase0 + anda : agora);
    } else trocar(c, nome, clipe, nome === c.nome ? c.fase0 : 0, (nome === c.nome ? c.fase0 : 0) + 1 / (clipe.segundos * tickHz));
  } else if (move) {
    const v = andou * tickHz;
    const a = ANDADURA[c.familia];
    const acao = c.carga !== null && c.familia === 'pe' && c.jeito === 'civil' ? 'carregar' : v >= a.correr && (c.jeito !== 'civil' && c.jeito !== 'padre') ? 'correr' : v >= a.marchar ? 'marchar' : 'andar';
    const { nome, clipe } = clipeDe(clipes, c.jeito, acao);
    // Ao ganhar velocidade, conservar o pé de apoio mesmo com outra passada.
    const fase = c.clipe.passada !== undefined ? c.fase0 : (c.acaso * 3) % 1;
    trocar(c, nome, clipe, fase, fase + andou / ((clipe.passada ?? 1) * c.tamanho));
  } else parar(c, clipes, tickHz);
  // a pancada entra por cima do que o corpo fazia, sem tirar o golpe do tempo dele
  // e nunca no passo do tiro: ali a arma aponta para o alvo
  if (atirou) { c.reacao = REACAO.length; c.peso1 = 1; } else if (c.reacao < REACAO.length - 1) c.reacao += 1; else c.reacao = apanhou && c.peso0 >= 1 ? 0 : REACAO.length;
  const peso = REACAO[c.reacao];
  if (peso !== undefined) {
    const { clipe } = clipeDe(clipes, c.jeito, 'reagir');
    const t = clipe.segundos * tickHz;
    c.outro = clipe; c.outraFase0 = c.reacao / t; c.outraFase1 = (c.reacao + 1) / t; c.outroRitmo = 1 / t;
    c.peso1 = peso;
  }
  c.ritmo = c.fase1 - c.fase0;
  const solta = c.desdeOGolpe < 6;
  c.mostra = (g.ferramenta && c.carga === null ? MOSTRA.ferramenta : 0) | (g.clipe === 'atacar' && !solta ? MOSTRA.projetil : 0);
}

function parar(c: Corpo, clipes: Clipes, tickHz: number): void {
  const { nome, clipe } = clipeDe(clipes, c.jeito, c.carga !== null && c.jeito === 'civil' ? 'segurar' : 'parado');
  const fase = nome === c.nome ? c.fase0 : c.acaso;
  trocar(c, nome, clipe, fase, fase + (0.86 + 0.28 * c.acaso) / (clipe.segundos * tickHz));
}

/** Os passos que o corpo fica no chao antes de a terra o levar, e os que ela leva. */
export const NO_CHAO = { fica: 110, afunda: 30 } as const;

/** Quanto quem cai ainda gira para dar as costas ao chao do lado contrario do golpe, em radianos. */
const GIRO_DA_QUEDA = 0.9;
/** O golpe veio no rumo (dx, dz): o corpo se vira para quem bateu, e cai de costas para longe dele. Cada um um pouco diferente. */
export function virarParaCair(c: Corpo, dx: number, dz: number): void {
  if (dx === 0 && dz === 0) return;
  let falta = (Math.atan2(-dx, -dz) - c.g1) % (Math.PI * 2);
  if (falta > Math.PI) falta -= Math.PI * 2; else if (falta < -Math.PI) falta += Math.PI * 2;
  c.g1 += Math.max(-GIRO_DA_QUEDA, Math.min(GIRO_DA_QUEDA, falta)) + (((c.acaso * 41) % 1) - 0.5) * 0.7;
}

/** Vira corpo caido. `idade` em passos desde a queda; devolve `false` quando acabou. */
export function cair(c: Corpo, clipes: Clipes, tickHz: number, idade: number): boolean {
  if (idade > NO_CHAO.fica + NO_CHAO.afunda) return false;
  c.x0 = c.x1; c.z0 = c.z1; c.g0 = c.g1; c.fase0 = c.fase1; c.dx0 = c.dx1; c.dz0 = c.dz1; c.dx1 = 0; c.dz1 = 0;
  c.peso0 = c.peso1; c.peso1 = Math.min(1, c.peso1 + 1 / PASSOS_DA_TROCA);
  c.outraFase0 = c.outraFase1;
  const { nome, clipe } = clipeDe(clipes, c.jeito, 'cair');
  const t = clipe.segundos * tickHz;
  trocar(c, nome, clipe, idade / t, (idade + 1) / t);
  // acende com o golpe e depois apaga: o corpo no chao nao pode puxar o olho nem contar como tropa
  c.clarao = idade < 3 ? 1 - idade / 3 : -Math.min(1, (idade - 3) / 12);
  c.afundou = Math.max(0, (idade - NO_CHAO.fica) / NO_CHAO.afunda) * 0.32;
  c.carga = null;
  c.mostra = MOSTRA.ferramenta;
  return true;
}
