import sys; sys.path.insert(0,'..'); from ed import ed
ed('src/three/sertao/efeitos/projeteis.ts',[
 ("iPedra: 4, iRisco: 4 } as const","iPedra: 4, iRisco: 4, iRastro: 1 } as const"),
 ("attribute vec4 iPedra; attribute vec4 iRisco;\n","attribute vec4 iPedra; attribute vec4 iRisco; attribute float iRastro;\n"),
 ("const { iDe, iPara, iPedra, iRisco } =","const { iDe, iPara, iPedra, iRisco, iRastro } ="),
 ("iRisco[i + 3] = arco;\n","iRisco[i + 3] = arco;\n    iRastro[n] = j.rastro;\n"),
 (".ancoras['tiro']?.y ?? ALTO_DA_TORRE",".ancoras['tiro']?.y ?? ALTO_DA_TORRE")])
# corpo: desvio de quem escapou e queda para longe do golpe
ed('src/three/sertao/gente/corpo.ts',[
 ("  mostra: number; afundou: number; clarao: number;\n","  mostra: number; afundou: number; clarao: number;\n  /** Quanto o corpo sai do lugar para escapar de um golpe, em celulas, no comeco e no fim do passo. So desenho. */\n  dx0: number; dz0: number; dx1: number; dz1: number;\n"),
 ("  desdeOGolpe: number; desdeAPancada: number;\n","  desdeOGolpe: number; desdeAPancada: number;\n  /** Passos desde que um golpe passou por ele sem pegar, e para que lado ele fugiu (1 ou -1). */\n  desdeOSusto: number; fuga: number;\n"),
 ("    mostra: 0, afundou: 0, clarao: 0, carga: g.carga, recarga: null, desdeOGolpe: 999, desdeAPancada: 999,\n","    mostra: 0, afundou: 0, clarao: 0, dx0: 0, dz0: 0, dx1: 0, dz1: 0, carga: g.carga, recarga: null, desdeOGolpe: 999, desdeAPancada: 999, desdeOSusto: 999, fuga: 1,\n"),
 ("function trocar(c: Corpo,","/** Quanto o corpo se afasta nos passos depois de um golpe que nao pegou: sai num passo e volta em tres. */\nconst ESQUIVA = [0.15, 0.11, 0.05, 0] as const;\n\nfunction trocar(c: Corpo,"),
 ("/** Um passo da simulacao. `apanhou`: levou golpe agora. */\nexport function andar(c: Corpo, g: Gesto, clipes: Clipes, tickHz: number, apanhou: boolean): void {\n","/** Um passo da simulacao. `apanhou`: levou golpe agora. `escapou`: um golpe passou por ele agora. */\nexport function andar(c: Corpo, g: Gesto, clipes: Clipes, tickHz: number, apanhou: boolean, escapou = false): void {\n"),
 ("  c.clarao = Math.max(0, 1 - c.desdeAPancada / 3);\n  c.carga = g.carga;\n","""  c.clarao = Math.max(0, 1 - c.desdeAPancada / 3);
  if (escapou) { c.desdeOSusto = 0; c.fuga = -c.fuga; } else c.desdeOSusto += 1;
  const fora = (ESQUIVA[c.desdeOSusto] ?? 0) * c.fuga;
  c.dx0 = c.dx1; c.dz0 = c.dz1; c.dx1 = Math.cos(c.g1) * fora; c.dz1 = -Math.sin(c.g1) * fora;
  c.carga = g.carga;
"""),
 ("/** Vira corpo caido. `idade` em passos desde a queda; devolve `false` quando acabou. */","""/** Quanto quem cai ainda gira para dar as costas ao chao do lado contrario do golpe, em radianos. */
const GIRO_DA_QUEDA = 0.9;
/** O golpe veio no rumo (dx, dz): o corpo se vira para quem bateu, e cai de costas para longe dele. Cada um um pouco diferente. */
export function virarParaCair(c: Corpo, dx: number, dz: number): void {
  if (dx === 0 && dz === 0) return;
  let falta = (Math.atan2(-dx, -dz) - c.g1) % (Math.PI * 2);
  if (falta > Math.PI) falta -= Math.PI * 2; else if (falta < -Math.PI) falta += Math.PI * 2;
  c.g1 += Math.max(-GIRO_DA_QUEDA, Math.min(GIRO_DA_QUEDA, falta)) + (((c.acaso * 41) % 1) - 0.5) * 0.7;
}

/** Vira corpo caido. `idade` em passos desde a queda; devolve `false` quando acabou. */"""),
 ("  c.x0 = c.x1; c.z0 = c.z1; c.g0 = c.g1;\n  c.peso0 = c.peso1; c.peso1 = Math.min(1, c.peso1 + 1 / PASSOS_DA_TROCA);\n  c.outraFase0","  c.x0 = c.x1; c.z0 = c.z1; c.g0 = c.g1; c.dx0 = c.dx1; c.dz0 = c.dz1; c.dx1 = 0; c.dz1 = 0;\n  c.peso0 = c.peso1; c.peso1 = Math.min(1, c.peso1 + 1 / PASSOS_DA_TROCA);\n  c.outraFase0")])
