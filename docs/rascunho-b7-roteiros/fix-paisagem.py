import sys; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from ed import ed
V='src/three/sertao/mundo/vegetacao.ts'
ed(V,[
("import type { Paisagem } from './paisagem';\n","import type { Paisagem } from './paisagem';\nimport { penhaDaCelula } from './penhas';\nimport type { Serra } from './penhas';\n"),
("embauba: 1.8, bananeira: 1.0 };","embauba: 1.8, bananeira: 1.0, penha: 1.6, 'penha-larga': 1.2 };"),
("  const CAPIM = pecaDe('capim'); const PEDRAS = pecaDe('pedras');\n","""  const CAPIM = pecaDe('capim'); const PEDRAS = pecaDe('pedras');
  const MONTANHA = codigoDe('montanha');
  const codigoEm = (x: number, z: number): number => (x < 0 || z < 0 || x >= largura || z >= altura ? MONTANHA : codigos[z * largura + x]!);
  const comRecurso = new Set(Object.values(gameData.mapa.recursos).flatMap((l) => (l ?? []).map((c) => c[1] * largura + c[0])));
  const serra: Serra = {
    serra: (x, z) => codigoEm(x, z) === MONTANHA,
    protegida: (x, z) => !DE_PEDRA.includes(codigoEm(x, z)) || comRecurso.has(z * largura + x),
    em: (x, z) => alturas.em(x, z),
  };
"""),
("      cascalho(gx, gz);\n","""      cascalho(gx, gz);
      const penha = penhaDaCelula(gx, gz, serra);
      if (penha !== null) {
        const t = 0.44 + daCelula(gx, gz, 120) * 0.10;
        por(pecaDe(penha.modelo), penha.x, alturas.em(penha.x, penha.z) - 0.10, penha.z, penha.giro, penha.escala, t * 1.04, t, t * 0.94, 1);
        k.contato.push(penha.x, penha.z, 0.85 * penha.escala);
      }
"""),
("        if (s > 0.42 + mata * 0.26) continue;\n","        if (s > 0.42 + mata * 0.26 + paisagem.vico * 0.34) continue;\n"),
("        por(CAPIM, x, alturas.em(x, z) - 0.01, z, v * 6.283, 0.75 + s * 1.3, (0.40 + v * 0.10) * sombra, (0.43 + v * 0.07) * sombra, 0.42 * sombra, 2);\n",
 """        // no brejo o capim e alto, verde fundo, e quase nao seca
        const b = paisagem.vico;
        por(CAPIM, x, alturas.em(x, z) - 0.01, z, v * 6.283, (0.75 + s * 1.3) * (1 + 0.25 * b), (0.40 + v * 0.10 - 0.17 * b) * sombra, (0.43 + v * 0.07 - 0.04 * b) * sombra, (0.42 - 0.20 * b) * sombra, 2 - 0.85 * b);
"""),
])
P='src/three/sertao/mundo/paisagem.ts'
ed(P,[
("""  /** Fica onde se anda, e some debaixo de casa, rua e roca. */
  readonly rasteira: boolean;
""","""  /** Fica onde se anda, e some debaixo de casa, rua e roca. */
  readonly rasteira: boolean;
  /** O pano de muro a que ela pertence: as pecas do mesmo pano tem o alto na mesma linha. -1 fora de muro. */
  readonly pano: number;
"""),
("  readonly temPortao: boolean;\n","  readonly temPortao: boolean;\n  /** Quanto o lugar e verde por natureza, de 0 (caatinga) a 1 (brejo): o capim fica cheio e nao seca de todo. */\n  readonly vico: number;\n"),
("  readonly portao?: boolean;\n","  readonly portao?: boolean;\n  readonly vico?: number;\n"),
("Readonly<Record<string, { readonly alto: number; readonly rasteira?: boolean }>>;","Readonly<Record<string, { readonly alto: number; readonly rasteira?: boolean; readonly boia?: boolean }>>;"),
("const CASA = 3;\n","const CASA = 3;\n/** Celulas de um pano de muro: no comeco de cada um ha um gigante, e e nele que o alto muda de linha quando o chao sobe. */\nconst PANO = 4;\n"),
("centro?: readonly [number, number]): void => {","centro?: readonly [number, number], pano = -1): void => {"),
("rasteira: PECAS[peca]?.rasteira === true });\n","rasteira: PECAS[peca]?.rasteira === true, pano });\n"),
("  for (const m of f.muros ?? []) {\n","  let pano = 0; let noPano = 0;\n  for (const m of f.muros ?? []) {\n    pano += 1; noPano = 0;\n"),
("      if (fatia.length === 0) continue;\n","      if (fatia.length === 0) { if (noPano > 0) { pano += 1; noPano = 0; } continue; }\n      if (noPano === PANO) { pano += 1; noPano = 0; }\n"),
("""      por(fatia.length === 1 ? 'muro-fino' : s < 0.16 ? 'muro-gasto' : 'muro', fatia, deitado ? 0 : Math.PI / 2);
""","""      por(fatia.length === 1 ? 'muro-fino' : noPano === 0 ? 'muro-gigante' : s < 0.2 ? 'muro-gasto' : 'muro', fatia, deitado ? 0 : Math.PI / 2, SEM_TINTA, undefined, pano);
      noPano += 1;
"""),
("tinta: SEM_TINTA, rasteira: false });\n","tinta: SEM_TINTA, rasteira: false, pano: -1 });\n"),
("temPortao: f.portao === true,\n","temPortao: f.portao === true, vico: f.vico ?? 0,\n"),
])
C='src/three/sertao/mundo/cenario.ts'
ed(C,[
("import type { Alturas, LoteAplainado } from './alturas';\n","import { POR_CELULA, RECUO_DA_AGUA } from './alturas';\nimport type { Alturas, LoteAplainado } from './alturas';\n"),
("export interface Cenario {\n","""/** O espelho da agua no ponto, ou o chao, onde nao ha agua por perto. */
export function espelhoOuChao(alturas: Alturas, x: number, z: number): number {
  const nivel = alturas.nivelDaAgua[Math.round(z * POR_CELULA) * alturas.nx + Math.round(x * POR_CELULA)];
  return nivel === undefined || Number.isNaN(nivel) ? alturas.em(x, z) : Math.max(alturas.em(x, z), nivel - RECUO_DA_AGUA);
}

/** Onde cada peca parada se apoia. O que boia fica no espelho da agua, e o pano de muro no ponto mais alto do chao dele, para o
 *  passeio correr numa linha so. As rasteiras ficam de fora: seguem o chao, que muda com as casas. */
export function pousos(pecas: readonly PecaDaPaisagem[], alturas: Alturas): ReadonlyMap<PecaDaPaisagem, number> {
  const doPano = new Map<number, number>();
  for (const p of pecas) if (p.pano >= 0) for (const [x, z] of p.celulas) doPano.set(p.pano, Math.max(doPano.get(p.pano) ?? -Infinity, alturas.em(x + 0.5, z + 0.5)));
  return new Map(pecas.filter((p) => !p.rasteira).map((p) => [p, p.pano >= 0 ? doPano.get(p.pano)! : PECAS[p.peca]?.boia === true ? espelhoOuChao(alturas, p.x, p.z) : alturas.em(p.x, p.z)]));
}

/** O nivel de detalhe da peca. Casa e barco vao pelo proprio alto; a peca miuda vai pelo tamanho da celula, porque numa fila dela o que
 *  se ve de longe e a fila, e a caixa do nivel mais simples apareceria no zoom de trabalho. */
export function nivelDaPeca(peca: string, pxPorCelula: number, atual: number): number {
  const alto = PECAS[peca]?.alto ?? 1;
  return alto >= 1.5 ? nivelDeDetalhe(alto * pxPorCelula, atual, DEGRAUS.predio) : nivelDeDetalhe(pxPorCelula, atual, DEGRAUS.arvore);
}

export interface Cenario {
"""),
("  let portaoConhecido = false;\n  const debaixo","  let portaoConhecido = false;\n  const pouso = pousos(paisagem.pecas, alturas);\n  const debaixo"),
("  function por(p: PecaDaPaisagem, sobe = 0): void {\n    familia.por(pecas.get(p.peca)!, p.x, alturas.em(p.x, p.z) + sobe, p.z,","  const trapiche = paisagem.pecas.find((p) => p.peca === 'trapiche');\n  const tabuado = trapiche === undefined ? 0 : pouso.get(trapiche)! + ALTO_DO_TRAPICHE;\n  function por(p: PecaDaPaisagem, y = pouso.get(p) ?? alturas.em(p.x, p.z)): void {\n    familia.por(pecas.get(p.peca)!, p.x, y, p.z,"),
("por(p, ALTO_DO_TRAPICHE);","por(p, tabuado);"),
("nivelDeDetalhe((PECAS[nome]?.alto ?? 1) * v.pxPorCelula, familia.nivelDe(i), DEGRAUS.predio)","nivelDaPeca(nome, v.pxPorCelula, familia.nivelDe(i))"),
])
A='src/three/sertao/materia/ambiente.ts'
ed(A,[
("  readonly uVerde: IUniform<number>;\n","  readonly uVerde: IUniform<number>;\n  /** Quanto o lugar e verde por natureza: 0 na caatinga, 1 no brejo. Fixo na fase. */\n  readonly uVico: IUniform<number>;\n"),
("    uVerde: { value: 0.6 },","    uVerde: { value: 0.6 }, uVico: { value: 0 },"),
("uniform float uVerde;","uniform float uVerde; uniform float uVico;"),
])
T='src/three/sertao/mundo/terreno.ts'
ed(T,[
("mancha + (uVerde - 0.5) * 0.42)","mancha + (uVerde - 0.5) * 0.42 + uVico * 0.30)"),
("smoothstep(0.1, 0.9, uVerde + (r1.g - 0.5) * 0.5));\n    // touceira","smoothstep(0.1, 0.9, uVerde + (r1.g - 0.5) * 0.5));\n    capim *= mix(vec3(1.0), vec3(0.66, 0.92, 0.58), uVico);\n    // touceira"),
("    float k = entra(pedra, a.r * 1.4); cor = mix(cor, a, k);","""    // a serra tem corpo: a grota escura, a crista clara de sol e o mato onde ela e mansa. Sem isso, de cima, a faixa dela parece calcamento
    if (laje < 0.99) {
      float aqui = alturaDoChao(w);
      float volta = 0.25 * (alturaDoChao(w + vec2(0.9, 0.0)) + alturaDoChao(w - vec2(0.9, 0.0)) + alturaDoChao(w + vec2(0.0, 0.9)) + alturaDoChao(w - vec2(0.0, 0.9))) - aqui;
      float torta = volta + (r2.g - 0.5) * 0.14 + (r4.r - 0.5) * 0.06;
      float grota = smoothstep(0.00, 0.16, torta); float crista = smoothstep(0.00, 0.18, -torta);
      vec3 s = a * vec3(0.98, 0.84, 0.70) * mix(1.0, 1.26, crista) * mix(1.0, 0.46, grota);
      float manso = smoothstep(0.40, 0.58, r2.r * 0.55 + r1.g * 0.45) * (1.0 - 0.75 * crista) * smoothstep(0.55, 0.85, (vec4(normal, 0.0) * viewMatrix).y);
      vec3 m = fotoDa(3.0, w, 0.41); m = mix(dot(m, vec3(0.30, 0.59, 0.11)) * vec3(1.30, 1.02, 0.56), m * vec3(0.72, 0.84, 0.58), smoothstep(0.1, 0.8, max(uVerde, uVico))) * 0.78;
      a = mix(a, mix(s, m, manso * 0.86), 1.0 - laje);
    }
    float k = entra(pedra, a.r * 1.4); cor = mix(cor, a, k);"""),
])
M='src/three/sertao/mundo/mundo.ts'
ed(M,[
("  solo.trilhas(paisagem.trilhas);\n","  solo.trilhas(paisagem.trilhas);\n  ambiente.uVico.value = paisagem.vico;\n"),
("      ambiente.uVerde.value = 0.12 + 0.88 * alvo;\n","      // o brejo guarda agua: na estiagem ele amarela, mas nao vira palha\n      ambiente.uVerde.value = Math.max(0.12 + 0.88 * alvo, 0.72 * paisagem.vico);\n"),
])
D='data/paisagem-da-campanha.json'
ed(D,[
('"muro-gasto": { "alto": 1.2 },','"muro-gasto": { "alto": 1.2 }, "muro-gigante": { "alto": 1.3 },'),
('"trapiche": { "alto": 0.6 }, "barcaca": { "alto": 2.6 }, "saca": { "alto": 0.4 },','"trapiche": { "alto": 0.6, "boia": true }, "barcaca": { "alto": 2.6, "boia": true }, "saca": { "alto": 0.4 },'),
('"especie": "facheiro", "vira": "embauba" }, { "especie": "xique-xique", "vira": "bananeira" }]\n    }','"especie": "facheiro", "vira": "embauba" }, { "especie": "xique-xique", "vira": "bananeira" }],\n      "vico": 1\n    }'),
("as rasteiras podem ficar onde se anda.","as rasteiras podem ficar onde se anda. Peca com `boia` se apoia no espelho da agua. `vico` (0 a 1) e o verde natural do lugar: o capim fica cheio e nao seca de todo."),
])
R='tools/data-rules.js'
ed(R,[("    if ((p.portao === true) !== (fase.portao !== undefined))","    if (p.vico !== undefined && !(typeof p.vico === 'number' && p.vico >= 0 && p.vico <= 1)) e(`${id}: vico '${p.vico}' fora de 0 a 1`);\n    if ((p.portao === true) !== (fase.portao !== undefined))")])
F='tools/sertao/paisagens.mjs'
ed(F,[
("sinal: 'o espelho d agua, a parede e a vila na margem'","sinal: 'o espelho d agua cheio, a margem molhada e a vila encostada nele'"),
("[{ nome: 'canavial', gx: 90, gy: 124, sinal: 'a cana alta, o aceiro e o moinho' }]","[{ nome: 'canavial', gx: 62, gy: 122, sinal: 'o canavial cortado, em leira, com a palha no chao e a bananeira na beira' }]"),
("import { caderno,","import { ateOPassoNaPagina } from './espera.mjs';\nimport { caderno,"),
("""const ateOTick = (aba, alvo) => aba.evaluate(async (t) => {
  const { laco, estado } = window.__sertao;
  while (estado().tick < t) { laco.avancar(Math.min(20, t - estado().tick)); await new Promise((r) => { window.requestAnimationFrame(r); }); }
  // a folha do portao leva quase dois segundos
  await new Promise((r) => { window.setTimeout(r, 2200); });
}, alvo);
""","""const ateOTick = async (aba, alvo) => {
  await aba.evaluate(ateOPassoNaPagina, alvo);
  // a folha do portao leva quase dois segundos
  await aba.waitForTimeout(2200);
};
"""),
("['embarque-metade', 5000], ['embarque-fim', 9200]","['embarque-metade', 2700], ['embarque-fim', 5200]"),
])
