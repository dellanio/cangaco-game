import { OrthographicCamera, Plane, Raycaster, Vector2, Vector3 } from 'three';
export function cameraDoGrid(w:number,h:number,centro:{gx:number;gy:number},zoom:number):OrthographicCamera {
 const c=new OrthographicCamera(-w/128,w/128,h/128,-h/128,0.1,400);
 c.position.set(centro.gx,70,centro.gy+42); c.lookAt(centro.gx,0,centro.gy);
 c.zoom=zoom;c.updateProjectionMatrix();c.updateMatrixWorld();return c;
}
const plano=new Plane(new Vector3(0,1,0),0);
export function pontoDoCanvas(c:OrthographicCamera,x:number,y:number,w:number,h:number):{gx:number;gy:number}{
 const r=new Raycaster();r.setFromCamera(new Vector2(x/w*2-1,1-y/h*2),c);
 const p=r.ray.intersectPlane(plano,new Vector3());
 if(p===null)throw new Error('camera sem intersecao com grid Y=0');return {gx:p.x,gy:p.z};
}
export function projetarTile(c:OrthographicCamera,t:{gx:number;gy:number},w:number,h:number):{x:number;y:number}{
 const p=new Vector3(t.gx+0.5,0,t.gy+0.5).project(c);return {x:(p.x+1)*w/2,y:(1-p.y)*h/2};
}
