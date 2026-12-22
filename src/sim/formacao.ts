/**
 * K-COMBATE-RECOMPOSICAO — quem vai para qual lugar da fileira. TypeScript puro, sem estado e sem RNG.
 *
 * O lider fica no primeiro lugar. Entre os outros, o maior caminho e o menor possivel; dentro disso, a soma dos quadrados
 * das distancias tambem (vinte homens dao um passo, em vez de um dar vinte). E o que o KaM faz com o metodo hungaro
 * (`HungarianReorderMembers`, src/units/KM_UnitGroup.pas:2071-2115, no 731a8a4).
 *
 * O empate sai pela posicao dos homens (de cima para baixo, da esquerda para a direita) e pela ordem dos lugares: os ids e
 * a ordem da selecao nao mudam o resultado.
 */
interface Ponto { readonly gx: number; readonly gy: number }

/** O quadrado da distancia: inteiro, e na mesma ordem da distancia. */
const custoEntre = (a: Ponto, b: Ponto): number => (a.gx - b.gx) * (a.gx - b.gx) + (a.gy - b.gy) * (a.gy - b.gy);

/** Todos cabem em lugares a ate `teto`? Casamento por caminhos aumentantes. */
function cabem(custos: readonly (readonly number[])[], teto: number): boolean {
  const doLugar = new Array<number>(custos.length).fill(-1);
  const tentar = (homem: number, vistos: Uint8Array): boolean => {
    const linha = custos[homem] as readonly number[];
    for (let lugar = 0; lugar < linha.length; lugar += 1) {
      if ((linha[lugar] as number) > teto || vistos[lugar] === 1) continue;
      vistos[lugar] = 1;
      const dono = doLugar[lugar] as number;
      if (dono === -1 || tentar(dono, vistos)) { doLugar[lugar] = homem; return true; }
    }
    return false;
  };
  for (let homem = 0; homem < custos.length; homem += 1) if (!tentar(homem, new Uint8Array(custos.length))) return false;
  return true;
}

/** O menor teto com que todos cabem. */
function menorTeto(custos: readonly (readonly number[])[]): number {
  const valores = [...new Set(custos.flat())].sort((a, b) => a - b);
  let de = 0;
  let ate = valores.length - 1;
  while (de < ate) {
    const meio = (de + ate) >> 1;
    if (cabem(custos, valores[meio] as number)) ate = meio;
    else de = meio + 1;
  }
  return valores[de] ?? 0;
}

/** O lugar de cada homem com a menor soma, sem passar do teto: o metodo hungaro com potenciais, O(n^3). */
function menorSoma(custos: readonly (readonly number[])[], teto: number): number[] {
  const n = custos.length;
  const PROIBIDO = 1e9;
  const custo = (h: number, l: number): number => {
    const c = custos[h]?.[l] ?? PROIBIDO;
    return c > teto ? PROIBIDO : c;
  };
  // indices de 1 a n; o 0 e o ponto de partida de cada aumento
  const u = new Array<number>(n + 1).fill(0);
  const v = new Array<number>(n + 1).fill(0);
  const dono = new Array<number>(n + 1).fill(0);
  const vindo = new Array<number>(n + 1).fill(0);
  for (let homem = 1; homem <= n; homem += 1) {
    dono[0] = homem;
    let lugar = 0;
    const folga = new Array<number>(n + 1).fill(Number.POSITIVE_INFINITY);
    const usado = new Array<boolean>(n + 1).fill(false);
    do {
      usado[lugar] = true;
      const atual = dono[lugar] as number;
      let passo = Number.POSITIVE_INFINITY;
      let proximo = 0;
      for (let l = 1; l <= n; l += 1) {
        if (usado[l] === true) continue;
        const reduzido = custo(atual - 1, l - 1) - (u[atual] as number) - (v[l] as number);
        if (reduzido < (folga[l] as number)) { folga[l] = reduzido; vindo[l] = lugar; }
        if ((folga[l] as number) < passo) { passo = folga[l] as number; proximo = l; }
      }
      for (let l = 0; l <= n; l += 1) {
        if (usado[l] === true) { u[dono[l] as number] = (u[dono[l] as number] as number) + passo; v[l] = (v[l] as number) - passo; }
        else folga[l] = (folga[l] as number) - passo;
      }
      lugar = proximo;
    } while (dono[lugar] !== 0);
    do {
      const antes = vindo[lugar] as number;
      dono[lugar] = dono[antes] as number;
      lugar = antes;
    } while (lugar !== 0);
  }
  const lugares = new Array<number>(n).fill(0);
  for (let l = 1; l <= n; l += 1) lugares[(dono[l] as number) - 1] = l - 1;
  return lugares;
}

/** O indice do lugar de cada homem: `homens` e `lugares` tem o mesmo tamanho, e o primeiro homem (o lider) fica no primeiro lugar. */
export function distribuir(homens: readonly Ponto[], lugares: readonly Ponto[]): number[] {
  if (homens.length !== lugares.length) throw new Error(`formacao: ${String(homens.length)} homens para ${String(lugares.length)} lugares`);
  const resto = homens.map((p, i) => ({ p, i })).slice(1).sort((a, b) => a.p.gy - b.p.gy || a.p.gx - b.p.gx || a.i - b.i);
  const vagas = lugares.slice(1);
  const custos = resto.map(({ p }) => vagas.map((v) => custoEntre(p, v)));
  const saida = homens.map(() => 0);
  if (resto.length === 0) return saida;
  menorSoma(custos, menorTeto(custos)).forEach((lugar, k) => { saida[(resto[k] as { readonly i: number }).i] = lugar + 1; });
  return saida;
}
