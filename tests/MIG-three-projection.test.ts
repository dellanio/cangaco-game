import { expect, it } from 'vitest';
import { cameraDoGrid, pontoDoCanvas, projetarTile } from '../src/three/projecao';
it('MIG Three: raycast Y=0 inverte o centro do grid apos pan e zoom',()=>{
 for(const zoom of [0.5,1,2]) {
 const c=cameraDoGrid(1180,900,{gx:32,gy:34},zoom);
 for(const t of [{gx:30,gy:33},{gx:37,gy:27},{gx:34,gy:40}]) {
 const p=projetarTile(c,t,1180,900), hit=pontoDoCanvas(c,p.x,p.y,1180,900);
 expect(hit.gx).toBeCloseTo(t.gx+0.5);expect(hit.gy).toBeCloseTo(t.gy+0.5);
 }
 }
});
