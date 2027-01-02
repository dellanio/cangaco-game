// A sombra de contato: o escuro onde a parede, o tronco e o pe encontram o chao. E ela que assenta as coisas.
import type { IUniform, Scene } from 'three';
import { ALTURA_DO_SOL } from './luz';
import { sombrasDosPredios } from './sombra-de-telhado';
import type { Acervo } from '../acervo';
import { corDoBando } from '../cores';
import { MILITARES } from '../gente/camada';
import type { CamadaDeGente } from '../gente/camada';
import type { Ambiente } from '../materia/ambiente';
import { MARCA, Marcas } from '../materia/marcas';
import type { CamadaDePredios } from '../predios/camada';

// tres numeros, e nao um vetor espalhado na chamada: `...cor` cria uma lista por pessoa a cada quadro (550 bytes medidos)
const [ER, EG, EB] = [0.023, 0.024, 0.038] as const;
const [TR, TG, TB] = [0.74, 0.52, 0.29] as const;
const SOMBRA_EM_PE = 0.96 / Math.tan(ALTURA_DO_SOL * Math.PI / 180);

/** Dos pes ao meio do corpo deitado, em celulas. */
const TOMBO = 0.34;
const [CR, CG, CB] = [0.74, 0.68, 0.56] as const;
/** Ate aqui a obra ainda e so chao: o risco de cal diz onde a casa vai ficar. Apaga quando a parede sobe. */
const RISCO_ATE = 0.4;

/** `parte`: quanto do escuro inteiro ela leva; a peca que mal sai do chao so assenta, sem abrir um buraco no meio dela. */
export interface ManchasDoCenario { limpar(): void; por(x: number, z: number, meiaX: number, meiaZ: number, giro: number, parte?: number): void; enviar(): void }

export interface Contato {
  /** Uma mancha parada, refeita quando as plantas mudam. */
  readonly plantas: { limpar(): void; por(x: number, z: number, raio: number, projecao?: number): void; enviar(): void };
  /** A mancha das pecas do cenario, refeita a cada quadro so com as que estao na tela. */
  readonly cenario: ManchasDoCenario;
  /** `pilhas`: x e z alternados do pe de cada pilha de mercadoria. */
  desenhar(predios: CamadaDePredios, gente: CamadaDeGente, pilhas: readonly number[]): void;
  descartar(): void;
}

/** Meia-medida do risco do bando debaixo do cavalo: passa das patas em qualquer rumo, e por isso nao precisa sair do lugar. */
export const RISCO_DO_CAVALO = { x: 0.44, z: 0.41 } as const;

