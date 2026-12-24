import { describe,it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import cfg from '../data/lajedo-cinza-elevado-auditoria.json';
import previa from '../data/previa-correcoes-pintadas.json';
import { medirCandidataGeologica,avaliarCandidataGeologica } from '../tools/auditar-candidata-geologica.mjs';
function amostra(){const data=new Uint8Array(8*8*4);for(let y=1;y<7;y++)for(let x=1;x<7;x++)data.set([130,132,135,255],(y*8+x)*4);return{width:8,height:8,data};}
describe('I-ARTE-LAJEDO-CINZA-ELEVADO — candidata auditada, sem integracao',()=>{
 it('recusa um pixel quase transparente na borda apesar do nucleo opaco correto',()=>{
  const a=amostra(),m=medirCandidataGeologica(a);expect(avaliarCandidataGeologica(m,cfg.limites).rasterApto).toBe(true);
  a.data.set([130,132,135,1],0);const ruim=medirCandidataGeologica(a);expect(ruim.alpha128).toEqual(m.alpha128);expect(avaliarCandidataGeologica(ruim,cfg.limites)).toEqual({rasterApto:false,falhas:['alfa residual na borda']});
 });
 it('nao confunde pedra alaranjada ou imagem vazia com volume cinza',()=>{
  const a=amostra();for(let i=0;i<a.data.length;i+=4)if(a.data[i+3])a.data.set([200,120,40,255],i);
  expect(avaliarCandidataGeologica(medirCandidataGeologica(a),cfg.limites).falhas).toContain('cinza insuficiente');a.data.fill(0);expect(avaliarCandidataGeologica(medirCandidataGeologica(a),cfg.limites).falhas).toContain('sem volume opaco');
 });
 it('registra ambas tentativas reprovadas e conserva fontes aplicadas',()=>{
  expect(cfg.aplicado).toBe(false);expect(cfg.tentativas).toHaveLength(2);
  for(const t of cfg.tentativas){expect(t.aptoFinal).toBe(false);expect(t.sha256).toMatch(/^[a-f0-9]{64}$/);expect(avaliarCandidataGeologica(t.medidas,cfg.limites).rasterApto).toBe(false);}
  const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');/* SHA da copia do Windows, com CRLF: o texto se compara na forma gravada */expect(sha(Buffer.from(readFileSync('assets/manifest.json','utf8').replaceAll('\r\n','\n').replaceAll('\n','\r\n')))).toBe(previa.preserved.normalManifestSha256);
  for(const a of previa.images.filter(a=>a.id.startsWith('lajedo')||a.id.includes('ouro')||a.id.includes('ferro')))expect(sha(readFileSync('assets/'+a.file))).toBe(a.sha256);
 });
});
