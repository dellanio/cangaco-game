import { expect,it } from 'vitest';
import { BoxGeometry,Mesh,MeshBasicMaterial,Group,Box3,Vector3,Matrix4,Bone,Skeleton,SkinnedMesh,Uint16BufferAttribute,Float32BufferAttribute } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { normalizarModelo } from '../src/three/modelo';
it('MIG: escala GLB de autoria deve ser preservada, pe na origem e altura comum',()=>{
 const model=new Group();model.scale.setScalar(0.01);model.add(new Mesh(new BoxGeometry(50,100,50),new MeshBasicMaterial()));
 const normalized=normalizarModelo(model,0.85,true);
 expect(new Box3().setFromObject(normalized).getSize(new Vector3()).y).toBeCloseTo(0.85);
 expect(new Box3().setFromObject(normalized).min.y).toBeCloseTo(0);
 expect(model.scale.x).toBe(0.01);
});
it('MIG: clone skinned em centimetros mede ossos sincronizados antes da normalizacao',()=>{
 const geometry=new BoxGeometry(50,100,50),count=geometry.attributes.position!.count;
 geometry.setAttribute('skinIndex',new Uint16BufferAttribute(new Uint16Array(count*4),4));
 const weights=new Float32Array(count*4);for(let i=0;i<count;i++)weights[i*4]=1;
 geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
 const source=new Group(),rig=new Group(),bone=new Bone(),mesh=new SkinnedMesh(geometry,new MeshBasicMaterial());
 rig.scale.setScalar(0.01);rig.add(mesh,bone);source.add(rig);source.updateMatrixWorld(true);
 mesh.bind(new Skeleton([bone]),new Matrix4());source.updateMatrixWorld(true);
 const normalized=normalizarModelo(clone(source),0.85,true);
 normalized.updateMatrixWorld(true);
 const actual=new Box3().setFromObject(normalized,true);
 expect(actual.getSize(new Vector3()).y).toBeCloseTo(0.85);
 expect(actual.min.y).toBeCloseTo(0);
});
