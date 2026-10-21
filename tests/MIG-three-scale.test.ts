import { expect,it } from 'vitest';
import { BoxGeometry,Mesh,MeshBasicMaterial,Group,Box3,Vector3 } from 'three';
import { normalizarModelo } from '../src/three/modelo';
it('MIG: escala GLB de autoria deve ser preservada, pe na origem e altura comum',()=>{
 const model=new Group();model.scale.setScalar(0.01);model.add(new Mesh(new BoxGeometry(50,100,50),new MeshBasicMaterial()));
 const normalized=normalizarModelo(model,0.85,true);
 expect(new Box3().setFromObject(normalized).getSize(new Vector3()).y).toBeCloseTo(0.85);
 expect(new Box3().setFromObject(normalized).min.y).toBeCloseTo(0);
 expect(model.scale.x).toBe(0.01);
});
