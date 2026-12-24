import sys,os; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from ed import ed
os.chdir(sys.argv[1])
ed('src/three/sertao/interface/etiqueta.ts',[("export interface Etiqueta { mostrar(","""export const PLACA_DO_LUGAR_MS = 6000;
export interface LugarNoMapa { readonly nome: string; readonly gx: number; readonly gy: number }
export interface PlacaDoLugar { fincar(l: LugarNoMapa, agoraMs: number): void; quadro(agoraMs: number, onde: (x: number, z: number) => { readonly x: number; readonly y: number }): void; apagar(): void; readonly nome: string | null }

/** K-TELA-ROTEIRO-DA-CAMPANHA — a placa que o botao do lugar finca no ponto dele: no escuro da nevoa, e ela que diz onde se chegou. So o nome. */
export function montarPlacaDoLugar(vidro: HTMLElement): PlacaDoLugar {
  const caixa = document.createElement('div');
  caixa.dataset.placaDoLugar = '';
  caixa.hidden = true;
  caixa.setAttribute('role', 'status');
  const tabua = caixa.appendChild(document.createElement('b'));
  vidro.append(caixa);
  let atual: { l: LugarNoMapa; ate: number } | null = null;
  const apagar = (): void => { atual = null; caixa.hidden = true; };
  return {
    get nome() { return atual === null ? null : atual.l.nome; },
    apagar,
    fincar(l, agoraMs) { atual = { l, ate: agoraMs + PLACA_DO_LUGAR_MS }; tabua.textContent = l.nome; caixa.hidden = false; },
    quadro(agoraMs, onde) {
      if (atual === null) return;
      if (agoraMs > atual.ate) { apagar(); return; }
      const p = onde(atual.l.gx + 0.5, atual.l.gy + 0.5);
      caixa.style.marginLeft = `${Math.round(p.x - caixa.offsetWidth / 2)}px`; caixa.style.marginTop = `${Math.round(p.y - caixa.offsetHeight)}px`;
    },
  };
}

export interface Etiqueta { mostrar(""")])
ed('src/three/sertao/palco.ts',[
("import { montarAvisoNoChao, montarEtiqueta } from './interface/etiqueta';\n","import { montarAvisoNoChao, montarEtiqueta, montarPlacaDoLugar } from './interface/etiqueta';\nimport type { LugarNoMapa } from './interface/etiqueta';\n"),
("  centrarEm(tile: { readonly gx: number; readonly gy: number }): void;\n","  centrarEm(tile: { readonly gx: number; readonly gy: number }): void;\n  /** Leva a camera ao lugar e finca nele a placa com o nome, por uns segundos. */\n  mostrarLugar(lugar: LugarNoMapa): void;\n"),
("  const aviso = montarAvisoNoChao(vidro);\n","  const aviso = montarAvisoNoChao(vidro);\n  const placaDoLugar = montarPlacaDoLugar(vidro);\n"),
("    aviso.quadro(agora, noChao);\n","    aviso.quadro(agora, noChao);\n    placaDoLugar.quadro(agora, noChao);\n"),
("      aviso.apagar();\n","      aviso.apagar();\n      placaDoLugar.apagar();\n"),
("    centrarEm(tile) { posicionarCamera({ ...vista, x: tile.gx + 0.5, z: tile.gy + 0.5 }); reverPonteiro(); },\n","    centrarEm(tile) { posicionarCamera({ ...vista, x: tile.gx + 0.5, z: tile.gy + 0.5 }); reverPonteiro(); },\n    mostrarLugar(lugar) { palco.centrarEm(lugar); placaDoLugar.fincar(lugar, performance.now()); },\n")])
ed('src/three/sertao/partida.ts',[
("    aoVerLugar(lugar) { palco.centrarEm(lugar); },\n","    aoVerLugar(lugar) { palco.mostrarLugar(lugar); },\n"),
("    falas.noCanto(falasDoPasso(s));\n","    // acabou: quem fala agora e o fim. A fala deste passo continua em reler\n    if (s.partida === undefined) falas.noCanto(falasDoPasso(s)); else falas.calarCanto();\n")])
ed('src/ui/falas.ts',[
("  noCanto(falas: readonly Fala[]): void;\n","  noCanto(falas: readonly Fala[]): void;\n  /** Tira a fala do canto e a fila dela. */\n  calarCanto(): void;\n"),
("""    reiniciar() {
      if (aoFim !== null) fechar();
      fila = [];
      proximaDoCanto();
    },""","""    calarCanto,
    reiniciar() {
      if (aoFim !== null) fechar();
      calarCanto();
    },"""),
("""  return {
    abrir(novas""","""  function calarCanto(): void { fila = []; proximaDoCanto(); }

  return {
    abrir(novas""")])
ed('src/ui/estilo.css',[("/* A cena final: so o mapa, a chuva e as falas. */","""/* A placa fincada no lugar da fase: tabua de papel num pau. O ponto dela e o pe do pau. */
[data-placa-do-lugar] { grid-area: 1/1; pointer-events: none; white-space: nowrap; }
[data-placa-do-lugar] b {
  display: block; padding: 6px 14px; color: var(--tinta); font: 400 15px/1.2 var(--fonte-display);
  background-color: var(--papel); background-image: var(--grao); border: var(--traco) solid var(--tinta); box-shadow: 3px 3px 0 var(--terracota);
}
[data-placa-do-lugar]::after { content: ''; display: block; width: 6px; height: 24px; margin: 0 auto; background: var(--madeira-clara); border: solid var(--tinta); border-width: 0 1.5px 1.5px; }
[data-placa-do-lugar][hidden] { display: none; }

/* A cena final: so o mapa, a chuva e as falas. */""")])
