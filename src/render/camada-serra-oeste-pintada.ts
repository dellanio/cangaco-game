import Phaser from 'phaser';
import { configDaSerraOeste as cfg, geometriaDaSerraOesteValida, MemoriaDaSerraOeste, texturasDaSerraOesteCompletas, tileDaSerraOeste } from './serra-oeste-pintada';
import type { RecursosDaSerra } from './serra-oeste-pintada';
export interface ImagemDaSerraNoDebug {
  readonly chave: string; readonly arquivo: string | null; readonly resolucao: readonly [number, number];
  readonly tamanho: readonly [number, number]; readonly posicao: readonly [number, number]; readonly origem: readonly [number, number];
  readonly escala: readonly [number, number]; readonly depth: number;
}
export interface SerraOesteNoDebug {
  readonly ativo: boolean; readonly leituras: number; readonly recomposicoes: number; readonly repinturas: number;
  readonly tilesCobertos: readonly string[]; readonly corpo: ImagemDaSerraNoDebug | null;
  readonly veios: readonly (ImagemDaSerraNoDebug & { readonly tile: string })[];
}
function medida(imagem: Phaser.GameObjects.Image): ImagemDaSerraNoDebug {
  const fonte = imagem.texture.getSourceImage();
  return { chave: imagem.texture.key, arquivo: fonte instanceof HTMLImageElement ? fonte.src : null,
    resolucao: [imagem.width, imagem.height], tamanho: [imagem.displayWidth, imagem.displayHeight],
    posicao: [imagem.x, imagem.y], origem: [imagem.originX, imagem.originY], escala: [imagem.scaleX, imagem.scaleY], depth: imagem.depth };
}
export class CamadaDaSerraOestePintada {
  private readonly memoria = new MemoriaDaSerraOeste();
  private corpo: Phaser.GameObjects.Image | null = null;
  private readonly veios = new Map<string, Phaser.GameObjects.Image>();
  private codigos: Uint8Array | null = null;
  private mapa: string | null = null;
  private geometriaValida = false;
  private ativa = false;
  private repinturas = 0;
  get ativo(): boolean { return this.ativa; }
  cobreTile(chave: string): boolean { return this.ativa && tileDaSerraOeste(chave); }
  atualizar(cena: Phaser.Scene, recursos: RecursosDaSerra, tick: number, rendimentos: Readonly<Record<string, number>>, tilePx: number,
    idDoMapa: string, terreno: { readonly largura: number; readonly altura: number; readonly tipos: readonly string[]; readonly codigos: Uint8Array },
    urls: Readonly<Record<string, string>>, tingir: (imagem: Phaser.GameObjects.Image, x: number, y: number, chave: string) => void): SerraOesteNoDebug {
    if (this.codigos !== terreno.codigos || this.mapa !== idDoMapa) {
      this.codigos = terreno.codigos; this.mapa = idDoMapa; this.geometriaValida = geometriaDaSerraOesteValida(idDoMapa, terreno);
    }
    this.ativa = this.geometriaValida && texturasDaSerraOesteCompletas(urls, k => cena.textures.exists(k));
    const x = cfg.body.gx * tilePx, y = cfg.body.gy * tilePx;
    if (this.ativa && this.corpo === null) {
      this.corpo = cena.add.image(x, y, cfg.body.key).setOrigin(cfg.body.anchorX, cfg.body.anchorY).setScale(1 / cfg.body.density).setDepth(y);
      tingir(this.corpo, x, y, cfg.body.key); this.repinturas++;
    }
    if (this.ativa && this.memoria.atualizar(recursos, tick, rendimentos)) {
      const vivos = new Set(this.memoria.veios.map(v => v.tile));
      for (const [tile, imagem] of this.veios) if (!vivos.has(tile)) { imagem.destroy(); this.veios.delete(tile); this.repinturas++; }
      for (const v of this.memoria.veios) {
        let imagem = this.veios.get(v.tile);
        if (!imagem) {
          imagem = cena.add.image(v.x * tilePx / cfg.referenceTilePx, v.y * tilePx / cfg.referenceTilePx, v.chave)
            .setOrigin(cfg.vein.anchorX, cfg.vein.anchorY).setScale(1 / cfg.vein.density).setDepth(y + cfg.vein.depthOffset);
          this.veios.set(v.tile, imagem); tingir(imagem, imagem.x, imagem.y, `serra-oeste:veio:${v.tile}`); this.repinturas++;
        } else if (imagem.texture.key !== v.chave) { imagem.setTexture(v.chave); this.repinturas++; }
      }
    }
    this.corpo?.setVisible(this.ativa);
    for (const imagem of this.veios.values()) imagem.setVisible(this.ativa);
    return { ativo: this.ativa, leituras: this.memoria.leituras, recomposicoes: this.memoria.recomposicoes, repinturas: this.repinturas,
      tilesCobertos: this.ativa ? cfg.tiles.map(t => `${t.gx},${t.gy}`) : [], corpo: this.ativa && this.corpo ? medida(this.corpo) : null,
      veios: this.ativa ? [...this.veios].map(([tile, imagem]) => ({ tile, ...medida(imagem) })) : [] };
  }
}
