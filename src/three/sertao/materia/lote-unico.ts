// Uma familia inteira numa chamada so: as malhas de todos os modelos e niveis moram num bloco de vertices, os numeros de cada
// copia moram numa textura, e a placa recebe uma lista de fatias (que malha, quantas copias). Trinta tipos de casa e vinte e
// nove de gente deixam de custar uma chamada cada um, no desenho e na sombra.
import { BufferAttribute, BufferGeometry, DataTexture, FloatType, InstancedBufferGeometry, Mesh, NearestFilter, RGBAFormat } from 'three';
import type { Camera, IUniform, Material, Scene, WebGLRenderer } from 'three';

/** Texels por linha da textura das copias. */
const LARGURA = 1024;
/** Texels que cada malha ocupa na textura fixa: um pivo por parte articulada. */
export const PIVOS = 12;
/** Fatias por passe: a primeira linha da textura das copias guarda onde comecam as de cada uma. */
const FATIAS = LARGURA;

export interface Malha {
  /** Do mais perto para o mais longe. */
  readonly niveis: readonly BufferGeometry[];
  /** `PIVOS` vezes quatro numeros, ou nada: o que o vertice precisa saber desta malha e nao muda. */
  readonly fixo?: Float32Array;
  readonly sombra: boolean;
  /** A sombra sai com a malha do nivel seguinte: no chao o contorno e o mesmo, e a conta da sombra cai para um terco. */
  readonly sombraLeve?: boolean;
}

/** As copias de cada malha, em numeros soltos: cresce em dobro e nunca encolhe, entao depois de aquecida nao aloca. */
export class Fileiras {
  readonly dados: Float32Array[];
  readonly quantas: Int32Array;
  constructor(malhas: number, readonly passo: number, inicial = 8) {
    this.dados = Array.from({ length: malhas }, () => new Float32Array(inicial * passo));
    this.quantas = new Int32Array(malhas);
  }
  limpar(): void { this.quantas.fill(0); }
  /** Onde escrever a proxima copia da malha `m`, em indice de `dados[m]`. */
  proxima(m: number): number {
    const n = this.quantas[m]!;
    const atual = this.dados[m]!;
    if ((n + 1) * this.passo > atual.length) { const maior = new Float32Array(atual.length * 2); maior.set(atual); this.dados[m] = maior; }
    this.quantas[m] = n + 1;
    return n * this.passo;
  }
  /** Um bloco pronto de `n` copias de uma vez: a fatia de um setor do mapa. */
  juntar(m: number, bloco: Float32Array, n: number): void {
    const ja = this.quantas[m]!;
    while ((ja + n) * this.passo > this.dados[m]!.length) { const maior = new Float32Array(this.dados[m]!.length * 2); maior.set(this.dados[m]!); this.dados[m] = maior; }
    const alvo = this.dados[m]!;
    const fim = n * this.passo;
    const de = ja * this.passo;
    for (let i = 0; i < fim; i += 1) alvo[de + i] = bloco[i]!;
    this.quantas[m] = ja + n;
  }
  get total(): number { let t = 0; for (const n of this.quantas) t += n; return t; }
}

interface Passe { readonly contagens: Int32Array; readonly comecos: Int32Array; readonly copias: Int32Array; n: number; triangulos: number }
const passeVazio = (): Passe => ({ contagens: new Int32Array(FATIAS), comecos: new Int32Array(FATIAS), copias: new Int32Array(FATIAS), n: 0, triangulos: 0 });

/** Junta as malhas num bloco de vertices so, com os indices ja deslocados. Os formatos tem de ser iguais. */
export function juntarMalhas(malhas: readonly Malha[]): { geometria: BufferGeometry; indices: { comeco: number; conta: number }[][] } {
  const todas = malhas.flatMap((m) => m.niveis);
  const nomes = Object.keys(todas[0]?.attributes ?? {});
  const vertices = todas.reduce((s, g) => s + g.getAttribute('position').count, 0);
  const contas = todas.reduce((s, g) => s + g.getIndex()!.count, 0);
  const geometria = new BufferGeometry();
  for (const nome of nomes) {
    const modelo = todas[0]!.getAttribute(nome) as BufferAttribute;
    const Tipo = modelo.array.constructor as new (n: number) => Float32Array;
    const junto = new Tipo(vertices * modelo.itemSize);
    let de = 0;
    for (const g of todas) {
      const a = g.getAttribute(nome) as BufferAttribute | undefined;
      if (a === undefined || a.itemSize !== modelo.itemSize || a.array.constructor !== modelo.array.constructor) throw new Error(`lote unico: atributo ${nome} com formatos diferentes`);
      junto.set(a.array as unknown as Float32Array, de);
      de += a.array.length;
    }
    geometria.setAttribute(nome, new BufferAttribute(junto, modelo.itemSize, modelo.normalized));
  }
  const indice = new Uint32Array(contas);
  let base = 0; let onde = 0;
  const indices = malhas.map((m) => m.niveis.map((g) => {
    const i = g.getIndex()!;
    const comeco = onde;
    for (let k = 0; k < i.count; k += 1) indice[onde + k] = i.array[k]! + base;
    onde += i.count;
    base += g.getAttribute('position').count;
    return { comeco, conta: i.count };
  }));
  geometria.setIndex(new BufferAttribute(indice, 1));
  return { geometria, indices };
}

