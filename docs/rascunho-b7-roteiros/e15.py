import sys; sys.path.insert(0,'..'); from ed import ed
ed('tests/sertao/K-ARTE-TRINTA-PREDIOS.test.ts', [
("import { gameData } from '../../src/sim/data';\n", "import { gameData } from '../../src/sim/data';\nimport type { PredioCompleto } from '../../src/sim/state';\n"),
])
ed('src/three/sertao/predios/estoque.ts', [
("  /** Centros das pilhas, para a sombra de contato: x, z alternados. */\n  readonly chao: number[];\n", "  /** Centros das pilhas, para a sombra de contato: x, z alternados. */\n  readonly chao: number[];\n  /** As pilhas desenhadas e onde ficou o meio de cada uma, em celulas do mapa. Para teste e diagnostico. */\n  readonly aVista: readonly { readonly predio: string; readonly mercadoria: string; readonly n: number; readonly x: number; readonly z: number }[];\n"),
("  const chao: number[] = [];\n  let lista", "  const chao: number[] = [];\n  const aVista: { predio: string; mercadoria: string; n: number; x: number; z: number }[] = [];\n  let lista"),
("    chao.length = 0;\n", "    chao.length = 0; aVista.length = 0;\n"),
("        if (c.y < 0.1) chao.push(x, z);\n", "        if (c.y < 0.1) chao.push(x, z);\n        aVista.push({ predio: v.id, mercadoria: p.mercadoria, n, x, z });\n"),
("    chao,\n    sincronizar(", "    chao, aVista,\n    sincronizar("),
])
ed('src/three/sertao/mundo/mundo.ts', [
("  readonly predios: CamadaDePredios;\n", "  readonly predios: CamadaDePredios;\n  readonly estoque: Estoque;\n"),
("import { criarEstoque } from '../predios/estoque';\n", "import { criarEstoque } from '../predios/estoque';\nimport type { Estoque } from '../predios/estoque';\n"),
])
