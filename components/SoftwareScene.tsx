'use client'
import {useEffect,useRef,useState} from 'react'
import {Room,RoomItem,isCabinet} from '../lib/model'
type V=[number,number,number]
type Point=[number,number]
type Face={points:V[];normal:V;color:string;id?:string;layer:number}
type Props={room:Room;items:RoomItem[];selected:string|null;onSelect:(id:string)=>void;open:boolean;reset:number;capture:React.MutableRefObject<(()=>void)|null>}
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const shade=(hex:string,k:number)=>{const v=hex.replace('#','');return '#'+[0,2,4].map(i=>Math.min(255,Math.max(0,Math.round(parseInt(v.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('')}
const rotate=(v:V,a:number):V=>[Math.cos(a)*v[0]-Math.sin(a)*v[2],v[1],Math.sin(a)*v[0]+Math.cos(a)*v[2]]
function scene(room:Room,items:RoomItem[],open:boolean){
 const faces:Face[]=[]
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,layer:number,id?:string,angle=0,center:V=[0,0,0]){
  if(w<=0||h<=0||d<=0)return
  const local:V[]=[[-w/2,-h/2,-d/2],[w/2,-h/2,-d/2],[w/2,h/2,-d/2],[-w/2,h/2,-d/2],[-w/2,-h/2,d/2],[w/2,-h/2,d/2],[w/2,h/2,d/2],[-w/2,h/2,d/2]].map(v=>{const p=rotate([v[0]!+x,v[1]!+y,v[2]!+z],angle);return [p[0]+center[0],p[1]+center[1],p[2]+center[2]]})
  const sides:{i:number[];n:V;s:number}[]=[{i:[0,3,2,1],n:[0,0,-1],s:.82},{i:[4,5,6,7],n:[0,0,1],s:.98},{i:[0,4,7,3],n:[-1,0,0],s:.89},{i:[1,2,6,5],n:[1,0,0],s:.76},{i:[3,7,6,2],n:[0,1,0],s:1.08},{i:[0,1,5,4],n:[0,-1,0],s:.65}]
  for(const side of sides)faces.push({points:side.i.map(i=>local[i]!),normal:rotate(side.n,angle),color:shade(color,side.s),id,layer})
 }
 const w=room.width,d=room.depth,h=room.height,ww=Math.min(room.windowWidth,w),wh=Math.min(h-5,room.windowHeight),wy=Math.min(85,h-wh),wl=Math.max(0,Math.min(w*.62-ww/2,w-ww)),wr=wl+ww,door=Math.min(d,room.doorWidth),dh=Math.min(h,room.doorHeight),dl=Math.max(0,d-door-30)
 box(w/2,-5,d/2,w+12,10,d+12,'#c5c4b8',0)
 box(w/2,.2,d/2,w,1,d,room.floorColor,1)
 // The rear and left walls use the same openings as the GPU scene.
 if(ww>0&&wh>0){
  box(wl/2,h/2,-5,wl,h,10,room.wallColor,2);box((wr+w)/2,h/2,-5,w-wr,h,10,room.wallColor,2)
  box((wl+wr)/2,wy/2,-5,ww,wy,10,room.wallColor,2);box((wl+wr)/2,(wy+wh+h)/2,-5,ww,h-wy-wh,10,room.wallColor,2)
  box((wl+wr)/2,wy+wh/2,-6,ww,wh,1,'#b9cfd1',1);box((wl+wr)/2,wy,0,ww,4,13,'#f6f1e7',2);box((wl+wr)/2,wy+wh/2,0,3,wh,3,'#f6f1e7',2)
 }else box(w/2,h/2,-5,w,h,10,room.wallColor,2)
 if(door>0&&dh>0){box(-5,h/2,dl/2,10,h,dl,room.wallColor,2);box(-5,h/2,(d+dl+door)/2,10,h,d-dl-door,room.wallColor,2);box(-5,(h+dh)/2,dl+door/2,10,h-dh,door,room.wallColor,2)}
 else box(-5,h/2,d/2,10,h,d,room.wallColor,2)
 for(const i of items){
  const w=i.width,d=i.depth,h=i.height,t=Math.min(1.8,w/5,d/5,h/5),a=i.rotation*Math.PI/180,c:V=[i.x,i.elevation,i.z],col=i.color,draw=i.drawers?(i.doors?h*.35:h):0,doorH=h-draw
  const add=(x:number,y:number,z:number,ww:number,hh:number,dd:number,color=col,layer=i.kind==='Rug'?3:4)=>box(x,y,z,ww,hh,dd,color,layer,i.id,a,c)
  if(isCabinet(i)){
   add(-w/2+t/2,h/2,0,t,h,d);add(w/2-t/2,h/2,0,t,h,d);add(0,h-t/2,0,w,t,d);add(0,t/2,0,w,t,d);add(0,h/2,-d/2,w-2*t,h-2*t,1)
   for(let n=1;n<=i.shelves;n++)add(0,t+n*Math.max(t,doorH-2*t)/(i.shelves+1),0,w-2*t,t,d-2)
   for(let n=0;n<i.doors;n++){
    const dw=w/i.doors-.3,dc=-w/2+(n+.5)*w/i.doors
    if(!open){add(dc,doorH/2,d/2+.8,dw,doorH-.3,1.8);add(dc+dw*.34,doorH/2,d/2+2,1.1,Math.min(13,doorH*.35),2.3,'#424740')}
    else {const dir=n%2?-1:1,hinge=dc-dir*dw/2,ang=dir*1.2;const pivot=rotate([hinge,doorH/2,d/2+.8],a);const offset=rotate([dir*dw/2,0,0],ang);box(offset[0],0,offset[2],dw,doorH-.3,1.8,col,4,i.id,a+ang,[c[0]+pivot[0],c[1]+pivot[1],c[2]+pivot[2]])}
   }
   for(let n=0;n<i.drawers;n++){const q=draw/i.drawers,y=doorH+(n+.5)*q;add(0,y,d/2+.8,w-.5,q-.3,1.8);add(0,y,d/2+2,Math.min(15,w*.2),1.2,2,'#424740')}
  }else if(i.kind==='Sofa'||i.kind==='Chair'){
   const seat=h*.49,arm=w*.085;add(0,seat*.37,0,w,seat*.74,d);add(0,seat*.88,d*.06,w-2*arm,seat*.25,d*.78,shade(col,1.08));add(0,h/2,-d*.41,w,h,d*.18);for(const s of [-1,1])add(s*(w-arm)/2,h*.365,0,arm,h*.73,d)
  }else if(i.kind==='Rug')add(0,h/2,0,w,h,d)
  else {add(0,h-2.25,0,w,4.5,d);for(const x of [-1,1])for(const z of [-1,1])add(x*w*.38,(h-4.5)/2,z*d*.37,4.5,h-4.5,4.5)}
 }
 return faces
}
function inside(p:Point,poly:Point[]){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i]!,b=poly[j]!;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
export default function SoftwareScene({room,items,selected,onSelect,open,reset,capture}:Props){
 const ref=useRef<HTMLCanvasElement>(null),hits=useRef<{points:Point[];id:string}[]>([]),drag=useRef<{x:number;y:number;yaw:number;pitch:number;moved:boolean}|null>(null)
 const [angles,setAngles]=useState({yaw:.72,pitch:.57,zoom:1}),[size,setSize]=useState({w:800,h:400})
 useEffect(()=>{const c=ref.current;if(!c)return;const observer=new ResizeObserver(()=>setSize({w:c.clientWidth||800,h:c.clientHeight||400}));observer.observe(c);return()=>observer.disconnect()},[])
 useEffect(()=>setAngles({yaw:.72,pitch:.57,zoom:1}),[reset,room.width,room.depth,room.height])
 useEffect(()=>{capture.current=()=>{const canvas=ref.current;if(!canvas)return;const a=document.createElement('a');a.download='buildcost-room.png';a.href=canvas.toDataURL('image/png');a.click()};return()=>{capture.current=null}},[capture])
 useEffect(()=>{const c=ref.current;if(!c)return;const ctx=c.getContext('2d');if(!ctx)return;const {w,h}=size;const dpr=Math.min(window.devicePixelRatio||1,2);c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);ctx.scale(dpr,dpr);ctx.fillStyle='#e9e7e1';ctx.fillRect(0,0,w,h)
  const {yaw,pitch,zoom}=angles,right:V=[Math.cos(yaw),0,-Math.sin(yaw)],down:V=[Math.sin(yaw)*Math.sin(pitch),-Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch)],camera:V=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)]
  const fs=scene(room,items,open).filter(f=>dot(f.normal,camera)>0.0001)
  const ps=fs.flatMap(f=>f.points.map(v=>[dot(v,right),dot(v,down)] as Point));const minX=Math.min(...ps.map(p=>p[0])),maxX=Math.max(...ps.map(p=>p[0])),minY=Math.min(...ps.map(p=>p[1])),maxY=Math.max(...ps.map(p=>p[1]));const s=Math.min((w-36)/(maxX-minX||1),(h-54)/(maxY-minY||1))*zoom
  const project=(v:V):Point=>[(dot(v,right)-(minX+maxX)/2)*s+w/2,(dot(v,down)-(minY+maxY)/2)*s+h/2]
  const depth=(f:Face)=>f.points.reduce((sum,p)=>sum+dot(p,camera),0)/f.points.length
  fs.sort((a,b)=>a.layer-b.layer||depth(a)-depth(b));hits.current=[]
  for(const f of fs){const poly=f.points.map(project);ctx.beginPath();poly.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.lineWidth=f.id===selected?1.5:.6;ctx.strokeStyle=f.id===selected?'#638c54':'#3e453720';ctx.stroke();if(f.id)hits.current.push({points:poly,id:f.id})}
 },[room,items,selected,open,size,angles])
 return <div className="software-scene"><canvas ref={ref} aria-label="Measurement-driven axonometric room preview. Drag to rotate and click to select furniture." onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY,yaw:angles.yaw,pitch:angles.pitch,moved:false};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{const start=drag.current;if(!start)return;if(Math.abs(e.clientX-start.x)+Math.abs(e.clientY-start.y)>4){start.moved=true;setAngles(a=>({...a,yaw:Math.max(.08,Math.min(1.48,start.yaw+(e.clientX-start.x)*.006)),pitch:Math.max(.2,Math.min(1.15,start.pitch+(e.clientY-start.y)*.005))}))}}} onPointerUp={e=>{if(drag.current&&!drag.current.moved){const rect=e.currentTarget.getBoundingClientRect(),p:Point=[e.clientX-rect.left,e.clientY-rect.top];const found=[...hits.current].reverse().find(f=>inside(p,f.points));if(found)onSelect(found.id)}drag.current=null}} onPointerCancel={()=>drag.current=null}/><span className="compatibility-label">Compatibility 3D preview</span><div className="software-zoom"><button aria-label="Zoom out" onClick={()=>setAngles(a=>({...a,zoom:Math.max(.5,a.zoom*.86)}))}>−</button><button aria-label="Zoom in" onClick={()=>setAngles(a=>({...a,zoom:Math.min(2.6,a.zoom*1.16)}))}>+</button></div></div>
}
