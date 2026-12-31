import { DataTexture, LinearFilter, RGFormat } from 'three';

export const ESCALA_JUNCO = 6;
/** R guarda a sombra ao norte, G o reflexo ao sul, na direção da câmera.
 * Só recebe plantas dos canteiros conhecidos e na janela de desenho. */
export function criarMascaraDeJuncos(largura: number, altura: number) {
  const escala = ESCALA_JUNCO;
  const nx = largura * escala, nz = altura * escala;
  const dados = new Uint8Array(nx * nz * 2);
  const textura = new DataTexture(dados, nx, nz, RGFormat);
  textura.magFilter = textura.minFilter = LinearFilter;
  return {
    textura,
    limpar() { dados.fill(0); },
    por(x: number, z: number, porte: number) {
      const h = porte * 0.48;
      const raio = 0.12 + porte * 0.085;
      for (let j = Math.max(0, Math.floor((z - h * 0.7) * escala)); j < Math.min(nz, (z + h) * escala); j++) {
        const dz = ((j + 0.5) / escala - z) / h;
        for (let i = Math.max(0, Math.floor((x - raio) * escala)); i < Math.min(nx, (x + raio) * escala); i++) {
          const dx = ((i + 0.5) / escala - x) / raio;
          const k = 2 * (j * nx + i);
          dados[k] = Math.max(dados[k]!, 255 * (1 - dx * dx - ((dz + 0.25) / 0.45) ** 2));
          dados[k + 1] = Math.max(dados[k + 1]!, 255 * (1 - dx * dx - ((dz - 0.36) / 0.64) ** 2));
        }
      }
    },
    enviar() { textura.needsUpdate = true; },
  };
}
