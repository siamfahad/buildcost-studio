import {Project,isCabinet} from './model'
import {Transfer,Room,Feedback,readTransfer,readFeedback,signature} from './manufacturing-contract'
const mm=(n:number)=>Math.round(n*1000)/100
export function toRoom(p:Project):Room{return{id:p.id,name:p.name,width:mm(p.room.width),depth:mm(p.room.depth),height:mm(p.room.height),cabinets:p.items.filter(isCabinet).map(i=>({id:i.id,name:i.name,kind:i.kind,width:mm(i.width),height:mm(i.height),depth:mm(i.depth),doors:i.doors,drawers:i.drawers,shelves:i.shelves,color:i.color,x:mm(i.x),z:mm(i.z),elevation:mm(i.elevation),rotation:i.rotation}))}}
export function toManufacturing(projects:Project[],name:string):Transfer{return readTransfer({format:'buildcost.manufacturing',version:1,units:'mm',projectName:name,rooms:projects.map(toRoom)})}
export function validateReturn(raw:unknown,projects:Project[]):{report:Feedback;matches:number;stale:string[]}{const report=readFeedback(raw);let matches=0;const stale:string[]=[];for(const r of report.rooms){const p=projects.find(p=>p.id===r.roomId);if(p&&signature(toRoom(p))===r.sourceSignature)matches++;else stale.push(p?.name||r.roomId)}return{report,matches,stale}}
