// O som da pagina nova: as camadas neutras de `src/render/` (som, fundo, trabalho) com os arquivos de `assets/sons/`,
// resolvidos por um glob proprio. O nome do arquivo e o id do som.
import { gameData } from '../../sim/data';
import type { GameState } from '../../sim/state';
import { criarFundoSonoro } from '../../render/fundo-sonoro';
import type { DadosDoFundo, FundoSonoro, VistaEmTiles } from '../../render/fundo-sonoro';
import { criarCamadaDeSom } from '../../render/som';
import type { CamadaDeSom, TabelaDeSom } from '../../render/som';
import { criarSomDoTrabalho } from '../../render/som-do-trabalho';
import type { DadosDoTrabalho, SomDoTrabalho } from '../../render/som-do-trabalho';
import { criarTocadorDeFaixasDoNavegador, criarTocadorDeLacoDoNavegador, criarTocadorDeVozesDoNavegador, criarTocadorDoNavegador } from '../../render/tocador-de-som';
import { criarVozes } from '../../render/vozes';
import type { Vozes } from '../../render/vozes';
import { canalDoSom, volumeEfetivo } from '../../preferencias-de-som';
import type { PreferenciasVivas } from '../../preferencias-de-som';
import type { VisaoLocal } from './ponte/visao-local';
import tabelaDeSom from '../../../data/som.json';

const arquivos = import.meta.glob('../../../assets/sons/**/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const urls: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(arquivos).map(([caminho, url]) => [caminho.replace(/^.*\/([^/]+)\.mp3$/, '$1'), url]),
);

export interface SomDaPartida {
  readonly eventos: CamadaDeSom;
  readonly fundo: FundoSonoro;
  readonly trabalho: SomDoTrabalho;
  readonly trilha: ReturnType<typeof criarTocadorDeFaixasDoNavegador>;
  readonly vozes: Vozes;
  quadro(agoraMs: number, estado: GameState, vista: VistaEmTiles | null): void;
  reiniciar(): void;
}

/** So soa o que o lado da pagina pode saber: o martelo da vila que ninguem achou entregaria onde ela fica. */
export function montarSom(preferencias: PreferenciasVivas | null, visao: Pick<VisaoLocal, 'lado' | 'conhecido'>): SomDaPartida {
  const tabela = tabelaDeSom as TabelaDeSom;
  const disponiveis = new Set(Object.keys(urls));
  const volume = (id: string): number => (preferencias === null ? 1 : volumeEfetivo(preferencias.atual, canalDoSom(tabela.sons, id)));
  const trilha = criarTocadorDeFaixasDoNavegador(urls);
  const vozes = criarVozes(tabelaDeSom.vozes);
  const eventos = criarCamadaDeSom(tabela, disponiveis, criarTocadorDoNavegador(urls, vozes), volume, visao.lado);
  const fundo = criarFundoSonoro({
    dados: tabelaDeSom as DadosDoFundo, disponiveis, tocador: criarTocadorDeLacoDoNavegador(urls), tocadorDaTrilha: trilha,
    volume, pedir: (id, tile) => { eventos.pedir(id, tile); }, tickMs: gameData.tempo.tickMs, lado: visao.lado,
  });
  const trabalho = criarSomDoTrabalho({
    dados: (tabelaDeSom as unknown as { trabalho: DadosDoTrabalho }).trabalho, raioTiles: tabela.distancia?.raioTiles ?? 0,
    disponiveis, tocador: criarTocadorDeVozesDoNavegador(urls), volume,
  });
  return {
    eventos, fundo, trabalho, trilha, vozes,
    quadro(agoraMs, estado, vista) {
      const centro = vista === null ? null : { gx: (vista.x0 + vista.x1) / 2, gy: (vista.y0 + vista.y1) / 2 };
      fundo.quadro(agoraMs, estado, vista);
      eventos.quadro(centro);
      trabalho.quadro(visao.conhecido.ler(estado), centro);
    },
    reiniciar() { eventos.reiniciar(); fundo.reiniciar(); },
  };
}
