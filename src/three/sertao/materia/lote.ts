// Um lote: a mesma malha repetida, com os numeros de cada copia em atributos de instancia. Nada se aloca depois de criado.
import { DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh } from 'three';
import type { BufferGeometry, Material, Scene } from 'three';

export class Lote {
  readonly malha: Mesh<InstancedBufferGeometry, Material>;
  private readonly geometria: InstancedBufferGeometry;
  private n = 0;
  /** Um vetor por atributo de instancia, com `tamanho` numeros por copia. */
  readonly dados: Readonly<Record<string, Float32Array>>;

  constructor(cena: Scene, base: BufferGeometry, material: Material, sombra: Material | null, atributos: Readonly<Record<string, number>>, readonly teto: number) {
    const g = this.geometria = new InstancedBufferGeometry();
    for (const [nome, atributo] of Object.entries(base.attributes)) g.setAttribute(nome, atributo);
    g.setIndex(base.index);
    const dados: Record<string, Float32Array> = {};
    for (const [nome, tamanho] of Object.entries(atributos)) {
      const a = new InstancedBufferAttribute(dados[nome] = new Float32Array(teto * tamanho), tamanho);
      a.setUsage(DynamicDrawUsage);
      g.setAttribute(nome, a);
    }
    this.dados = dados;
    g.instanceCount = 0;
    this.malha = new Mesh(g, material);
    this.malha.frustumCulled = false;
    this.malha.matrixAutoUpdate = false;
    this.malha.visible = false;
    this.malha.castShadow = sombra !== null;
    this.malha.receiveShadow = true;
    if (sombra !== null) this.malha.customDepthMaterial = sombra as never;
    cena.add(this.malha);
  }

  get quantos(): number { return this.n; }
  limpar(): void { this.n = 0; }
  /** O indice da proxima copia, ou -1 com o lote cheio. */
  proximo(): number { return this.n < this.teto ? this.n++ : -1; }
  enviar(): void {
    this.geometria.instanceCount = this.n;
    this.malha.visible = this.n > 0;
    if (this.n === 0) return;
    for (const nome of Object.keys(this.dados)) {
      const a = this.geometria.getAttribute(nome) as InstancedBufferAttribute;
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.n * a.itemSize);
      a.needsUpdate = true;
    }
  }
  descartar(): void { this.malha.removeFromParent(); this.geometria.dispose(); }
}
