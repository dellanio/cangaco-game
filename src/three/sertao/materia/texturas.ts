// As duas colunas de textura do sertao (tools/sertao/texturas.py) viram duas texturas em camadas. Uma so ligacao de
// textura serve a predios, chao, plantas e gente, e por isso um lote inteiro sai numa chamada.
import { DataArrayTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three';

const LADO = 512;
/** A ordem das camadas, igual a CAMADAS de tools/sertao/texturas.py e de tools/sertao/blender/malha.py. */
export const CAMADAS = ['terra', 'lama', 'areia', 'capim', 'pedra', 'estrada', 'taipa', 'cal', 'pedra_seca', 'tabua', 'tronco', 'telha',
  'palha', 'folha', 'pano', 'metal', 'couro', 'liso', 'ramo'] as const;
export type NomeDaCamada = (typeof CAMADAS)[number];
export const camadaDe = (nome: NomeDaCamada): number => CAMADAS.indexOf(nome);

export interface Texturas { readonly cor: DataArrayTexture; readonly relevo: DataArrayTexture; readonly ruido: DataTexture; descartar(): void }

async function coluna(url: string): Promise<Uint8Array<ArrayBuffer>> {
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error(`textura ${url}: ${resposta.status}`);
  const foto = await createImageBitmap(await resposta.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  if (foto.width !== LADO || foto.height !== LADO * CAMADAS.length) {
    throw new Error(`textura ${url}: ${foto.width}x${foto.height}, esperava ${LADO}x${LADO * CAMADAS.length}`);
  }
  const tela = new OffscreenCanvas(LADO, LADO);
  const lapis = tela.getContext('2d', { willReadFrequently: true })!;
  const dados = new Uint8Array(LADO * LADO * 4 * CAMADAS.length);
  for (let i = 0; i < CAMADAS.length; i += 1) {
    lapis.drawImage(foto, 0, i * LADO, LADO, LADO, 0, 0, LADO, LADO);
    dados.set(lapis.getImageData(0, 0, LADO, LADO).data, i * LADO * LADO * 4);
  }
  foto.close();
  return dados;
}

function emCamadas(dados: Uint8Array<ArrayBuffer>, espaco: typeof SRGBColorSpace | typeof NoColorSpace, anisotropia: number): DataArrayTexture {
  const t = new DataArrayTexture(dados, LADO, LADO, CAMADAS.length);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  t.colorSpace = espaco;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = anisotropia;
  t.needsUpdate = true;
  // a copia da CPU sai depois do envio: sao 18 MiB por textura
  t.onUpdate = () => { t.image.data = null as unknown as Uint8Array<ArrayBuffer>; t.onUpdate = null; };
  return t;
}

/** Quatro ruidos suaves que se repetem sem emenda, um por canal. Sempre os mesmos: a captura precisa se repetir. */
function criarRuido(): DataTexture {
  const n = 256;
  const soma = new Float32Array(n * n * 4);
  let s = 0x9e3779b9;
  const sorteio = (): number => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  for (let canal = 0; canal < 4; canal += 1) {
    for (let grade = 8, forca = 0.5; grade <= 128; grade *= 2, forca *= 0.55) {
      const nos = Float32Array.from({ length: grade * grade }, sorteio);
      const passo = n / grade;
      for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
        const gx = Math.floor(x / passo); const gy = Math.floor(y / passo);
        let fx = x / passo - gx; let fy = y / passo - gy;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        const x1 = (gx + 1) % grade; const y1 = (gy + 1) % grade;
        const a = nos[gy * grade + gx]! * (1 - fx) + nos[gy * grade + x1]! * fx;
        const b = nos[y1 * grade + gx]! * (1 - fx) + nos[y1 * grade + x1]! * fx;
        soma[(y * n + x) * 4 + canal]! += (a * (1 - fy) + b * fy) * forca;
      }
    }
  }
  const dados = new Uint8Array(n * n * 4);
  for (let canal = 0; canal < 4; canal += 1) {
    let min = Infinity; let max = -Infinity;
    for (let i = canal; i < soma.length; i += 4) { min = Math.min(min, soma[i]!); max = Math.max(max, soma[i]!); }
    for (let i = canal; i < soma.length; i += 4) dados[i] = ((soma[i]! - min) / (max - min)) * 255;
  }
  const t = new DataTexture(dados, n, n, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export async function carregarTexturas(pasta: string, anisotropia: number): Promise<Texturas> {
  const [cor, relevo] = await Promise.all([coluna(`${pasta}materia-cor.webp`), coluna(`${pasta}materia-relevo.webp`)]);
  const t = { cor: emCamadas(cor, SRGBColorSpace, anisotropia), relevo: emCamadas(relevo, NoColorSpace, anisotropia), ruido: criarRuido() };
  return { ...t, descartar() { t.cor.dispose(); t.relevo.dispose(); t.ruido.dispose(); } };
}
