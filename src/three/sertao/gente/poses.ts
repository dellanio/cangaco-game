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

export async function carregarPoses(url: string, nome: string): Promise<Poses> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`poses ${nome}: ${r.status} em ${url}`);
  return lerPoses(await r.arrayBuffer(), nome);
}
