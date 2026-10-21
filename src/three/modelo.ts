import {Box3,Vector3,Group,Object3D} from 'three';
/** Wrapper preserves authored root transforms and animation target tracks. */
export function normalizarModelo(obj:Object3D,alvo:number,unit:boolean):Group {
 const normalized=new Group();normalized.add(obj);
 // SkeletonUtils.clone resets bindMatrixInverse before inherited transforms
 // are current. Box3's lazy updateWorldMatrix does not refresh that inverse.
 // Sync the complete rig with updateMatrixWorld BEFORE measuring its bounds.
 normalized.updateMatrixWorld(true);
 const bounds=new Box3().setFromObject(normalized),size=bounds.getSize(new Vector3()),scale=alvo/(unit?size.y:Math.max(size.x,size.z));
 normalized.scale.setScalar(scale);normalized.position.set(-bounds.min.x*scale-size.x*scale/2,-bounds.min.y*scale,-bounds.min.z*scale-size.z*scale/2);
 const pivot=new Group();pivot.add(normalized);return pivot;
}
