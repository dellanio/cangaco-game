import sys; sys.path.insert(0,'..')
from ed import ed
ed('src/three/sertao/acervo.ts', [
 ("  readonly gente: ReadonlyMap<string, Modelo>;\n", "  readonly gente: ReadonlyMap<string, Modelo>;\n  /** Muro, casario, portao e o resto do que da cara as fases (`mundo/paisagem.ts`). */\n  readonly cenario: ReadonlyMap<string, Modelo>;\n"),
 ("  const [texturas, plantas, predios, mercadorias, gente, pe, montado, icones] = await Promise.all([\n    carregarTexturas(`${PASTA}texturas/`, 4), juntar('plantas'), juntar('predios'), juntar('mercadorias'), juntar('gente'),\n",
  "  const [texturas, plantas, predios, mercadorias, gente, cenario, pe, montado, icones] = await Promise.all([\n    carregarTexturas(`${PASTA}texturas/`, 4), juntar('plantas'), juntar('predios'), juntar('mercadorias'), juntar('gente'), juntar('cenario'),\n"),
 ("    texturas, plantas, predios, mercadorias, gente, icones, poses,", "    texturas, plantas, predios, mercadorias, gente, cenario, icones, poses,"),
 ("for (const m of [plantas, predios, mercadorias, gente].flatMap", "for (const m of [plantas, predios, mercadorias, gente, cenario].flatMap"),
])
ed('src/three/sertao/mundo/solo.ts', [
 ("  /** Quanto de rua, rocado ou terreiro ha no ponto", "  /** Os caminhos batidos da paisagem: pintam o mesmo canal do terreiro, mais fracos, e ficam por baixo dele. */\n  trilhas(linhas: readonly (readonly (readonly [number, number])[])[]): void;\n  /** Quanto de rua, rocado ou terreiro ha no ponto"),
 ("/** Quanto o borrado da beira ocupa", "/** Meia largura do caminho batido, ate onde ele some, e a forca dele: menos que a rua, que e de quem constroi. */\nconst TRILHA = { meia: 0.55, some: 1.25, forca: 0.62 } as const;\n/** Quanto o borrado da beira ocupa"),
 ("  let lidasObras: readonly Lote[] = [];\n", "  let lidasObras: readonly Lote[] = [];\n  /** O caminho batido de cada ponto: o que fica no canal do terreiro quando a casa sai de cima. */\n  let batido: Uint8Array | null = null;\n"),
 ("{ dados[(j * w + i) * 4 + 2] = 0; dados[(j * w + i) * 4 + 3] = 0; }", "{ dados[(j * w + i) * 4 + 2] = batido?.[j * w + i] ?? 0; dados[(j * w + i) * 4 + 3] = 0; }"),
 ("    ocupado(x, z) {\n", '''    trilhas(linhas) {
      if (linhas.length === 0) return;
      batido = new Uint8Array(w * h);
      for (const pontos of linhas) for (let k = 0; k + 1 < pontos.length; k += 1) {
        const [ax, az] = pontos[k]!; const [bx, bz] = pontos[k + 1]!;
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - 2) * PONTOS)); const i1 = Math.min(w, Math.ceil((Math.max(ax, bx) + 2) * PONTOS));
        const j0 = Math.max(0, Math.floor((Math.min(az, bz) - 2) * PONTOS)); const j1 = Math.min(h, Math.ceil((Math.max(az, bz) + 2) * PONTOS));
        for (let j = j0; j < j1; j += 1) for (let i = i0; i < i1; i += 1) {
          const x = (i + 0.5) / PONTOS; const z = (j + 0.5) / PONTOS;
          // o pe nao anda em linha reta: o caminho serpenteia menos de meia celula
          const torto = 0.35 * Math.sin(x * 0.61 + z * 0.37) + 0.18 * Math.sin(x * 1.7 - z * 1.3);
          const v = 255 * TRILHA.forca * (1 - suave(TRILHA.meia, TRILHA.some, ateOSegmento(x + torto, z + torto, ax, az, bx, bz)));
          const o = j * w + i;
          if (v > batido[o]!) { batido[o] = v; if (v > dados[o * 4 + 2]!) dados[o * 4 + 2] = v; }
        }
      }
      retalhos.tudo();
    },
    ocupado(x, z) {
'''),
])
ed('src/three/sertao/mundo/vegetacao.ts', [
 ("import type { Solo } from './solo';\n", "import type { Paisagem } from './paisagem';\nimport type { Solo } from './solo';\n"),
 ("'xique-xique': 0.7, muda: 0.7, toco: 0.6 };", "'xique-xique': 0.7, muda: 0.7, toco: 0.6, carnauba: 2.0, coqueiro: 1.9, embauba: 1.8, bananeira: 1.0 };"),
 ("{ juazeiro: 0.22, umbuzeiro: 0.9, muda: 0.4, macambira: 0.3 };", "{ juazeiro: 0.22, umbuzeiro: 0.9, muda: 0.4, macambira: 0.3, carnauba: 0.12, coqueiro: 0.12, embauba: 0.2, bananeira: 0.3 };"),
 ("    return { modelo: nome, escala: 1 };\n  }\n", "    return { modelo: paisagem.planta(nome, alturas.daAgua(gx + 0.5, gz + 0.5)), escala: 1 };\n  }\n"),
 ("      for (const [chave, r] of visao.recursos) {\n", "      for (const [chave, r] of visao.recursos) {\n        // o portao trancado e um recurso para a regra; para quem olha, sao as folhas dele (`cenario.ts`)\n        if (escondidas.has(chave)) continue;\n"),
])
ed('src/three/sertao/mundo/vegetacao.ts', [
 ("contato: Contato['plantas'], codigos: Uint8Array, codigoDaGrama: number): Vegetacao {", "contato: Contato['plantas'], codigos: Uint8Array, codigoDaGrama: number, paisagem: Paisagem, escondidas: ReadonlySet<string>): Vegetacao {"),
])
c='src/three/sertao/mundo/cenario.ts'
ed(c, [
 ("  if (prazo === undefined || !('ticks' in prazo)) return quantas;", "  if (prazo?.ticks === undefined) return quantas;"),
 ("/** O portao da fase, das celulas do dado dela: a dobradica no meio do muro, uma folha para cada ponta. */\nexport function portaoDaFase(idDaFase: string | undefined): Portao | null {\n  const p = idDaFase === undefined ? undefined : faseDaCampanha(idDaFase, gameData).portao;\n",
  "/** O portao da fase do mapa aberto, das celulas do dado dela: a dobradica no meio do muro, uma folha para cada ponta. */\nexport function portaoDoMapa(): Portao | null {\n  const p = gameData.campanha.fases.find((f) => f.id === gameData.mapa.id)?.portao;\n"),
 ("alturas: Alturas, paisagem: Paisagem): Cenario {", "alturas: Alturas, paisagem: Paisagem, portao: Portao | null): Cenario {"),
 ("  if (paisagem.temPortao) pecas.set(", "  if (portao !== null) pecas.set("),
 ("  let portao: Portao | null = null;\n", ""),
 ("      if (paisagem.temPortao) {\n        portao ??= portaoDaFase(estado.fase?.id);\n        const trancado = portao !== null && [...portao.chaves].some((c) => visao.recursos.has(c));\n        alvo = portao === null || trancado ? 0 : 1;\n        if (!pronto) aberto = alvo;\n      }\n",
  "      if (portao !== null) {\n        alvo = [...portao.chaves].some((c) => visao.recursos.has(c)) ? 0 : 1;\n        if (!pronto) aberto = alvo;\n      }\n"),
 ("conhecidas.length = 0; portao = null; portaoConhecido = false;", "conhecidas.length = 0; portaoConhecido = false;"),
])
ed('src/three/sertao/mundo/mundo.ts', [
 ("import { criarLuz } from './luz';\n", "import { criarCenario, portaoDoMapa } from './cenario';\nimport type { Cenario } from './cenario';\nimport { criarLuz } from './luz';\n"),
 ("import { criarSolo } from './solo';\n", "import { criarPaisagem } from './paisagem';\nimport { criarSolo } from './solo';\n"),
 ("  readonly estoque: Estoque;\n", "  readonly estoque: Estoque;\n  readonly cenario: Cenario;\n"),
 ("  const vegetacao = criarVegetacao(cena, ambiente, acervo, alturas, solo, contato.plantas, codigos, codigoDe('grama'));\n",
  "  const paisagem = criarPaisagem(gameData.mapa.id, (x, z) => x >= 0 && z >= 0 && x < largura && z < altura && codigos[z * largura + x] === codigoDe('rocha'));\n  const portao = paisagem.temPortao ? portaoDoMapa() : null;\n  solo.trilhas(paisagem.trilhas);\n  const vegetacao = criarVegetacao(cena, ambiente, acervo, alturas, solo, contato.plantas, codigos, codigoDe('grama'), paisagem, portao?.chaves ?? new Set());\n"),
 ("    ...[...acervo.mercadorias].map(([nome, modelo]) => ({ nome, modelo, sombra: false })),\n", "    ...[...acervo.mercadorias].map(([nome, modelo]) => ({ nome, modelo, sombra: false })),\n    ...[...acervo.cenario].map(([nome, modelo]) => ({ nome, modelo, sombra: true })),\n"),
 ("  const estoque = criarEstoque(casas, acervo, alturas);\n", "  const estoque = criarEstoque(casas, acervo, alturas);\n  const cenario = criarCenario(casas, acervo, alturas, paisagem, portao);\n"),
 ("    ambiente, alturas, predios, estoque, gente,", "    ambiente, alturas, predios, estoque, cenario, gente,"),
 ("      estoque.sincronizar(agora, predios.naTela, mexidos.length > 0);\n", "      estoque.sincronizar(agora, predios.naTela, mexidos.length > 0);\n      cenario.sincronizar(agora, visao, [...predios.prontos, ...predios.obras, ...predios.plantas]);\n"),
 ("      estoque.desenhar(q.vista.pxPorCelula);\n", "      estoque.desenhar(q.vista.pxPorCelula);\n      cenario.desenhar(q.vista, q.deltaMs);\n"),
 ("estoque.reiniciar(); gente.reiniciar();", "estoque.reiniciar(); cenario.reiniciar(); gente.reiniciar();"),
 ("vegetacao, predios, estoque, casas,", "vegetacao, predios, estoque, cenario, casas,"),
])
ed('tools/data-schema.js', [("'multiplayer', 'roteiro-da-campanha'];", "'multiplayer', 'roteiro-da-campanha', 'paisagem-da-campanha'];")])
ed('tools/validate-data.js', [
 ("validarCampanha, validarRoteiroDaCampanha } =", "validarCampanha, validarRoteiroDaCampanha, validarPaisagemDaCampanha } ="),
 ("...validarRoteiroDaCampanha(campanha, interfaceUi['roteiro-da-campanha'])];", "...validarRoteiroDaCampanha(campanha, interfaceUi['roteiro-da-campanha']), ...validarPaisagemDaCampanha(dados, campanha, interfaceUi['paisagem-da-campanha'])];"),
])
ed('tools/data-rules.js', [
 ("module.exports = { validarRoteiroDaCampanha,", '''/**
 * K-ARTE-PAISAGEM-DAS-DEZ-FASES — o dado da paisagem aponta fase, especie e peca que existem, dentro do mapa. A arvore que se corta nao
 * muda de cara, e a peca alta posta a mao so fica em celula que nao se pisa.
 */
function validarPaisagemDaCampanha(dados, fases, paisagem) {
  const erros = [];
  const e = (m) => erros.push(`interface/paisagem-da-campanha: ${m}`);
  if (!paisagem || typeof paisagem.fases !== 'object' || typeof paisagem.pecas !== 'object') return ['interface/paisagem-da-campanha: precisa de `pecas` e `fases`'];
  const especies = dados.resources.tipos.tree.especies;
  const fechado = new Set(dados.terrain.intransponivel);
  for (const id of Object.keys(paisagem.fases)) if (!Object.hasOwn(fases, id)) e(`fase '${id}' nao existe em data/campanha`);
  for (const [id, fase] of Object.entries(fases)) {
    const p = paisagem.fases[id];
    if (!p) { e(`falta a fase '${id}'`); continue; }
    const { largura, altura, linhas, legenda } = fase.mapa;
    const dentro = ([x, z]) => Number.isFinite(x) && Number.isFinite(z) && x >= 0 && z >= 0 && x <= largura && z <= altura;
    const terreno = (x, z) => legenda[(linhas[Math.floor(z)] || '')[Math.floor(x)]];
    for (const t of p.plantas || []) {
      if (!especies.lista.includes(t.especie)) e(`${id}: '${t.especie}' nao e especie de arvore`);
      if (especies.cortaveis.includes(t.especie)) e(`${id}: '${t.especie}' se corta, e a arvore de corte e a mesma em toda fase`);
      if (especies.cortaveis.includes(t.vira) || t.vira === 'juazeiro') e(`${id}: '${t.especie}' nao pode parecer a arvore de corte`);
    }
    (p.trilhas || []).forEach((l, i) => { if (l.length < 2 || !l.every(dentro)) e(`${id}: a trilha ${i} precisa de dois pontos ou mais, dentro do mapa`); });
    for (const f of [...(p.muros || []), ...(p.casario ? [p.casario] : []), ...(p.cordao ? [p.cordao] : []), ...(p.sacas ? [p.sacas] : [])]) if (!dentro(f.de) || !dentro(f.ate)) e(`${id}: faixa fora do mapa`);
    for (const [x, z] of [...(p.quinas || []), ...(p.umbrais || [])]) if (!fechado.has(terreno(x, z))) e(`${id}: quina ou umbral em (${x},${z}) fora da rocha`);
    for (const s of p.soltas || []) {
      const peca = paisagem.pecas[s.peca];
      if (!peca) { e(`${id}: a peca '${s.peca}' nao existe`); continue; }
      if (!dentro([s.x, s.z])) e(`${id}: '${s.peca}' fora do mapa`);
      else if (!peca.rasteira && !fechado.has(terreno(s.x, s.z))) e(`${id}: '${s.peca}' em (${s.x},${s.z}) e alta e esta onde se anda`);
    }
    if ((p.portao === true) !== (fase.portao !== undefined)) e(`${id}: portao so na fase que tem portao`);
  }
  return erros;
}
module.exports = { validarPaisagemDaCampanha, validarRoteiroDaCampanha,'''),
])
