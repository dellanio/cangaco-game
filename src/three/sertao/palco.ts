import { reflexoDaVila } from './mundo/reflexo';
// O palco: o canvas, a camera, o ponteiro e a ordem do quadro. Le a sessao e devolve intencoes (celula, unidade, caixa);
// quem transforma intencao em comando e `partida.ts`.
import { AgXToneMapping, Color, OrthographicCamera, PCFSoftShadowMap, Scene, WebGLRenderer } from 'three';
import type { Mesh, Object3D } from 'three';
import type { GameState } from '../../sim/state';
import type { EntradaDoMapa, PontoNoMundo } from '../../input/colocar';
import { atalhoDeId, casa } from '../../input/atalhos';
import type { Navegacao } from '../../input/navegacao';
import { gameData } from '../../sim/data';
import { posicaoDaUnidade } from '../../sim/selectors';
import type { Laco } from '../../laco';
import type { Ferramenta } from '../../input/ferramenta';
import type { Camada, Mao, Quadro, Recibo } from './nucleo/camada';
import { comCalma, ENFEITE, perfilDaPlaca } from './nucleo/perfil';
import type { EscolhaDePerfil, Perfil } from './nucleo/perfil';
import { pontosErradosNaPlaca, resumoDaCena } from './nucleo/resumo';
import { SEM_DESVIO } from './sinais/luta';
import { somarRecibo } from './sinais/recibo';
import type { VisaoLocal } from './ponte/visao-local';
import type { Acervo } from './acervo';
import { lembrarAjustesDeEnvio } from './materia/ajustes-de-envio';
import { criarMundo } from './mundo/mundo';
import type { Mundo } from './mundo/mundo';
import { montarAvisoNoChao, montarEtiqueta, montarPlacaDoLugar } from './interface/etiqueta';
import type { LugarNoMapa } from './interface/etiqueta';
import type { DesviosDaMarcha } from './sinais/luta';
import type { RecusaNoChao } from './sinais/previa';
import { criarProvisorio } from './provisorio';
import { aproximar, chaoSob, dentroDoMapa, INCLINACAO, INCLINACAO_INICIAL, NADA_COBERTO, noEixoDaVista, noPlano, projetar, PX_POR_CELULA, retanguloVisto } from './visao/camera';
import type { Coberto, PontoDaTela, Vista } from './visao/camera';

/** O mapa em pixels da entrada (`src/input/`), que conta em `tile_px` por celula. */
const PX = gameData.terreno.tilePx;
const ZOOM_POR_ENTALHE = 1.14;
/** Meia-largura e altura do corpo, em celulas, para o clique acertar a pessoa e nao o chao atras dela. */
const CORPO = { meio: 0.34, altura: 1 } as const;
const MIRA_MINIMA_PX = 11;

export interface OpcoesDoPalco {
  readonly acervo: Acervo;
  readonly pai: HTMLElement;
  readonly entrada: EntradaDoMapa;
  readonly navegacao: Navegacao;
  readonly laco: Laco;
  readonly visao: VisaoLocal;
  readonly ferramenta: Ferramenta;
  /** A tropa e o predio escolhidos, lidos na hora: sao estado de interface, donos em `src/input/`. */
  readonly tropa: () => readonly string[];
  readonly predioAberto: () => string | null;
  /** Os lugares da fileira que o arrasto do botao direito esta escolhendo. */
  readonly fileira: () => Mao['fileira'];
  /** Quem o botao direito atacaria se fosse apertado neste ponto. */
  readonly mirar: (tile: { readonly gx: number; readonly gy: number }, ponto: PontoNoMundo) => string | null;
  readonly centro: { readonly gx: number; readonly gy: number };
}

export interface MedidasDoQuadro { quadros: number; chamadas: number; triangulos: number; readonly cpuMs: number[] }

