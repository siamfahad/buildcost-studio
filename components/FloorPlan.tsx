'use client'
import {useRef} from 'react'
import {Room,RoomItem,footprint,clampItem} from '../lib/model'
export default function FloorPlan({room,items,selected,onSelect,onMove}:{room:Room;items:RoomItem[];selected:string|null;onSelect:(id:string)=>void;onMove:(id:string,x:number,z:number)=>void}){
 const ref=useRef<SVGSVGElement>(null),drag=useRef<{id:string;dx:number;dy:number}|null>(null)
 const w=room.width,d=room.depth,pad=Math.max(w,d)*.095
 function coords(e:React.PointerEvent){const svg=ref.current;if(!svg)return {x:0,y:0};const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM()!.inverse())}
 const step=Math.max(w,d)>1000?100:25
 return <svg ref={ref} className="floorplan" viewBox={[-pad,-pad,w+2*pad,d+2*pad].join(' ')} aria-label="Scaled floor plan. Select furniture, drag it, or use arrow keys to move it." onPointerMove={e=>{if(!drag.current)return;const p=coords(e),item=items.find(i=>i.id===drag.current?.id);if(!item)return;const c=clampItem({...item,x:Math.round((p.x-drag.current.dx)/5)*5,z:Math.round((p.y-drag.current.dy)/5)*5},room);onMove(item.id,c.x,c.z)}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
 <defs><pattern id="plan-grid" width={step} height={step} patternUnits="userSpaceOnUse"><path d={`M ${step} 0 L 0 0 0 ${step}`} fill="none" stroke="#dcded4" strokeWidth=".7"/></pattern></defs>
 <rect x="0" y="0" width={w} height={d} fill="#fffdf6" stroke="#50665a" strokeWidth="2"/><rect width={w} height={d} fill="url(#plan-grid)"/>
 <path d={`M0 ${-pad*.42}H${w} M${-pad*.42} 0V${d}`} stroke="#8a968c" strokeWidth="1" strokeDasharray="2 2"/>
 <text x={w/2} y={-pad*.55} textAnchor="middle" fontSize={pad*.23} fill="#4d5c50">{w} cm</text><text x={-pad*.55} y={d/2} textAnchor="middle" transform={`rotate(-90 ${-pad*.55} ${d/2})`} fontSize={pad*.23} fill="#4d5c50">{d} cm</text>
 <line x1={Math.max(.04*100,Math.min(w*.62-room.windowWidth/2,w-room.windowWidth-4))} x2={Math.max(4,Math.min(w*.62-room.windowWidth/2,w-room.windowWidth-4))+room.windowWidth} y1="0" y2="0" stroke="#80a9b1" strokeWidth="5"/>
 <line x1="0" y1={Math.max(0,d-room.doorWidth-30)} x2="0" y2={Math.max(0,d-room.doorWidth-30)+room.doorWidth} stroke="#bc9b6d" strokeWidth="5"/>
 {[...items].sort((a,b)=>(a.kind==='Rug'?-1:0)-(b.kind==='Rug'?-1:0)).map(i=>{const f=footprint(i),active=i.id===selected;return <g key={i.id} tabIndex={0} role="button" aria-label={i.name+', '+i.width+' by '+i.depth+' centimetres'} style={{cursor:'grab'}} onPointerDown={e=>{const p=coords(e);drag.current={id:i.id,dx:p.x-i.x,dy:p.y-i.z};onSelect(i.id);ref.current?.setPointerCapture(e.pointerId)}} onFocus={()=>onSelect(i.id)} onKeyDown={e=>{const delta:Record<string,[number,number]>={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]};if(delta[e.key]){e.preventDefault();const [dx,dz]=delta[e.key]!,v=clampItem({...i,x:i.x+dx,z:i.z+dz},room);onMove(i.id,v.x,v.z)}}}>
 <rect x={i.x-f.width/2} y={i.z-f.depth/2} width={f.width} height={f.depth} rx={2} fill={i.color} fillOpacity={i.kind==='Rug'?.45:.9} stroke={active?'#347456':'#7e7e6e'} strokeWidth={active?3:1.2} strokeDasharray={i.elevation?'5 3':undefined}/>
 <text x={i.x} y={i.z-1} textAnchor="middle" fill="#263c30" fontSize={Math.max(6,Math.min(pad*.19,f.width/(i.name.length*.56),f.depth*.28))} pointerEvents="none">{i.name}</text><text x={i.x} y={i.z+Math.min(11,f.depth*.24)} textAnchor="middle" fontSize={Math.min(pad*.15,f.depth*.19)} fill="#46574b" pointerEvents="none">{i.width} × {i.depth}</text></g>})}
 </svg>
}
