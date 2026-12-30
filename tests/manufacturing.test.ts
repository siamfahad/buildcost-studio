import {describe,it,expect} from 'vitest'
import {createProject} from '../lib/model'
import {toManufacturing,validateReturn,toRoom} from '../lib/manufacturing'
import {signature} from '../lib/manufacturing-contract'
describe('manufacturing interchange',()=>{
 it('converts cm to mm and omits private quote data',()=>{const p=createProject('Kitchen','Kitchen','k');p.client='Do not export';p.email='private@example.test';const v=toManufacturing([p],p.name);expect(v.rooms[0]!.cabinets[0]!.width).toBe(p.items[0]!.width*10);expect(v.rooms[0]!.cabinets.length).toBe(4);expect(JSON.stringify(v)).not.toContain('private@example.test')})
 it('matches source and flags edited dimensions',()=>{const p=createProject('Kitchen','Kitchen','k');const f={format:'millforge.production',version:1,units:'mm',projectName:'Kitchen',rooms:[{roomId:p.id,cabinetIds:toRoom(p).cabinets.map(c=>c.id),sourceSignature:signature(toRoom(p)),parts:20,boardArea:10,backArea:2}],sheets:[{material:'Cabinet board',thickness:18,width:2440,height:1220,count:4,utilization:72}],unplaced:0,edgesM:20,partCount:20};expect(validateReturn(f,[p]).matches).toBe(1);p.items[0]!.width+=1;expect(validateReturn(f,[p]).stale).toEqual(['Kitchen'])})
})
