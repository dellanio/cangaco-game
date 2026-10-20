import tipos from '../../data/units.json';
import { DIRECOES, direcaoDoPasso } from './manifesto';
import type { Direcao } from './manifesto';
const militares = new Set([...tipos.militares.tipos, ...tipos.mercenarios.tipos].map((t) => t.id));
export function tipoMilitar(tipo: string): boolean { return militares.has(tipo); }
export function direcaoMilitar(direcao: number | undefined): Direcao {
  const d = direcao ?? 4;
  if (!Number.isInteger(d) || d < 0 || d > 7) throw new Error(`Direção militar inválida: ${d}`);
  return DIRECOES[d]!;
}
/** I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA: o militar com passo olha na direcao do passo (oito octantes); parado, na da sim
 *  (a formacao e a luta), como na D-TELA-05b. A sim so muda a direcao dele ao parar e ao lutar: sem isto, na marcha ele
 *  andava de costas. O civil segue o passo, como sempre. */
export function alvoDaDirecao(tipo: string, direcao: number | undefined, dx: number, dy: number, direcoes: 4 | 8 | null): Direcao | null {
  if (tipoMilitar(tipo)) return direcaoDoPasso(dx, dy, direcoes ?? 8) ?? direcaoMilitar(direcao);
  return direcoes === null ? null : direcaoDoPasso(dx, dy, direcoes);
}
