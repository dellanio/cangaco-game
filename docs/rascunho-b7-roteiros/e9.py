import sys; sys.path.insert(0,'..'); from ed import ed
import io
# ------------------------------------------------------------------ estado.ts
ed('src/three/sertao/predios/estado.ts', [
("import { semTrabalhoAoAlcance } from '../../../sim/producao';\n",
 "import { alvoDeNivelamento, esforcoDaObra, obraNivelada, temOQuePregar } from '../../../sim/obra';\nimport { insumoDaSaida, semTrabalhoAoAlcance } from '../../../sim/producao';\n"),
("/** O que a obra mostra antes da primeira martelada: so o chao revolto e o risco da planta. */\n",
 "/** O que a obra mostra antes da primeira martelada: o risco da planta e, com o obreiro cavando, o chao que se aplaina. */\n"),
("  const pregado = total > 0 ? Math.min(1, p.hp / total) : 0;\n  if (pregado <= 0) return p.obra.nivelamento > 0 ? RISCO : NIVELADA * 0.5;\n",
 "  // o golpe levou vida, nao trabalho: a parede ja posta continua posta\n  const pregado = total > 0 ? Math.min(1, esforcoDaObra(p) / total) : 0;\n  if (pregado <= 0) return RISCO + (NIVELADA - RISCO) * Math.min(1, p.obra.nivelamento / Math.max(1, alvoDeNivelamento(p.tipo)));\n"),
("/** 0 = inteiro, 1 = no chao. A obra nao mostra dano: o hp dela ainda esta subindo. */\nexport function danoDoPredio(p: Predio): number {\n  if (p.estado !== 'completo') return 0;\n",
 "/** Daqui em diante a casa pega fogo. A obra ferida para antes: madeira solta quebra, mas nao ha telhado que queime. */\nconst FOGO = 0.5;\nconst FERIDA_DA_OBRA = 0.45;\n\n/** 0 = inteiro, 1 = no chao. Na obra conta so o que os golpes levaram: vida que ainda nao foi pregada nao e avaria. */\nexport function danoDoPredio(p: Predio): number {\n  if (p.estado !== 'completo') return Math.min(FERIDA_DA_OBRA, (p.obra.ferida ?? 0) / hpTotal(p));\n"),
("const TRABALHANDO: ReadonlySet<string>",
 "export type EstadoNaTela = 'planta' | 'nivelando' | 'obra' | 'pronto' | 'avariado' | 'em-chamas';\n/** O nome do que se ve. A ruina nao entra aqui: a casa dela ja saiu do estado. */\nexport function estadoNaTela(p: Predio): EstadoNaTela {\n  if (p.estado === 'completo') { const d = danoDoPredio(p); return d <= 0 ? 'pronto' : d < FOGO ? 'avariado' : 'em-chamas'; }\n  return esforcoDaObra(p) > 0 ? 'obra' : p.obra.nivelamento > 0 ? 'nivelando' : 'planta';\n}\n\nconst TRABALHANDO: ReadonlySet<string>"),
("export type CausaDaParada = 'pausado' | 'sem-gente' | 'sem-insumo' | 'saida-cheia' | null;\n",
 "export type CausaDaParada = 'pausado' | 'sem-gente' | 'sem-insumo' | 'saida-cheia' | 'sem-encomenda' | 'sem-material' | null;\n"),
("  readonly anda: boolean;\n  readonly progresso: number;\n",
 "  readonly anda: boolean;\n  /** O trabalho deste tick e dentro da casa: so entao sai fumaca e gira a peca. No campo, na mata ou no descanso, nao. */\n  readonly dentro: boolean;\n  readonly progresso: number;\n"),
("const PARADO: Oficio = { anda: false, progresso: 0,", "const PARADO: Oficio = { anda: false, dentro: false, progresso: 0,"),
("  return Object.entries(receita.entra).find(([m, n]) => (p.estoque.entrada[m] ?? 0) < n)?.[0] ?? Object.keys(receita.entra)[0] ?? Object.keys(receita.sai)[0] ?? null;\n",
 "  // a oficina de encomenda cobra o insumo da peca pedida, e nao tudo o que a casa sabe usar\n  const pedidas = receita.escolheSaida ? Object.keys(receita.sai).filter((m) => (p.producao?.escolha?.cota[m] ?? 0) > 0) : [];\n  const contas = pedidas.length > 0 ? pedidas.map((m) => insumoDaSaida(receita, m)) : [receita.entra];\n  for (const conta of contas) for (const [m, n] of Object.entries(conta)) if ((p.estoque.entrada[m] ?? 0) < n) return m;\n  return Object.keys(receita.entra)[0] ?? Object.keys(receita.sai)[0] ?? null;\n"),
("export function oficioDoPredio(estado: GameState, p: Predio): Oficio {\n  if (p.estado !== 'completo' || p.producao === null) return PARADO;\n",
 "/** A obra parada a espera de tabua ou pedra: chao pronto, tudo o que chegou ja pregado, e ainda falta entregar. */\nfunction materialQueFalta(p: PredioEmObra): string | null {\n  if (!obraNivelada(p) || temOQuePregar(p)) return null;\n  return Object.entries(p.obra.faltam).find(([, n]) => n > 0)?.[0] ?? null;\n}\n\nexport function oficioDoPredio(estado: GameState, p: Predio): Oficio {\n  if (p.estado !== 'completo') { const falta = materialQueFalta(p); return falta === null ? PARADO : { ...PARADO, causa: 'sem-material', falta }; }\n  if (p.producao === null) return PARADO;\n"),
("  if (TRABALHANDO.has(u.fsm)) return { ...PARADO, anda: true, progresso };\n  // roca que esta crescendo nao e parada: e a espera de todo roceiro\n  const receita = gameData.producao.receitas[p.tipo];\n",
 "  const receita = gameData.producao.receitas[p.tipo];\n  if (TRABALHANDO.has(u.fsm)) {\n    // sem encomenda o mestre fica na casa com o mesmo nome de quem trabalha, e nada comeca (sim/systems/especialistas.ts, produzir)\n    if (receita?.escolheSaida === true && progresso === 0 && !Object.values(p.producao.escolha?.cota ?? {}).some((n) => n > 0)) return { ...PARADO, causa: 'sem-encomenda' };\n    const c = receita?.colheita ?? null;\n    const dentro = u.fsm === 'trabalhando' && (c === null || c.aDistancia || progresso >= c.ticksDeDescanso + c.ticksNoTile);\n    return { ...PARADO, anda: true, dentro, progresso };\n  }\n  // roca que esta crescendo nao e parada: e a espera de todo roceiro\n"),
("import type { GameState, Predio, PredioCompleto } from '../../../sim/state';", "import type { GameState, Predio, PredioCompleto, PredioEmObra } from '../../../sim/state';"),
])
# ------------------------------------------------------------------ camada.ts
ed('src/three/sertao/predios/camada.ts', [
("// Os predios: um lote por tipo, a obra que sobe por etapas e as partes que so andam quando o ciclo anda.\n",
 "// Os predios: um lote por tipo, a obra que sobe por etapas, as partes que so andam com trabalho na casa, e o entulho da que caiu.\n"),
("import { danoDoPredio, oficioDoPredio, progressoDaObra } from './estado';\n",
 "import { danoDoPredio, estadoNaTela, oficioDoPredio, progressoDaObra } from './estado';\nimport type { EstadoNaTela } from './estado';\n"),
("const ALTO_TIPICO = 2.6;\n",
 "const ALTO_TIPICO = 2.6;\n/** Passos em que o entulho fica no lugar; nos ultimos, ele afunda no chao. */\nexport const RUINA = { passos: 900, some: 60, fundo: 0.45 } as const;\n"),
("  obra: number; dano: number; anda: boolean; giro: number;\n",
 "  /** `anda`: ha trabalho dentro da casa agora. */\n  obra: number; dano: number; estado: EstadoNaTela; anda: boolean; giro: number;\n"),
("export interface CamadaDePredios {\n",
 "/** A casa que caiu a vista. So desenho: nao ocupa o lote, nao recebe clique, e quem constroi ali a tira do caminho. */\nexport interface Ruina { readonly id: string; readonly tipo: string; readonly lado: number; readonly cx: number; readonly cz: number; readonly lote: LoteAplainado; readonly giro: number; readonly desde: number; idade: number }\n\nexport interface CamadaDePredios {\n"),
("  /** Lotes com chao plano, prontos e em obra. */\n  readonly prontos: readonly LoteAplainado[];\n  readonly obras: readonly LoteAplainado[];\n",
 "  readonly ruinas: readonly Ruina[];\n  /** Lotes com chao plano: de casa (a de pe e a caida), de obra ja cavada e de planta so riscada. */\n  readonly prontos: readonly LoteAplainado[];\n  readonly obras: readonly LoteAplainado[];\n  readonly plantas: readonly LoteAplainado[];\n"),
("  const obras: LoteAplainado[] = [];\n  const semModelo = new Set<string>();\n  return {\n    naTela, prontos, obras, semModelo, fantasma: null,\n",
 """  const obras: LoteAplainado[] = [];
  const plantas: LoteAplainado[] = [];
  const ruinas: Ruina[] = [];
  const semModelo = new Set<string>();
  /** Alguma celula do lote responde `sim`? */
  function alguma(l: LoteAplainado, sim: (gx: number, gy: number) => boolean): boolean {
    for (let z = l.z0; z < l.z1; z += 1) for (let x = l.x0; x < l.x1; x += 1) if (sim(x, z)) return true;
    return false;
  }
  const encosta = (a: LoteAplainado, b: LoteAplainado): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
  function envelhecer(tick: number, visao: VisaoLocal): void {
    let fica = 0;
    for (const r of ruinas) {
      r.idade = tick - r.desde;
      if (r.idade >= RUINA.passos || [...naTela.values()].some((v) => encosta(v.lote, r.lote)) || alguma(r.lote, (x, y) => `${x},${y}` in visao.estradas || visao.recursos.has(`${x},${y}`))) continue;
      ruinas[fica++] = r;
    }
    ruinas.length = fica;
  }
  return {
    naTela, ruinas, prontos, obras, plantas, semModelo, fantasma: null,
"""),
("      prontos.length = 0; obras.length = 0;\n      for (const id of naTela.keys()) if (!visao.predio(id) || estado.predios.porId[id] === undefined) naTela.delete(id);\n",
 """      prontos.length = 0; obras.length = 0; plantas.length = 0;
      for (const [id, v] of naTela) {
        const existe = estado.predios.porId[id] !== undefined;
        if (existe && visao.predio(id)) continue;
        naTela.delete(id);
        // caiu: so ve o entulho quem via o lugar na hora. O dono sempre via, mesmo que a vista dele fosse a da propria casa
        if (!existe && v.obra === 1 && (v.lado === visao.lado || alguma(v.lote, (x, y) => visao.vejo(x, y)))) ruinas.push({ id, tipo: v.tipo, lado: v.lado, cx: v.cx, cz: v.cz, lote: v.lote, giro: v.giro, desde: estado.tick, idade: 0 });
      }
"""),
("obra: 0, dano: 0, anda: false,", "obra: 0, dano: 0, estado: 'planta', anda: false,"),
("        v.dano = danoDoPredio(p);\n", "        v.dano = danoDoPredio(p);\n        v.estado = estadoNaTela(p);\n"),
("        v.anda = o.anda; v.causa", "        v.anda = o.dentro; v.causa"),
("        (p.estado === 'completo' ? prontos : obras).push(v.lote);\n        if (!pecas.has(p.tipo)) semModelo.add(p.tipo);\n      }\n",
 "        (p.estado === 'completo' ? prontos : v.estado === 'planta' ? plantas : obras).push(v.lote);\n        if (!pecas.has(p.tipo)) semModelo.add(p.tipo);\n      }\n      if (ruinas.length > 0) envelhecer(estado.tick, visao);\n      for (const r of ruinas) prontos.push(r.lote);\n"),
("      const passo = (q.deltaDoJogoMs / 1000) * VOLTAS;\n",
 "      // a casa ao sul da tela ainda aparece pelo telhado, e a sombra da que esta fora entra nela\n      const fora = (l: LoteAplainado): boolean => l.x1 < r.x0 - 1 || l.x0 > r.x1 + 1 || l.z1 < r.z0 - 2 || l.z0 > r.z1 + 4;\n      const passo = (q.deltaDoJogoMs / 1000) * VOLTAS;\n"),
("        // a casa ao sul da tela ainda aparece pelo telhado, e a sombra da que esta fora entra nela\n        if (i === undefined || v.lote.x1 < r.x0 - 1 || v.lote.x0 > r.x1 + 1 || v.lote.z1 < r.z0 - 2 || v.lote.z0 > r.z1 + 4) continue;\n",
 "        if (i === undefined || fora(v.lote)) continue;\n"),
("      const f = this.fantasma;\n",
 """      for (const v of ruinas) {
        const i = pecas.get(v.tipo);
        if (i === undefined || fora(v.lote)) continue;
        const c = corDoBando(v.lado);
        const some = Math.max(0, 1 - (RUINA.passos - v.idade) / RUINA.some);
        familia.por(i, v.cx, alturas.em(v.cx, v.cz) - RUINA.fundo * some, v.cz, 0, 1, 1, v.giro, 1, c.r, c.g, c.b, 0);
      }
      const f = this.fantasma;
"""),
("    reiniciar() { naTela.clear(); prontos.length = 0; obras.length = 0; semModelo.clear(); },\n    descartar() { naTela.clear(); },\n",
 "    reiniciar() { naTela.clear(); ruinas.length = 0; prontos.length = 0; obras.length = 0; plantas.length = 0; semModelo.clear(); },\n    descartar() { naTela.clear(); ruinas.length = 0; },\n"),
])
# ------------------------------------------------------------------ solo, mundo, contato
ed('src/three/sertao/mundo/solo.ts', [
("  terreiros(prontos: readonly Lote[], obras: readonly Lote[]): void;\n", "  /** Devolve os lotes que apareceram ou sumiram. */\n  terreiros(prontos: readonly Lote[], obras: readonly Lote[]): readonly Lote[];\n"),
("        retalhos.subir(mx0, mz0, mx1, mz1);\n      }\n    },\n    ocupado", "        retalhos.subir(mx0, mz0, mx1, mz1);\n      }\n      return mudaram;\n    },\n    ocupado"),
])
ed('src/three/sertao/mundo/mundo.ts', [
("      solo.terreiros(predios.prontos, predios.obras);\n      const mexidos = alturas.aplainar([...predios.prontos, ...predios.obras]);\n      for (const l of mexidos) for",
 "      const cavados = solo.terreiros(predios.prontos, predios.obras);\n      const mexidos = alturas.aplainar([...predios.prontos, ...predios.obras, ...predios.plantas]);\n      for (const l of [...cavados, ...mexidos]) for"),
])
ed('src/three/sertao/mundo/contato.ts', [
("      for (const p of predios.naTela.values()) {\n",
 "      for (const { lote: l } of predios.ruinas) casas.por(MARCA.mancha, (l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2, (l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2, (l.x1 - l.x0) / 2 - 0.2, (l.z1 - l.z0) / 2 - 0.3, 0, ...ESCURO, 0.45, 0.55);\n      for (const p of predios.naTela.values()) {\n"),
])
# ------------------------------------------------------------------ efeitos
ed('src/three/sertao/efeitos/efeitos.ts', [
("const BAFO = 0.34;\n", "const BAFO = 0.34;\n/** Passos em que o entulho ainda fumega. */\nconst FUMEGA = 260;\n"),
("  const casas = new Map<string, { readonly x: number; readonly z: number }>();\n", "  const casas = new Map<string, { readonly x: number; readonly z: number; readonly lado: number }>();\n"),
("          if (v !== undefined && visao.vejo(v.x, v.z)) for", "          if (v !== undefined && (v.lado === visao.lado || visao.vejo(v.x, v.z))) for"),
("casas.set(v.id, { x: v.cx, z: v.cz });", "casas.set(v.id, { x: v.cx, z: v.cz, lado: v.lado });"),
("        const queima = v.dano >= 0.5 && v.dano < 0.98;\n", "        const queima = v.estado === 'em-chamas';\n"),
("      p.enviar(agora());\n    },\n",
 """      if (dt > 0) for (const r of predios.ruinas) {
        if (r.idade > FUMEGA) { relogio.delete(r.id); continue; }
        const t = (relogio.get(r.id) ?? 0) - dt;
        if (t > 0) { relogio.set(r.id, t); continue; }
        relogio.set(r.id, 0.4 + p.acaso() * 0.4);
        p.nascer(agora(), JEITO.bafo, r.cx + s((r.lote.x1 - r.lote.x0) * 0.3), alturas.em(r.cx, r.cz) + 0.2, r.cz + s((r.lote.z1 - r.lote.z0) * 0.25), s(0.05), 0.5, 0, 3, 0.12, 0.6, ...COR.fuligem, 0.4 * (1 - r.idade / FUMEGA));
      }
      p.enviar(agora());
    },
"""),
])
# ------------------------------------------------------------------ placas
ed('src/three/sertao/sinais/placas.ts', [
("/** Passos em que fica no alto o aviso", "/** A obra sempre espera a primeira tabua: so a que ficou esquecida ganha placa. */\nconst PACIENCIA_DA_OBRA = 100;\n/** Passos em que fica no alto o aviso"),
("export const PLACAS: readonly Placa[] = ['pausado', 'sem-gente', 'fome', 'fogo-amigo', ",
 "const MATERIAIS = Object.keys(custoDoPredio(gameData.predios[0]!));\nexport const PLACAS: readonly Placa[] = ['pausado', 'sem-gente', 'sem-encomenda', 'fome', 'fogo-amigo', ...MATERIAIS.map((m) => `obra:${m}`), "),
("import { emAlertaDeFome } from '../../../sim/condicao';\n", "import { emAlertaDeFome } from '../../../sim/condicao';\nimport { custoDoPredio } from '../../../sim/obra';\n"),
("/** A placa de um predio parado, ou `null`. `falta` e o insumo que esta em falta; `cheia`, o produto que nao cabe. */\n",
 "/** A placa de um predio parado, ou `null`. `falta` e o insumo ou o material em falta; `cheia`, o produto que nao cabe. */\n"),
("  if (causa === 'pausado' || causa === 'sem-gente') return causa;\n", "  if (causa === 'pausado' || causa === 'sem-gente' || causa === 'sem-encomenda') return causa;\n  if (causa === 'sem-material') return falta === null ? null : `obra:${falta}`;\n"),
("    const grave = tipo !== 'pausado' && tipo !== 'cheia';\n", "    const grave = tipo !== 'pausado' && tipo !== 'cheia' && tipo !== 'sem-encomenda';\n"),
("    } else if (tipo === 'pausado') {\n",
 """    } else if (tipo === 'obra' && imagem !== undefined) {
      // o material num quadro tracejado, a espera, e o martelo encostado
      c.setLineDash([7, 5]); c.lineWidth = 3; c.strokeStyle = '#7a4a1c'; c.strokeRect(18, 16, 40, 44); c.setLineDash([]);
      c.globalAlpha = 0.62; c.drawImage(imagem, 18, 18, 40, 40); c.globalAlpha = 1;
      c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = '#7a4a1c'; c.beginPath(); c.moveTo(60, 62); c.lineTo(73, 32); c.stroke();
      c.lineWidth = 11; c.lineCap = 'butt'; c.strokeStyle = '#4b4f55'; c.beginPath(); c.moveTo(63, 23); c.lineTo(83, 32); c.stroke();
    } else if (tipo === 'sem-encomenda') {
      // a folha de pedidos em branco: tres linhas sem nada marcado
      c.strokeStyle = '#7a4a1c'; c.lineWidth = 3.5;
      for (const y of [24, 40, 56]) { c.strokeRect(25, y - 5, 10, 10); c.beginPath(); c.moveTo(43, y); c.lineTo(72, y); c.stroke(); }
    } else if (tipo === 'pausado') {
"""),
("        if (placa !== null && (n > PACIENCIA || v.causa === 'pausado')) noAlto.set(v.id, placa);\n",
 "        if (placa !== null && (n > (v.causa === 'sem-material' ? PACIENCIA_DA_OBRA : PACIENCIA) || v.causa === 'pausado')) noAlto.set(v.id, placa);\n"),
("        const y = alturas.em(v.cx, v.cz) + (altos.get(v.tipo) ?? 1.6) * 0.9 + sobe;\n",
 "        // sobre a obra, na altura em que ela esta\n        const y = alturas.em(v.cx, v.cz) + (altos.get(v.tipo) ?? 1.6) * 0.9 * Math.max(0.35, v.obra) + sobe;\n"),
])
