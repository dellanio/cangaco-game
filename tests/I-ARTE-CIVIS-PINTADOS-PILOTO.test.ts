import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { itFontes } from './helpers/fontes-de-arte';
import cfg from '../data/civis-pintados-piloto.json';
import piloto from '../assets/depuracao/pintados/manifesto.json';
import normal from '../assets/manifest.json';
import registro from '../assets/base/units/pintados-piloto/derivacao.json';
import { pilotoPintado } from '../src/render/piloto-pintado-regra';
import { spriteDoAtlas, tiposDeDepuracao } from '../src/render/animacao-de-unidade';
import type { Direcao, Manifesto } from '../src/render/manifesto';
import { decodePng } from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';

interface Quadro { frame: { x: number; y: number; w: number; h: number } }
interface Atlas { frames: Record<string, Quadro>; meta: { image: string; size: { w: number; h: number } } }
const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
function quadro(img: ReturnType<typeof decodePng>, q: Quadro): number[] {
  const out: number[] = [];
  for (let y = 0; y < q.frame.h; y++) out.push(...img.data.subarray(((q.frame.y+y)*img.width+q.frame.x)*4, ((q.frame.y+y)*img.width+q.frame.x+q.frame.w)*4));
  return out;
}
function caixa(px: number[], w: number): { topo: number; pe: number } {
  let topo = Infinity, pe = -1;
  for (let i = 3; i < px.length; i += 4) if (px[i]! >= cfg.alfaDoRecorte) {
    const y = Math.floor(i / 4 / w); topo = Math.min(topo,y); pe = Math.max(pe,y);
  }
  return {topo,pe};
}

describe('I-ARTE-CIVIS-PINTADOS-PILOTO — previa reversivel dos dois civis', () => {
  it('so ativa o piloto com o valor explicito e usa os ids ja aceitos da depuracao', () => {
    for (const busca of ['', '?arte=', '?arte=pixel', '?depuracao=serf,laborer']) expect(pilotoPintado(busca)).toBe(false);
    expect(pilotoPintado('?arte=pintada&depuracao=serf,laborer')).toBe(true);
    expect(tiposDeDepuracao('?arte=pintada&depuracao=serf,laborer')).toEqual(['serf','laborer']);
    const inicio = readFileSync('src/inicio.ts','utf8');
    expect(inicio).toContain('import.meta.env.DEV && depuracaoDeUnidade(window.location.search)');
    expect(inicio).toContain("? await import('./render/civis-pintados-piloto')");
  });
  for (const id of ['serf','laborer'] as const) {
    const dado = cfg.unidades[id];
    const entrada = piloto.assets.find((a) => a.id === id)!;
    const atlas = JSON.parse(readFileSync(`assets/${entrada.atlas}`,'utf8')) as Atlas;
    const img = decodePng(readFileSync(`assets/depuracao/pintados/${id}.png`));
    itFontes(`${id}: oito campos, original integro, tamanho e altura da regua`, () => {
      for (const campo of ['id','tipo','footprint','tamanho','anchor','estados','licenca','origem']) expect(entrada).toHaveProperty(campo);
      expect(entrada.anchor).toEqual([0.5,1]);
      expect(entrada.footprint).toEqual([1,1]);
      expect(sha(readFileSync(`assets/${entrada.origem.base}`))).toBe(dado.sha256);
      expect([img.width,img.height]).toEqual([atlas.meta.size.w,atlas.meta.size.h]);
      const q = atlas.frames[`${id}/parado/s/0000`]!;
      const c = caixa(quadro(img,q), q.frame.w);
      expect(c.pe).toBe(cfg.pe);
      expect(c.pe-c.topo+1).toBe(dado.alturaEmPe);
    });
    it(`${id}: todas as poses disponiveis nas oito direcoes, sem recorte nem perda do pe`, () => {
      for (const [anim,linhas] of Object.entries(dado.poses)) for (const dir of cfg.direcoes) for (let i=0;i<linhas.length;i++) {
        const key = `${id}/${anim}/${dir}/${String(i).padStart(4,'0')}`;
        const q = atlas.frames[key]!;
        expect(q,key).toBeDefined();
        expect([q.frame.w,q.frame.h]).toEqual(dado.tamanho);
        expect(q.frame.x+q.frame.w).toBeLessThanOrEqual(img.width);
        expect(q.frame.y+q.frame.h).toBeLessThanOrEqual(img.height);
        expect(caixa(quadro(img,q), q.frame.w).pe,key).toBe(cfg.pe);
        const resolvido = spriteDoAtlas(piloto as unknown as Manifesto,id,anim,dir as Direcao,i,(_,frame) => frame in atlas.frames);
        expect(resolvido?.frame).toBe(key);
        expect(resolvido?.espelhar).toBe(false);
      }
      // Alias sao honestos: nao ha oito passos diferentes nesta prancha.
      expect(atlas.frames[`${id}/andar/s/0000`]).toBeDefined();
      expect(quadro(img,atlas.frames[`${id}/andar/s/0000`]!)).toEqual(quadro(img,atlas.frames[`${id}/andar/s/0007`]!));
    });
    it(`${id}: frames ausentes preservam exatamente os pixels do atlas anterior`, () => {
      const entradaNormal = normal.assets.find((a) => a.tipo==='unidade' && a.id===id)!;
      const atlasBytes = readFileSync(`assets/${entradaNormal.atlas}`);
      const anterior = JSON.parse(atlasBytes.toString()) as Atlas;
      const anteriorBytes = readFileSync(`assets/sprites/units/${id}/${id}.png`);
      // SHA da copia do Windows, com CRLF: o texto se compara na forma gravada
      expect(sha(Buffer.from(atlasBytes.toString().replaceAll('\r\n','\n').replaceAll('\n','\r\n')))).toBe(registro[id].jsonAnteriorSha256);
      expect(sha(anteriorBytes)).toBe(registro[id].atlasAnteriorSha256);
      const antiga = decodePng(anteriorBytes);
      const poses: Record<string, unknown> = dado.poses;
      let preservados = 0;
      for (const [key,q] of Object.entries(anterior.frames)) {
        if (poses[key.split('/')[1]!]) continue;
        const esperado = quadro(antiga,q);
        const novo = atlas.frames[key]!;
        // Canvas do Obreiro mais largo, sem reamostrar os pixels preservados.
        const centro = {frame: {x:novo.frame.x+(novo.frame.w-q.frame.w)/2, y:novo.frame.y, w:q.frame.w,h:q.frame.h}};
        expect(quadro(img,centro),key).toEqual(esperado);
        preservados++;
      }
      expect(preservados).toBeGreaterThan(0);
    });
  }
});