ed('src/three/sertao/gente/familia-de-gente.ts',[
 ("d[i] = c.x0; d[i + 1] = c.z0;","d[i] = c.x0 + c.dx0; d[i + 1] = c.z0 + c.dz0;"),
 ("d[i + 4] = c.x1; d[i + 5] = c.z1;","d[i + 4] = c.x1 + c.dx1; d[i + 5] = c.z1 + c.dz1;")])
ed('src/three/sertao/gente/camada.ts',[
 ("import { andar, cair, nascer } from './corpo';","import type { Golpe } from '../efeitos/golpes';\nimport { andar, cair, nascer, virarParaCair } from './corpo';"),
 ("  sincronizar(antes: GameState | null, estado: GameState, visao: VisaoLocal): void;","  /** `golpes`: o que a luta fez neste passo, ja lido por quem monta a cena. */\n  sincronizar(antes: GameState | null, estado: GameState, visao: VisaoLocal, golpes: readonly Golpe[]): void;"),
 ("  const apanharam = new Set<string>();\n  const morreram = new Set<string>();\n","  const apanharam = new Set<string>();\n  const escaparam = new Set<string>();\n  /** Quem morreu neste passo, e o golpe que o derrubou (`null`: a fome). */\n  const morreram = new Map<string, Golpe | null>();\n"),
 ("    sincronizar(antes, estado, visao) {\n      apanharam.clear(); morreram.clear();\n","    sincronizar(antes, estado, visao, golpes) {\n      apanharam.clear(); escaparam.clear(); morreram.clear();\n"),
 ("        if (e.type === 'unit-struck' && e.acertou) apanharam.add(e.alvo);\n        else if (e.type === 'unit-killed' || e.type === 'unit-starved') morreram.add(e.unidade);\n      }\n","""        if (e.type === 'unit-killed' || e.type === 'unit-starved') morreram.set(e.unidade, null);
      }
      for (const g of golpes) {
        if (g.alvo === null) continue;
        if (g.tipo === 'acerto') { apanharam.add(g.alvo); if (g.matou) morreram.set(g.alvo, g); } else if (g.tipo === 'erro') escaparam.add(g.alvo);
      }
"""),
 ("        if (morreram.has(id) && visao.vejo(c.x1, c.z1)) { cair(","        const golpe = morreram.get(id);\n        if (golpe !== undefined && visao.vejo(c.x1, c.z1)) { if (golpe !== null) virarParaCair(c, golpe.dx, golpe.dz); cair("),
 ("andar(c, g, clipesDe(c), HZ, apanharam.has(id));","andar(c, g, clipesDe(c), HZ, apanharam.has(id), escaparam.has(id));")])
