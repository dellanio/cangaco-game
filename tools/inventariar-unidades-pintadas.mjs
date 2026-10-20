// Inventario de arte: somente le dados e atlas; nao escreve em assets nem na sim.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import console from 'node:console';
import {decodePng} from '../skills/pianco-sprite-tools/scripts/png-rgba.mjs';
const ler=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const dados=ler('data/units.json'),tema=ler('data/theme-sertao.json'),normal=ler('assets/manifest.json'),piloto=ler('assets/depuracao/pintados/manifesto.json');
function medir(entrada){
 const atlasPath=join('assets',entrada.atlas),atlas=ler(atlasPath),pngPath=join(dirname(atlasPath),atlas.meta.image),png=readFileSync(pngPath),img=decodePng(png);
 const animacoes={};
 for(const [nome,regra] of Object.entries(entrada.animacoes)){
  const direcoes={};
  for(const [key,q] of Object.entries(atlas.frames)){
   const [,anim,dir]=key.split('/');if(anim!==nome)continue;
   const hash=createHash('sha256');
   for(let y=0;y<q.frame.h;y++)hash.update(img.data.subarray(((q.frame.y+y)*img.width+q.frame.x)*4,((q.frame.y+y)*img.width+q.frame.x+q.frame.w)*4));
   (direcoes[dir]??=[]).push(hash.digest('hex'));
  }
  animacoes[nome]={quadrosEsperados:regra.quadros,direcoes:Object.fromEntries(Object.entries(direcoes).map(([dir,hashes])=>[dir,{quadros:hashes.length,desenhosDistintos:new Set(hashes).size}]))};
 }
 return {atlas:entrada.atlas,shaAtlas:sha(readFileSync(atlasPath)),shaPng:sha(png),tamanho:entrada.tamanho,anchor:entrada.anchor,animacoes};
}
const unidades=[];
for(const grupo of ['civis','militares','mercenarios'])for(const u of dados[grupo].tipos){
 const entrada=normal.assets.find(a=>a.tipo==='unidade'&&a.id===u.id);if(!entrada)throw new Error('Sem entrada '+u.id);
 const alternativa=piloto.assets.find(a=>a.tipo==='unidade'&&a.id===u.id);
 unidades.push({id:u.id,nome:tema[grupo][u.id].nome,grupo,montado:u.montado===true,equipamento:tema[grupo][u.id].item??tema[grupo][u.id].arma??null,estadoDoRedesenho:alternativa?'piloto parcial, animacoes incompletas':'planejado',normal:medir(entrada),...(alternativa?{piloto:medir(alternativa)}:{})});
}
const saida={versao:1,unidades};
writeFileSync('docs/planos/2026-10-18-inventario-unidades-pintadas.json',JSON.stringify(saida,null,2)+'\n');
console.log(JSON.stringify({unidades:unidades.length,montados:unidades.filter(u=>u.montado).length,estados:unidades.reduce((n,u)=>n+Object.keys(u.normal.animacoes).length,0),pilotos:unidades.filter(u=>u.piloto).map(u=>({id:u.id,andar:u.piloto.animacoes.andar.direcoes}))},null,2));
