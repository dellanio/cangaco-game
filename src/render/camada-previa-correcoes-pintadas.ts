import type Phaser from 'phaser';
import { configDaPrevia as cfg, desenhosDaPrevia, previaDisponivel, tileDaPrevia, tilesDaPrevia } from './previa-correcoes-pintadas';
import type { Regioes } from './previa-correcoes-pintadas';
import type { RecursosDaPrevia } from './previa-correcoes-pintadas';
export interface PreviaCorrecoesNoDebug { ativo: boolean; legadosVisiveis: number; leituras: number; repinturas: number; imagens: readonly { id: string; chave: string; arquivo: string | null; posicao: readonly number[]; escala: number; visivel: boolean }[]; limites: readonly string[] }
/** `regioes` limita o que a camada desenha; `comAviso` e o aviso experimental com os botoes (so a previa de dev). */
export interface OpcoesDaCamada { readonly regioes?: Regioes; readonly comAviso?: boolean }
export class CamadaDaPreviaCorrecoes {
  ativo = false;
  private readonly regioes: Regioes;
  private readonly comAviso: boolean;
  constructor(opcoes: OpcoesDaCamada = {}) { this.regioes = opcoes.regioes; this.comAviso = opcoes.comAviso ?? true; }
  private tick = -1;
  private recursos: RecursosDaPrevia | null = null;
  private readonly imagens = new Map<string, Phaser.GameObjects.Image>();
  private aviso: HTMLElement | null = null;
  private locais: Readonly<Record<string,{gx:number;gy:number}>> = {};
  private leituras = 0;
  private repinturas = 0;
  tiles(): readonly string[] { return tilesDaPrevia(this.regioes); }
  cobre(chave: string): boolean { return this.ativo && tileDaPrevia(chave, this.regioes); }
  atualizar(cena: Phaser.Scene, recursos: RecursosDaPrevia, tick: number, rendimentos: Readonly<Record<string,number>>, mapa: string, urls: Readonly<Record<string,string>>, locais: Readonly<Record<string,{gx:number;gy:number}>>) : PreviaCorrecoesNoDebug {
    this.locais = locais;
    this.ativo = previaDisponivel(mapa, urls, k => cena.textures.exists(k), this.regioes);
    if (this.ativo && this.comAviso && !this.aviso) {
      const box = document.createElement('aside'); box.id = 'previa-correcoes-aviso';
      box.style.cssText = 'position:fixed;bottom:8px;right:8px;z-index:10000;max-width:700px;padding:8px;background:#302116ee;color:#fff0cc;font:13px Georgia,serif;border:2px solid #bc8a44';
      const title = document.createElement('strong'); title.textContent = 'PRÉVIA EXPERIMENTAL — aguardando sua avaliação'; box.append(title,document.createElement('br'));
      for (const v of cfg.views) {
        const button = document.createElement('button'); button.textContent = v.label; button.dataset['previa'] = v.id; button.style.cssText = 'margin:3px;padding:4px 7px;cursor:pointer';
        button.onclick = () => { const p = this.locais[v.id] ?? v; cena.cameras.main.setZoom(v.zoom).centerOn((p.gx+.5)*cfg.tilePx,(p.gy+.5)*cfg.tilePx); }; box.append(button);
      }
      const details = document.createElement('details'), summary = document.createElement('summary'); summary.textContent = 'Limitações conhecidas'; details.append(summary);
      for (const limit of cfg.limits) { const line = document.createElement('p'); line.textContent = limit; line.style.margin = '4px 0'; details.append(line); }
      box.append(details);document.body.append(box);this.aviso = box;
      cena.events.once('shutdown', () => { box.remove(); this.aviso = null; });
    }
    if (this.ativo && (this.tick !== tick || this.recursos !== recursos)) {
      this.tick = tick; this.recursos = recursos; this.leituras++;
      const remaining = new Set(this.imagens.keys());
      for (const d of desenhosDaPrevia(recursos,rendimentos,this.regioes)) {
        if (!cena.textures.exists(d.key)) continue;
        remaining.delete(d.id); let image = this.imagens.get(d.id);
        if (!image) { image = cena.add.image(d.x,d.y,d.key).setOrigin(d.anchor[0]!,d.anchor[1]!).setScale(d.scale).setDepth(d.depth); this.imagens.set(d.id,image);this.repinturas++; }
        else if (image.texture.key !== d.key) { image.setTexture(d.key);this.repinturas++; }
      }
      for (const id of remaining) { this.imagens.get(id)!.destroy();this.imagens.delete(id);this.repinturas++; }
    }
    if (!this.ativo && this.imagens.size) { for (const i of this.imagens.values()) i.destroy();this.imagens.clear(); }
    return { ativo: this.ativo, legadosVisiveis:0, leituras:this.leituras,repinturas:this.repinturas,limites:cfg.limits,imagens:[...this.imagens].map(([id,i]) => {const source=i.texture.getSourceImage();return {id,chave:i.texture.key,arquivo:source instanceof HTMLImageElement?source.src:null,posicao:[i.x,i.y],escala:i.scaleX,visivel:i.visible};}) };
  }
}