/** Sombra medida na arte; a regra generica premium permanece separada. */
export interface SombraDoAsset {
  readonly ponto: readonly [number, number];
  readonly largura: number;
  readonly altura: number;
  readonly opacidade: number;
}
export interface ElipseDoAsset { readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly opacidade: number }
export function ehSombraDoAsset(v: unknown): v is SombraDoAsset {
  if (typeof v !== 'object' || v === null || !('ponto' in v) || !('largura' in v) || !('altura' in v) || !('opacidade' in v)) return false;
  return Array.isArray(v.ponto) && v.ponto.length === 2 && v.ponto.every(n => typeof n === 'number' && Number.isFinite(n))
    && typeof v.largura === 'number' && Number.isFinite(v.largura) && v.largura > 0
    && typeof v.altura === 'number' && Number.isFinite(v.altura) && v.altura > 0
    && typeof v.opacidade === 'number' && Number.isFinite(v.opacidade) && v.opacidade >= 0 && v.opacidade <= 1;
}
export function elipseDoAsset(s: SombraDoAsset, origem: readonly [number, number], tamanho: readonly [number, number],
  m: { readonly a: number; readonly b: number; readonly c: number; readonly d: number; readonly tx: number; readonly ty: number }): ElipseDoAsset {
  const dx = s.ponto[0] - origem[0] * tamanho[0], dy = s.ponto[1] - origem[1] * tamanho[1];
  return { x: m.tx + m.a * dx + m.c * dy, y: m.ty + m.b * dx + m.d * dy,
    w: s.largura * Math.hypot(m.a, m.b), h: s.altura * Math.hypot(m.c, m.d), opacidade: s.opacidade };
}
export function ehElipseDoAsset(v: unknown): v is ElipseDoAsset {
  return typeof v === 'object' && v !== null && ['x', 'y', 'w', 'h', 'opacidade'].every(k => k in v && typeof Reflect.get(v, k) === 'number' && Number.isFinite(Reflect.get(v, k)));
}
