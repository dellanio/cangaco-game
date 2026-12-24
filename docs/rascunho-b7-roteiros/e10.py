import sys; sys.path.insert(0,'..'); from ed import ed
ed('src/three/sertao/sinais/placas.ts', [
("/** O nome de cada desenho do quadro de placas, na ordem em que ele e pintado. */\nconst MATERIAIS = Object.keys(custoDoPredio(gameData.predios[0]!));\n",
 "const MATERIAIS = Object.keys(custoDoPredio(gameData.predios[0]!));\n/** O nome de cada desenho do quadro de placas, na ordem em que ele e pintado. */\n"),
])
ed('src/three/sertao/predios/camada.ts', [("const ALTO_TIPICO = 2.6;\n","export const ALTO_TIPICO = 2.6;\n")])
ed('src/three/sertao/predios/estoque.ts', [
("export interface Pilha {", "/** Quantas pecas lado a lado cabem na largura de uma pilha. Bicho anda aos pares. */\nexport const porFileira = (largoDaPeca: number, bicho: boolean): number => (bicho ? 2 : Math.max(1, Math.round(LARGO_DA_PILHA / Math.max(0.05, largoDaPeca))));\n\nexport interface Pilha {"),
("        const porFileira = bicho ? 2 : Math.max(1, Math.round(LARGO_DA_PILHA / Math.max(0.05, m.largo * t)));\n", "        const fileira = porFileira(m.largo * t, bicho);\n"),
("          const camada = Math.floor(i / porFileira);\n          const nesta = Math.min(porFileira, n - camada * porFileira);\n          const u = (i % porFileira) - (nesta - 1) / 2;\n",
 "          const camada = Math.floor(i / fileira);\n          const nesta = Math.min(fileira, n - camada * fileira);\n          const u = (i % fileira) - (nesta - 1) / 2;\n"),
("const BICHOS: ReadonlySet<string>", "export const BICHOS: ReadonlySet<string>"),
("const NO_ARMAZEM = 0.74;", "export const NO_ARMAZEM = 0.74;"),
])
