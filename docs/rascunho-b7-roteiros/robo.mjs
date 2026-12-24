// sonda: o jogador automatico nas fases pedidas, sem escrever em test-output
import { createRequire } from 'node:module';
const raiz = process.env.RAIZ ?? 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b1';
const { createServer } = createRequire(`${raiz}/package.json`)('vite');
const server = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const { criarFase, dadosDaFase } = await server.ssrLoadModule('/src/sim/fase.ts');
  const { jogar } = await server.ssrLoadModule('/tests/helpers/jogador-da-campanha.ts');
  const { motivoDaDerrota } = await server.ssrLoadModule('/src/sim/systems/fase.ts');
  const [id, teto, ...jogadores] = process.argv.slice(2);
  const dados = dadosDaFase(id);
  for (const j of jogadores) {
    const t = Date.now();
    const { corrida, estado } = jogar(criarFase(id, dados), j, Number(teto), dados);
    console.log(id, j, corrida.resultado, `${corrida.tick} ticks`, `meus ${corrida.militaresDoJogador} deles ${corrida.militaresInimigos} predios ${corrida.prediosInimigos}`, JSON.stringify(motivoDaDerrota(estado, dados)?.tipo ?? null), JSON.stringify(corrida.recusas), JSON.stringify(estado.fase.marcos), `${Date.now() - t} ms`);
  }
} finally { await server.close(); }
