import Phaser from 'phaser';
import { configDoCarvaoNoChao as config, FASES_DO_CARVAO, MemoriaDoChaoDeCarvao, carvaoNoChaoAtivo, rasterDoCarvao } from './carvao-no-chao';
import type { MaterialDoCarvao, RecursosDoCarvao } from './carvao-no-chao';
export interface CarvaoNoChaoNoDebug {
  readonly ativo: boolean; readonly leituras: number; readonly recomposicoes: number; readonly repinturas: number;
  readonly tiles: number; readonly componentes: number; readonly profundidade: number;
  readonly materiais: readonly { readonly chave: string; readonly arquivo: string | null; readonly resolucao: readonly [number, number] }[];
  readonly trechos: readonly { readonly id: string; readonly gx: number; readonly gy: number; readonly largura: number; readonly altura: number; readonly assinatura: string; readonly textura: string; readonly posicao: readonly [number, number]; readonly resolucao: readonly [number, number]; readonly tamanho: readonly [number, number]; readonly escala: number; readonly depth: number }[];
}
/** Apenas desenha a leitura pura; nenhuma referencia mutavel de GameState e guardada. */
export class CamadaDoCarvaoPintado {
  private readonly memoria = new MemoriaDoChaoDeCarvao();
  private readonly imagens = new Map<string, { readonly imagem: Phaser.GameObjects.Image; readonly textura: string; readonly assinatura: string }>();
  private materiais: readonly MaterialDoCarvao[] | null = null;
  private repinturas = 0;
  private serial = 0;
  atualizar(cena: Phaser.Scene, recursos: RecursosDoCarvao, tick: number, rendimento: number, semente: number,
    tilePx: number, urls: Readonly<Record<string, string>>): CarvaoNoChaoNoDebug {
    const ativo = carvaoNoChaoAtivo(urls, chave => cena.textures.exists(chave));
    if (ativo && this.materiais === null) {
      this.materiais = FASES_DO_CARVAO.map(fase => {
        const fonte = cena.textures.get(`carvao-no-chao:${fase}`).getSourceImage() as HTMLImageElement;
        const canvas = document.createElement('canvas'); canvas.width = fonte.width; canvas.height = fonte.height;
        const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Carvao: contexto de leitura ausente');
        ctx.drawImage(fonte, 0, 0); return { width: fonte.width, height: fonte.height, data: ctx.getImageData(0, 0, fonte.width, fonte.height).data };
      });
    }
    if (ativo && this.materiais && this.memoria.atualizar(recursos, tick, rendimento, semente)) {
      const vivos = new Set(this.memoria.componentes.map(c => c.id));
      for (const [id, anterior] of this.imagens) if (!vivos.has(id)) {
        anterior.imagem.destroy(); cena.textures.remove(anterior.textura); this.imagens.delete(id); this.repinturas++;
      }
      for (const c of this.memoria.componentes) {
        const assinatura = `${semente}:${c.assinatura}`, anterior = this.imagens.get(c.id);
        if (anterior?.assinatura === assinatura) continue;
        if (anterior) { anterior.imagem.destroy(); cena.textures.remove(anterior.textura); }
        const raster = rasterDoCarvao(c, semente, tilePx, this.materiais), chave = `carvao-pintado:${this.serial++}`;
        const textura = cena.textures.createCanvas(chave, raster.width, raster.height);
        if (!textura) throw new Error('Carvao: textura de composicao ausente');
        const ctx = textura.getContext(), pixels = ctx.createImageData(raster.width, raster.height);
        pixels.data.set(raster.data); ctx.putImageData(pixels, 0, 0); textura.refresh();
        const imagem = cena.add.image(c.gx * tilePx, c.gy * tilePx, chave).setOrigin(0, 0).setScale(1 / config.densidade).setDepth(config.camada);
        this.imagens.set(c.id, { imagem, textura: chave, assinatura }); this.repinturas++;
      }
    }
    for (const trecho of this.imagens.values()) trecho.imagem.setVisible(ativo);
    return { ativo, leituras: this.memoria.leituras, recomposicoes: this.memoria.recomposicoes, repinturas: this.repinturas,
      tiles: ativo ? this.memoria.componentes.reduce((n, c) => n + c.tiles.size, 0) : 0,
      componentes: ativo ? this.imagens.size : 0, profundidade: config.camada,
      materiais: ativo ? FASES_DO_CARVAO.map(fase => {
        const chave = `carvao-no-chao:${fase}`, fonte = cena.textures.get(chave).getSourceImage() as HTMLImageElement;
        return { chave, arquivo: fonte.src ?? null, resolucao: [fonte.width, fonte.height] as const };
      }) : [],
      trechos: ativo ? this.memoria.componentes.map(({ id, gx, gy, largura, altura, assinatura }) => {
        const desenho = this.imagens.get(id)!.imagem;
        return { id, gx, gy, largura, altura, assinatura, textura: desenho.texture.key,
          posicao: [desenho.x, desenho.y] as const, resolucao: [desenho.width, desenho.height] as const,
          tamanho: [desenho.displayWidth, desenho.displayHeight] as const, escala: desenho.scaleX, depth: desenho.depth };
      }) : [] };
  }
}