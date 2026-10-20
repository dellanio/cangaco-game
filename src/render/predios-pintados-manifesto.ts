/** Alternativas de predio sao apresentacao DEV; nao mudam o manifesto versionado. */
import type { EntradaDeAsset, Manifesto } from './manifesto';
import { ehEntradaDePredio } from './manifesto';
export function manifestoComPrediosPintados(normal: Manifesto, alternativas: readonly EntradaDeAsset[] = []): Manifesto {
  if (alternativas.length === 0) return normal;
  const porId = new Map<string, EntradaDeAsset>();
  for (const alternativa of alternativas) {
    if (porId.has(alternativa.id)) throw new Error(`Predio pintado duplicado: ${alternativa.id}`);
    const original = normal.assets.find((e): e is EntradaDeAsset => ehEntradaDePredio(e) && e.id === alternativa.id);
    if (!original) throw new Error(`Predio pintado sem tipo existente: ${alternativa.id}`);
    if (original.footprint.some((n, i) => n !== alternativa.footprint[i])) throw new Error(`Predio pintado muda footprint: ${alternativa.id}`);
    if (Object.keys(original.estados).some(estado => alternativa.estados[estado] === undefined)) throw new Error(`Predio pintado perde estado: ${alternativa.id}`);
    if (alternativa.tamanho.some(n => !Number.isInteger(n) || n <= 0)
      || alternativa.anchor.some(n => !Number.isFinite(n) || n < 0 || n > 1)) throw new Error(`Predio pintado com geometria invalida: ${alternativa.id}`);
    porId.set(alternativa.id, alternativa);
  }
  return { ...normal, assets: normal.assets.map(e => ehEntradaDePredio(e) ? porId.get(e.id) ?? e : e) };
}