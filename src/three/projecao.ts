import { OrthographicCamera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { clampYaw, clampElevation, DEFAULT_ELEVATION } from './camera/yaw';
import { heightAt, maxHeight } from './relief';
export function cameraDoGrid(w:number,h:number,centro:{gx:number;gy:number},zoom:number,yaw=0,elevacao=DEFAULT_ELEVATION):OrthographicCamera {
 const elevation=clampElevation(elevacao);
 // Orthographic rays can start behind the pivot at grazing angles; cover the full footprint.
 const c=new OrthographicCamera(-w/128,w/128,h/128,-h/128,elevation===DEFAULT_ELEVATION?0.1:-400,400);
 const radians=clampYaw(yaw)*Math.PI/180, pitch=elevation*Math.PI/180, radius=Math.hypot(70,42);
 // Avoid trig rounding drift at the canonical elevation, including after reset.
 const horizontal=elevation===DEFAULT_ELEVATION?42:radius*Math.cos(pitch);
 const vertical=elevation===DEFAULT_ELEVATION?70:radius*Math.sin(pitch);
 c.position.set(centro.gx+horizontal*Math.sin(radians),vertical,centro.gy+horizontal*Math.cos(radians)); c.lookAt(centro.gx,0,centro.gy);
 c.zoom=zoom;c.updateProjectionMatrix();c.updateMatrixWorld();return c;
}
const plano=new Plane(new Vector3(0,1,0),0);
/** relevo=false stays on the flat Y=0 plane (camera pan math); true stops the ray on the relief. */
export function pontoDoCanvas(c:OrthographicCamera,x:number,y:number,w:number,h:number,relevo=true):{gx:number;gy:number}{
 const ndc=new Vector2(x/w*2-1,1-y/h*2),r=new Raycaster();r.setFromCamera(ndc,c);
 // Raycaster starts on the camera plane, not the orthographic near plane.
 // A negative near includes visible ground behind that plane at low elevation/large viewports.
 r.ray.origin.set(ndc.x,ndc.y,-1).unproject(c);
 const p=r.ray.intersectPlane(plano,new Vector3());
 if(p===null)throw new Error('camera sem intersecao com grid Y=0');
 const top=maxHeight();
 if(!relevo||top<=0)return {gx:p.x,gy:p.z};
 // March from the highest relief down to Y=0 along the ray, then bisect the first crossing.
 const a=r.ray.intersectPlane(new Plane(new Vector3(0,1,0),-top),new Vector3())??p,s=new Vector3();
 let lo=0,hi=1,found=false;
 for(let i=1;i<=48;i++){const t=i/48;s.lerpVectors(a,p,t);if(s.y<=heightAt(s.x,s.z)){lo=(i-1)/48;hi=t;found=true;break;}}
 if(!found)return {gx:p.x,gy:p.z};
 for(let i=0;i<10;i++){const t=(lo+hi)/2;s.lerpVectors(a,p,t);if(s.y<=heightAt(s.x,s.z))hi=t;else lo=t;}
 s.lerpVectors(a,p,hi);return {gx:s.x,gy:s.z};
}
export function vistaDoGrid(c:OrthographicCamera,w:number,h:number){
 const corners=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>pontoDoCanvas(c,x!,y!,w,h));
 const xs=corners.map(p=>p.gx),ys=corners.map(p=>p.gy);
 const x=Math.min(...xs),y=Math.min(...ys);
 return {x:x*64,y:y*64,width:(Math.max(...xs)-x)*64,height:(Math.max(...ys)-y)*64};
}
export function projetarTile(c:OrthographicCamera,t:{gx:number;gy:number},w:number,h:number):{x:number;y:number}{
 const p=new Vector3(t.gx+0.5,heightAt(t.gx+0.5,t.gy+0.5),t.gy+0.5).project(c);return {x:(p.x+1)*w/2,y:(1-p.y)*h/2};
}