/** O que o vertice usa para achar a sua copia: `daCopia(k)` e o k-esimo grupo de quatro numeros dela; `pivoDe(p)`, o pivo. */
export const GLSL_LOTE_UNICO = (passo: number): string => /* glsl */`
uniform highp sampler2D uCopias; uniform highp sampler2D uMalhas;
#ifdef GL_ANGLE_multi_draw
  #define DESENHO gl_DrawID
#else
  uniform int uDesenho;
  #define DESENHO uDesenho
#endif
int texelDaCopia; int linhaDaMalha;
/** Chama-se uma vez, no comeco do vertice. */
void acharCopia() {
  vec4 fatia = texelFetch(uCopias, ivec2(DESENHO, 0), 0);
  texelDaCopia = ${LARGURA} + (int(fatia.x + 0.5) + gl_InstanceID) * ${passo / 4};
  linhaDaMalha = int(fatia.y + 0.5);
}
vec4 daCopia(int k) { int t = texelDaCopia + k; return texelFetch(uCopias, ivec2(t % ${LARGURA}, t / ${LARGURA}), 0); }
vec4 pivoDe(int p) { return texelFetch(uMalhas, ivec2(p, linhaDaMalha), 0); }
`;

export class LoteUnico {
  readonly fileiras: Fileiras;
  /** O que este lote entrega aos materiais dele, criados antes: `uCopias` e `uMalhas`. */
  readonly uniformes: { readonly uCopias: IUniform<DataTexture | null>; readonly uMalhas: IUniform<DataTexture | null> } = { uCopias: { value: null }, uMalhas: { value: null } };
  private readonly indices: { comeco: number; conta: number }[][];
  private readonly nivel: Uint8Array;
  private readonly cor = passeVazio();
  private readonly sombra = passeVazio();
  private malha: Mesh<InstancedBufferGeometry, Material> | null = null;
  private readonly geometria = new InstancedBufferGeometry();
  private textura: DataTexture;
  private readonly fixa: DataTexture;
  private readonly lugarDoDesenho = new WeakMap<WebGLProgram, WebGLUniformLocation | null>();

  constructor(private readonly malhas: readonly Malha[], readonly passo: number) {
    if (passo % 4 !== 0) throw new Error('lote unico: o passo e em grupos de quatro numeros');
    const { geometria, indices } = juntarMalhas(malhas);
    for (const [nome, a] of Object.entries(geometria.attributes)) this.geometria.setAttribute(nome, a);
    this.geometria.setIndex(geometria.index);
    // o Three prepara programa e atributos e nao desenha nada: quem desenha e `emitir`, logo depois
    this.geometria.instanceCount = 0;
    this.indices = indices;
    this.nivel = new Uint8Array(malhas.length);
    this.fileiras = new Fileiras(malhas.length, passo);
    this.textura = this.uniformes.uCopias.value = this.novaTextura(4);
    const fixo = new Float32Array(PIVOS * 4 * malhas.length);
    malhas.forEach((m, i) => { if (m.fixo !== undefined) fixo.set(m.fixo.subarray(0, PIVOS * 4), i * PIVOS * 4); });
    this.fixa = this.uniformes.uMalhas.value = new DataTexture(fixo, PIVOS, malhas.length, RGBAFormat, FloatType);
    this.fixa.minFilter = this.fixa.magFilter = NearestFilter;
    this.fixa.needsUpdate = true;
  }

  private novaTextura(linhas: number): DataTexture {
    const t = new DataTexture(new Float32Array(LARGURA * 4 * linhas), LARGURA, linhas, RGBAFormat, FloatType);
    t.minFilter = t.magFilter = NearestFilter;
    t.needsUpdate = true;
    return t;
  }

  entrar(cena: Scene, material: Material, profundidade: Material | null, ordem = 0): Mesh {
    for (const m of [material, profundidade]) if (m !== null) (m as { extensions?: object }).extensions = { clipCullDistance: false, multiDraw: true };
    const m = this.malha = new Mesh(this.geometria, material);
    m.userData['copias'] = this.fileiras;
    // para o teste ler as fatias como a placa le
    m.userData['lote'] = this;
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = ordem;
    m.castShadow = profundidade !== null; m.receiveShadow = true;
    if (profundidade !== null) m.customDepthMaterial = profundidade as never;
    m.onAfterRender = (renderer) => { this.emitir(renderer, this.cor); };
    m.onAfterShadow = (renderer: WebGLRenderer, _o: unknown, _c: Camera) => { this.emitir(renderer, this.sombra); };
    cena.add(m);
    return m;
  }

