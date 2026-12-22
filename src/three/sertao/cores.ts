// As cores dos bandos, do tema. Em linear, que e como o shader soma luz.
import { Color } from 'three';
import tema from '../../../data/theme-sertao.json';

const CINZA = '#8a8378';
const DO_TEMA = Object.fromEntries(Object.entries(tema).flatMap(([, v]) => (typeof v === 'object' && v !== null && '0' in v && typeof (v as Record<string, unknown>)['0'] === 'object' ? Object.entries(v as Record<string, { cor?: string }>) : [])));
const guardadas = new Map<number, Color>();
export const corEmTexto = (lado: number): string => DO_TEMA[String(lado)]?.cor ?? CINZA;
export function corDoBando(lado: number): Color {
  let c = guardadas.get(lado);
  if (c === undefined) { c = new Color(corEmTexto(lado)); guardadas.set(lado, c); }
  return c;
}