export interface Palco {
  atualizar(estado: GameState): void;
  reiniciar(): void;
  registrar(camada: Camada): () => void;
  unidadesNoPonto(p: PontoNoMundo): string[];
  unidadesNaCaixa(a: PontoNoMundo, b: PontoNoMundo): string[];
  vistaDaCamera(): { readonly x: number; readonly y: number; readonly width: number; readonly height: number; readonly cantos?: readonly { x: number; z: number }[] };
  centrarEm(tile: { readonly gx: number; readonly gy: number }): void;
  /** Quanto da janela a interface cobre em cada beira: a camera ganha essa folga alem da borda do mapa. */
  cobrir(beiras: Coberto): void;
  /** Leva a camera ao lugar e finca nele a placa com o nome, por uns segundos. */
  mostrarLugar(lugar: LugarNoMapa, panorama?: { x: number; z: number; px: number }): void;
  apagarLugar(): void;
  definirZoom(pxPorCelula: number, inclinacao?: number, azimute?: number): void;
  /** Soma tempo de jogo ao proximo quadro com o laco parado: a foto sai com a fumaca no ar e se repete igual. So para captura. */
  tempoDeFoto(ms: number): void;
  marcarDestino(tile: { readonly gx: number; readonly gy: number }): void;
  apagarDestino(): void;
  /** Troca o que a marca do destino desconta: recebe o guardado, devolve o novo. */
  desviarMarca(trocar: (atuais: DesviosDaMarcha) => DesviosDaMarcha): void;
  /** A ordem saiu da mao: o sinal dela entra no proximo quadro. */
  confirmar(recibo: Omit<Recibo, 'desdeMs'>): void;
  /** A regra disse nao: a recusa aparece em cima do lugar pedido. */
  recusar(r: RecusaNoChao): void;
  readonly avisoNoChao: string | null;
  readonly recibo: Recibo | null;
  readonly fileira: Mao['fileira'];
  readonly destino: Mao['destino'];
  readonly vista: Vista;
  readonly celulaSobOMouse: { readonly gx: number; readonly gy: number } | null;
  /** Pixel da JANELA onde o centro da celula aparece. */
  telaDaCelula(tile: { readonly gx: number; readonly gy: number }): PontoDaTela;
  celulaNaTela(x: number, y: number): { readonly gx: number; readonly gy: number } | null;
  readonly mundo: Mundo;
  readonly medidas: MedidasDoQuadro;
  /** So para diagnostico: memoria da placa e programas. Nada do jogo desenha por aqui. */
  readonly desenhista: WebGLRenderer;
  /** So para diagnostico: o que vai para a placa agora, em marcas que se comparam entre paginas. */
  resumo(): Record<string, string>;
  /** Pontos das texturas do chao que na placa sao diferentes daqui. Zero e o certo; -1 e a que nunca subiu. */
  chaoErradoNaPlaca(): readonly number[];
  readonly gpu: string;
  readonly mira: string | null;
  readonly perfil: Perfil;
  /** Troca o perfil com a partida aberta: nada recarrega. */
  usarPerfil(e: EscolhaDePerfil, calmo?: boolean): void;
  descartar(): void;
}

