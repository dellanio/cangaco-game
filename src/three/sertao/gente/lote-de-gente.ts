// Um lote de pessoas do mesmo tipo (ou da mesma carga nas costas), nos tres niveis de detalhe.
import type { IUniform, MeshDepthMaterial, MeshStandardMaterial, Scene } from 'three';
import { Vector4 } from 'three';
import type { Ambiente } from '../materia/ambiente';
import type { Modelo } from '../materia/glb';
import { Lote } from '../materia/lote';
import { criarMaterial, criarSombra } from '../materia/material';
import { ATRIBUTOS_DA_GENTE, trechosDaGente } from './material';
import type { Corpo } from './corpo';
import type { Poses } from './poses';

export interface PresaNoOsso { readonly osso: number; readonly escala: number }

export class LoteDeGente {
  private readonly lotes: readonly Lote[];
  private readonly material: MeshStandardMaterial;
  private readonly profundidade: MeshDepthMaterial;
  private nivel = 0;

  constructor(cena: Scene, a: Ambiente, fracao: IUniform<number>, modelo: Modelo, poses: Poses, teto: number, presa: PresaNoOsso | null = null) {
    const extras: Record<string, IUniform> = { uPoses: { value: poses.textura }, uFracao: fracao };
    if (presa !== null) {
      const p = poses.pivos[presa.osso]!;
      extras['uPivoDaCarga'] = { value: new Vector4(p[0], p[1], p[2], presa.escala) };
      extras['uOssoDaCarga'] = { value: presa.osso };
    }
    const nome = presa === null ? 'gente' : 'carga';
    this.material = criarMaterial(nome, a, trechosDaGente(presa !== null), {}, extras);
    this.profundidade = criarSombra(nome, a, trechosDaGente(presa !== null), extras);
    this.lotes = modelo.niveis.map((g) => new Lote(cena, g, this.material, this.profundidade, ATRIBUTOS_DA_GENTE, teto));
  }
  get nivelEmUso(): number { return this.nivel; }
  get quantos(): number { return this.lotes[this.nivel]!.quantos; }
  usar(nivel: number): boolean {
    const n = Math.min(nivel, this.lotes.length - 1);
    if (n === this.nivel) return false;
    this.lotes[this.nivel]!.limpar(); this.lotes[this.nivel]!.enviar();
    this.nivel = n;
    return true;
  }
  limpar(): void { this.lotes[this.nivel]!.limpar(); }
  por(c: Corpo): void {
    const lote = this.lotes[this.nivel]!;
    const i = lote.proximo() * 4;
    if (i < 0) return;
    const { iDe, iPara, iClipe, iMescla, iPeso, iTinta } = lote.dados as Record<keyof typeof ATRIBUTOS_DA_GENTE, Float32Array>;
    iDe[i] = c.x0; iDe[i + 1] = c.z0; iDe[i + 2] = c.g0; iDe[i + 3] = c.acaso;
    iPara[i] = c.x1; iPara[i + 1] = c.z1; iPara[i + 2] = c.g1; iPara[i + 3] = c.tamanho;
    iClipe[i] = c.clipe.de; iClipe[i + 1] = c.clipe.laco ? c.clipe.quadros : -c.clipe.quadros; iClipe[i + 2] = c.fase0; iClipe[i + 3] = c.fase1;
    iMescla[i] = c.outro.de; iMescla[i + 1] = c.outro.laco ? c.outro.quadros : -c.outro.quadros; iMescla[i + 2] = c.outraFase0; iMescla[i + 3] = c.outraFase1;
    iPeso[i] = c.peso0; iPeso[i + 1] = c.peso1; iPeso[i + 2] = c.mostra; iPeso[i + 3] = c.afundou;
    iTinta[i] = c.r; iTinta[i + 1] = c.g; iTinta[i + 2] = c.b; iTinta[i + 3] = c.clarao;
  }
  enviar(): void { this.lotes[this.nivel]!.enviar(); }
  descartar(): void { for (const l of this.lotes) l.descartar(); this.material.dispose(); this.profundidade.dispose(); }
}
