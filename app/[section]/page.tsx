import Workspace from '../../components/Workspace'
const sections=['projects','planner','rooms','cabinetry','materials','estimates','quotes','reports','suppliers','settings']
export function generateStaticParams(){return sections.map(section=>({section}))}
export const dynamicParams=false
export default async function Page({params}:{params:Promise<{section:string}>}){return <Workspace section={(await params).section}/>}