  usar(malha: number, nivel: number): boolean {
    const n = Math.min(nivel, this.indices[malha]!.length - 1);
    if (this.nivel[malha] === n) return false;
    this.nivel[malha] = n;
    return true;
  }
  nivelDe(malha: number): number { return this.nivel[malha]!; }
  nivelDaSombra(malha: number): number {
    const n = this.nivel[malha]!;
    return this.malhas[malha]!.sombraLeve === true ? Math.min(n + 1, this.indices[malha]!.length - 1) : n;
  }

  /** Arruma as copias na textura e a lista de fatias. Chama-se quando algo mudou, nunca por copia. */
  enviar(): void {
    const { fileiras, passo } = this;
    const texels = LARGURA + fileiras.total * (passo / 4);
    const linhas = Math.ceil(texels / LARGURA);
    if (linhas > this.textura.image.height) {
      this.textura.dispose();
      this.textura = this.uniformes.uCopias.value = this.novaTextura(Math.max(linhas, this.textura.image.height * 2));
    }
    const alvo = this.textura.image.data as unknown as Float32Array;
    this.cor.n = this.sombra.n = this.cor.triangulos = this.sombra.triangulos = 0;
    // as que fazem sombra vem primeiro: assim as duas listas usam os mesmos comecos e o mesmo numero de fatia
    let copia = 0; let fatia = 0;
    for (let volta = 0; volta < 2; volta += 1) for (let m = 0; m < this.malhas.length; m += 1) {
      const n = fileiras.quantas[m]!;
      if (n === 0 || this.malhas[m]!.sombra !== (volta === 0)) continue;
      if (fatia >= FATIAS) throw new Error('lote unico: fatias demais');
      const { comeco, conta } = this.indices[m]![this.nivel[m]!]!;
      const de = LARGURA * 4 + copia * passo;
      const fonte = fileiras.dados[m]!;
      for (let i = 0, fim = n * passo; i < fim; i += 1) alvo[de + i] = fonte[i]!;
      alvo[fatia * 4] = copia; alvo[fatia * 4 + 1] = m;
      this.anotar(this.cor, fatia, comeco, conta, n);
      if (volta === 0) {
        const daSombra = this.indices[m]![this.nivelDaSombra(m)]!;
        this.anotar(this.sombra, fatia, daSombra.comeco, daSombra.conta, n);
      }
      copia += n; fatia += 1;
    }
    if (this.malha !== null) { this.malha.visible = fatia > 0; }
    if (fatia === 0) return;
    this.textura.clearUpdateRanges();
    this.textura.addUpdateRange(0, fatia * 4);
    for (let l = 1; l < linhas; l += 1) this.textura.addUpdateRange(l * LARGURA * 4, Math.min(LARGURA, texels - l * LARGURA) * 4);
    this.textura.needsUpdate = true;
  }
  private anotar(p: Passe, fatia: number, comeco: number, conta: number, copias: number): void {
    p.contagens[fatia] = conta; p.comecos[fatia] = comeco * 4; p.copias[fatia] = copias;
    p.n = fatia + 1; p.triangulos += (conta / 3) * copias;
  }

  /** O desenho de verdade: o Three acabou de deixar programa, atributos e indices prontos na placa. */
  private emitir(renderer: WebGLRenderer, p: Passe): void {
    if (p.n === 0) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const varias = renderer.extensions.get('WEBGL_multi_draw') as WEBGL_multi_draw | null;
    if (varias !== null) {
      varias.multiDrawElementsInstancedWEBGL(gl.TRIANGLES, p.contagens, 0, gl.UNSIGNED_INT, p.comecos, 0, p.copias, 0, p.n);
      renderer.info.update(p.triangulos * 3, gl.TRIANGLES, 1);
      return;
    }
    // sem a extensao, uma chamada por fatia: mais cara, e a mesma imagem
    const programa = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
    let lugar = this.lugarDoDesenho.get(programa);
    if (lugar === undefined) { lugar = gl.getUniformLocation(programa, 'uDesenho'); this.lugarDoDesenho.set(programa, lugar); }
    for (let i = 0; i < p.n; i += 1) {
      gl.uniform1i(lugar, i);
      gl.drawElementsInstanced(gl.TRIANGLES, p.contagens[i]!, gl.UNSIGNED_INT, p.comecos[i]!, p.copias[i]!);
      renderer.info.update(p.contagens[i]!, gl.TRIANGLES, p.copias[i]!);
    }
  }
  /** Para teste e diagnostico: quantas fatias e triangulos cada passe tem agora. */
  get fatias(): { readonly cor: number; readonly sombra: number; readonly triangulos: number; readonly triangulosDaSombra: number } {
    return { cor: this.cor.n, sombra: this.sombra.n, triangulos: this.cor.triangulos, triangulosDaSombra: this.sombra.triangulos };
  }
  descartar(): void { this.malha?.removeFromParent(); this.geometria.dispose(); this.textura.dispose(); this.fixa.dispose(); }
}