export function criarContato(cena: Scene, a: Ambiente, fracao: IUniform<number>, acervo: Acervo): Contato {
  const sombras = sombrasDosPredios(acervo.predios);
  const paradas = new Marcas(cena, a, fracao, 4000, 1, 1, false);
  const vivas = new Marcas(cena, a, fracao, 1800, 1, 2, false);
  // a da casa e larga: com poucos vertices o relevo furaria a mancha numa diagonal
  const casas = new Marcas(cena, a, fracao, 200, 10, 2, false, false, sombras.textura);
  const pecas = new Marcas(cena, a, fracao, 700, 6, 2, false);
  return {
    plantas: {
      limpar() { paradas.limpar(); },
      por(x, z, raio, projecao = 0) {
        if (projecao > 0) {
          // O mesmo quad recebe o pé do tronco e o recorte da copa ao norte.
          paradas.por(MARCA.mancha, x, z, x, z, raio, raio, 0, ER, EG, EB, 0.64, 0.12 * raio, -projecao);
          return;
        }
        paradas.por(MARCA.mancha, x, z - raio * 0.38, x, z - raio * 0.38, raio * 0.48, raio * 0.62, 0, ER, EG, EB, 0.61, raio * 0.47);
      },
      enviar() { paradas.enviar(); },
    },
    cenario: {
      limpar() { pecas.limpar(); },
      // o escuro comeca um pouco para dentro do pe e escorre para fora: a peca larga e alta escorre mais, e a miuda so encosta
      por(x, z, meiaX, meiaZ, giro, parte = 1) {
        const fina = Math.min(meiaX, meiaZ); const s = Math.min(0.55, 0.07 + 0.5 * fina); const r = s * 0.35;
        pecas.por(MARCA.mancha, x, z, x, z, Math.max(0.02, meiaX - r), Math.max(0.02, meiaZ - r), giro, ER, EG, EB, (fina < 0.6 ? 0.46 : 0.62) * parte, s);
      },
      enviar() { pecas.enviar(); },
    },
    desenhar(predios, gente, pilhas) {
      vivas.limpar(); casas.limpar();
      for (const { lote: l } of predios.ruinas) casas.por(MARCA.mancha, (l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2, (l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2, (l.x1 - l.x0) / 2 - 0.2, (l.z1 - l.z0) / 2 - 0.3, 0, ER, EG, EB, 0.45, 0.55);
      for (const p of predios.naTela.values()) {
        const { x0, z0, x1, z1 } = p.lote;
        const k = Math.min(1, p.obra * 3);
        if (p.obra < RISCO_ATE) casas.por(MARCA.cal, (x0 + x1) / 2, (z0 + z1) / 2, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 - 0.12, (z1 - z0) / 2 - 0.12, 0, CR, CG, CB, 0.9 * (1 - p.obra / RISCO_ATE) ** 0.5);
        // o corpo da casa ocupa o fundo do lote; a faixa da porta fica clara
        const silhueta = p.obra === 1 && p.dano < 0.25 ? sombras.indices.get(p.tipo) ?? 0 : 0;
        casas.por(MARCA.mancha, p.cx, p.cz, p.cx, p.cz, (x1 - x0) / 2 - 0.31, (z1 - z0) / 2 - 0.41,
          0, ER, EG, EB, (silhueta ? 0.89 : 0.30) * k, 0.24, silhueta);
      }
      for (let i = 0; i < pilhas.length; i += 2) vivas.por(MARCA.mancha, pilhas[i]!, pilhas[i + 1]!, pilhas[i]!, pilhas[i + 1]!, 0.12, 0.07, 0, ER, EG, EB, 0.55, 0.2);
      for (const c of gente.vivos.values()) {
        const m = c.familia === 'montado';

        vivas.por(MARCA.mancha, c.x0 + c.dx0, c.z0 + c.dz0,
          c.x1 + c.dx1, c.z1 + c.dz1, m ? 0.16 : 0.10, m ? 0.43 : 0.055, m ? c.g1 : 0, ER, EG, EB, 0.48, m ? 0.16 : 0.085, m ? 0 : SOMBRA_EM_PE * c.tamanho);
        if (!MILITARES.has(c.tipo)) continue;
        if (!m) vivas.por(MARCA.mancha, c.x0 + c.dx0, c.z0 + c.dz0, c.x1 + c.dx1, c.z1 + c.dz1,
          0.145, 0.061, c.g1, ER, EG, EB, 0.78, 0.11);
        // ao sul do pe de quem anda, e debaixo do cavalo; sem girar com o corpo, a forma se le sempre do mesmo jeito
        const cor = corDoBando(c.lado);
        vivas.por(MARCA.lado, c.x0, c.z0 + (m ? 0.04 : 0.17), c.x1, c.z1 + (m ? 0.04 : 0.17), m ? RISCO_DO_CAVALO.x : 0.23, m ? RISCO_DO_CAVALO.z : 0.13, 0, cor.r, cor.g, cor.b, 1, c.lado);
      }
      // quem caiu fica sobre terra revolvida, com a sombra dele por cima
      for (const { corpo: c } of gente.mortos) {
        const m = c.familia === 'montado'; const fica = 1 - c.afundou * 3;
        // a pe, ele tomba de costas: o corpo fica para tras do lugar dos pes
        const x = c.x1 - (m ? 0 : Math.sin(c.g1) * TOMBO); const z = c.z1 - (m ? 0 : Math.cos(c.g1) * TOMBO);
        vivas.por(MARCA.terra, x, z, x, z, m ? 0.62 : 0.50, m ? 0.92 : 0.82, c.g1, TR, TG, TB, 0.95 * fica);
        vivas.por(MARCA.mancha, x, z + 0.03, x, z + 0.03, m ? 0.16 : 0.09, m ? 0.42 : 0.34, c.g1, ER, EG, EB, 0.62 * fica, 0.16);
      }
      vivas.enviar(); casas.enviar();
    },
    descartar() { sombras.textura.dispose(); paradas.descartar(); vivas.descartar(); casas.descartar(); pecas.descartar(); },
  };
}
