/** Preserva o porte logico quando o PNG vegetal tem mais pixels por unidade. */
export function escalaPelaResolucaoDaVegetacao(
  tamanho: readonly [number, number], fonte: { readonly width: number; readonly height: number }, escalaLogica: number,
): number {
  if (!Number.isFinite(fonte.width) || !Number.isFinite(fonte.height) || fonte.width <= 0 || fonte.height <= 0) return escalaLogica;
  const x = tamanho[0] / fonte.width, y = tamanho[1] / fonte.height;
  return Number.isFinite(x) && x > 0 && x === y ? escalaLogica * x : escalaLogica;
}