export function montarPalco(o: OpcoesDoPalco): Palco {
  const mapa = gameData.mapa;
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  lembrarAjustesDeEnvio(renderer.getContext() as WebGL2RenderingContext);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.info.autoReset = false;
  const canvas = renderer.domElement;
  canvas.dataset.palco = 'sertao';
  // sem `position`: um filho posicionado de #jogo passaria por cima da ajuda e roubaria o clique dela (src/ui/estilo.css)
  const moldura = document.createElement('div');
  moldura.style.cssText = 'display:grid;grid-template:100% / 100%;width:100%;height:100%;overflow:hidden';
  const vidro = document.createElement('div');
  vidro.style.cssText = 'grid-area:1/1;pointer-events:none;overflow:hidden;display:grid;align-items:start;justify-items:start';
  const caixaNaTela = document.createElement('div');
  caixaNaTela.dataset.caixaDeSelecao = '';
  caixaNaTela.style.cssText = 'grid-area:1/1;box-sizing:border-box;border:1.5px solid #F0FCFF;background:#F0FCFF1f';
  caixaNaTela.hidden = true;
  canvas.style.gridArea = '1/1';
  vidro.append(caixaNaTela);
  const etiqueta = montarEtiqueta(vidro);
  const aviso = montarAvisoNoChao(vidro);
  const placaDoLugar = montarPlacaDoLugar(vidro);
  moldura.append(canvas, vidro);
  o.pai.append(moldura);
  const cena = new Scene();
  cena.background = new Color('#2a221b');
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const mundo = criarMundo(cena, o.acervo);
  const reflexo = reflexoDaVila(cena, mundo.ambiente);
  const chao = mundo.alturas;
  const camera = new OrthographicCamera();
  const camadas = new Set<Camada>();
  const medidas: MedidasDoQuadro = { quadros: 0, chamadas: 0, triangulos: 0, cpuMs: [] };

  let vista: Vista = { x: o.centro.gx + 0.5, z: o.centro.gy + 0.5, pxPorCelula: PX_POR_CELULA.inicial, inclinacao: INCLINACAO_INICIAL, largura: 1, altura: 1 };
  let coberto: Coberto = NADA_COBERTO;
  let estado: GameState | null = null;
  let ponteiro: { clientX: number; clientY: number } | null = null;
  let arrastoDaCamera: { x: number; y: number } | null = null;
  let sobOMouse: { gx: number; gy: number } | null = null;
  let anterior = 0;
  let quadroPedido = 0;
  let descartado = false;
  let destino: Mao['destino'] = null;
  let desvios: DesviosDaMarcha = SEM_DESVIO;
  let deFoto = 0;
  let recibo: Recibo | null = null;
  let mira: string | null = null;
  /** De que mouse, estado, vista e tropa saiu a mira de agora: parado tudo isso, nao se pergunta de novo. */
  let miraLida: readonly unknown[] = [];
  let perfil: Perfil = 'alto';

  function posicionarCamera(nova: Vista): void {
    vista = dentroDoMapa(nova, mapa, coberto);
    const { x, z, pxPorCelula: px, largura, altura, inclinacao } = vista;
    camera.left = -largura / 2 / px; camera.right = largura / 2 / px;
    camera.top = altura / 2 / px; camera.bottom = -altura / 2 / px;
    const a = (inclinacao * Math.PI) / 180;
    const longe = 160;
    camera.near = 1; camera.far = longe * 2;
    const eixo = noEixoDaVista(vista, 0, Math.cos(a) * longe);
    camera.position.set(x + eixo.x, Math.sin(a) * longe, z + eixo.z);
    camera.lookAt(x, 0, z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function medir(): void {
    const largura = Math.max(1, moldura.clientWidth);
    const altura = Math.max(1, moldura.clientHeight);
    renderer.setSize(largura, altura);
    posicionarCamera({ ...vista, largura, altura });
  }
  const observador = new ResizeObserver(medir);
  observador.observe(moldura);
  medir();

  function local(e: { clientX: number; clientY: number }): PontoDaTela {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function alvo(e: { clientX: number; clientY: number }): { tile: { gx: number; gy: number }; ponto: PontoNoMundo } | null {
    const pos = local(e);
    if (pos.x < 0 || pos.y < 0 || pos.x >= vista.largura || pos.y >= vista.altura) return null;
    const p = chaoSob(vista, pos, chao.em, chao.faixa);
    if (p.x < 0 || p.z < 0 || p.x >= mapa.largura || p.z >= mapa.altura) return null;
    return { tile: { gx: Math.floor(p.x), gy: Math.floor(p.z) }, ponto: { x: p.x * PX, y: p.z * PX } };
  }
  function largarPonteiro(): void {
    arrastoDaCamera = null;
    ponteiro = null;
    sobOMouse = null;
    o.entrada.aoSairDoMapa();
  }
  function reverPonteiro(): void {
    sobOMouse = ponteiro === null || arrastoDaCamera !== null ? null : alvo(ponteiro)?.tile ?? null;
  }

  function reverMira(tropa: readonly string[]): void {
    const chave = [ponteiro, estado, vista, tropa.length, tropa[0], o.ferramenta.modo, arrastoDaCamera];
    if (chave.every((x, i) => x === miraLida[i])) return;
    miraLida = chave;
    const a = ponteiro === null || estado === null || tropa.length === 0 || arrastoDaCamera !== null || o.ferramenta.modo !== 'nenhum' ? null : alvo(ponteiro);
    mira = a === null ? null : o.mirar(a.tile, a.ponto);
    canvas.style.cursor = mira === null ? '' : 'crosshair';
  }

  const controle = new AbortController();
  const ouvir = { signal: controle.signal };
  canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); }, ouvir);
  canvas.addEventListener('pointerdown', (e) => {
    ponteiro = { clientX: e.clientX, clientY: e.clientY };
    if (e.button === 1 || o.navegacao.espacoApertado) {
      e.preventDefault();
      o.entrada.aoSairDoMapa();
      arrastoDaCamera = { x: e.clientX, y: e.clientY };
      return;
    }
    const a = alvo(e);
    if (a === null) return;
    // Uma caixa iniciada no mapa termina nele, mesmo quando a mesa cobre o ponto final.
    if (e.button === 0) canvas.setPointerCapture(e.pointerId);
    if (e.button === 2) o.entrada.aoClicarDireito(a.tile, a.ponto);
    else if (e.button === 0) o.entrada.aoClicar(a.tile, a.ponto, e.shiftKey);
    reverPonteiro();
  }, ouvir);
  canvas.addEventListener('pointermove', (e) => {
    ponteiro = { clientX: e.clientX, clientY: e.clientY };
    if (arrastoDaCamera !== null) {
      const de = noPlano(vista, local({ clientX: arrastoDaCamera.x, clientY: arrastoDaCamera.y }), 0);
      const ate = noPlano(vista, local(e), 0);
      posicionarCamera({ ...vista, x: vista.x + de.x - ate.x, z: vista.z + de.z - ate.z });
      arrastoDaCamera = { x: e.clientX, y: e.clientY };
      return;
    }
    const a = alvo(e);
    sobOMouse = a?.tile ?? null;
    if (a !== null) o.entrada.aoArrastar(a.tile, a.ponto);
  }, ouvir);
  canvas.addEventListener('pointerup', (e) => {
    ponteiro = { clientX: e.clientX, clientY: e.clientY };
    if (arrastoDaCamera !== null) { arrastoDaCamera = null; reverPonteiro(); return; }
    const a = alvo(e);
    if (a === null) { largarPonteiro(); return; }
    if (e.button === 2) o.entrada.aoSoltarDireito(a.ponto);
    else if (e.button === 0) o.entrada.aoSoltar(a.tile, a.ponto);
  }, ouvir);
  // Esc no meio do arrasto larga o gesto: a fileira some e soltar o botao depois nao manda ninguem
  const cancelar = atalhoDeId('cancelar');
  window.addEventListener('keydown', (e) => { if (cancelar !== undefined && casa(cancelar, e)) o.entrada.aoSairDoMapa(); }, ouvir);
  canvas.addEventListener('pointerleave', largarPonteiro, ouvir);
  canvas.addEventListener('lostpointercapture', (e) => {
    if (e.buttons !== 0) largarPonteiro();
  }, ouvir);
  canvas.addEventListener('pointercancel', largarPonteiro, ouvir);
  window.addEventListener('blur', largarPonteiro, ouvir);
  document.addEventListener('visibilitychange', () => { if (document.hidden) largarPonteiro(); }, ouvir);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    ponteiro = { clientX: e.clientX, clientY: e.clientY };
    posicionarCamera(aproximar(vista, local(e), vista.pxPorCelula * (e.deltaY < 0 ? ZOOM_POR_ENTALHE : 1 / ZOOM_POR_ENTALHE), chao.em, chao.faixa));
    reverPonteiro();
  }, { passive: false, ...ouvir });

  /** O pixel onde aparece o ponto do chao, ja com a altura do relevo. */
  const noChao = (x: number, z: number): PontoDaTela => projetar(vista, x, chao.em(x, z), z);
  /** Os pes de cada unidade autorizada, na tela. */
  function pesNaTela(): { id: string; pe: PontoDaTela }[] {
    if (estado === null) return [];
    const lista: { id: string; pe: PontoDaTela }[] = [];
    for (const id of estado.unidades.ordem) {
      const u = estado.unidades.porId[id];
      if (u === undefined || !o.visao.unidade(id)) continue;
      const q = posicaoDaUnidade(estado, u);
      const c = mundo.gente.vivos.get(id);
      const a = o.laco.alfa();
      const dx = c && c.jeito !== 'civil' ? c.dx0 + a * (c.dx1 - c.dx0) : 0;
      const dz = c && c.jeito !== 'civil' ? c.dz0 + a * (c.dz1 - c.dz0) : 0;
      lista.push({ id, pe: noChao(q.gx + 0.5 + dx, q.gy + 0.5 + dz) });
    }
    return lista;
  }
  function desenharCaixa(caixa: Mao['caixa']): void {
    caixaNaTela.hidden = caixa === null;
    if (caixa === null) return;
    const a = noChao(caixa.a.x / PX, caixa.a.y / PX);
    const b = noChao(caixa.b.x / PX, caixa.b.y / PX);
    Object.assign(caixaNaTela.style, {
      marginLeft: `${Math.min(a.x, b.x)}px`, marginTop: `${Math.min(a.y, b.y)}px`,
      width: `${Math.abs(a.x - b.x)}px`, height: `${Math.abs(a.y - b.y)}px`,
    });
  }
  const altoNaTela = (): number => CORPO.altura * Math.cos((vista.inclinacao * Math.PI) / 180) * vista.pxPorCelula;

  /** Manda tudo para a placa antes do primeiro quadro: programa, malha e textura de cada familia, com zero copias. Assim a primeira
   *  poeira ou a primeira chuva nao engasga a partida, e a placa guarda o mesmo tanto em toda partida. */
  function aquecer(): void {
    const apagadas: Object3D[] = [];
    cena.traverse((m) => { if ((m as Mesh).isMesh && !m.visible) { m.visible = true; apagadas.push(m); } });
    renderer.render(cena, camera);
    for (const m of apagadas) m.visible = false;
  }

  function quadro(agora: number): void {
    if (descartado) return;
    const comeco = performance.now();
    const passou = anterior === 0 ? 0 : Math.min(agora - anterior, 100);
    anterior = agora;
    const andar = o.navegacao.avancar(passou);
    if (andar.dx !== 0 || andar.dy !== 0) {
      // a tecla anda em celulas por segundo na abertura; perto anda menos chao, longe anda mais
      const fator = PX_POR_CELULA.inicial / vista.pxPorCelula / PX;
      const d = noEixoDaVista(vista, andar.dx * fator, andar.dy * fator);
      posicionarCamera({ ...vista, x: vista.x + d.x, z: vista.z + d.z });
      reverPonteiro();
    }
    const tropa = o.visao.filtrarUnidades(o.tropa());
    reverMira(tropa);
    const mao: Mao = {
      ferramenta: o.ferramenta, trecho: o.entrada.trecho(), caixa: o.entrada.caixa(), celula: sobOMouse,
      tropa, predioAberto: o.predioAberto(), destino, fileira: o.fileira(), recibo, mira, desvios,
    };
    desenharCaixa(mao.caixa);
    const q: Quadro = {
      agoraMs: agora, deltaMs: passou, deltaDoJogoMs: (o.laco.pausado ? 0 : passou * o.laco.velocidade) + deFoto, fracao: o.laco.alfa(), vista, camera, mao,
    };
    deFoto = 0;
    for (const camada of camadas) camada.desenhar(q);
    const previa = mundo.sinais.previa;
    if (previa === null) etiqueta.mostrar(null, 0, 0);
    else {
      // presa na borda de baixo do lote (ou da ultima celula do trecho), sem tapar a porta
      const [largo, fundo] = gameData.predios.find((p) => p.id === previa.predio)?.tamanho ?? [1, 1];
      const c = previa.celulas.at(-1)!;
      const p = noChao(c.gx + largo! / 2, c.gy + fundo! + (previa.predio === null ? 0.15 : 0.85));
      etiqueta.mostrar(previa, p.x, p.y);
    }
    aviso.quadro(agora, noChao);
    placaDoLugar.quadro(agora, noChao);
    if (medidas.quadros === 0) aquecer();
    renderer.info.reset();
    reflexo.desenhar(renderer, camera);
    renderer.render(cena, camera);
    medidas.quadros += 1;
    medidas.chamadas = renderer.info.render.calls;
    medidas.triangulos = renderer.info.render.triangles;
    medidas.cpuMs.push(performance.now() - comeco);
    if (medidas.cpuMs.length > 7200) medidas.cpuMs.shift();
    quadroPedido = requestAnimationFrame(quadro);
  }

  const contexto = renderer.getContext();
  const info = contexto.getExtension('WEBGL_debug_renderer_info');
  const gpu = info === null ? 'desconhecida' : String(contexto.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const palco: Palco = {
    atualizar(novo) {
      const antes = estado;
      estado = novo;
      o.visao.sincronizar(novo);
      for (const camada of camadas) camada.sincronizar(antes, novo, o.visao);
    },
    reiniciar() {
      if (vista.azimute || vista.inclinacao !== INCLINACAO_INICIAL) posicionarCamera({ ...vista, azimute: 0, inclinacao: INCLINACAO_INICIAL });
      estado = null;
      destino = null;
      desvios = SEM_DESVIO;
      recibo = null;
      mira = null;
      miraLida = [];
      aviso.apagar();
      placaDoLugar.apagar();
      largarPonteiro();
      o.visao.reiniciar();
      for (const camada of camadas) camada.reiniciar();
    },
    registrar(camada) {
      camadas.add(camada);
      if (estado !== null) camada.sincronizar(null, estado, o.visao);
      return () => { if (camadas.delete(camada)) camada.descartar(); };
    },
    unidadesNoPonto(p) {
      const mira = noChao(p.x / PX, p.y / PX);
      const alto = altoNaTela();
      const meio = Math.max(MIRA_MINIMA_PX, CORPO.meio * vista.pxPorCelula);
      const achadas: { id: string; d: number }[] = [];
      for (const { id, pe } of pesNaTela()) {
        const dx = Math.abs(mira.x - pe.x);
        const dy = mira.y - (pe.y - alto / 2);
        if (dx <= meio && Math.abs(dy) <= alto / 2 + 4) achadas.push({ id, d: dx * dx + dy * dy });
      }
      return achadas.sort((a, b) => a.d - b.d).map((a) => a.id);
    },
    unidadesNaCaixa(a, b) {
      const p = noChao(a.x / PX, a.y / PX);
      const q = noChao(b.x / PX, b.y / PX);
      const [x0, x1] = [Math.min(p.x, q.x), Math.max(p.x, q.x)];
      const [y0, y1] = [Math.min(p.y, q.y), Math.max(p.y, q.y)];
      const meio = altoNaTela() / 2;
      return pesNaTela().filter(({ pe }) => pe.x >= x0 && pe.x <= x1 && pe.y - meio >= y0 && pe.y - meio <= y1).map(({ id }) => id);
    },
    vistaDaCamera() {
      const r = retanguloVisto(vista);
      const cantos = vista.azimute ? [
        noPlano(vista, { x: 0, y: 0 }, 0), noPlano(vista, { x: vista.largura, y: 0 }, 0),
        noPlano(vista, { x: vista.largura, y: vista.altura }, 0), noPlano(vista, { x: 0, y: vista.altura }, 0),
      ] : [];
      return { cantos, x: r.x0 * PX, y: r.z0 * PX, width: (r.x1 - r.x0) * PX, height: (r.z1 - r.z0) * PX };
    },
    cobrir(beiras) { coberto = beiras; posicionarCamera(vista); },
    centrarEm(tile) {
      // A centralização programática não precisa da folga usada ao arrastar.
      // Guarda também a faixa de transição entre o chão e a borda do mapa.
      const margem = Math.min(mapa.largura / 2, vista.largura / (2 * vista.pxPorCelula) + 1);
      const x = Math.min(mapa.largura - margem, Math.max(margem, tile.gx + 0.5));
      posicionarCamera({ ...vista, x, z: tile.gy + 0.5 });
      reverPonteiro();
    },
    mostrarLugar(lugar, panorama) {
      if (panorama) {
        posicionarCamera({ ...vista, x: panorama.x, z: panorama.z, pxPorCelula: panorama.px, azimute: 0, inclinacao: 52 });
        reverPonteiro();
      } else palco.centrarEm(lugar);
      placaDoLugar.fincar(lugar, performance.now(), !!panorama);
    },
    apagarLugar() { placaDoLugar.apagar(); },
    definirZoom(px, inclinacao = vista.inclinacao, azimute = vista.azimute ?? 0) {
      posicionarCamera({ ...vista, azimute, inclinacao: Math.min(INCLINACAO.max, Math.max(INCLINACAO.min, inclinacao)),
        pxPorCelula: Math.min(PX_POR_CELULA.max, Math.max(PX_POR_CELULA.min, px)) }); },
    tempoDeFoto(ms) { deFoto += ms; },
    marcarDestino(tile) { destino = { gx: tile.gx, gy: tile.gy, desdeMs: performance.now() }; },
    apagarDestino() { destino = null; },
    desviarMarca(trocar) { desvios = trocar(desvios); },
    confirmar(novo) { recibo = somarRecibo(recibo, novo, performance.now()); },
    recusar(r) {
      const agoraMs = performance.now();
      aviso.avisar(r, agoraMs);
      recibo = { tipo: 'plantar', tropa: [], alvo: null, lote: { ...r.lote, cabe: false }, desdeMs: agoraMs };
    },
    get avisoNoChao() { return aviso.texto; },
    get recibo() { return recibo; },
    get fileira() { return o.fileira(); },
    get destino() { return destino; },
    desenhista: renderer,
    resumo: () => resumoDaCena(cena, mundo.ambiente, mundo.chaoPintado()),
    chaoErradoNaPlaca: () => mundo.chaoPintado().map((t) => pontosErradosNaPlaca(renderer, t)),
    get vista() { return vista; },
    get celulaSobOMouse() { return sobOMouse; },
    telaDaCelula(tile) {
      const r = canvas.getBoundingClientRect();
      const p = noChao(tile.gx + 0.5, tile.gy + 0.5);
      return { x: p.x + r.left, y: p.y + r.top };
    },
    celulaNaTela(x, y) { return alvo({ clientX: x, clientY: y })?.tile ?? null; },
    mundo,
    medidas,
    gpu,
    get mira() { return mira; },
    get perfil() { return perfil; },
    usarPerfil(e, calmo = false) {
      perfil = e === 'automatico' ? perfilDaPlaca(gpu) : e;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, ENFEITE[perfil].densidade));
      mundo.enfeitar(comCalma(ENFEITE[perfil], calmo));
      medir();
    },
    descartar() {
      descartado = true;
      cancelAnimationFrame(quadroPedido);
      controle.abort();
      observador.disconnect();
      for (const camada of camadas) camada.descartar();
      camadas.clear();
      reflexo.descartar();
      renderer.dispose();
      moldura.remove();
    },
  };
  palco.registrar(mundo);
  palco.registrar(criarProvisorio(cena, mundo));
  quadroPedido = requestAnimationFrame(quadro);
  return palco;
}
