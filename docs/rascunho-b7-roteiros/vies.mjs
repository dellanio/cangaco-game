import { createServer } from 'file:///D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja/node_modules/vite/dist/node/index.js';
const server = await createServer({ root: process.argv[2], configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
const m = (p) => server.ssrLoadModule(p);
const { tropasFrenteAFrente, lutarAteOFim } = await m('/tests/helpers/batalha-ate-o-fim.ts');
const N = Number(process.argv[3] ?? 12);
for (const tipo of (process.argv[4] ?? 'militia,bowman,lance_carrier,scout').split(',')) {
  for (const troca of [false]) {
    let v0 = 0, v1 = 0, saldo = 0;
    for (let k = 0; k < N; k++) {
      let s = tropasFrenteAFrente(20, [tipo]);
      s = { ...s, rng: { seed: k, cursor: (k * 2654435761 + 12345) | 0 } };
      if (troca) { const porId = {}; for (const id of s.unidades.ordem) porId[id] = { ...s.unidades.porId[id], lado: 1 - s.unidades.porId[id].lado }; s = { ...s, unidades: { ...s.unidades, porId } }; }
      const f = lutarAteOFim(s, 6000); if (f.vencedor === 0) v0++; else if (f.vencedor === 1) v1++; saldo += f.vivos[0] - f.vivos[1];
    }
    console.log(tipo.padEnd(14), troca ? 'lado 0 no sul  ' : 'lado 0 no norte', 'vitorias 0:', v0, '1:', v1, 'saldo medio', (saldo / N).toFixed(1));
  }
}
await server.close();
