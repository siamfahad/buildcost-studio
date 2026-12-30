import type {Metadata} from 'next'
import {WorkspaceProvider} from '../lib/workspace'
import './globals.css'
export const metadata:Metadata={title:'BuildCost Studio — Renovation planning',description:'Design your room in measured 3D, configure cabinetry and calculate renovation costs. A private, local-first workspace.'}
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><WorkspaceProvider>{children}</WorkspaceProvider></body></html>}
