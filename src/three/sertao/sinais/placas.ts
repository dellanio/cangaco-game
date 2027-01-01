// As placas sobre as casas paradas e a gente com fome: um papel com o desenho da mercadoria. Tamanho fixo na tela, para se
// ler com o mapa todo afastado. O desenho diz a causa sozinho: apagado e riscado = falta; empilhado = nao cabe mais.
import { CanvasTexture, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace } from 'three';
import type { IUniform, Scene } from 'three';
import { gameData } from '../../../sim/data';
import { emAlertaDeFome } from '../../../sim/condicao';
import { custoDoPredio } from '../../../sim/obra';
import type { GameState } from '../../../sim/state';
import type { Acervo } from '../acervo';
import type { CamadaDeGente } from '../gente/camada';
import type { Ambiente } from '../materia/ambiente';
import { GLSL_AMBIENTE } from '../materia/ambiente';
import type { Golpe } from '../efeitos/golpes';
import type { Alturas } from '../mundo/alturas';
import type { Quadro } from '../nucleo/camada';
import type { CamadaDePredios } from '../predios/camada';

const CELULA = 96;
/** O lado do desenho da mercadoria dentro da placa, em 96 avos do quadro dela: nenhuma causa a pinta menor que isto. */
export const DESENHO_NA_PLACA = 50;
/** A placa da gente, perto da placa da casa: quem para a producao aparece primeiro. */
export const PLACA_DA_GENTE = 0.56;
/** O lado do quadro da placa, em pontos da tela. Cresce menos que o mapa: de longe ainda se le, de perto nao tapa a casa. */
export const tamanhoDaPlaca = (pxPorCelula: number): number => Math.max(42, Math.min(76, 30 + 0.52 * pxPorCelula));
const COLUNAS = 8;
const TETO = 256;
/** Passos com o ciclo no mesmo ponto antes de a placa subir: a espera curta entre duas entregas nao pisca. Conta desde que o
 *  ciclo parou, e nao desde a ultima troca de motivo: quem ja esperava gente e agora espera tora continua parado. */
const PACIENCIA = 25;
/** A obra sempre espera a primeira tabua: so a que ficou esquecida ganha placa. */
const PACIENCIA_DA_OBRA = 100;
/** Passos em que fica no alto o aviso de quem levou tiro do proprio lado. */
const DOI = 30;

export type Placa = string;
const MATERIAIS = Object.keys(custoDoPredio(gameData.predios[0]!));
/** O nome de cada desenho do quadro de placas, na ordem em que ele e pintado. */
export const PLACAS: readonly Placa[] = ['pausado', 'sem-gente', 'sem-encomenda', 'fome', 'fogo-amigo', ...MATERIAIS.map((m) => `obra:${m}`), ...gameData.economia.mercadorias.flatMap((m) => [`falta:${m}`, `cheia:${m}`])];
const INDICE = new Map(PLACAS.map((n, i) => [n, i]));

/** A placa de um predio parado, ou `null`. `falta` e o insumo ou o material em falta; `cheia`, o produto que nao cabe. */
export function placaDaCausa(causa: string | null, falta: string | null, cheia: string | null): Placa | null {
  if (causa === 'pausado' || causa === 'sem-gente' || causa === 'sem-encomenda') return causa;
  if (causa === 'sem-material') return falta === null ? null : `obra:${falta}`;
  if (causa === 'sem-insumo') return falta === null ? null : `falta:${falta}`;
  if (causa === 'saida-cheia') return cheia === null ? null : `cheia:${cheia}`;
  return null;
}

