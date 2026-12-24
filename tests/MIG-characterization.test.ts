import { expect, it } from 'vitest';
import { estadoNovo } from '../src/escolha-da-partida';
import { criarSessao } from '../src/sessao';
import type { Command } from '../src/sim/commands';
import { gameData } from '../src/sim/data';
import type { GameState } from '../src/sim/state';
import publicada from './fixtures/MIG-ciclo-referencia.json';
import { deslocar, estadoTransladado } from './helpers/fixture-save-transladado';
// A referencia foi gravada no mundo versionado; na corrida transladada ela anda de +K com ele (K-TERRENO-MUNDO-DESLOCADO).
// Os estados do 1000 em diante foram regravados em K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA (PROGRESS, 2026-12-24): no 758 um obreiro cortava a quina do armazem.
const versionado = process.env['CANGACO_MUNDO_VERSIONADO'];
const mundo = versionado === undefined ? null : JSON.parse(versionado) as { k: number; largura: number; altura: number };
const ref = mundo === null ? publicada : {
 ...publicada, comandos: deslocar(publicada.comandos, mundo.k) as typeof publicada.comandos,
 dumps: publicada.dumps.map(d => ({ ...d, estado: estadoTransladado(d.estado, mundo, gameData.mapa, mundo.k) })),
};
// K-COMBATE-GRUPO-PERMANENTE: os bandos nasceram depois da referencia. Sem eles, o estado e o mesmo de antes: nesta partida ninguem manda tropa
const semBandos = (e: GameState): Omit<GameState, 'grupos'> => { const { grupos, ...resto } = e; expect(grupos).toBeDefined(); return resto; };
it('MIG-A: menu seed e dez estados integrais da referencia Phaser', () => {
 const s = criarSessao(estadoNovo({modo:'escaramuca'}));
 expect(s.estado).toEqual(ref.dumps[0]!.estado);
 for(let t=1;t<=2400;t++) {
  for(const c of ref.comandos.find(e=>e.tick===t)?.comandos??[]) s.enviar(c as Command);
  s.passo(); const d=ref.dumps.find(d=>d.tick===t);
  if(d) expect(semBandos(s.estado), `tick ${t}: estado, RNG e eventos`).toEqual(d.estado);
 }
}, 20_000); // timeout so contra travar (CLAUDE.md §8); estourava 5 s sob a suite inteira
