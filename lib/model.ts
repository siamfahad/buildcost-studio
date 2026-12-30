export type RoomKind = 'Living room'|'Kitchen'|'Bedroom'|'Home office'|'Empty room'
export type ItemKind = 'Cabinet'|'Wall cabinet'|'Tall cabinet'|'Open shelf'|'Sofa'|'Coffee table'|'Dining table'|'Chair'|'Rug'
export type Rotation = 0|90|180|270
export interface Room { width:number; depth:number; height:number; windowWidth:number; windowHeight:number; doorWidth:number; doorHeight:number; wallColor:string; floorColor:string; }
export interface RoomItem { id:string; name:string; kind:ItemKind; width:number; depth:number; height:number; x:number; z:number; elevation:number; rotation:Rotation; color:string; finish:'wood'|'matte'|'fabric'; doors:number; drawers:number; shelves:number; }
export type RateKey = 'board'|'back'|'edge'|'hinge'|'slide'|'labour'|'floor'|'paint'
export interface CustomCost { id:string; name:string; category:string; quantity:number; unit:string; rate:number }
export interface Supplier { id:string; name:string; category:string; website:string; contact:string; notes:string }
export interface Project {
 id:string; name:string; kind:RoomKind; room:Room; items:RoomItem[]; rates:Record<RateKey,number>; waste:number; tax:number; discount:number;
 includeFloor:boolean; includePaint:boolean; includeLabour:boolean;
 customCosts:CustomCost[]; client:string; email:string; notes:string; suppliers:Supplier[]; updatedAt:string; createdAt:string
}
export interface Workspace { version:1; activeId:string; projects:Project[]; currency:'CAD'|'USD'|'EUR'|'GBP' }
export interface Panel { item:string; part:string; width:number; height:number; count:number; material:'Board'|'Back'; edge:number }
export interface EstimateLine { id:string; name:string; category:string; quantity:number; unit:string; rate:number }
export const ROOM_KINDS:RoomKind[]=['Living room','Kitchen','Bedroom','Home office','Empty room']
export const KINDS:ItemKind[]=['Cabinet','Wall cabinet','Tall cabinet','Open shelf','Sofa','Coffee table','Dining table','Chair','Rug']
export const RATES:Record<RateKey,number>={board:85,back:39,edge:1.5,hinge:6.5,slide:22,labour:65,floor:42,paint:7.5}
export const RATE_LABELS:Record<RateKey,{name:string;unit:string;description:string}>={
 board:{name:'Cabinet board · 2440 × 1220 mm',unit:'sheet',description:'18 mm cabinet board'},
 back:{name:'Back panel · 2440 × 1220 mm',unit:'sheet',description:'Thinner backing material'},
 edge:{name:'Edgebanding',unit:'m',description:'Exposed panel edges'},
 hinge:{name:'Door hinge',unit:'pc',description:'Soft-close style estimate'},
 slide:{name:'Drawer slide set',unit:'set',description:'One set per drawer'},
 labour:{name:'Installation labour',unit:'hour',description:'Estimated installation hours'},
 floor:{name:'Flooring material',unit:'m²',description:'Floor area plus waste'},
 paint:{name:'Wall finish',unit:'m²',description:'Wall area less openings'}
}
export const makeId=()=>typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'?crypto.randomUUID():Math.random().toString(36).slice(2)
const fixedDate='2026-01-01T00:00:00.000Z'
export function isCabinet(item:RoomItem){return ['Cabinet','Wall cabinet','Tall cabinet','Open shelf'].includes(item.kind)}
export function itemPreset(kind:ItemKind):Omit<RoomItem,'id'|'x'|'z'>{
 const defaults={kind,name:kind,width:120,depth:40,height:75,elevation:0,rotation:0 as Rotation,color:'#dcc5a4',finish:'wood' as const,doors:2,drawers:0,shelves:1}
 switch(kind){
 case 'Wall cabinet':return {...defaults,width:80,depth:35,height:65,elevation:145,color:'#e8e3d8'}
 case 'Tall cabinet':return {...defaults,width:60,depth:50,height:210,shelves:5,doors:1}
 case 'Open shelf':return {...defaults,width:90,depth:35,height:180,doors:0,shelves:4}
 case 'Sofa':return {...defaults,width:220,depth:92,height:82,color:'#a3a69b',finish:'fabric',doors:0,shelves:0}
 case 'Coffee table':return {...defaults,width:110,depth:60,height:42,color:'#ad8d66',doors:0,shelves:0}
 case 'Dining table':return {...defaults,width:155,depth:85,height:75,color:'#c4a27c',doors:0,shelves:0}
 case 'Chair':return {...defaults,width:58,depth:60,height:82,color:'#b3aa96',finish:'fabric',doors:0,shelves:0}
 case 'Rug':return {...defaults,width:230,depth:170,height:2,color:'#c1b9a7',finish:'fabric',doors:0,shelves:0}
 default:return defaults
 }
}
export function footprint(item:RoomItem){return item.rotation===90||item.rotation===270?{width:item.depth,depth:item.width}:{width:item.width,depth:item.depth}}
export function clampItem(item:RoomItem,room:Room):RoomItem{
 const f=footprint(item),halfW=f.width/2,halfD=f.depth/2
 return {...item,x:Math.max(halfW,Math.min(room.width-halfW,item.x)),z:Math.max(halfD,Math.min(room.depth-halfD,item.z))}
}
function intersects(a:RoomItem,b:RoomItem){const af=footprint(a),bf=footprint(b); const xy=Math.abs(a.x-b.x)<(af.width+bf.width)/2-.05&&Math.abs(a.z-b.z)<(af.depth+bf.depth)/2-.05; return xy&&a.elevation<b.elevation+b.height-.05&&b.elevation<a.elevation+a.height-.05}
export function itemWarnings(room:Room,items:RoomItem[]):{itemId:string;message:string}[]{
 const warnings:{itemId:string;message:string}[]=[]
 for(const item of items){
  const f=footprint(item)
  if(item.x-f.width/2<-.01||item.z-f.depth/2<-.01||item.x+f.width/2>room.width+.01||item.z+f.depth/2>room.depth+.01||item.elevation+item.height>room.height+.01)warnings.push({itemId:item.id,message:item.name+' exceeds the room boundary or ceiling.'})
  if(item.kind!=='Rug')for(const other of items)if(other.id!==item.id&&other.kind!=='Rug'&&intersects(item,other)&&item.id<other.id){warnings.push({itemId:item.id,message:item.name+' overlaps '+other.name+'.'});warnings.push({itemId:other.id,message:other.name+' overlaps '+item.name+'.'})}
 }
 return warnings
}
export function autoPlace(p:Project,kind:ItemKind):RoomItem{
 const preset=itemPreset(kind)
 let candidate:RoomItem={...preset,id:makeId(),name:kind,x:preset.width/2+3,z:preset.depth/2+3}
 if(kind==='Rug')return clampItem({...candidate,x:p.room.width/2,z:p.room.depth/2},p.room)
 for(let z=preset.depth/2+3;z<=p.room.depth-preset.depth/2;z+=10)for(let x=preset.width/2+3;x<=p.room.width-preset.width/2;x+=10){const c={...candidate,x,z};if(!p.items.some(i=>i.kind!=='Rug'&&intersects(c,i)))return c}
 return clampItem({...candidate,x:p.room.width/2,z:p.room.depth/2},p.room)
}
const item=(id:string,kind:ItemKind,name:string,x:number,z:number,overrides:Partial<RoomItem>={}):RoomItem=>({...itemPreset(kind),id,kind,name,x,z,...overrides})
export function createProject(name:string,kind:RoomKind,id=makeId()):Project{
 const room:Room={width:540,depth:420,height:265,windowWidth:160,windowHeight:120,doorWidth:90,doorHeight:210,wallColor:'#eeeae2',floorColor:'#bd9c71'}
 let items:RoomItem[]=[]
 if(kind==='Living room'){
   items=[item('a','Cabinet','Media cabinet',150,24,{width:180,depth:45,height:62,color:'#e1d1b7',doors:3,shelves:1}),item('b','Tall cabinet','Display cabinet',315,24,{width:90,depth:45,height:205,color:'#c3a783',doors:2,shelves:4}),item('c','Open shelf','Bookcase',425,20,{width:100,depth:38,height:175,color:'#c8ad89',shelves:4}),item('d','Sofa','Lounge sofa',260,330,{width:230,depth:94,rotation:180,color:'#a6aaa0'}),item('e','Coffee table','Coffee table',260,222),item('f','Rug','Living room rug',260,238,{width:270,depth:190,color:'#c5c0b2'})]
 }else if(kind==='Kitchen'){
   room.width=470;room.depth=350;items=[item('a','Cabinet','Base cabinet',85,33,{width:150,depth:60,height:91,doors:2,drawers:1}),item('b','Cabinet','Drawer base',228,33,{width:130,depth:60,height:91,doors:0,drawers:3,shelves:0}),item('c','Tall cabinet','Pantry',355,33,{width:110,depth:60,height:220,doors:2}),item('d','Wall cabinet','Upper cabinet',85,18,{width:150,depth:35,height:75,elevation:145,doors:3}),item('e','Dining table','Dining table',240,235,{width:140,depth:80}),item('f','Chair','Chair',240,310,{rotation:180})]
 }else if(kind==='Bedroom'){
   room.width=420;room.depth=370;items=[item('a','Tall cabinet','Wardrobe',105,31,{width:180,depth:60,height:225,doors:3,shelves:5}),item('b','Cabinet','Dresser',280,27,{width:130,depth:50,height:95,doors:0,drawers:4}),item('c','Rug','Rug',210,250)]
 }else if(kind==='Home office'){
   room.width=360;room.depth=330;items=[item('a','Open shelf','File shelving',65,20,{width:120,depth:38,height:180,shelves:4}),item('b','Dining table','Work desk',222,44,{width:160,depth:80,height:76}),item('c','Chair','Desk chair',225,130,{rotation:180}),item('d','Cabinet','Storage cabinet',60,234,{width:100,depth:45,rotation:90,doors:2})]
 }
 return {id,name,kind,room,items,rates:{...RATES},waste:12,tax:13,discount:0,includeFloor:true,includePaint:true,includeLabour:true,customCosts:[],client:'',email:'',notes:'',suppliers:[],createdAt:fixedDate,updatedAt:fixedDate}
}
export const defaultWorkspace=():Workspace=>({version:1,activeId:'demo',currency:'CAD',projects:[createProject('Oakwood living room','Living room','demo')]})
export function roomAreas(r:Room){const floor=r.width*r.depth/10000;const grossWalls=2*(r.width+r.depth)*r.height/10000;const openingArea=(r.windowWidth*r.windowHeight+r.doorWidth*r.doorHeight)/10000;return{floor,grossWalls,walls:Math.max(0,grossWalls-openingArea),openingArea,volume:floor*r.height/100}}
export function cutList(items:RoomItem[]):Panel[]{
 const rows:Panel[]=[]
 for(const i of items.filter(isCabinet)){
  const t=1.8,inner=Math.max(1,i.width-2*t),frontH=Math.max(1,i.height-(i.drawers>0?i.height*.35:0)),edge=(w:number,h:number)=>2*(w+h)/100
  const add=(part:string,w:number,h:number,count:number,material:'Board'|'Back'='Board',edgePer=0)=>{if(count>0)rows.push({item:i.name,part,width:w,height:h,count,material,edge:edgePer*count})}
  add('Side panels',i.depth,i.height,2,'Board',i.height/100)
  add('Top / bottom',inner,i.depth,2,'Board',inner/100)
  add('Shelves',inner,Math.max(1,i.depth-.8),i.shelves,'Board',inner/100)
  add('Back panel',i.width,i.height,1,'Back')
  if(i.doors){const w=Math.max(1,i.width/i.doors-.3);add('Door fronts',w,frontH-.3,i.doors,'Board',edge(w,frontH-.3))}
  if(i.drawers){const drawerH=Math.max(1,(i.doors?i.height-frontH:i.height)/i.drawers-.3);add('Drawer fronts',i.width-.3,drawerH,i.drawers,'Board',edge(i.width-.3,drawerH));add('Drawer sides',Math.max(1,i.depth-5),Math.min(15,drawerH),i.drawers*2,'Board');add('Drawer backs',Math.max(1,inner-3),Math.min(15,drawerH),i.drawers,'Board');add('Drawer bottoms',Math.max(1,inner-3),Math.max(1,i.depth-5),i.drawers,'Back')}
 }
 return rows
}
export function estimate(project:Project){
 const {room,items,rates,waste,tax,discount}=project
 const a=roomAreas(room),p= cutList(items),factor=1+waste/100,boardArea=p.filter(x=>x.material==='Board').reduce((n,x)=>n+x.width*x.height*x.count/10000,0),backArea=p.filter(x=>x.material==='Back').reduce((n,x)=>n+x.width*x.height*x.count/10000,0),edge=p.reduce((n,x)=>n+x.edge,0)*factor,cabs=items.filter(isCabinet),hinges=cabs.reduce((n,i)=>n+i.doors*(i.height>150?3:2),0),slides=cabs.reduce((n,i)=>n+i.drawers,0),hours=cabs.reduce((n,i)=>n+1.25+i.doors*.2+i.drawers*.35+i.shelves*.12,0)
 const lines:EstimateLine[]=[]
 const add=(id:string,name:string,category:string,quantity:number,unit:string,rate:number)=>{if(quantity>0)lines.push({id,name,category,quantity:Math.round(quantity*100)/100,unit,rate})}
 add('board','Cabinet board (area-based)','Cabinetry',Math.ceil(boardArea*factor/(2.44*1.22)),'sheet',rates.board)
 add('back','Back panel (area-based)','Cabinetry',Math.ceil(backArea*factor/(2.44*1.22)),'sheet',rates.back)
 add('edge','Edgebanding','Cabinetry',edge,'m',rates.edge)
 add('hinge','Door hinges','Hardware',hinges,'pc',rates.hinge)
 add('slide','Drawer slide sets','Hardware',slides,'set',rates.slide)
 if(project.includeFloor)add('floor','Floor finish','Flooring',a.floor*factor,'m²',rates.floor)
 if(project.includePaint)add('paint','Wall finish','Finishes',a.walls,'m²',rates.paint)
 if(project.includeLabour)add('labour','Cabinet installation','Labour',hours,'hr',rates.labour)
 for(const c of project.customCosts)add(c.id,c.name,c.category,c.quantity,c.unit,c.rate)
 const subtotal=lines.reduce((n,l)=>n+Math.round(l.quantity*l.rate*100)/100,0)
 const reduction=Math.min(subtotal,subtotal*discount/100),beforeTax=subtotal-reduction,taxAmount=beforeTax*tax/100
 return {lines,areas:a,panels:p,boardArea,backArea,edge,hinges,slides,hours,subtotal,discount:reduction,taxAmount,total:beforeTax+taxAmount}
}
export function currency(value:number,code='CAD'){return new Intl.NumberFormat('en-CA',{style:'currency',currency:code,maximumFractionDigits:2}).format(value)}
export function validNumber(n:unknown,min:number,max:number):n is number{return typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max}
export function validWorkspace(input:unknown):input is Workspace{
 if(!input||typeof input!=='object')return false
 const x=input as Workspace
 if(x.version!==1||!Array.isArray(x.projects)||x.projects.length<1||x.projects.length>50||!['CAD','USD','EUR','GBP'].includes(x.currency)||typeof x.activeId!=='string')return false
 if(!x.projects.some(p=>p.id===x.activeId))return false
 return x.projects.every(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&p.name.length<=100&&ROOM_KINDS.includes(p.kind)&&p.room&&validNumber(p.room.width,100,2000)&&validNumber(p.room.depth,100,2000)&&validNumber(p.room.height,180,650)&&validNumber(p.room.windowWidth,0,p.room.width)&&validNumber(p.room.windowHeight,0,p.room.height)&&validNumber(p.room.doorWidth,0,p.room.depth)&&validNumber(p.room.doorHeight,0,p.room.height)&&/^#[0-9a-f]{6}$/i.test(p.room.wallColor)&&/^#[0-9a-f]{6}$/i.test(p.room.floorColor)&&Array.isArray(p.items)&&p.items.length<=100&&p.items.every(i=>i&&typeof i.id==='string'&&typeof i.name==='string'&&KINDS.includes(i.kind)&&validNumber(i.width,10,1000)&&validNumber(i.depth,5,1000)&&validNumber(i.height,1,600)&&validNumber(i.x,-2000,4000)&&validNumber(i.z,-2000,4000)&&validNumber(i.elevation,0,650)&&[0,90,180,270].includes(i.rotation)&&/^#[0-9a-f]{6}$/i.test(i.color)&&['wood','matte','fabric'].includes(i.finish)&&[i.doors,i.drawers,i.shelves].every(n=>Number.isInteger(n)&&validNumber(n,0,12)))&&p.rates&&Object.keys(RATES).every(k=>validNumber(p.rates[k as RateKey],0,100000))&&validNumber(p.tax,0,100)&&validNumber(p.discount,0,100)&&validNumber(p.waste,0,100)&&typeof p.client==='string'&&typeof p.email==='string'&&typeof p.notes==='string'&&typeof p.createdAt==='string'&&typeof p.updatedAt==='string'&&Array.isArray(p.customCosts)&&p.customCosts.length<=200&&p.customCosts.every(c=>typeof c.id==='string'&&typeof c.name==='string'&&typeof c.category==='string'&&typeof c.unit==='string'&&validNumber(c.rate,0,1000000)&&validNumber(c.quantity,0,100000))&&Array.isArray(p.suppliers)&&p.suppliers.length<=100&&p.suppliers.every(s=>typeof s.id==='string'&&typeof s.name==='string'&&typeof s.category==='string'&&typeof s.website==='string'&&typeof s.contact==='string'&&typeof s.notes==='string'))
}
export function csvEscape(v:unknown){let s=String(v??'');if(typeof v==='string'&&/^[\r\n\t =+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
export function exportCSV(rows:(string|number)[][]){return rows.map(r=>r.map(csvEscape).join(',')).join('\r\n')}
