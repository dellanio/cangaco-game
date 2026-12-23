// Os clipes da gente e do cavalo, calculados em `tools/sertao/blender/poses.py`: uma textura com uma linha por quadro e tres
// texels por osso. Quem anima e a placa; a CPU so diz de que quadro a que quadro ir em cada passo da simulacao.
import { DataTexture, HalfFloatType, NearestFilter, RGBAFormat } from 'three';

export interface Clipe {
  /** A primeira linha da textura. */
  readonly de: number;
  /** Quantos quadros; o seguinte ao ultimo repete o primeiro nos que dao a volta. */
  readonly quadros: number;
  readonly segundos: number;
  readonly laco: boolean;
  /** O instante, de 0 a 1, em que o golpe pega ou o tiro sai. */
  readonly golpe?: number;
  /** Quantos golpes ha numa volta, separados por igual a partir de `golpe`; um, se nao diz. */
  readonly golpes?: number;
  /** Celulas andadas numa volta do clipe, para o pe nao escorregar. */
  readonly passada?: number;
}
export interface Poses {
  readonly textura: DataTexture;
  readonly ossos: number;
  readonly clipes: Readonly<Record<string, Clipe>>;
  readonly pivos: readonly (readonly [number, number, number])[];
}

export function lerPoses(dados: ArrayBuffer, nome: string): Poses {
  const texto = new DataView(dados).getUint32(0, true);
  const c = JSON.parse(new TextDecoder().decode(new Uint8Array(dados, 4, texto))) as { ossos: number; linhas: number; clipes: Record<string, Clipe>; pivos: [number, number, number][] };
  const numeros = new Uint16Array(dados.slice(4 + texto));
  const largura = c.ossos * 3;
  if (numeros.length !== largura * c.linhas * 4) throw new Error(`poses ${nome}: ${numeros.length} numeros para ${c.linhas} linhas de ${c.ossos} ossos`);
  const textura = new DataTexture(numeros, largura, c.linhas, RGBAFormat, HalfFloatType);
  textura.minFilter = NearestFilter; textura.magFilter = NearestFilter;
  textura.generateMipmaps = false;
  textura.needsUpdate = true;
  return { textura, ossos: c.ossos, clipes: c.clipes, pivos: c.pivos };
}

/** Os dois esqueletos numa textura so, um embaixo do outro: a gente a pe e a montada cabem na mesma chamada de desenho. */
export function juntarPoses(pe: Poses, montado: Poses): { readonly pe: Poses; readonly montado: Poses } {
  const [a, b] = [pe.textura.image, montado.textura.image];
  const largura = Math.max(a.width, b.width);
  const numeros = new Uint16Array(largura * (a.height + b.height) * 4);
  let linha = 0;
  for (const t of [a, b]) for (let y = 0; y < t.height; y += 1, linha += 1) numeros.set((t.data as unknown as Uint16Array).subarray(y * t.width * 4, (y + 1) * t.width * 4), linha * largura * 4);
  const textura = new DataTexture(numeros, largura, a.height + b.height, RGBAFormat, HalfFloatType);
  textura.minFilter = NearestFilter; textura.magFilter = NearestFilter;
  textura.generateMipmaps = false;
  textura.needsUpdate = true;
  pe.textura.dispose(); montado.textura.dispose();
  const clipes = Object.fromEntries(Object.entries(montado.clipes).map(([nome, c]) => [nome, { ...c, de: c.de + a.height }]));
  return { pe: { ...pe, textura }, montado: { ...montado, textura, clipes } };
}

export async function carregarPoses(url: string, nome: string): Promise<Poses> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`poses ${nome}: ${r.status} em ${url}`);
  return lerPoses(await r.arrayBuffer(), nome);
}
