// sonda do rascunho B7: as tres regras novas, sem vitest
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const raiz = 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b1';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const L = [];
const diz = (...x) => { L.push(x.map(String).join(' ')); console.log(...x); };
try {
  const { criarFase, dadosDaFase } = await server.ssrLoadModule('/src/sim/fase.ts');
  const { step } = await server.ssrLoadModule('/src/sim/tick.ts');
  const { motivoDaDerrota } = await server.ssrLoadModule('/src/sim/systems/fase.ts');
  const correr = (id, plano, ticks, nota) => {
    const dados = dadosDaFase(id);
    let s = criarFase(id, dados);
    const t0 = Date.now();
    for (let t = 1; t <= ticks && s.partida === undefined; t++) {
      s = step(s, plano(s, t, dados), dados);
      if (nota === 'rota cortada' && t % 40 === 0 && t > 780) { const us = s.unidades.ordem.map((i) => s.unidades.porId[i]); const vv = us.find((u) => u.lado === 1 && u.tipo === 'knight'); diz('   ', t, 'v', vv?.gx, vv?.gy, vv?.fsm, '| meus', us.filter((u) => u.lado === 0 && ['scout', 'axe_fighter'].includes(u.tipo)).map((u) => `${u.gx},${u.gy}${u.fsm.slice(0, 4)}`).join(' ')); }
      for (const e of s.events) if (e.type === 'phase-milestone') diz(`  ${nota} t${t} marco ${e.marco}`);
    }
    const v = s.unidades.ordem.map((i) => s.unidades.porId[i]).find((u) => u.lado === 1 && u.tipo === 'knight');
    diz(`${nota}: tick ${s.tick} fim ${s.partida?.fim ?? '-'} motivo ${JSON.stringify(motivoDaDerrota(s, dados))} fuga ${JSON.stringify(s.fase.fuga)} portao ${s.fase.portao} vicente ${v?.gx},${v?.gy} ${v?.fsm} ${Date.now() - t0} ms`);
    return s;
  };
  const ids = (s, tipos) => s.unidades.ordem.filter((i) => s.unidades.porId[i].lado === 0 && tipos.includes(s.unidades.porId[i].tipo));
  const qual = process.argv[2] ?? '7';
  if (qual === '7') {
    correr('fase-07-itabaiana', (s, t) => (t === 1 ? [{ type: 'MoveUnits', lado: 0, unidades: ids(s, ['militia', 'bowman', 'axe_fighter', 'scout']), destino: { gx: 82, gy: 60 } }] : []), 3000, 'frente');
    // a volta: os vaqueiros por fora, pelo norte, ate a saida; o resto pela frente depois
    correr('fase-07-itabaiana', (s, t) => {
      const fl = () => ids(s, ['scout', 'axe_fighter']);
      const m = (gx, gy, u = fl()) => [{ type: 'MoveUnits', lado: 0, unidades: u, destino: { gx, gy }, direcao: 6 }];
      if (t === 1) return m(60, 42);
      if (t === 330) return m(112, 42);
      if (t === 650) return m(125, 48);
      if (t === 800) return m(120, 60);
      if (t === 1000) return m(76, 60, ids(s, ['militia', 'bowman']));
      const f = s.fase.fuga;
      if (f?.momento === 'cercada' && t % 30 === 0) {
        const v = s.unidades.ordem.map((i) => s.unidades.porId[i]).find((u) => u.lado === 1 && u.tipo === 'knight');
        return [{ type: 'MoveUnits', lado: 0, unidades: ids(s, ['scout', 'axe_fighter']).slice(0, 1), destino: { gx: v.gx + 1, gy: v.gy } }];
      }
      return [];
    }, 4000, 'rota cortada');
  }
  if (qual === '9') {
    correr('fase-09-joao-pessoa', (s, t) => (t === 1 ? [{ type: 'MoveUnits', lado: 0, unidades: ids(s, ['militia', 'axe_fighter', 'bowman', 'crossbowman', 'lance_carrier', 'knight', 'sword_fighter', 'scout']), destino: { gx: 50, gy: 64 }, direcao: 2 }]
      : t === 760 ? [{ type: 'MoveUnits', lado: 0, unidades: ids(s, ['militia', 'axe_fighter', 'bowman', 'crossbowman', 'lance_carrier', 'knight', 'sword_fighter', 'scout']), destino: { gx: 70, gy: 64 }, direcao: 2 }] : []), 2400, 'portao');
  }
  if (qual === '10') correr('fase-10-cabedelo', () => [], 15100, 'parado');
} finally { writeFileSync('C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/marcos.txt', L.join('\n')); await server.close(); }
