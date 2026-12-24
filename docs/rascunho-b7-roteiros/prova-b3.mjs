import { createServer } from 'vite';
import path from 'node:path';
const raiz = path.resolve(process.argv[2]);
const v = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const m = (p) => v.ssrLoadModule(p);
const { criarRecorte, naVila } = await m('/src/three/sertao/recorte.ts');
const { canPlace } = await m('/src/sim/placement.ts');
const { step } = await m('/src/sim/tick.ts');
const { gameData } = await m('/src/sim/data/index.ts');
const { fileiraDaMira, reciboDoComando } = await m('/src/three/sertao/sinais/recibo.ts');
const s0 = step(criarRecorte(7), []);
for (const [x, y] of [[25, 36], [24, 35], [25, 35], [25, 34], [29, 36], [25, 37]]) { const t = naVila(x, y); console.log(x, y, JSON.stringify(canPlace(s0, 'bakery', t.gx, t.gy))); }
const doLado = (s, lado, ...tipos) => s.unidades.ordem.filter((id) => { const u = s.unidades.porId[id]; return u.lado === lado && tipos.includes(u.tipo); });
const tropa = doLado(s0, 0, 'militia', 'bowman', 'knight');
const campo = naVila(48, 44);
const ch = (l) => l.map((t) => `${t.gx},${t.gy}`).sort().join(' ');
for (const [dx, dy] of [[0, -90], [90, -90], [90, 0], [90, 90], [0, 90], [-90, 90], [-90, 0], [-90, -90]]) {
  const p = fileiraDaMira(s0, tropa, { tile: campo, de: { x: 1000, y: 1000 }, ate: { x: 1000 + dx, y: 1000 + dy } }, null, gameData);
  const d = step(s0, [{ type: 'MoveUnits', unidades: tropa, destino: campo, direcao: p.direcao }]);
  const alvos = tropa.map((id) => { const u = d.unidades.porId[id]; return u.fsmData.alvoTile ?? { gx: u.gx, gy: u.gy }; });
  console.log(p.direcao, ch(p.lugares) === ch(alvos) ? 'igual' : `DIFERE\n  tela  ${ch(p.lugares)}\n  regra ${ch(alvos)}`);
}
const cabras = doLado(s0, 0, 'militia');
const e2 = fileiraDaMira(s0, cabras, { tile: campo, de: { x: 0, y: 0 }, ate: { x: 90, y: 0 } }, 2, gameData);
console.log('colunas 2', JSON.stringify(e2.lugares), s0.grupos.lista.filter((g) => g.lado === 0).map((g) => [g.classe, g.membros.length]));
console.log(reciboDoComando(s0, { type: 'PlaceBlueprint', buildingId: 'bakery', ...naVila(25, 36) }));
await v.close();
