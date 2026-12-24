import sys; sys.path.insert(0,'..'); from ed import ed
ed('src/three/sertao/gente/corpo.ts',[
 ("  desdeOSusto: number; fuga: number;\n}","  desdeOSusto: number; fuga: number;\n  /** Para onde a ultima pancada o empurrou. */\n  rx: number; rz: number;\n  /** Em que passo da reacao ele esta (`REACAO`), e quanto a fase do clipe andou no ultimo passo. */\n  reacao: number; ritmo: number;\n}"),
 ("desdeOSusto: 999, fuga: 1,\n","desdeOSusto: 999, fuga: 1, rx: 0, rz: 0, reacao: 999, ritmo: 0,\n"),
 ("const ESQUIVA = [0.15, 0.11, 0.05, 0] as const;\n","const ESQUIVA = [0.15, 0.11, 0.05, 0] as const;\n/** E quanto a pancada o empurra. */\nconst RECUO = [0.07, 0.06, 0.03, 0] as const;\n/** O peso do clipe de baixo no fim de cada passo da reacao: ela entra e sai aos poucos. */\nconst REACAO = [0.4, 0.65, 1] as const;\n"),
 ("  if (nome === c.nome) { c.fase0 = fase0; c.fase1 = fase1; return; }\n","  if (nome === c.nome) { c.fase0 = fase0; c.fase1 = fase1; return; }\n  // a placa so mistura dois clipes: o terceiro espera a mistura de agora acabar, senao o corpo pularia de uma pose para a outra\n  if (c.peso0 > 0 && c.peso0 < 1) { c.fase1 = c.fase0 + c.ritmo; return; }\n"),
 ("/** Um passo da simulacao. `apanhou`: levou golpe agora. `escapou`: um golpe passou por ele agora. */\nexport function andar(c: Corpo, g: Gesto, clipes: Clipes, tickHz: number, apanhou: boolean, escapou = false): void {",
  "/** Um passo da simulacao. `apanhou`: levou golpe agora. `escapou`: um golpe passou por ele agora. `rumo`: de onde a pancada veio para onde foi. */\nexport function andar(c: Corpo, g: Gesto, clipes: Clipes, tickHz: number, apanhou: boolean, escapou = false, rumo: { readonly dx: number; readonly dz: number } | null = null): void {"),
 ("  c.dx0 = c.dx1; c.dz0 = c.dz1; c.dx1 = Math.cos(c.g1) * fora; c.dz1 = -Math.sin(c.g1) * fora;\n",
  "  if (apanhou) { c.rx = rumo?.dx ?? 0; c.rz = rumo?.dz ?? 0; }\n  const recuo = RECUO[c.desdeAPancada] ?? 0;\n  c.dx0 = c.dx1; c.dz0 = c.dz1; c.dx1 = Math.cos(c.g1) * fora + c.rx * recuo; c.dz1 = -Math.sin(c.g1) * fora + c.rz * recuo;\n"),
 ("""  const reacao = c.desdeAPancada < 4 ? clipeDe(clipes, c.jeito, 'reagir').clipe : null;
  if (reacao !== null) {
    const t = reacao.segundos * tickHz;
    c.outro = reacao; c.outraFase0 = c.desdeAPancada / t; c.outraFase1 = (c.desdeAPancada + 1) / t; c.outroRitmo = 1 / t;
    c.peso0 = 0.35 + 0.16 * c.desdeAPancada; c.peso1 = 0.35 + 0.16 * (c.desdeAPancada + 1);
  }
""","""  if (c.reacao < REACAO.length - 1) c.reacao += 1; else c.reacao = apanhou && c.peso0 >= 1 ? 0 : REACAO.length;
  const peso = REACAO[c.reacao];
  if (peso !== undefined) {
    const { clipe } = clipeDe(clipes, c.jeito, 'reagir');
    const t = clipe.segundos * tickHz;
    c.outro = clipe; c.outraFase0 = c.reacao / t; c.outraFase1 = (c.reacao + 1) / t; c.outroRitmo = 1 / t;
    c.peso1 = peso;
  }
  c.ritmo = c.fase1 - c.fase0;
"""),
 ("  c.x0 = c.x1; c.z0 = c.z1; c.g0 = c.g1; c.dx0 = c.dx1; c.dz0 = c.dz1; c.dx1 = 0; c.dz1 = 0;\n","  c.x0 = c.x1; c.z0 = c.z1; c.g0 = c.g1; c.fase0 = c.fase1; c.dx0 = c.dx1; c.dz0 = c.dz1; c.dx1 = 0; c.dz1 = 0;\n"),
])
ed('src/three/sertao/gente/camada.ts',[
 ("  const apanharam = new Set<string>();\n","  const apanharam = new Map<string, Golpe>();\n"),
 ("apanharam.add(g.alvo);","apanharam.set(g.alvo, g);"),
 ("andar(c, g, clipesDe(c), HZ, apanharam.has(id), escaparam.has(id));","andar(c, g, clipesDe(c), HZ, apanharam.has(id), escaparam.has(id), apanharam.get(id) ?? null);")])
