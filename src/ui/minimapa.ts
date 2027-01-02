// D-TELA-02 — o minimapa: o terreno, os predios e as unidades na cor do bando, a vista da camera, e o
// clique (ou o arrasto) que leva a camera. Um <canvas> no lugar do placeholder da moldura
// (UI-barra-a); o carimbo de pausa e o contador da paz continuam por cima.
//
// Le o estado e desenha; nao emite comando, porque camera nao e jogo. Nao importa
// `sim/data` nem `render/mapa.ts`: o terreno, o footprint e a camera chegam do `main.ts`,
// a raiz de composicao, como a lista de mercadorias do painel (C-TELA-05).
//
// Redesenha por QUADRO, e nao por tick: a vista anda com a camera mesmo com o jogo pausado.
import { roteiroDaFase } from '../roteiro-da-campanha';
import type { GameState } from '../sim/state';
import { LADO_DO_JOGADOR } from '../sim/state';
import { nevoaNaTela, prediosInimigosForaDaVista, texturaDaNevoa } from '../tela/nevoa';
import type { CoresDaNevoa } from '../tela/nevoa';
import { corDoBando } from '../tela/cor-do-bando';
import { enquadrar, ladoDoPonto, pixelsDoTerreno, retanguloNoMinimapa, tileDoMinimapa, unidadesNoMinimapa, vistaEmTiles } from '../tela/minimapa';
import type { Enquadro, PontoDaUnidade, RetanguloEmTiles } from '../tela/minimapa';

/** O desenho que uma pagina acrescenta: sem ele, o minimapa e o de sempre. */
export interface ArteDoMinimapa {
  /** Terreno sem serrilhado. */
  readonly suave: boolean;
  readonly tracoDaVista: number;
  /** Relevo estático opcional, aplicado antes de qualquer unidade ou descoberta. */
  readonly colorir?: (pixels: Uint8ClampedArray) => void;
  /** Entre o terreno e a nevoa: o que nao foi visto continua coberto. */
  pintar(pincel: CanvasRenderingContext2D, enquadro: Enquadro, estado: GameState): void;
}

export interface FonteDoMinimapa {
  readonly arte?: ArteDoMinimapa;
  readonly terreno: {
    readonly codigos: Uint8Array; readonly cores: readonly string[];
    readonly largura: number; readonly altura: number;
  };
  readonly tilePx: number;
  /** O footprint do predio em tiles, ou `null` para tipo sem tamanho. */
  caixaDoPredio(tipo: string, gx: number, gy: number): RetanguloEmTiles | null;
  /** O `worldView` da camera, ou `null` antes de a cena existir. */
  vista(): { readonly x: number; readonly y: number; readonly width: number; readonly height: number; readonly cantos?: readonly { x: number; z: number }[] } | null;
  centrarEm(tile: { readonly gx: number; readonly gy: number }): void;
  /** F-TELA-NEVOA — a cor e os alfas da nevoa (`configDoMapa.nevoa`). */
  readonly nevoa: CoresDaNevoa;
  /** MIG-THREE-SALA-EM-REDE — o lado desta maquina: a nevoa e a dele. Ausente, o do jogador do solo. */
  readonly lado?: number;
}

export interface Minimapa {
  atualizar(estado: GameState): void;
}

/** O menor lado, em px de minimapa, de um predio: 4x3 tiles num mapa de 128 dariam 2 px. */
const LADO_MINIMO_DO_PREDIO_PX = 3;
const COR_DA_VISTA = '#f4e4bc';

