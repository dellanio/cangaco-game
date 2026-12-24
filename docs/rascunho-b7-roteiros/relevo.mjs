import { createServer } from 'vite';
import { writeFileSync, readdirSync, readFileSync } from 'node:fs';
const raiz = process.cwd();
const v = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { criarAlturas } = await v.ssrLoadModule('/src/three/sertao/mundo/alturas.ts');
const { terrenoIndexado, TERRENOS_DE_MAPA } = await v.ssrLoadModule('/src/sim/mapa.ts');
const { dadosDaFase } = await v.ssrLoadModule('/src/sim/fase.ts');
const { dadosDaSala, MAPAS_DE_SALA } = await v.ssrLoadModule('/src/sim/mapas-de-sala.ts');
const { gameData, rawGameData } = await v.ssrLoadModule('/src/sim/data/index.ts');
const tm = await v.ssrLoadModule('/src/sim/data/types.ts');
const nomes = TERRENOS_DE_MAPA ?? tm.TERRENOS_DE_MAPA ?? (await v.ssrLoadModule('/src/render/mapa.ts')).terrenoDeRender.tipos;
const { tipoDoTile } = await v.ssrLoadModule('/src/sim/mapa.ts');
const casos = [['livre', gameData], ...readdirSync('data/campanha').filter((f) => /^fase-/.test(f)).map((f) => [f.replace('.json', ''), dadosDaFase(JSON.parse(readFileSync(`data/campanha/${f}`, 'utf8')).id)]), ...MAPAS_DE_SALA.map((m) => [m.id, dadosDaSala(m.id)])];
const saida = [];
for (const [nome, dados] of casos) {
  const { largura, altura, id } = dados.mapa;
  const codigos = new Uint8Array(largura * altura);
  for (let z = 0; z < altura; z += 1) for (let x = 0; x < largura; x += 1) codigos[z * largura + x] = Math.max(0, nomes.indexOf(tipoDoTile(x, z, dados)));
  const t0 = Date.now();
  const a = criarAlturas(id, codigos, largura, altura, (t) => nomes.indexOf(t));
  const ms = Date.now() - t0;
  let pior = 0; let onde = '';
  const passa = (x, z) => { const t = nomes[codigos[z * largura + x]]; return t !== 'agua' && t !== 'montanha' && t !== 'rocha'; };
  for (let z = 1; z < altura - 1; z += 1) for (let x = 1; x < largura - 1; x += 1) {
    if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dz]) => passa(x + dx, z + dz))) continue;
    const h = [a.em(x, z), a.em(x + 1, z), a.em(x, z + 1), a.em(x + 1, z + 1)];
    const d = Math.max(...h) - Math.min(...h); if (d > pior) { pior = d; onde = `${x},${z}`; }
  }
  saida.push({ nome, id, largura, altura, min: +a.faixa.min.toFixed(2), max: +a.faixa.max.toFixed(2), degrauPorCelula: +pior.toFixed(3), onde, ms });
  const h = new Float32Array(a.nx * a.nz); for (let j = 0; j < a.nz; j += 1) for (let i = 0; i < a.nx; i += 1) h[j * a.nx + i] = a.em(i / 2, j / 2);
  writeFileSync(`test-output/relevo-${nome}.bin`, Buffer.from(h.buffer)); writeFileSync(`test-output/relevo-${nome}.txt`, `${a.nx} ${a.nz}`);
}
console.table(saida); await v.close();
