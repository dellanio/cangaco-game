import sys; sys.path.insert(0,'..'); from ed import ed
# golpes: sem findLast (lib ES2022)
ed('src/three/sertao/efeitos/golpes.ts',[
 ("      const dado = golpes.findLast((g) => g.alvo === e.unidade && g.tipo === 'acerto');\n      if (dado !== undefined) { dado.matou = true; continue; }\n",
  "      let dado: Golpe | null = null;\n      for (const g of golpes) if (g.alvo === e.unidade && g.tipo === 'acerto') dado = g;\n      if (dado !== null) { dado.matou = true; continue; }\n")])
# queda: gira durante o primeiro passo, sem estalo
ed('src/three/sertao/gente/camada.ts',[
 ("{ if (golpe !== null) virarParaCair(c, golpe.dx, golpe.dz); cair(c, clipesDe(c), HZ, 0); mortos","{ cair(c, clipesDe(c), HZ, 0); if (golpe !== null) virarParaCair(c, golpe.dx, golpe.dz); mortos")])
# sim: a previa diz de quem e cada lugar
ed('src/sim/systems/grupos.ts',[
 ("  state: GameState, ids: readonly string[], destino: TileDeGrid, direcao: number, colunas: number | undefined, dados: GameData,\n): TileDeGrid[] {","  state: GameState, ids: readonly string[], destino: TileDeGrid, direcao: number, colunas: number | undefined, dados: GameData,\n): (TileDeGrid & { readonly id: string })[] {"),
 ("return g.membros.map((_, k) => lugarNoDesenho(k, n, lugar, direcao, porFileira));","return g.membros.map((id, k) => ({ ...lugarNoDesenho(k, n, lugar, direcao, porFileira), id }));")])
ed('src/three/sertao/materia/marcas.ts',[
 ("cal: 7, rua: 8, sulco: 9 } as const","cal: 7, rua: 8, sulco: 9, mira: 10, reza: 11 } as const"),
 ("float folga = iForma.w == 0.0 ? iMais.x : iForma.w > 7.5 ? 0.0 : 0.12;","float folga = iForma.w == 0.0 ? iMais.x : iForma.w > 7.5 && iForma.w < 9.5 ? 0.0 : 0.12;"),
 ("float caixa(vec2 p, vec2 b, float r)","/** Quanto da volta ja correu neste ponto: 0 no norte, no sentido do relogio. */\nfloat volta() { return fract(atan(vLocal.x, -vLocal.y) / 6.2831853 + 1.0); }\nfloat caixa(vec2 p, vec2 b, float r)"),
 ("    a = max(forte, fora * 0.75) + dentro(d) * 0.13;\n    cor = mix(vTinta.rgb, vec3(0.88, 0.97, 1.0), forte);\n","    a = max(forte, fora * 0.75) + dentro(d) * 0.13;\n    cor = mix(vTinta.rgb, vec3(0.88, 0.97, 1.0), forte);\n    // o pedaco que falta no anel e a vida que falta no homem: fica so o fio escuro\n    if (volta() < vMais.x) { cor = vec3(0.03, 0.02, 0.015); a = traco(d, 1.6) * 0.75; }\n"),
 ("  } else if (tipo == 7) {\n    // a planta riscada","""  } else if (tipo == 10) {
    // a mira: so os quatro cantos do quadro
    float d = caixa(vLocal, vMeia, 0.03); vec2 q = vMeia - abs(vLocal);
    float canto = step(max(q.x, q.y), min(vMeia.x, vMeia.y) * 0.62);
    a = traco(d, 4.0) * canto; cor = mix(vec3(0.05, 0.02, 0.01), vTinta.rgb, traco(d, 2.6));
  } else if (tipo == 11) {
    // a reza fecha a volta em torno de quem vai mudar de lado
    float d = length(vLocal) - vMeia.x;
    a = max(traco(d, 4.0) * step(volta(), vMais.x), traco(d, 1.4) * 0.45);
  } else if (tipo == 7) {
    // a planta riscada""")])
