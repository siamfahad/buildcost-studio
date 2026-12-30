'use client'
import {useEffect,useMemo,useRef,useState,Component,ReactNode} from 'react'
import {Canvas,useThree,useFrame} from '@react-three/fiber'
import * as THREE from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {Room,RoomItem,isCabinet} from '../lib/model'
import SoftwareScene from './SoftwareScene'
type Props={room:Room;items:RoomItem[];selected:string|null;onSelect:(id:string)=>void;open:boolean;reset:number;capture:React.MutableRefObject<(()=>void)|null>}
const m=(v:number)=>v/100
function Box({size,at,color,roughness=.72,map}:{size:[number,number,number];at:[number,number,number];color:string;roughness?:number;map?:THREE.Texture}){
 return <mesh position={at} castShadow receiveShadow><boxGeometry args={size.map(v=>Math.max(.002,v)) as [number,number,number]}/><meshStandardMaterial color={color} roughness={roughness} map={map}/></mesh>
}
function woodTexture(){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d')!;x.fillStyle='#f1dfc1';x.fillRect(0,0,c.width,c.height);let seed=17;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};for(let y=0;y<512;y+=64){x.fillStyle='rgba(55,35,12,.08)';x.fillRect(0,y,1024,2);for(let j=0;j<9;j++){const offset=rnd()*1024;x.fillStyle='rgba(99,63,27,.16)';x.fillRect(offset,y,1,64)}for(let i=0;i<80;i++){x.strokeStyle='rgba(80,48,15,'+(rnd()*.08)+')';x.beginPath();const yy=y+rnd()*63;x.moveTo(0,yy);x.bezierCurveTo(350,yy+rnd()*5,650,yy-rnd()*5,1024,yy);x.stroke()}}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);return t}
function Door({w,h,d,x,y,color,open,flip}:{w:number;h:number;d:number;x:number;y:number;color:string;open:boolean;flip:boolean}){
 const ref=useRef<THREE.Group>(null);useFrame((_,dt)=>{if(ref.current)ref.current.rotation.y=THREE.MathUtils.damp(ref.current.rotation.y,open?(flip?1.25:-1.25):0,9,dt)})
 const dir=flip?-1:1;return <group position={[x-dir*w/2,y,d/2+.009]} ref={ref}><Box size={[w,h,.018]} at={[dir*w/2,0,0]} color={color}/><Box size={[.014,Math.min(.13,h*.4),.026]} at={[dir*w*.86,0,.023]} color="#343a34" roughness={.4}/></group>
}
function Furniture({item,selected,open,onSelect,wood}:{item:RoomItem;selected:boolean;open:boolean;onSelect:()=>void;wood:THREE.Texture}){
 const w=m(item.width),d=m(item.depth),h=m(item.height),t=Math.min(.018,w/5,d/5,h/5),col=item.color,finish=item.finish==='wood'?wood:undefined
 const cab=isCabinet(item);const drawerZone=item.drawers?(item.doors?h*.35:h):0;const doorZone=h-drawerZone;const nodes:ReactNode[]=[]
 if(cab){nodes.push(<Box key="left" size={[t,h,d]} at={[-w/2+t/2,h/2,0]} color={col} map={finish}/>,<Box key="right" size={[t,h,d]} at={[w/2-t/2,h/2,0]} color={col} map={finish}/>,<Box key="top" size={[w,t,d]} at={[0,h-t/2,0]} color={col} map={finish}/>,<Box key="bottom" size={[w,t,d]} at={[0,t/2,0]} color={col} map={finish}/>,<Box key="back" size={[w-2*t,h-2*t,.009]} at={[0,h/2,-d/2+t/2]} color={col}/>)
 for(let i=1;i<=item.shelves;i++)nodes.push(<Box key={'s'+i} size={[w-2*t,t,d-.025]} at={[0,t+i*(Math.max(t,doorZone-2*t))/(item.shelves+1),0]} color={col} map={finish}/>)
 for(let i=0;i<item.doors;i++)nodes.push(<Door key={'door'+i} w={Math.max(.005,w/item.doors-.003)} h={Math.max(.005,doorZone-.004)} d={d} x={-w/2+(i+.5)*w/item.doors} y={doorZone/2} color={col} open={open} flip={i%2===1}/>)
 for(let i=0;i<item.drawers;i++){const dh=drawerZone/item.drawers,y=doorZone+(i+.5)*dh;nodes.push(<Box key={'dr'+i} size={[w-.005,Math.max(.005,dh-.003),.018]} at={[0,y,d/2+.006]} color={col}/>,<Box key={'ha'+i} size={[Math.min(w*.22,.15),.012,.025]} at={[0,y,d/2+.029]} color="#343a34"/>)}
 }else if(item.kind==='Sofa'||item.kind==='Chair'){const seat=h*.49,arm=w*.085;nodes.push(<Box key="seat" size={[w,seat*.74,d]} at={[0,seat*.37,0]} color={col}/>,<Box key="cushion" size={[w-2*arm,seat*.25,d*.78]} at={[0,seat*.88,d*.06]} color={col}/>,<Box key="back" size={[w,h,d*.18]} at={[0,h/2,-d*.41]} color={col}/>,...[-1,1].map(s=><Box key={s} size={[arm,h*.73,d]} at={[s*(w-arm)/2,h*.365,0]} color={col}/>))
 }else if(item.kind==='Rug'){nodes.push(<Box key="rug" size={[w,h,d]} at={[0,h/2,0]} color={col}/>)}
 else {nodes.push(<Box key="top" size={[w,.045,d]} at={[0,h-.0225,0]} color={col} map={finish}/>);for(const x of [-1,1])for(const z of [-1,1])nodes.push(<Box key={x+':'+z} size={[.045,h-.045,.045]} at={[x*w*.38,(h-.045)/2,z*d*.37]} color={col}/>)}
 return <group position={[m(item.x),m(item.elevation),m(item.z)]} rotation={[0,-item.rotation*Math.PI/180,0]} onClick={e=>{e.stopPropagation();onSelect()}}>{nodes}{selected&&<lineSegments position={[0,h/2,0]}><edgesGeometry args={[new THREE.BoxGeometry(w+.012,h+.012,d+.012)]}/><lineBasicMaterial color="#eacb78"/></lineSegments>}</group>
}
function Controls({room,reset,capture}:{room:Room;reset:number;capture:Props['capture']}){
 const {camera,gl,invalidate}=useThree();const controls=useRef<OrbitControls|null>(null)
 useEffect(()=>{const c=new OrbitControls(camera,gl.domElement);c.enableDamping=true;c.maxPolarAngle=Math.PI/2-.04;c.minDistance=.8;c.maxDistance=40;controls.current=c;return()=>{c.dispose();controls.current=null}},[camera,gl])
 useEffect(()=>{const r=Math.max(m(room.width),m(room.depth));camera.position.set(m(room.width)*.5+r*.95,m(room.height)*.6+r*.85,m(room.depth)*.5+r*1.15);controls.current?.target.set(m(room.width)/2,m(room.height)*.34,m(room.depth)/2);controls.current?.update();invalidate()},[camera,room.width,room.depth,room.height,reset,invalidate])
 useFrame(()=>controls.current?.update())
 useEffect(()=>{capture.current=()=>{const a=document.createElement('a');a.download='buildcost-room.png';a.href=gl.domElement.toDataURL('image/png');a.click()};return()=>{capture.current=null}},[capture,gl])
 return null
}
function Scene({room,items,selected,onSelect,open,reset,capture}:Props){
 const w=m(room.width),d=m(room.depth),h=m(room.height),ww=Math.min(w,m(room.windowWidth)),wh=Math.min(h-.05,m(room.windowHeight)),dw=Math.min(d,m(room.doorWidth)),dh=Math.min(h,m(room.doorHeight)),wy=Math.min(.85,h-wh),wx=w*.62,wl=Math.max(.04,Math.min(wx-ww/2,w-ww-.04)),wr=wl+ww,dl=Math.max(0,d-dw-.3);const wood=useMemo(woodTexture,[]);useEffect(()=>()=>wood.dispose(),[wood])
 const wall=room.wallColor;const shadow=Math.max(w,d)*1.5
 return <>
 <color attach="background" args={['#e9e7e1']}/><ambientLight intensity={1.55}/><hemisphereLight args={['#fff8e7','#9c9c90',1.2]}/><directionalLight castShadow color="#ffeed7" intensity={3.1} position={[w*.15,h+5,d+3]} shadow-mapSize={[1024,1024]} shadow-camera-left={-shadow} shadow-camera-right={shadow} shadow-camera-top={shadow} shadow-camera-bottom={-shadow} shadow-bias={-.0005}/>
 <Controls room={room} reset={reset} capture={capture}/><Box size={[w+.16,.10,d+.16]} at={[w/2,-.055,d/2]} color="#cfcbc0"/><Box size={[w,.012,d]} at={[w/2,-.002,d/2]} color={room.floorColor} map={wood}/>
 {ww>0&&wh>0?<><Box size={[wl,h,.12]} at={[wl/2,h/2,-.065]} color={wall}/><Box size={[w-wr,h,.12]} at={[(w+wr)/2,h/2,-.065]} color={wall}/><Box size={[ww,wy,.12]} at={[(wl+wr)/2,wy/2,-.065]} color={wall}/><Box size={[ww,Math.max(.002,h-wy-wh),.12]} at={[(wl+wr)/2,(h+wy+wh)/2,-.065]} color={wall}/><mesh position={[(wl+wr)/2,wy+wh/2,-.07]}><planeGeometry args={[ww,wh]}/><meshStandardMaterial color="#c7dce1" metalness={.2} roughness={.12} transparent opacity={.46} side={THREE.DoubleSide}/></mesh><Box size={[ww,.045,.15]} at={[(wl+wr)/2,wy,-.04]} color="#f3f1e6"/><Box size={[.036,wh,.035]} at={[(wl+wr)/2,wy+wh/2,-.035]} color="#f3f1e6"/></>:<Box size={[w,h,.12]} at={[w/2,h/2,-.065]} color={wall}/>}
 {dw>0&&dh>0?<><Box size={[.12,h,dl]} at={[-.065,h/2,dl/2]} color={wall}/><Box size={[.12,h,Math.max(.002,d-dl-dw)]} at={[-.065,h/2,(d+dl+dw)/2]} color={wall}/><Box size={[.12,Math.max(.002,h-dh),dw]} at={[-.065,(h+dh)/2,dl+dw/2]} color={wall}/><Box size={[.13,dh,.035]} at={[-.06,dh/2,dl]} color="#dfd5c2"/><Box size={[.13,dh,.035]} at={[-.06,dh/2,dl+dw]} color="#dfd5c2"/></>:<Box size={[.12,h,d]} at={[-.065,h/2,d/2]} color={wall}/>}
 <Box size={[w,.055,.025]} at={[w/2,.027,.014]} color="#f7f2e7"/>
 {items.map(i=><Furniture key={i.id} item={i} open={open} selected={selected===i.id} onSelect={()=>onSelect(i.id)} wood={wood}/>)}
 <mesh rotation={[-Math.PI/2,0,0]} position={[w/2,-.115,d/2]} receiveShadow><planeGeometry args={[80,80]}/><meshStandardMaterial color="#e9e7e1"/></mesh>
 </>
}
class SceneBoundary extends Component<{children:ReactNode;fallback:ReactNode},{error:boolean}>{state={error:false};static getDerivedStateFromError(){return {error:true}}render(){return this.state.error?this.props.fallback:this.props.children}}
export default function RoomScene(props:Props){
 const [supported,setSupported]=useState<boolean|null>(null)
 useEffect(()=>{try{const canvas=document.createElement('canvas');const context=canvas.getContext('webgl2');setSupported(!!context);context?.getExtension('WEBGL_lose_context')?.loseContext()}catch{setSupported(false)}},[])
 if(supported===null)return <div className="scene-fallback">Preparing geometry…</div>
 if(!supported)return <SoftwareScene {...props}/>
 return <SceneBoundary fallback={<SoftwareScene {...props}/>}><Canvas shadows gl={{antialias:true,preserveDrawingBuffer:true}} dpr={[1,1.6]} camera={{position:[6,5,7],fov:42,near:.05,far:100}} fallback={<SoftwareScene {...props}/>}><Scene {...props}/></Canvas></SceneBoundary>
}
