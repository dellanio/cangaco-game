import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import {describe,it,expect} from 'vitest';
import dados from '../data/units.json';
import tema from '../data/theme-sertao.json';
import manifesto from '../assets/manifest.json';
import fila from '../docs/planos/2026-10-18-inventario-unidades-pintadas.json';
const sha=(p:string):string=>createHash('sha256').update(readFileSync(p)).digest('hex');
// o inventario gravou o hash da copia do Windows, com CRLF; o git entrega LF em outro sistema. O texto e comparado sempre na forma gravada
const shaTexto=(p:string):string=>createHash('sha256').update(readFileSync(p,'utf8').replaceAll('\r\n','\n').replaceAll('\n','\r\n')).digest('hex');
describe('I-ARTE-UNIDADES-PINTADAS-COMPLETAS — inventario real e preservacao',()=>{
 it('inclui exatamente todos os trabalhadores, militares e mercenarios, sem esquecer o padre',()=>{
  const reais=[...dados.civis.tipos,...dados.militares.tipos,...dados.mercenarios.tipos].map(u=>u.id).sort();
  expect(fila.unidades.map(u=>u.id).sort()).toEqual(reais);
  expect(new Set(fila.unidades.map(u=>u.id)).size).toBe(reais.length);
  expect(fila.unidades.filter(u=>u.grupo==='civis')).toHaveLength(14);
  expect(fila.unidades.filter(u=>u.grupo==='militares')).toHaveLength(9);
  expect(fila.unidades.filter(u=>u.grupo==='mercenarios')).toHaveLength(6);
  expect(fila.unidades.filter(u=>u.montado).map(u=>u.id).sort()).toEqual(['knight','scout','vagabond']);
  expect(fila.unidades.find(u=>u.id==='priest')!.normal.animacoes).toHaveProperty('rezar');
 });
 it('nome, equipamento, canvas, anchor e todas as animacoes correspondem ao consumidor real',()=>{
  const nomes:Record<string,{nome:string;item?:string;arma?:string}>={...tema.civis,...tema.militares,...tema.mercenarios};
  for(const u of fila.unidades){
   const a=manifesto.assets.find(a=>a.tipo==='unidade'&&a.id===u.id)!;
   expect(u.nome).toBe(nomes[u.id]!.nome);expect(u.equipamento).toBe(nomes[u.id]!.item??nomes[u.id]!.arma??null);
   expect(u.normal.tamanho).toEqual(a.tamanho);expect(u.normal.anchor).toEqual(a.anchor);
   const animacoes=a.animacoes as Record<string,{quadros:number}>;
   expect(Object.keys(u.normal.animacoes).sort()).toEqual(Object.keys(animacoes).sort());
   for(const [nome,anim]of Object.entries(u.normal.animacoes)){
    if(!anim)continue;expect(anim.quadrosEsperados).toBe(animacoes[nome]!.quadros);
    // Oeste e derivavel por espelho; os cinco rumos canonicos precisam existir.
    for(const dir of ['n','ne','l','se','s'])expect((anim.direcoes as Record<string,{quadros:number}>)[dir]?.quadros,u.id+'/'+nome+'/'+dir).toBe(anim.quadrosEsperados);
   }
  }
 });
 it('a preparacao do redesenho preserva os atlas normais byte a byte',()=>{
  for(const u of fila.unidades){const p=join('assets',u.normal.atlas);expect(existsSync(p)).toBe(true);expect(shaTexto(p),u.id).toBe(u.normal.shaAtlas);
   const atlas=JSON.parse(readFileSync(p,'utf8')) as {meta:{image:string}};expect(sha(join(dirname(p),atlas.meta.image)),u.id).toBe(u.normal.shaPng);
  }
 });
});