export function montarMinimapa(fonte: FonteDoMinimapa): Minimapa {
  const moldura = document.getElementById('minimapa');
  if (!moldura) throw new Error('minimapa: #minimapa nao existe no index.html');
  const canvas = document.createElement('canvas');
  canvas.className = 'mapa';
  canvas.dataset.campo = 'minimapa';
  const lugar = moldura.querySelector('.placeholder');
  if (lugar !== null) lugar.replaceWith(canvas);
  else moldura.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('minimapa: sem contexto 2d');
  const pincel: CanvasRenderingContext2D = ctx;

  // O terreno e fixo na partida: vai UMA vez para um canvas fora da tela, um px por tile.
  const { largura, altura } = fonte.terreno;
  const terreno = document.createElement('canvas');
  terreno.width = largura;
  terreno.height = altura;
  const fundo = pixelsDoTerreno(fonte.terreno);
  fonte.arte?.colorir?.(fundo);
  terreno.getContext('2d')?.putImageData(new ImageData(fundo, largura, altura), 0, 0);

  const lado = fonte.lado ?? LADO_DO_JOGADOR;
  let ultimo: GameState | null = null;
  const nevoa = document.createElement('canvas');
  nevoa.width = largura;
  nevoa.height = altura;
  const pixelsDaNevoa = new Uint8ClampedArray(largura * altura * 4);
  let estadoDaNevoa: GameState | null = null;
  let pontos: readonly PontoDaUnidade[] = [];
  const comNevoa = nevoaNaTela(window.location.search);
  let enquadro: Enquadro = enquadrar(largura, altura, { largura: 1, altura: 1 });

  function desenhar(): void {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    enquadro = enquadrar(largura, altura, { largura: w, altura: h });
    const e = enquadro;
    pincel.clearRect(0, 0, w, h);
    pincel.imageSmoothingEnabled = fonte.arte?.suave === true;
    pincel.drawImage(terreno, e.x0, e.y0, largura * e.pxPorTile, altura * e.pxPorTile);

    if (ultimo !== null) fonte.arte?.pintar(pincel, e, ultimo);

    // F-TELA-NEVOA: o escuro da nevoa por cima do terreno (um px por tile, repintado so quando o
    // estado muda), e o predio inimigo fora da vista nao entra
    if (ultimo !== null && ultimo !== estadoDaNevoa) {
      estadoDaNevoa = ultimo;
      texturaDaNevoa(ultimo, fonte.nevoa, { largura, altura }, pixelsDaNevoa, lado);
      nevoa.getContext('2d')?.putImageData(new ImageData(pixelsDaNevoa, largura, altura), 0, 0);
      pontos = unidadesNoMinimapa(ultimo, lado);
    }
    if (comNevoa) pincel.drawImage(nevoa, e.x0, e.y0, largura * e.pxPorTile, altura * e.pxPorTile);
    let predios = 0;
    let inimigos = 0;
    if (ultimo !== null) {
      const foraDaVista = prediosInimigosForaDaVista(ultimo, lado);
      for (const id of ultimo.predios.ordem) {
        const p = ultimo.predios.porId[id];
        const caixa = p === undefined ? null : fonte.caixaDoPredio(p.tipo, p.gx, p.gy);
        if (p === undefined || caixa === null || foraDaVista.has(id)) continue;
        if (p.lado !== lado) inimigos += 1;
        const r = retanguloNoMinimapa(caixa, e);
        const lw = Math.max(LADO_MINIMO_DO_PREDIO_PX, r.largura);
        const lh = Math.max(LADO_MINIMO_DO_PREDIO_PX, r.altura);
        pincel.fillStyle = corDoBando(p.lado);
        pincel.fillRect(Math.round(r.x + (r.largura - lw) / 2), Math.round(r.y + (r.altura - lh) / 2), Math.round(lw), Math.round(lh));
        predios += 1;
      }
    }

    // Mesma ordem do cartão de objetivos. Só os locais públicos do roteiro,
    // nunca a posição atual do adversário. Tropas ficam por cima dos números.
    if (fonte.arte && ultimo?.fase) {
      const lugares = roteiroDaFase(ultimo.fase.id)?.lugares ?? [];
      pincel.save();
      pincel.font = 'bold 13px sans-serif';
      pincel.textAlign = 'center';
      pincel.textBaseline = 'middle';
      pincel.lineWidth = 3;
      pincel.strokeStyle = '#2b160a';
      pincel.fillStyle = '#ffdb87';
      lugares.forEach((l, i) => {
        const x = Math.round(e.x0 + (l.gx + 0.5) * e.pxPorTile);
        const y = Math.round(e.y0 + (l.gy + 0.5) * e.pxPorTile);
        // Selo do roteiro sobre o papel. A borda clara se lê no breu e na areia.
        const raio = lugares.some((outro, j) => i !== j &&
          Math.hypot(outro.gx - l.gx, outro.gy - l.gy) * e.pxPorTile < 21) ? 6 : 9;
        pincel.beginPath();
        pincel.arc(x, y, raio, 0, Math.PI * 2);
        pincel.fillStyle = '#782e16';
        pincel.fill();
        pincel.lineWidth = 1.5;
        pincel.strokeStyle = '#ffda84';
        pincel.stroke();
        pincel.fillStyle = '#fff3cf';
        pincel.fillText(String(i + 1), x, y + 0.5);
      });
      pincel.restore();
    }

    // K-TELA-TROPA-NO-MINIMAPA: por cima das casas, que a tropa na vila tambem se ve
    const ponto = ladoDoPonto(e.pxPorTile);
    for (const u of pontos) {
      const r = retanguloNoMinimapa({ x0: u.gx, y0: u.gy, x1: u.gx + 1, y1: u.gy + 1 }, e);
      pincel.fillStyle = u.cor;
      pincel.fillRect(Math.round(r.x + (r.largura - ponto) / 2), Math.round(r.y + (r.altura - ponto) / 2), ponto, ponto);
    }

    const worldView = fonte.vista();
    if (worldView !== null) {
      const v = retanguloNoMinimapa(vistaEmTiles(worldView, fonte.tilePx), e);
      const cantos = worldView.cantos;
      const contorno = () => {
        if (!cantos?.length) {
          pincel.strokeRect(Math.round(v.x) + 0.5, Math.round(v.y) + 0.5, Math.round(v.largura), Math.round(v.altura));
          return;
        }
        pincel.beginPath();
        for (const canto of cantos) pincel.lineTo(e.x0 + canto.x * e.pxPorTile, e.y0 + canto.z * e.pxPorTile);
        pincel.closePath();
        pincel.stroke();
      };
      if (fonte.arte) {
        // Contorno sob o traço marfim, sem deslocar o retângulo da câmera.
        pincel.strokeStyle = '#2c190baa';
        pincel.lineWidth = fonte.arte.tracoDaVista + 2;
        contorno();
      }
      pincel.strokeStyle = COR_DA_VISTA;
      pincel.lineWidth = fonte.arte?.tracoDaVista ?? 1;
      contorno();
      canvas.dataset.vista = [v.x, v.y, v.largura, v.altura].map((n) => n.toFixed(1)).join(',');
    }
    // para o roteiro afirmar numero, e nao pixel da captura
    canvas.dataset.predios = String(predios);
    // F-TELA-NEVOA: quantos predios de outro lado o minimapa desenhou (so os que estao a vista)
    canvas.dataset.prediosInimigos = String(inimigos);
    canvas.dataset.unidades = String(pontos.length);
    canvas.dataset.pxPorTile = String(e.pxPorTile);
    canvas.dataset.x0 = String(e.x0);
    canvas.dataset.y0 = String(e.y0);
  }

  const quadro = (): void => {
    desenhar();
    window.requestAnimationFrame(quadro);
  };
  window.requestAnimationFrame(quadro);

  // clique ou arrasto: a camera vai para o tile sob o ponteiro
  let arrastando = false;
  const levar = (evento: PointerEvent): void => {
    fonte.centrarEm(tileDoMinimapa(evento.offsetX, evento.offsetY, enquadro, largura, altura));
  };
  canvas.addEventListener('pointerdown', (evento) => {
    if (evento.button !== 0) return;
    arrastando = true;
    canvas.setPointerCapture(evento.pointerId);
    levar(evento);
  });
  canvas.addEventListener('pointermove', (evento) => {
    if (arrastando) levar(evento);
  });
  const soltar = (): void => {
    arrastando = false;
  };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);

  return {
    atualizar(estado) {
      ultimo = estado;
    },
  };
}
