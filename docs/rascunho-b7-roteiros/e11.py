import sys; sys.path.insert(0,'..'); from ed import ed
ed('src/three/sertao/materia/familia-de-pecas.ts', [
("export interface PecaDaFamilia {",
 """/** O jeito de andar de cada parte movel, no quarto numero do pivo. O vertice (`materia/peca.ts`) usa os mesmos numeros. */
export const ANDAR = { parada: 0, giraDeFrente: 1, giraDeitada: 2, giraDeLado: 3, fole: 4, bandeira: 5 } as const;
/** O eixo vem nos eixos do Blender: x leste, y norte, z para cima. */
export function andarDaParte(p: Parte): number {
  if (p.nome === 'bandeira') return ANDAR.bandeira;
  if (p.nome === 'fole') return ANDAR.fole;
  if (p.nome === 'vento') return ANDAR.parada;
  const [x, y, z] = p.eixo;
  return Math.abs(y) > 0.5 ? ANDAR.giraDeFrente : Math.abs(z) > 0.5 ? ANDAR.giraDeitada : Math.abs(x) > 0.5 ? ANDAR.giraDeLado : ANDAR.parada;
}

export interface PecaDaFamilia {"""),
("import type { Modelo } from './glb';", "import type { Modelo, Parte } from './glb';"),
("    f.set([x, z, -y, 1], Number(n) * 4);", "    f.set([x, z, -y, andarDaParte(p)], Number(n) * 4);"),
])
ed('src/three/sertao/materia/peca.ts', [
("""    if (parte == 9) {
      // a bandeira ondula do mastro para a ponta
""", """    // `ANDAR` em materia/familia-de-pecas.ts: 1 a 3 dao a volta num eixo, 4 e o fole, 5 a bandeira
    int andar = int(pivo.w + 0.5);
    float a = iEstado.z * 6.2831853; float c = cos(a); float s = sin(a);
    if (andar == 5) {
      // a bandeira ondula do mastro para a ponta
"""),
("""    } else if (parte < 10) {
      float a = iEstado.z * 6.2831853 * pivo.w; float c = cos(a); float s = sin(a);
      q.xy = mat2(c, s, -s, c) * q.xy; n.xy = mat2(c, s, -s, c) * n.xy;
    }
""", """    } else if (andar == 1) { q.xy = mat2(c, s, -s, c) * q.xy; n.xy = mat2(c, s, -s, c) * n.xy; }
    else if (andar == 2) { q.xz = mat2(c, s, -s, c) * q.xz; n.xz = mat2(c, s, -s, c) * n.xz; }
    else if (andar == 3) { q.yz = mat2(c, s, -s, c) * q.yz; n.yz = mat2(c, s, -s, c) * n.yz; }
    // o fole enche e esvazia, com o fundo preso no cavalete
    else if (andar == 4) q.y *= 0.62 + 0.38 * c;
"""),
])
ed('tests/sertao/K-ARTE-TRINTA-PREDIOS.test.ts', [
("import type { Modelo } from '../../src/three/sertao/materia/glb';\n", "import { ANDAR, andarDaParte } from '../../src/three/sertao/materia/familia-de-pecas';\nimport type { Modelo } from '../../src/three/sertao/materia/glb';\n"),
("/** Quem tem peca que anda, e qual e ela. O numero e o da parte no modelo (`tools/sertao/blender`). */\nconst ANDA: Readonly<Record<string, readonly [number, string]>> = {\n  mill: [1, 'roda'], sawmill: [1, 'serra'], wineyard: [2, 'moenda'], iron_smithy: [2, 'fole'], metallurgists: [2, 'fole'],\n  gold_mine: [1, 'sarilho'], iron_mine: [1, 'sarilho'], coal_mine: [3, 'sarilho'],\n};\n",
 "/** Quem tem peca que anda, qual e ela, e como anda. O numero e o da parte no modelo (`tools/sertao/blender`). */\nconst ANDA: Readonly<Record<string, readonly [number, string, number]>> = {\n  mill: [1, 'roda', ANDAR.giraDeFrente], sawmill: [1, 'serra', ANDAR.giraDeFrente], wineyard: [2, 'moenda', ANDAR.giraDeitada],\n  iron_smithy: [2, 'fole', ANDAR.fole], metallurgists: [2, 'fole', ANDAR.fole],\n  gold_mine: [1, 'roldana', ANDAR.giraDeFrente], iron_mine: [1, 'roldana', ANDAR.giraDeFrente], coal_mine: [3, 'sarilho', ANDAR.giraDeLado],\n};\n"),
("    for (const [id, [parte, nome]] of Object.entries(ANDA)) {\n      expect(casa(id).partes[String(parte)], `${id}: ${nome}`).toBeDefined();\n",
 "    for (const [id, [parte, nome, andar]] of Object.entries(ANDA)) {\n      const p = casa(id).partes[String(parte)]!;\n      expect(p.nome, id).toBe(nome);\n      expect(andarDaParte(p), `${id}: ${nome}`).toBe(andar);\n"),
("  it('casas do mesmo lote tem contornos", """  it('nenhuma parte fica sem jeito de andar, e so a bandeira ondula', () => {
    for (const [id, m] of acervo.predios) for (const [n, p] of Object.entries(m.partes)) {
      expect(andarDaParte(p), `${id}: ${p.nome}`).not.toBe(ANDAR.parada);
      expect(andarDaParte(p) === ANDAR.bandeira, `${id}: ${p.nome}`).toBe(p.nome === 'bandeira');
      if (p.nome !== 'bandeira') expect(ANDA[id]?.[0], `${id}: ${p.nome} fora da lista`).toBe(Number(n));
    }
  });

  it('casas do mesmo lote tem contornos"""),
])
