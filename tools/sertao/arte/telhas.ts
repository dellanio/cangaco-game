import { BufferAttribute, BufferGeometry } from 'three';

/** O exportador grava cada água em quadriláteros ABC, ACD. U acompanha o
 * beiral. Dividir nas cristas e canais globais conserva a fase entre painéis.
 * A malha distante e o arquivo original continuam intactos. */
export function curvarTelhas(g: BufferGeometry, nivel: number): BufferGeometry {
  const indice = g.index;
  if (!indice || nivel >= 2) return g;
  let saldo = (nivel === 0 ? 5000 : 1200) - indice.count / 3;
  const pos = g.getAttribute('position'), uv = g.getAttribute('uv');
  const dados = g.getAttribute('aDados'), normal = g.getAttribute('normal');
  const novos: { a: number; b: number; t: number; alto: number }[] = [];
  const faces: number[] = [];
  const ponto = (a: number, b: number, t: number, alto: number): number =>
    pos.count + novos.push({ a, b, t, alto }) - 1;
  for (let i = 0; i < indice.count; i += 3) {
    const a = indice.getX(i), b = indice.getX(i + 1), c = indice.getX(i + 2);
    if (dados.getX(a) !== 11 || normal.getY(a) < 0.52 || i + 5 >= indice.count ||
        indice.getX(i + 3) !== a || indice.getX(i + 4) !== c) {
      faces.push(a, b, c);
      continue;
    }
    const d = indice.getX(i + 5);
    const u = uv.getX(a) * 10, fim = uv.getX(b) * 10;
    // Nas quatro águas, as laterais convergem até a cumeeira. A faixa
    // superior acompanha os mesmos cortes proporcionais, com relevo menor.
    const razao = (uv.getX(c) - uv.getX(d)) * 10 / (fim - u);
    const trapezio = nivel === 1 && razao > 0 && razao < 0.95 &&
      Math.abs(uv.getY(c) - uv.getY(d)) < 0.01 && pos.getY(d) - pos.getY(a) > 0.32 &&
      [b, c, d].every(v => dados.getX(v) === 11 && normal.getY(v) > 0.52);
    if (Math.abs(fim - u) < 1 || Math.abs(uv.getY(a) - uv.getY(b)) > 0.01 ||
        (!trapezio && (Math.abs(uv.getX(a) - uv.getX(d)) > 0.01 || Math.abs(uv.getX(b) - uv.getX(c)) > 0.01)) ||
        Math.abs(pos.getY(d) - pos.getY(a)) < 0.15) {
      faces.push(a, b, c);
      continue;
    }
    const sinal = Math.sign(fim - u);
    const cortes = [u];
    for (let k = Math.floor(u * sinal) + 1; k < fim * sinal; k++) cortes.push(k * sinal);
    cortes.push(fim);
    const custo = (cortes.length - 2) * 2;
    if (custo <= 0 || saldo < custo) { faces.push(a, b, c); continue; }
    saldo -= custo;
    let anterior = 0, topo = 0;
    for (const x of cortes) {
      const t = (x - u) / (fim - u);
      const alto = trapezio && (t === 0 || t === 1) ? 0 : 0.019 * (0.65 + Math.cos(Math.PI * x));
      const baixo = ponto(a, b, t, alto), cima = ponto(d, c, t, trapezio ? alto * razao : alto);
      if (t > 0) faces.push(anterior, baixo, cima, anterior, cima, topo);
      anterior = baixo;
      topo = cima;
    }
    i += 3;
  }
  if (!novos.length) return g;
  const malha = new BufferGeometry();
  for (const [nome, atributo] of Object.entries(g.attributes)) {
    const n = atributo.itemSize;
    const Tipo = atributo.array.constructor as new (n: number) => Float32Array;
    const valores = new Tipo((pos.count + novos.length) * n);
    valores.set(atributo.array);
    novos.forEach(({ a, b, t, alto }, i) => {
      for (let j = 0; j < n; j++) {
        const x = atributo.array[a * n + j]!, y = atributo.array[b * n + j]!;
        const curva = nome === 'position' && j === 1 ? alto : 0;
        valores[(pos.count + i) * n + j] = x + (y - x) * t + curva;
      }
    });
    malha.setAttribute(nome, new BufferAttribute(valores, n, atributo.normalized));
  }
  malha.setIndex(faces);
  return malha;
}
