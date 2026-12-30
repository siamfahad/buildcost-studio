'use client'
import {createContext,useContext,useEffect,useState,useCallback,ReactNode} from 'react'
import {createProject,defaultWorkspace,makeId,Project,RoomKind,validWorkspace,Workspace} from './model'
const KEY='buildcost-studio-v1'
type Store={workspace:Workspace;project:Project;ready:boolean;status:string;update:(v:Partial<Project>|((p:Project)=>Project))=>void;select:(id:string)=>void;create:(name:string,kind:RoomKind)=>void;duplicate:(id:string)=>void;remove:(id:string)=>void;setCurrency:(value:Workspace['currency'])=>void;replace:(v:Workspace)=>void}
const Context=createContext<Store|null>(null)
export function WorkspaceProvider({children}:{children:ReactNode}){
 const [workspace,setWorkspace]=useState(defaultWorkspace),[ready,setReady]=useState(false),[status,setStatus]=useState('Loading workspace')
 useEffect(()=>{try{const value=localStorage.getItem(KEY);if(value){const parsed=JSON.parse(value);if(validWorkspace(parsed))setWorkspace(parsed)}}catch{}setReady(true)},[])
 useEffect(()=>{if(ready){try{localStorage.setItem(KEY,JSON.stringify(workspace));setStatus('Saved on this device')}catch{setStatus('Storage unavailable · export a backup')}}},[workspace,ready])
 const update=useCallback((v:Partial<Project>|((p:Project)=>Project))=>setWorkspace(w=>({...w,projects:w.projects.map(p=>p.id===w.activeId?{...(typeof v==='function'?v(p):{...p,...v}),updatedAt:new Date().toISOString()}:p)})),[])
 const select=(id:string)=>setWorkspace(w=>({...w,activeId:id}))
 const create=(name:string,kind:RoomKind)=>setWorkspace(w=>{if(w.projects.length>=50)return w;const p=createProject(name.trim()||kind,kind);p.createdAt=p.updatedAt=new Date().toISOString();return {...w,projects:[p,...w.projects],activeId:p.id}})
 const duplicate=(id:string)=>setWorkspace(w=>{const original=w.projects.find(p=>p.id===id);if(!original||w.projects.length>=50)return w;const p={...structuredClone(original),id:makeId(),name:(original.name+' copy').slice(0,100),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};return {...w,activeId:p.id,projects:[p,...w.projects]}})
 const remove=(id:string)=>setWorkspace(w=>{const projects=w.projects.filter(p=>p.id!==id);if(!projects.length)return defaultWorkspace();return {...w,projects,activeId:id===w.activeId?projects[0]!.id:w.activeId}})
 return <Context.Provider value={{workspace,project:workspace.projects.find(p=>p.id===workspace.activeId)||workspace.projects[0]!,ready,status,update,select,create,duplicate,remove,setCurrency:(currency)=>setWorkspace(w=>({...w,currency})),replace:setWorkspace}}>{children}</Context.Provider>
}
export const useWorkspace=()=>{const context=useContext(Context);if(!context)throw Error('Workspace not found');return context}
export function download(name:string,data:string,mime='text/plain'){const href=URL.createObjectURL(new Blob([data],{type:mime}));const a=document.createElement('a');a.href=href;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000)}
export const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'project'
