import Phaser from 'phaser';
import { configDoApoioDaSerra as cfg, suporteDoApoioValido, apoioDisponivel, rasterDoSoloDoApoio, MemoriaDoApoio, tilesDoApoio } from './apoio-geologico-serra-pintada';
import type { RasterDoApoio, MaterialDoApoio, TerrenoDoApoio } from './apoio-geologico-serra-pintada';
export interface ImagemDoApoioNoDebug {
  readonly chave: string; readonly arquivo: string | null; readonly posicao: readonly [number, number]; readonly resolucao: readonly [number, number];
  readonly tamanho: readonly [number, number]; readonly escala: readonly [number, number]; readonly origem: readonly [number, number]; readonly profundidade: number;
}
export interface ApoioSerraNoDebug {
  readonly ativo: boolean; readonly composicoes: number; readonly repinturas: number; readonly pixels: number; readonly rasterSha256: string | null; readonly erro: string | null;
  readonly solo: ImagemDoApoioNoDebug | null; readonly saia: ImagemDoApoioNoDebug | null;
  readonly materiais: readonly { readonly chave: string; readonly arquivo: string; readonly resolucao: readonly [number, number] }[];
  readonly indicesOriginais: Readonly<Record<string, number | null>>; readonly alfasOriginais: Readonly<Record<string, number | null>>;
}
function medida(i: Phaser.GameObjects.Image): ImagemDoApoioNoDebug {
  const f = i.texture.getSourceImage();
  return { chave: i.texture.key, arquivo: f instanceof HTMLImageElement ? f.src : null, posicao: [i.x, i.y], resolucao: [i.width, i.height], tamanho: [i.displayWidth, i.displayHeight], escala: [i.scaleX, i.scaleY], origem: [i.originX, i.originY], profundidade: i.depth };
}
function pixelsDaFonte(f: HTMLImageElement): MaterialDoApoio {
  const c = document.createElement('canvas'); c.width = f.width; c.height = f.height;
  const ctx = c.getContext('2d'); if (!ctx) throw Error('Apoio: contexto da fonte ausente');
  ctx.drawImage(f, 0, 0); return { width: f.width, height: f.height, data: ctx.getImageData(0, 0, f.width, f.height).data };
}
export class CamadaDoApoioDaSerra {
  private readonly memoria = new MemoriaDoApoio<RasterDoApoio>();
  private grade: Uint8Array | null = null;
  private mapa: string | null = null;
  private geometriaValida = false;
  private raster: RasterDoApoio | null = null;
  private solo: Phaser.GameObjects.Image | null = null;
  private saia: Phaser.GameObjects.Image | null = null;
  private chave: string | null = null;
  private cena: Phaser.Scene | null = null;
  private chao: Phaser.Tilemaps.TilemapLayer | null = null;
  private alphaAtivo = false;
  private serial = 0;
  private repinturas = 0;
  private rasterSha: string | null = null;
  private erro: string | null = null;
  atualizar(cena: Phaser.Scene, chao: Phaser.Tilemaps.TilemapLayer, serraAtiva: boolean, mapa: string, terreno: TerrenoDoApoio,
    semente: number, tilePx: number, variante: (gx: number, gy: number) => number,
    tingir: (imagem: Phaser.GameObjects.Image, x: number, y: number, chave: string) => void): ApoioSerraNoDebug {
    if (this.grade !== terreno.codigos || this.mapa !== mapa) {
      this.grade = terreno.codigos; this.mapa = mapa; this.geometriaValida = suporteDoApoioValido(mapa, terreno);
    }
    let ativa = this.geometriaValida && apoioDisponivel(serraAtiva, tilePx, k => cena.textures.exists(k));
    const fontes: HTMLImageElement[] = [];
    if (ativa) try {
      for (const material of cfg.materiais) {
        const fonte = cena.textures.get(material.key).getSourceImage();
        if (!(fonte instanceof HTMLImageElement)) throw Error('Apoio: fonte PNG nao carregada');
        fontes.push(fonte);
      }
      const identidade = fontes.flatMap(f => [f, f.src]);
      const raster = this.memoria.obter(terreno.codigos, identidade, semente, tilePx, () => rasterDoSoloDoApoio(fontes.map(pixelsDaFonte), tilePx, variante));
      if (raster !== this.raster || !this.solo?.scene) {
        this.solo?.destroy(); if (this.chave) cena.textures.remove(this.chave);
        this.chave = `${cfg.chave}:${this.serial++}`;
        const textura = cena.textures.createCanvas(this.chave, raster.width, raster.height);
        if (!textura) throw Error('Apoio: textura regional nao criada');
        const ctx = textura.getContext(), pixels = ctx.createImageData(raster.width, raster.height);
        pixels.data.set(raster.data); ctx.putImageData(pixels, 0, 0); textura.refresh(); textura.setFilter(Phaser.Textures.FilterMode.LINEAR);
        this.solo = cena.add.image(raster.gx * tilePx, raster.gy * tilePx, this.chave).setOrigin(0, 0).setScale(1 / cfg.densidade).setDepth(cfg.camada);
        this.raster = raster; this.repinturas++; this.rasterSha = null; this.erro = null;
        const reais = new Uint8Array(ctx.getImageData(0, 0, raster.width, raster.height).data);
        void globalThis.crypto.subtle.digest('SHA-256', reais).then(digest => {
          if (this.raster === raster) this.rasterSha = Array.from(new Uint8Array(digest), v => v.toString(16).padStart(2, '0')).join('');
        }).catch((e: unknown) => { if (this.raster === raster) this.erro = e instanceof Error ? e.message : String(e); });
      }
      if (!this.saia?.scene) {
        const s = cfg.saia;
        this.saia = cena.add.image(s.gx * tilePx, s.gy * tilePx, s.key).setOrigin(s.anchorX, s.anchorY).setScale(1 / s.density).setDepth(s.camada);
        tingir(this.saia, this.saia.x, this.saia.y, s.key); this.repinturas++;
      }
      if (this.cena !== cena) {
        this.cena = cena;
        cena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
          this.solo?.destroy(); this.saia?.destroy(); if (this.chave) cena.textures.remove(this.chave);
          this.solo = null; this.saia = null; this.raster = null; this.chave = null; this.cena = null; this.chao = null;
        });
      }
    } catch (e: unknown) { this.erro = e instanceof Error ? e.message : String(e); ativa = false; }
    this.solo?.setVisible(ativa); this.saia?.setVisible(ativa);
    if (this.chao !== chao || this.alphaAtivo !== ativa) {
      for (const t of tilesDoApoio) chao.getTileAt(t.gx, t.gy)?.setAlpha(ativa ? 0 : 1);
      this.chao = chao; this.alphaAtivo = ativa;
    }
    const indices: Record<string, number | null> = {}, alfas: Record<string, number | null> = {};
    for (const t of tilesDoApoio) { const tile = chao.getTileAt(t.gx, t.gy), k = `${t.gx},${t.gy}`; indices[k] = tile?.index ?? null; alfas[k] = tile?.alpha ?? null; }
    return { ativo: ativa, composicoes: this.memoria.composicoes, repinturas: this.repinturas, pixels: ativa && this.raster ? this.raster.width * this.raster.height : 0,
      rasterSha256: ativa ? this.rasterSha : null, erro: this.erro, solo: ativa && this.solo ? medida(this.solo) : null, saia: ativa && this.saia ? medida(this.saia) : null,
      materiais: ativa ? fontes.map((f, n) => ({ chave: cfg.materiais[n]!.key, arquivo: f.src, resolucao: [f.width, f.height] })) : [], indicesOriginais: indices, alfasOriginais: alfas };
  }
}
