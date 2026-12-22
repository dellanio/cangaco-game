// Um lote de pecas com os tres niveis de detalhe: troca a malha inteira do lote, e os numeros das copias sao os mesmos.
import type { IUniform, MeshDepthMaterial, MeshStandardMaterial, Scene } from 'three';
import { Vector4 } from 'three';
import type { Ambiente } from './ambiente';
import type { Modelo } from './glb';
import { Lote } from './lote';
import { criarMaterial, criarSombra } from './material';
import { TRECHOS_DA_PECA } from './peca';

const ATRIBUTOS = { iLugar: 4, iEstado: 4, iTinta: 4 } as const;

export class LoteDePeca {
  private readonly lotes: readonly Lote[];
  private readonly material: MeshStandardMaterial;
  private readonly profundidade: MeshDepthMaterial | null;
  private nivel = 0;

  constructor(cena: Scene, a: Ambiente, readonly modelo: Modelo, teto: number, sombra = true) {
    const pivos: IUniform<Vector4[]> = { value: Array.from({ length: 12 }, () => new Vector4()) };
    for (const [n, p] of Object.entries(modelo.partes)) {
      const [x, y, z] = p.pivo;
      // o arquivo guarda o pivo nos eixos do Blender
      pivos.value[Number(n)]!.set(x, z, -y, 1);
    }
    const extras = { uPivos: pivos };
    this.material = criarMaterial('peca', a, TRECHOS_DA_PECA, { alphaToCoverage: true }, extras);
    this.profundidade = sombra ? criarSombra('peca', a, TRECHOS_DA_PECA, extras) : null;
    this.lotes = modelo.niveis.map((g) => new Lote(cena, g, this.material, this.profundidade, ATRIBUTOS, teto));
  }

  /** O nivel em uso e o indice nele. Quem muda de nivel reenche o lote. */
  usar(nivel: number): boolean {
    const n = Math.min(nivel, this.lotes.length - 1);
    if (n === this.nivel) return false;
    this.lotes[this.nivel]!.limpar();
    this.lotes[this.nivel]!.enviar();
    this.nivel = n;
    return true;
  }
  get nivelEmUso(): number { return this.nivel; }
  get quantos(): number { return this.lotes[this.nivel]!.quantos; }
  limpar(): void { this.lotes[this.nivel]!.limpar(); }
  por(x: number, y: number, z: number, giro: number, obra: number, dano: number, ciclo: number, escala: number, r: number, g: number, b: number, extra: number): void {
    const lote = this.lotes[this.nivel]!;
    const i = lote.proximo() * 4;
    if (i < 0) return;
    const l = lote.dados['iLugar']!; const e = lote.dados['iEstado']!; const t = lote.dados['iTinta']!;
    l[i] = x; l[i + 1] = y; l[i + 2] = z; l[i + 3] = giro;
    e[i] = obra; e[i + 1] = dano; e[i + 2] = ciclo; e[i + 3] = escala;
    t[i] = r; t[i + 1] = g; t[i + 2] = b; t[i + 3] = extra;
  }
  enviar(): void { this.lotes[this.nivel]!.enviar(); }
  descartar(): void { for (const l of this.lotes) l.descartar(); this.material.dispose(); this.profundidade?.dispose(); }
}
