// I-IA-CAMPANHA — escreve o roteiro da IA (`lados[1].ia`) de cada fase, e os trabalhadores e o material
// que a expansao (obras) pede. A curva de dificuldade da campanha mora aqui: o reforco fica mais rapido e o
// teto mais alto a cada fase (150 s -> 60 s; 4 -> 32 na sobra; Pianco só repõe a guarda e Patos fica em 180 s e 5, medidos), o ataque sai mais cedo e com mais homens, e a
// tropa sobe de cabras com faca a elite montada. As fases 4 e 5 (sobreviver e manter) seguem pelas ondas. Autoria: roda uma vez e reescreve data/campanha/*.json.
//
//   node tools/roteiros-da-ia.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import console from 'node:console';
import { escreverFase } from './fase-formato.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const at = (aPartirDe_segundos, homens, intervalo_segundos) => (intervalo_segundos === undefined
  ? { aPartirDe_segundos, homens } : { repetir: true, aPartirDe_segundos, homens, intervalo_segundos });

export const ROTEIROS = {
  'fase-01-pianco': { reforco: { segundos: 150, maximoDaSobra: 0, tipos: ['militia'] }, investidaFinal: { maximoDaSobra: 12 }, ataques: [],
    obras: [{ id: 'woodcutters', gx: 83, gy: 51, aPartirDe_segundos: 240 }, { id: 'farm', gx: 90, gy: 55, aPartirDe_segundos: 600 }, { id: 'watchtower', gx: 80, gy: 59, aPartirDe_segundos: 900 }] },
  'fase-02-patos': { reforco: { segundos: 180, maximoDaSobra: 5, tipos: ['militia', 'bowman'] }, ataques: [at(900, 5, 420)],
    obras: [{ id: 'watchtower', gx: 86, gy: 85, aPartirDe_segundos: 300 }, { id: 'swine_farm', gx: 81, gy: 92, aPartirDe_segundos: 600 }] },
  'fase-03-soledade': { reforco: { segundos: 200, maximoDaSobra: 8, tipos: ['militia', 'axe_fighter', 'bowman'] }, ataques: [at(600, 6), at(1200, 8, 360)], obras: [] },
  'fase-06-areia': { reforco: { segundos: 180, maximoDaSobra: 8, tipos: ['sword_fighter', 'crossbowman', 'axe_fighter'] }, ataques: [at(540, 8, 300)],
    obras: [{ id: 'watchtower', gx: 110, gy: 57, aPartirDe_segundos: 300 }, { id: 'watchtower', gx: 116, gy: 57, aPartirDe_segundos: 500 }, { id: 'barracks', gx: 109, gy: 63, aPartirDe_segundos: 800 }] },
  'fase-07-itabaiana': { reforco: { segundos: 80, maximoDaSobra: 26, tipos: ['militia', 'bowman', 'axe_fighter'] }, ataques: [at(300, 6, 240)], obras: [] },
  'fase-08-santa-rita': { reforco: { segundos: 70, maximoDaSobra: 28, tipos: ['lance_carrier', 'pikeman', 'bowman'] }, ataques: [at(420, 8, 280)],
    obras: [{ id: 'watchtower', gx: 165, gy: 109, aPartirDe_segundos: 240 }, { id: 'barracks', gx: 157, gy: 112, aPartirDe_segundos: 500 }, { id: 'farm', gx: 168, gy: 116, aPartirDe_segundos: 800 }] },
  'fase-09-joao-pessoa': { reforco: { segundos: 60, maximoDaSobra: 30, tipos: ['pikeman', 'crossbowman', 'sword_fighter'] }, ataques: [at(240, 8, 200)], obras: [] },
  'fase-10-cabedelo': { reforco: { segundos: 60, maximoDaSobra: 32, tipos: ['sword_fighter', 'crossbowman', 'pikeman', 'knight'] }, ataques: [at(240, 10, 200)], obras: [] },
};
/** Tropa a mais no comeco, onde a fase estava fraca demais (o jogador so de ataque vencia a fase 1). */
const TROPA_A_MAIS = { 'fase-01-pianco': [{ tipo: 'militia', quantidade: 8, gx: 88, gy: 62 }] };
/** Quem constroi as obras e o material delas, no armazem do inimigo. */
const OBREIROS = [{ tipo: 'laborer', quantidade: 3 }, { tipo: 'serf', quantidade: 3 }];
const MATERIAL = { timber: 30, stone: 30 };

export function comRoteiro(fase) {
  const ia = ROTEIROS[fase.id];
  if (ia === undefined) return fase;
  const lados = fase.lados.map((l) => {
    if (l.lado !== 1) return l;
    const semIa = { ...l };
    delete semIa.ia;
    const extra = (TROPA_A_MAIS[fase.id] ?? []).filter((t) => !l.unidades.some((u) => u.tipo === t.tipo && u.gx === t.gx && u.gy === t.gy));
    semIa.unidades = [...l.unidades, ...extra];
    if (ia.obras.length === 0) return { ...semIa, ia };
    const arm = l.predios.find((p) => p.id === 'storehouse');
    if (arm === undefined) throw new Error(`${fase.id}: obras sem armazem do inimigo`);
    const ja = new Set(semIa.unidades.map((u) => u.tipo));
    const obreiros = OBREIROS.filter((o) => !ja.has(o.tipo)).map((o) => ({ ...o, gx: arm.gx + 1, gy: arm.gy + 5 }));
    const estoque = { ...l.estoque };
    for (const [k, v] of Object.entries(MATERIAL)) estoque[k] = Math.max(estoque[k] ?? 0, v);
    return { ...semIa, estoque, unidades: [...semIa.unidades, ...obreiros], ia };
  });
  return { ...fase, lados };
}

if (process.argv[1]?.endsWith('roteiros-da-ia.mjs')) {
  const pasta = join(RAIZ, 'data', 'campanha');
  for (const nome of readdirSync(pasta).filter((n) => /^fase-\d\d-.*\.json$/.test(n)).sort()) {
    const fase = JSON.parse(readFileSync(join(pasta, nome), 'utf8'));
    writeFileSync(join(pasta, nome), escreverFase(comRoteiro(fase)));
    console.log(fase.id, ROTEIROS[fase.id] ? 'roteiro escrito' : 'sem roteiro (ondas)');
  }
}
