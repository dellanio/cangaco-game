// Oráculo determinístico MIG-B; só lê sim/data e grava evidência da migração.
const fs = require('node:fs');
const ts = require('typescript');
const path = require('node:path');
const root = path.resolve('.');
require.extensions['.ts'] = (m, file) => {
  const source = fs.readFileSync(file, 'utf8');
  m._compile(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, file);
};
const { criarEscaramuca } = require(root + '/src/sim/cenario.ts');
const { step } = require(root + '/src/sim/tick.ts');
const { aberturaDaFaseA, comandosNoTick, criarMedidor } = require(root + '/tests/helpers/abertura.ts');
let state = criarEscaramuca(20260920);
const geometry = aberturaDaFaseA(state);
const meter = criarMedidor(state, geometry);
const turns = [], dumps = [];
for (let i = 0; i < 2400; i++) {
  const commands = comandosNoTick(state, geometry, i);
  if (commands.length) turns.push({ tick: i + 1, comandos: commands });
  state = step(state, commands);
  meter.observar(state);
  if ([1, 600, 1156, 1600, 1853, 2400].includes(state.tick)) dumps.push({ tick: state.tick, estado: state });
}
const result = meter.resultado();
if (result.marcos['primeira-entrega:stone'] !== 1853) throw new Error('marco de pedra divergiu de MIG-B');
fs.mkdirSync('../40-verificacao/migracao/build', { recursive: true });
fs.writeFileSync('../40-verificacao/migracao/build/pedra-oraculo.json', JSON.stringify({ seed: 20260920, geometry, turns, dumps, result }, null, 2));
console.log('MIG-B: oráculo real gerado, pedra no armazém em', result.marcos['primeira-entrega:stone']);
