// I-TERRENO-CAATINGA-DAS-FASES — adensa a vegetacao das fases ralas da campanha com moitas de caatinga
// (arvores do `mapa.recursos.tree`: o 3D escolhe o modelo pela especie, mandacaru, xique-xique, facheiro,
// macambira, umbuzeiro). Autoria, nunca runtime. Deterministico pela semente da fase.
//
//   node tools/vegetacao-das-fases.mjs          # reescreve data/campanha/*.json (os .tmj do Tiled ja estavam
//                                               # fora de sincronia; o JSON e a fonte que o jogo le)
//
// Guardas, para nao mudar a jogabilidade alem do cenario:
//   - so em grama (o terreno que aceita arvore, data/terrain.json), em tile sem recurso;
//   - longe (FOLGA_BASE) de todo predio e ponto de nascimento de qualquer lado, e dos pontos de onda;
//   - longe (FOLGA_PASSO) de agua, montanha e rocha: as passagens entre serra e rio ficam abertas;
//   - nunca vizinho de arvore que ja existe (a moita nova nao emenda mata em muralha).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import console from 'node:console';
import { escreverFase } from './fase-formato.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
/** Quantas arvores a fase deve ter no fim. Fase que ja passa do alvo fica como esta. */
export const ALVO_DE_ARVORES = {
  'fase-01-pianco': 820, 'fase-02-patos': 900, 'fase-03-soledade': 420, 'fase-04-boqueirao': 720,
  'fase-05-campina-grande': 820, 'fase-06-areia': 2556, 'fase-07-itabaiana': 946, 'fase-08-santa-rita': 1150,
  'fase-09-joao-pessoa': 640, 'fase-10-cabedelo': 660,
};
const FOLGA_BASE = 7;
const FOLGA_PASSO = 2;

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function adensar(fase) {
  const alvo = ALVO_DE_ARVORES[fase.id] ?? 0;
  const arvores = fase.mapa.recursos.tree ?? [];
  if (arvores.length >= alvo) return fase;
  const { largura, altura, linhas, legenda } = fase.mapa;
  const tipo = (x, y) => legenda[linhas[y]?.[x]];
  const ocupado = new Set(Object.values(fase.mapa.recursos).flat().map(([x, y]) => `${x},${y}`));
  const arv = new Set(arvores.map(([x, y]) => `${x},${y}`));
  const pontos = [
    ...fase.lados.flatMap((l) => [...l.predios, ...l.unidades]).map((p) => [p.gx, p.gy]),
    ...(fase.ondas ?? []).map((o) => [o.de.gx, o.de.gy]),
  ];
  const livre = (x, y) => {
    if (x < 1 || y < 1 || x >= largura - 1 || y >= altura - 1) return false;
    if (tipo(x, y) !== 'grama' || ocupado.has(`${x},${y}`)) return false;
    if (pontos.some(([px, py]) => Math.max(Math.abs(px - x), Math.abs(py - y)) <= FOLGA_BASE)) return false;
    for (let dy = -FOLGA_PASSO; dy <= FOLGA_PASSO; dy++) for (let dx = -FOLGA_PASSO; dx <= FOLGA_PASSO; dx++) {
      const t = tipo(x + dx, y + dy);
      if (t === 'agua' || t === 'montanha' || t === 'rocha') return false;
    }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (arv.has(`${x + dx},${y + dy}`)) return false;
    return true;
  };
  const rng = mulberry32(fase.semente ^ 0x5eca);
  const novas = [];
  for (let tentativa = 0; arvores.length + novas.length < alvo && tentativa < 20000; tentativa++) {
    const cx = Math.floor(rng() * largura), cy = Math.floor(rng() * altura);
    if (!livre(cx, cy)) continue;
    const tamanho = 3 + Math.floor(rng() * 5);
    const moita = [[cx, cy]];
    for (let k = 0; k < tamanho * 4 && moita.length < tamanho; k++) {
      const [bx, by] = moita[Math.floor(rng() * moita.length)];
      const x = bx + Math.round(rng() * 4 - 2), y = by + Math.round(rng() * 4 - 2);
      if (moita.some(([mx, my]) => mx === x && my === y)) continue;
      if (Math.abs(x - bx) + Math.abs(y - by) < 2) continue; // espaçada: anda entre os pes
      moita.push([x, y]);
    }
    for (const [x, y] of moita) {
      if (arvores.length + novas.length >= alvo || !livre(x, y)) continue;
      novas.push([x, y]); ocupado.add(`${x},${y}`);
    }
    for (const [x, y] of novas.slice(-moita.length)) arv.add(`${x},${y}`);
  }
  return { ...fase, mapa: { ...fase.mapa, recursos: { ...fase.mapa.recursos, tree: [...arvores, ...novas] } } };
}

if (process.argv[1]?.endsWith('vegetacao-das-fases.mjs')) {
  const pasta = join(RAIZ, 'data', 'campanha');
  for (const nome of readdirSync(pasta).filter((n) => /^fase-\d\d-.*\.json$/.test(n)).sort()) {
    const fase = JSON.parse(readFileSync(join(pasta, nome), 'utf8'));
    const antes = fase.mapa.recursos.tree?.length ?? 0;
    const nova = adensar(fase);
    writeFileSync(join(pasta, nome), escreverFase(nova));
    console.log(fase.id, 'arvores', antes, '->', nova.mapa.recursos.tree?.length ?? 0);
  }
}
