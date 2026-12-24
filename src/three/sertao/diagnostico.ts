// O que os roteiros e as medicoes leem. So conta o que a tela de fato fez; nenhuma peca do jogo depende daqui.
import type { Ferramenta } from '../../input/ferramenta';
import type { SelecaoMilitar } from '../../input/selecao-militar';
import type { Laco } from '../../laco';
import { publicarEstadoDebug } from '../../render/debug';
import type { Sessao } from '../../sessao';
import type { Command } from '../../sim/commands';
import { gameData } from '../../sim/data';
import { hashDoEstado } from '../../sim/hash-do-estado';
import type { GameState } from '../../sim/state';
import type { Palco } from './palco';
import type { VisaoLocal } from './ponte/visao-local';
import type { SomDaPartida } from './som';

export interface DiagnosticoDoSertao {
  readonly lado: number;
  readonly palco: Palco;
  estado(): GameState;
  hash(): string;
  enviar(comando: Command): void;
  substituir(estado: GameState): void;
  readonly laco: Laco;
  /** O que a visao local autoriza agora, para o roteiro conferir o sigilo. */
  autorizadas(): { readonly unidades: readonly string[]; readonly predios: readonly string[] };
  mapa(): { readonly id: string; readonly hash: string };
}

declare global {
  interface Window { __sertao?: DiagnosticoDoSertao }
}

export function ligarDiagnostico(o: {
  readonly sessao: Sessao; readonly enviar: (comando: Command) => void; readonly laco: Laco; readonly palco: Palco;
  readonly visao: VisaoLocal; readonly ferramenta: Ferramenta; readonly selecaoMilitar: SelecaoMilitar; readonly som: SomDaPartida;
}): void {
  const { sessao, laco, palco, visao } = o;
  const debug = publicarEstadoDebug({
    get pausado() { return laco.pausado; }, get velocidade() { return laco.velocidade; }, alfa: () => laco.alfa(),
    pausar: () => { laco.pausar(); }, retomar: () => { laco.retomar(); }, avancar: (n) => { laco.avancar(n); },
  });
  function espelhar(): void {
    const v = palco.vistaDaCamera();
    debug.tileSobMouse = palco.celulaSobOMouse;
    debug.camera = { scrollX: v.x, scrollY: v.y, zoom: palco.vista.pxPorCelula / gameData.terreno.tilePx };
    debug.selecaoMilitar = [...o.selecaoMilitar.ids];
    debug.ferramentaAtiva = o.ferramenta.modo === 'nenhum' ? null : o.ferramenta.predioAtivo ?? o.ferramenta.modo;
    debug.marcadorDeDestino = palco.destino;
    debug.tick = sessao.estado.tick;
    debug.pronto = palco.medidas.quadros > 0;
    requestAnimationFrame(espelhar);
  }
  requestAnimationFrame(espelhar);
  window.__sertao = {
    lado: visao.lado, palco, laco, enviar: o.enviar,
    estado: () => sessao.estado, hash: () => hashDoEstado(sessao.estado), substituir: (s) => { sessao.substituir(s); },
    autorizadas: () => ({ unidades: visao.filtrarUnidades(sessao.estado.unidades.ordem), predios: sessao.estado.predios.ordem.filter((id) => visao.predio(id)) }),
    mapa: () => ({ id: gameData.mapa.id, hash: gameData.mapa.hash }),
  };
  // os mesmos nomes das outras paginas: os roteiros da interface rodam sem mudar
  window.__cangacoPartida = {
    estadoSerializado: () => JSON.stringify(sessao.estado),
    mapa: () => ({ id: gameData.mapa.id, hash: gameData.mapa.hash }),
    terreno: (gx, gy) => gameData.mapa.legenda[gameData.mapa.linhas[gy]?.[gx] ?? ''] ?? null,
  };
  window.__cangacoSom = {
    contadores: () => ({ ...o.som.eventos.contadores(), fundo: o.som.fundo.contadores(), trabalho: o.som.trabalho.contadores(), vozes: o.som.vozes.contadores() }),
    trilha: () => o.som.trilha.inspecionar(),
  };
}