export function pintarPlacas(imagens: ReadonlyMap<string, CanvasImageSource>): HTMLCanvasElement {
  const papel = document.createElement('canvas');
  papel.width = CELULA * COLUNAS; papel.height = CELULA * Math.ceil(PLACAS.length / COLUNAS);
  const c = papel.getContext('2d')!;
  PLACAS.forEach((nome, i) => {
    c.save();
    c.translate((i % COLUNAS) * CELULA, Math.floor(i / COLUNAS) * CELULA);
    const [tipo, mercadoria] = nome.split(':') as [string, string | undefined];
    const grave = tipo !== 'pausado' && tipo !== 'cheia' && tipo !== 'sem-encomenda';
    c.beginPath(); c.roundRect(9, 6, 78, 68, 9); c.moveTo(38, 74); c.lineTo(48, 90); c.lineTo(58, 74);
    c.lineWidth = 7; c.strokeStyle = '#24150c'; c.stroke();
    c.fillStyle = '#f1dfb9'; c.fill();
    c.beginPath(); c.roundRect(12.5, 9.5, 71, 61, 6); c.lineWidth = 3.5; c.strokeStyle = grave ? '#c4432f' : '#c98a2b'; c.stroke();
    const imagem = mercadoria === undefined ? undefined : imagens.get(mercadoria);
    if (tipo === 'falta' && imagem !== undefined) {
      c.globalAlpha = 0.85; c.drawImage(imagem, 20, 11, 56, 56); c.globalAlpha = 1;
      c.lineCap = 'round'; c.beginPath(); c.moveTo(24, 62); c.lineTo(72, 18);
      c.lineWidth = 9; c.strokeStyle = '#f1dfb9'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#c4432f'; c.stroke();
    } else if (tipo === 'cheia' && imagem !== undefined) {
      // tres, uma na frente da outra: a pilha que nao cabe mais
      const d = DESENHO_NA_PLACA; c.drawImage(imagem, 35, 7, d, d); c.drawImage(imagem, 24, 13, d, d); c.drawImage(imagem, 12, 20, d, d);
    } else if (tipo === 'obra' && imagem !== undefined) {
      // o material num quadro tracejado, a espera, e o martelo encostado
      c.setLineDash([7, 5]); c.lineWidth = 3; c.strokeStyle = '#7a4a1c'; c.strokeRect(16, 14, 48, 52); c.setLineDash([]);
      c.globalAlpha = 0.62; c.drawImage(imagem, 15, 15, DESENHO_NA_PLACA, DESENHO_NA_PLACA); c.globalAlpha = 1;
      c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = '#7a4a1c'; c.beginPath(); c.moveTo(60, 62); c.lineTo(73, 32); c.stroke();
      c.lineWidth = 11; c.lineCap = 'butt'; c.strokeStyle = '#4b4f55'; c.beginPath(); c.moveTo(63, 23); c.lineTo(83, 32); c.stroke();
    } else if (tipo === 'sem-encomenda') {
      // a folha de pedidos em branco: tres linhas sem nada marcado
      c.strokeStyle = '#7a4a1c'; c.lineWidth = 3.5;
      for (const y of [24, 40, 56]) { c.strokeRect(25, y - 5, 10, 10); c.beginPath(); c.moveTo(43, y); c.lineTo(72, y); c.stroke(); }
    } else if (tipo === 'pausado') {
      c.fillStyle = '#7a4a1c'; c.fillRect(31, 22, 12, 36); c.fillRect(53, 22, 12, 36);
    } else if (tipo === 'fome') {
      // prato vazio e colher
      c.lineWidth = 5; c.strokeStyle = '#7a4a1c'; c.beginPath(); c.ellipse(42, 42, 20, 17, 0, 0, 7); c.stroke();
      c.lineWidth = 3; c.beginPath(); c.ellipse(42, 42, 11, 9, 0, 0, 7); c.stroke();
      c.lineWidth = 5; c.beginPath(); c.moveTo(71, 34); c.lineTo(71, 60); c.stroke(); c.fillStyle = '#7a4a1c'; c.beginPath(); c.ellipse(71, 26, 6, 9, 0, 0, 7); c.fill();
    } else if (tipo === 'fogo-amigo') {
      // o chapeu de couro de aba virada, varado por uma flecha
      c.fillStyle = '#6b4423'; c.strokeStyle = '#24150c'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(18, 46); c.quadraticCurveTo(24, 22, 48, 26); c.quadraticCurveTo(72, 22, 78, 46); c.quadraticCurveTo(48, 60, 18, 46); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(48, 31); c.lineTo(51, 38); c.lineTo(58, 38); c.lineTo(52.5, 42.5); c.lineTo(55, 50); c.lineTo(48, 45.5); c.lineTo(41, 50); c.lineTo(43.5, 42.5); c.lineTo(38, 38); c.lineTo(45, 38); c.closePath(); c.fillStyle = '#e7c580'; c.fill();
      c.lineCap = 'round'; c.beginPath(); c.moveTo(22, 63); c.lineTo(74, 18); c.lineWidth = 9; c.strokeStyle = '#f1dfb9'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#c4432f'; c.stroke();
      c.beginPath(); c.moveTo(80, 13); c.lineTo(64, 17); c.lineTo(75, 29); c.closePath(); c.fillStyle = '#c4432f'; c.fill();
    } else {
      // o chapeu sem ninguem embaixo
      c.fillStyle = '#d9b45c'; c.strokeStyle = '#7a4a1c'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(48, 45, 28, 9, 0, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(33, 43); c.quadraticCurveTo(35, 19, 48, 19); c.quadraticCurveTo(61, 19, 63, 43); c.closePath(); c.fill(); c.stroke();
      c.setLineDash([4, 5]); c.beginPath(); c.arc(48, 62, 16, Math.PI * 1.12, Math.PI * 1.88, true); c.stroke(); c.setLineDash([]);
    }
    c.restore();
  });
  return papel;
}

const VERTICE = /* glsl */`
${GLSL_AMBIENTE}
attribute vec4 iDe; attribute vec4 iPara;
uniform float uFracao; uniform float uTamanho; uniform vec2 uGrade;
varying vec2 vU; varying float vForca;
void main() {
  vec3 p = mix(iDe.xyz, iPara.xyz, uFracao);
  vMundo = p; vForca = iPara.w;
  float n = floor(iDe.w); float lado = fract(iDe.w) > 0.25 ? ${PLACA_DA_GENTE.toFixed(2)} : 1.0;
  vec2 q = position.xy * 0.5 + 0.5;
  vU = (vec2(mod(n, uGrade.x), floor(n / uGrade.x)) + vec2(q.x, 1.0 - q.y)) / uGrade; vU.y = 1.0 - vU.y;
  vec4 v = viewMatrix * vec4(p, 1.0);
  // o bico da placa pousa no ponto; o corpo cresce para cima
  v.xy += vec2(position.x * 0.5, q.y - 0.06) * uTamanho * lado;
  gl_Position = projectionMatrix * v;
}`;
const FRAGMENTO = /* glsl */`
${GLSL_AMBIENTE}
uniform sampler2D uPlacas; varying vec2 vU; varying float vForca;
void main() {
  vec4 c = texture2D(uPlacas, vU);
  if (c.a * vForca < 0.02) discard;
  gl_FragColor = vec4(c.rgb, c.a * vForca);
  #include <colorspace_fragment>
}`;

export interface CamadaDePlacas {
  /** O que esta escrito sobre cada predio agora. */
  readonly noAlto: ReadonlyMap<string, Placa>;
  /** Onde pousa o bico da placa desta casa, haja placa ou nao. */
  lugar(id: string): { readonly x: number; readonly y: number; readonly z: number } | null;
  /** Quem acabou de levar tiro do proprio lado, e ha quantos passos. */
  readonly feridosPorNos: ReadonlyMap<string, number>;
  sincronizar(estado: GameState, lado: number, golpes: readonly Golpe[]): void;
  desenhar(q: Quadro): void;
  reiniciar(): void;
  descartar(): void;
}

export function criarPlacas(cena: Scene, a: Ambiente, fracao: IUniform<number>, acervo: Acervo, alturas: Alturas, predios: CamadaDePredios, gente: CamadaDeGente): CamadaDePlacas {
  const textura = new CanvasTexture(pintarPlacas(acervo.icones));
  textura.colorSpace = SRGBColorSpace; textura.anisotropy = 4;
  const plano = new PlaneGeometry(2, 2);
  const g = new InstancedBufferGeometry();
  g.setIndex(plano.index); g.setAttribute('position', plano.attributes['position']!);
  const de = new InstancedBufferAttribute(new Float32Array(TETO * 4), 4); const para = new InstancedBufferAttribute(new Float32Array(TETO * 4), 4);
  for (const at of [de, para]) at.setUsage(DynamicDrawUsage);
  g.setAttribute('iDe', de); g.setAttribute('iPara', para);
  const uTamanho: IUniform<number> = { value: 1 };
  const m = new ShaderMaterial({ vertexShader: VERTICE, fragmentShader: FRAGMENTO, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { ...a, uFracao: fracao, uTamanho, uPlacas: { value: textura }, uGrade: { value: { x: COLUNAS, y: Math.ceil(PLACAS.length / COLUNAS) } } } });
  const malha = new Mesh(g, m);
  malha.frustumCulled = false; malha.matrixAutoUpdate = false; malha.renderOrder = 20; malha.visible = false;
  cena.add(malha);
  const altos = new Map<string, number>();
  for (const [id, modelo] of acervo.predios) { modelo.niveis[0]!.computeBoundingBox(); altos.set(id, Math.min(2.1, modelo.niveis[0]!.boundingBox!.max.y)); }
  const espera = new Map<string, { andou: number; ha: number }>();
  const noAlto = new Map<string, Placa>();
  let famintos: string[] = [];
  const feridosPorNos = new Map<string, number>();
  let ladoLocal = 0;
  /** Sobre a casa, ou sobre a obra na altura em que ela esta. */
  const lugar = (id: string): { x: number; y: number; z: number } | null => {
    const v = predios.naTela.get(id);
    if (v === undefined) return null;
    // Na oficina, o bico da pausa ficava encostado à chaminé direita.
    // Deslocar para o corpo coberto, ainda dentro do lote da forja.
    const afastar = v.tipo === 'iron_smithy' && v.causa === 'pausado';
    return {
      x: v.cx - (afastar ? 0.36 : 0),
      y: alturas.em(v.cx, v.cz) + (altos.get(v.tipo) ?? 1.6) * 1.36 * Math.max(0.35, v.obra),
      z: v.cz,
    };
  };
  return {
    noAlto, feridosPorNos, lugar,
    sincronizar(estado, lado, golpes) {
      for (const [id, idade] of feridosPorNos) if (idade >= DOI || estado.unidades.porId[id] === undefined) feridosPorNos.delete(id); else feridosPorNos.set(id, idade + 1);
      for (const g of golpes) if (g.amigo && g.tipo === 'acerto' && !g.matou && g.alvo !== null) feridosPorNos.set(g.alvo, 0);
      ladoLocal = lado;
      noAlto.clear();
      for (const id of espera.keys()) if (!predios.naTela.has(id)) espera.delete(id);
      for (const v of predios.naTela.values()) {
        const placa = v.lado === lado ? placaDaCausa(v.causa, v.falta, v.cheia) : null;
        // conta desde que nada anda, e nao desde o ultimo motivo: quem troca de motivo parado continua parado
        const andou = v.obra < 1 ? v.obra : 1 + v.progresso;
        let e = espera.get(v.id);
        if (e === undefined) { e = { andou, ha: 0 }; espera.set(v.id, e); }
        else if (e.andou !== andou) { e.andou = andou; e.ha = 0; }
        else e.ha += 1;
        if (placa !== null && (e.ha >= (v.causa === 'sem-material' ? PACIENCIA_DA_OBRA : PACIENCIA) || v.causa === 'pausado')) noAlto.set(v.id, placa);
      }
      famintos = [];
      for (const c of gente.vivos.values()) { const u = c.lado === lado ? estado.unidades.porId[c.id] : undefined; if (u !== undefined && emAlertaDeFome(u)) famintos.push(c.id); }
    },
    desenhar(q) {
      const px = q.vista.pxPorCelula;
      uTamanho.value = tamanhoDaPlaca(px) / px;
      let n = 0;
      const por = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, qual: string, pequena: boolean): void => {
        if (n >= TETO) return;
        const i = n * 4; n += 1;
        de.array[i] = x0; de.array[i + 1] = y0; de.array[i + 2] = z0; de.array[i + 3] = (INDICE.get(qual) ?? 0) + (pequena ? 0.5 : 0);
        para.array[i] = x1; para.array[i + 1] = y1; para.array[i + 2] = z1; para.array[i + 3] = 1;
      };
      const sobe = Math.sin(q.agoraMs / 420) * 0.03;
      for (const [id, placa] of noAlto) {
        const p = lugar(id);
        if (p !== null) por(p.x, p.y + sobe, p.z, p.x, p.y + sobe, p.z, placa, false);
      }
      const sobre = (id: string, placa: Placa): void => {
        const c = gente.vivos.get(id);
        if (c === undefined) return;
        const alto = c.familia === 'montado' ? 1.55 : 1.05;
        por(c.x0, alturas.em(c.x0, c.z0) + alto, c.z0, c.x1, alturas.em(c.x1, c.z1) + alto, c.z1, placa, true);
      };
      // o tiro nas costas passa na frente da fome: e o que ainda da para parar agora
      for (const id of feridosPorNos.keys()) sobre(id, 'fogo-amigo');
      for (const id of famintos) if (!feridosPorNos.has(id) && gente.vivos.get(id)?.lado === ladoLocal) sobre(id, 'fome');
      malha.visible = n > 0; g.instanceCount = n;
      if (n > 0) for (const at of [de, para]) { at.clearUpdateRanges(); at.addUpdateRange(0, n * 4); at.needsUpdate = true; }
    },
    reiniciar() { espera.clear(); noAlto.clear(); famintos = []; feridosPorNos.clear(); malha.visible = false; },
    descartar() { malha.removeFromParent(); g.dispose(); m.dispose(); textura.dispose(); plano.dispose(); },
  };
}
