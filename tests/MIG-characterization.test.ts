import { expect, it } from 'vitest';
import { estadoNovo } from '../src/escolha-da-partida';
import { criarSessao } from '../src/sessao';
import type { Command } from '../src/sim/commands';
import ref from './fixtures/MIG-ciclo-referencia.json';
it('MIG-A: menu seed e dez estados integrais da referencia Phaser', () => {
 const s = criarSessao(estadoNovo({modo:'escaramuca'}));
 expect(s.estado).toEqual(ref.dumps[0]!.estado);
 for(let t=1;t<=2400;t++) {
  for(const c of ref.comandos.find(e=>e.tick===t)?.comandos??[]) s.enviar(c as Command);
  s.passo(); const d=ref.dumps.find(d=>d.tick===t);
  if(d) expect(s.estado, `tick ${t}: estado, RNG e eventos`).toEqual(d.estado);
 }
}, 20_000); // timeout so contra travar (CLAUDE.md §8); estourava 5 s sob a suite inteira
