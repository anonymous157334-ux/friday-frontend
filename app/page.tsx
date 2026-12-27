'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, ArrowUpRight, Bot, Box, Camera, CheckCircle2, ChevronRight, CircleAlert, Command, Cpu, Globe2, HardDrive, Layers3, Play, RefreshCw, Send, Settings2, Shield, Terminal, Wrench, X } from 'lucide-react'
import { PcAutonomyPanel } from '@/components/pc-autonomy-panel'
import { SecurityOverviewPanel } from '@/components/security-overview-panel'
import { FridayOSD } from '@/components/friday-osd'
import { MathWorkspace } from '@/components/math-workspace'

type Workspace = 'Command' | 'Math' | 'Forge' | 'World' | 'Systems' | 'Settings'
type Result = { id: string; name: string; state: 'running' | 'passed' | 'failed'; detail: string; time: string }
type ApiState = { online: boolean; checkedAt: string; error?: string }
type CapabilityData = { systems?: Record<string, { status?: string; [key: string]: unknown }>; excluded_capabilities?: Record<string,string> }
type EventItem = { id:string; source:string; event_type:string; occurred_at:string; confidence:number; summary:string; subject_id?:string }
const nav: {id:Workspace; label:string; icon: typeof Command; sub:string}[] = [
 {id:'Command',label:'Command',icon:Command,sub:'Operate FRIDAY'},
 {id:'Math',label:'Mathematics',icon:Activity,sub:'Algebra & graphing'},
 {id:'Forge',label:'Forge',icon:Box,sub:'Geometry & simulation'},
 {id:'World',label:'World intelligence',icon:Globe2,sub:'Events & evidence'},
 {id:'Systems',label:'Systems',icon:Cpu,sub:'Hardware & vision'},
 {id:'Settings',label:'Settings',icon:Settings2,sub:'Autonomy & policy'},
]
const defaultSpec = { final_id:'body', components:[{id:'body',kind:'box',parameters:{dimensions:[1,2,3]}}], constraints:[{type:'watertight',target:'body',required:true}] }
const stamp=()=>new Date().toLocaleTimeString()
function Panel({children,className=''}:{children:React.ReactNode;className?:string}){return <section className={'glass-panel '+className}>{children}</section>}
function Eyebrow({children}:{children:React.ReactNode}){return <p className="eyebrow">{children}</p>}
function Action({children,onClick,disabled=false,kind='secondary'}:{children:React.ReactNode;onClick:()=>void;disabled?:boolean;kind?:'primary'|'secondary'|'danger'}){return <button className={'action action-'+kind} onClick={onClick} disabled={disabled}>{children}</button>}
function StatePill({ok,label}:{ok:boolean;label:string}){return <span className={'state-pill '+(ok?'state-good':'state-muted')}><i/>{label}</span>}
function Output({value}:{value:unknown}){return <pre className="output">{typeof value==='string'?value:JSON.stringify(value,null,2)}</pre>}
export default function Page(){
 const [workspace,setWorkspace]=useState<Workspace>('Command')
 const [api,setApi]=useState<ApiState>({online:false,checkedAt:'—'})
 const [taskGoal,setTaskGoal]=useState('')
 const [taskResult,setTaskResult]=useState<unknown>(null)
 const [taskBusy,setTaskBusy]=useState(false)
 const [spec,setSpec]=useState(JSON.stringify(defaultSpec,null,2))
 const [forgeBusy,setForgeBusy]=useState(false)
 const [forgeResult,setForgeResult]=useState<unknown>(null)
 const [forgeError,setForgeError]=useState('')
 const [scenes,setScenes]=useState<Array<{scene_id:string;name:string;object_count:number;has_glb:boolean;updated_at:number}>>([])
 const [sceneError,setSceneError]=useState('')
 const [capabilities,setCapabilities]=useState<CapabilityData|null>(null)
 const [events,setEvents]=useState<EventItem[]>([])
 const [correlations,setCorrelations]=useState<unknown>(null)
 const [worldError,setWorldError]=useState('')
 const [vision,setVision]=useState<unknown>(null)
 const [visionError,setVisionError]=useState('')
 const [visionBusy,setVisionBusy]=useState(false)
 const [results,setResults]=useState<Result[]>([])
 const [refreshing,setRefreshing]=useState(false)
 const [rawOpen,setRawOpen]=useState(false)
 const onlineLabel=api.online?'Backend connected':'Backend unavailable'
 const addResult=(name:string,state:'passed'|'failed',detail:string)=>setResults(old=>[{id:crypto.randomUUID(),name,state,detail,time:stamp()},...old].slice(0,30))
 const checkBackend=useCallback(async()=>{
  try{const r=await fetch('/api/friday/tasks?limit=1',{cache:'no-store'});const d=await r.json();if(!r.ok)throw new Error(d.error??'Backend request failed');setApi({online:true,checkedAt:stamp()});return true}
  catch(e){setApi({online:false,checkedAt:stamp(),error:e instanceof Error?e.message:'Connection failed'});return false}
 },[])
 const refreshScenes=useCallback(async()=>{
  setSceneError('')
  try{
   const r=await fetch('/api/friday/spatial/scenes',{cache:'no-store'})
   const d=await r.json()
   if(!r.ok)throw new Error(d.error??'Scene inventory request failed')
   setScenes(Array.isArray(d)?d:[])
  }catch(e){
   setSceneError(e instanceof Error?e.message:'Scene inventory unavailable')
  }
 },[])
 const refreshWorld=useCallback(async()=>{
  setWorldError('')
  try{
   const [c,t,k]=await Promise.all([
    fetch('/api/friday/world/capabilities',{cache:'no-store'}),
    fetch('/api/friday/world/timeline?limit=40',{cache:'no-store'}),
    fetch('/api/friday/world/correlations?window_minutes=15&limit=100',{cache:'no-store'})
   ])
   const [cd,td,kd]=await Promise.all([c.json(),t.json(),k.json()])
   if(!c.ok)throw new Error(cd.error??'Capabilities request failed')
   if(!t.ok)throw new Error(td.error??'Timeline request failed')
   if(!k.ok)throw new Error(kd.error??'Correlation request failed')
   setCapabilities(cd);setEvents(Array.isArray(td.events)?td.events:[]);setCorrelations(kd)
  }catch(e){setWorldError(e instanceof Error?e.message:'World intelligence unavailable')}
 },[])
 const refreshAll=useCallback(async()=>{
  setRefreshing(true)
  await Promise.all([checkBackend(),refreshWorld(),refreshScenes()])
  setRefreshing(false)
 },[checkBackend,refreshWorld,refreshScenes])
 useEffect(()=>{void refreshAll();const id=window.setInterval(()=>void checkBackend(),8000);return()=>window.clearInterval(id)},[refreshAll,checkBackend])
 const runTask=async()=>{
  if(!taskGoal.trim()||taskBusy)return
  setTaskBusy(true);setTaskResult(null)
  try{const r=await fetch('/api/friday/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({goal:taskGoal.trim()})});const d=await r.json();if(!r.ok)throw new Error(d.error??'Task dispatch failed');setTaskResult(d);addResult('Task dispatch','passed','Backend accepted task '+(d.task_id??d.id??''));setTaskGoal('')}
  catch(e){const m=e instanceof Error?e.message:'Task dispatch failed';setTaskResult({error:m});addResult('Task dispatch','failed',m)}
  finally{setTaskBusy(false)}
 }
 const runForge=async()=>{
  setForgeBusy(true);setForgeError('');setForgeResult(null)
  try{const parsed=JSON.parse(spec);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('Specification must be a JSON object');const r=await fetch('/api/friday/spatial/simulations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({specification:parsed})});const d=await r.json();if(!r.ok)throw new Error(d.error??'Forge simulation failed');setForgeResult(d);addResult('Forge simulation','passed','Simulation endpoint accepted the specification')}
  catch(e){const m=e instanceof Error?e.message:'Forge test failed';setForgeError(m);addResult('Forge simulation','failed',m)}
  finally{setForgeBusy(false)}
 }
 const checkVision=async()=>{
  setVisionBusy(true);setVisionError('')
  try{const r=await fetch('http://127.0.0.1:8765/gesture/status',{cache:'no-store'});const d=await r.json();if(!r.ok)throw new Error('Vision bridge returned '+r.status);setVision(d);addResult('Vision bridge status','passed','Status endpoint responded')}
  catch(e){const m=e instanceof Error?e.message:'Vision bridge unavailable';setVisionError(m);addResult('Vision bridge status','failed',m)}
  finally{setVisionBusy(false)}
 }
 const visionAction=async(action:'start'|'stop')=>{
  setVisionBusy(true);setVisionError('')
  try{const r=await fetch('http://127.0.0.1:8765/gesture/'+action,{method:'POST'});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error??'Vision '+action+' failed');setVision(d);addResult('Vision '+action,'passed','Bridge accepted '+action+' request')}
  catch(e){const m=e instanceof Error?e.message:'Vision request failed';setVisionError(m);addResult('Vision '+action,'failed',m)}
  finally{setVisionBusy(false)}
 }
 const systems=capabilities?.systems??{}
 const goodCount=useMemo(()=>Object.values(systems).filter(x=>String(x.status??'').includes('available')||String(x.status??'').includes('enabled')).length,[systems])
 return <div className="friday-shell">
  <aside className="command-rail">
   <div className="brand-lockup"><div className="brand-mark"><Bot size={22}/></div><div><b>FRIDAY</b><small>PRIVATE INTELLIGENCE</small></div></div>
   <div className="rail-caption">WORKSPACES</div>
   <nav>{nav.map(item=><button key={item.id} onClick={()=>setWorkspace(item.id)} className={'nav-item '+(workspace===item.id?'nav-active':'')}><item.icon size={17}/><span><b>{item.label}</b><small>{item.sub}</small></span>{workspace===item.id&&<ChevronRight size={15}/>}</button>)}</nav>
   <div className="rail-bottom"><StatePill ok={api.online} label={onlineLabel}/><p>LOCAL RUNTIME · 127.0.0.1</p><small>Last check · {api.checkedAt}</small></div>
  </aside>
  <main className="workspace-main">
   <header className="topbar"><div><Eyebrow>PERSONAL AI OPERATING SYSTEM</Eyebrow><div className="breadcrumb">FRIDAY <span>/</span> {workspace.toUpperCase()}</div></div><div className="top-actions"><StatePill ok={api.online} label={api.online?'ONLINE':'OFFLINE'}/><Action onClick={()=>void refreshAll()} disabled={refreshing}><RefreshCw size={14} className={refreshing?'spin':''}/> Refresh</Action></div></header>
   {workspace==='Command'&&<div className="view-stack">
    <div className="hero-row"><div><Eyebrow>OPERATIONAL COMMAND CENTRE</Eyebrow><h1>Good day. <em>At your command.</em></h1><p>One interface for live operations, subsystem testing and system authority.</p></div><div className="hero-orb"><div className="orb-core"><Bot size={32}/></div><span className="orb-ring ring-a"/><span className="orb-ring ring-b"/></div></div>
    <div className="metric-grid"><Panel><Eyebrow>RUNTIME</Eyebrow><strong className="metric-value">{api.online?'CONNECTED':'OFFLINE'}</strong><small>{api.online?'Authenticated backend request succeeded':'Backend health check failed'}</small></Panel><Panel><Eyebrow>INTELLIGENCE SYSTEMS</Eyebrow><strong className="metric-value">{Object.keys(systems).length}</strong><small>{goodCount} reporting available / enabled</small></Panel><Panel><Eyebrow>WORLD EVENTS</Eyebrow><strong className="metric-value">{events.length}</strong><small>Persisted event records retrieved</small></Panel><Panel><Eyebrow>TEST RECORDS</Eyebrow><strong className="metric-value">{results.length}</strong><small>{results.filter(x=>x.state==='passed').length} passed · {results.filter(x=>x.state==='failed').length} failed this session</small></Panel></div>
    <Panel className="command-panel"><div className="section-head"><div><Eyebrow>COMMAND INPUT</Eyebrow><h2>What shall I do?</h2><p>Dispatch a goal to FRIDAY's task runtime. This submits a real task; it is not a free-form shell.</p></div><span className="command-glyph"><Terminal size={20}/></span></div><textarea value={taskGoal} onChange={e=>setTaskGoal(e.target.value)} placeholder="Describe the outcome you want FRIDAY to work towards…" rows={3}/><div className="command-footer"><span>LOCAL TASK DISPATCH · APPROVAL POLICY ENFORCED BY RUNTIME</span><Action kind="primary" onClick={()=>void runTask()} disabled={!taskGoal.trim()||taskBusy}><Send size={15}/>{taskBusy?'Dispatching…':'Send command'}</Action></div>{taskResult&&<div className="result-block"><Eyebrow>BACKEND RESPONSE</Eyebrow><Output value={taskResult}/></div>}</Panel>
    <div className="lower-grid"><Panel><div className="section-head"><div><Eyebrow>TEST & DIAGNOSTICS</Eyebrow><h2>Subsystem workspaces</h2></div></div><div className="launch-list">{nav.slice(1).map(item=><button key={item.id} onClick={()=>setWorkspace(item.id)}><item.icon size={18}/><span><b>{item.label}</b><small>{item.sub}</small></span><ArrowUpRight size={16}/></button>)}</div></Panel><Panel><div className="section-head"><div><Eyebrow>SESSION TEST LOG</Eyebrow><h2>Recent verification</h2></div><span className="muted-count">{results.length} runs</span></div><ResultList results={results.slice(0,5)}/></Panel></div>
   </div>}
   {workspace==='Math'&&<MathWorkspace/>}
   {workspace==='Forge'&&<div className="view-stack"><PageHeading eyebrow="SPATIAL ENGINEERING" title="Forge" detail="Submit a real geometry specification to the local simulation service and inspect its response."/><div className="two-col"><Panel><div className="section-head"><div><Eyebrow>SIMULATION INPUT</Eyebrow><h2>Geometry specification</h2></div><StatePill ok={!!systems.forge} label={String(systems.forge?.status??'STATUS UNKNOWN')}/></div><textarea className="code-editor" spellCheck={false} value={spec} onChange={e=>setSpec(e.target.value)}/><div className="command-footer"><span>JSON · MAXIMUM 128 KIB</span><Action kind="primary" onClick={()=>void runForge()} disabled={forgeBusy}><Play size={14}/>{forgeBusy?'Running…':'Run simulation'}</Action></div>{forgeError&&<p className="error-line"><CircleAlert size={14}/>{forgeError}</p>}</Panel><Panel><Eyebrow>SIMULATION RESPONSE</Eyebrow><h2>Execution result</h2>{forgeResult?<Output value={forgeResult}/>:<div className="empty-state"><Layers3 size={28}/><b>No simulation run yet</b><span>Run the sample specification or replace it with your own.</span></div>}</Panel></div><Panel><div className="section-head"><div><Eyebrow>SCENE LIBRARY</Eyebrow><h2>Saved spatial scenes</h2></div><Action onClick={()=>void refreshScenes()}><RefreshCw size={13}/> Refresh scenes</Action></div>{sceneError&&<p className="error-line">{sceneError}</p>}<div className="scene-list">{scenes.map(scene=><div key={scene.scene_id}><span className="scene-icon"><Layers3 size={16}/></span><span><b>{scene.name}</b><small>{scene.object_count} objects · {scene.has_glb?'GLB available':'No GLB artifact'}</small></span><small>{new Date(scene.updated_at*1000).toLocaleString()}</small></div>)}{!scenes.length&&!sceneError&&<div className="empty-state compact">No saved scenes returned by the backend.</div>}</div></Panel></div>}
   {workspace==='World'&&<div className="view-stack"><PageHeading eyebrow="PERSISTENT CONTEXT & EVIDENCE" title="World intelligence" detail="A live view of event streams, system capabilities and evidence correlations."/><div className="metric-grid"><Panel><Eyebrow>EVENTS RETRIEVED</Eyebrow><strong className="metric-value">{events.length}</strong></Panel><Panel><Eyebrow>EVIDENCE CLUSTERS</Eyebrow><strong className="metric-value">{(correlations as {cluster_count?:number}|null)?.cluster_count??'—'}</strong></Panel><Panel><Eyebrow>SYSTEMS REPORTED</Eyebrow><strong className="metric-value">{Object.keys(systems).length}</strong></Panel></div>{worldError&&<p className="error-line">{worldError}</p>}<div className="two-col"><Panel><div className="section-head"><div><Eyebrow>EVENT STREAM</Eyebrow><h2>Recent observations</h2></div></div><div className="event-list">{events.map(e=><article key={e.id}><div className="event-dot"/><div><b>{e.event_type.replaceAll('_',' ')}</b><p>{e.summary}</p><small>{e.source} · {new Date(e.occurred_at).toLocaleString()} · confidence {(e.confidence*100).toFixed(0)}%</small></div></article>)}{!events.length&&<div className="empty-state">No persisted events returned.</div>}</div></Panel><Panel><div className="section-head"><div><Eyebrow>CORRELATED EVIDENCE</Eyebrow><h2>Cross-system signals</h2></div></div>{correlations?<Output value={correlations}/>:<div className="empty-state">No correlation data loaded.</div>}</Panel></div><Panel><div className="section-head"><div><Eyebrow>CAPABILITY REGISTRY</Eyebrow><h2>System status from backend</h2></div></div><div className="capability-grid">{Object.entries(systems).map(([name,data])=><div key={name}><b>{name}</b><StatePill ok={String(data.status??'').includes('available')||String(data.status??'').includes('enabled')} label={String(data.status??'unknown')}/></div>)}</div></Panel></div>}
   {workspace==='Systems'&&<div className="view-stack"><PageHeading eyebrow="HARDWARE · PERCEPTION · CONNECTIVITY" title="Systems" detail="Probe real services, inspect capability declarations and exercise the local vision bridge."/><SecurityOverviewPanel/><Panel><div className="section-head"><div><Eyebrow>HARDWARE & SERVICE REGISTRY</Eyebrow><h2>Capability report</h2></div><Action onClick={()=>void refreshAll()}><RefreshCw size={13}/> Probe backend</Action></div><div className="capability-grid">{Object.entries(systems).map(([name,data])=><div key={name}><b>{name}</b><StatePill ok={String(data.status??'').includes('available')||String(data.status??'').includes('enabled')} label={String(data.status??'unknown')}/><small>{Object.keys(data).filter(k=>k!=='status').join(' · ')||'No further metadata exposed'}</small></div>)}</div>{!Object.keys(systems).length&&<div className="empty-state">No capability data. Check backend connection.</div>}</Panel><Panel><div className="section-head"><div><Eyebrow>LOCAL VISION BRIDGE · PORT 8765</Eyebrow><h2>Camera and gesture service</h2><p>These controls call the local bridge directly. Start/stop changes actual camera service state.</p></div><span className="command-glyph"><Camera size={20}/></span></div><div className="button-row"><Action onClick={()=>void checkVision()} disabled={visionBusy}><Activity size={14}/>Probe status</Action><Action onClick={()=>void visionAction('start')} disabled={visionBusy} kind="primary"><Play size={14}/>Start camera</Action><Action onClick={()=>void visionAction('stop')} disabled={visionBusy} kind="danger"><X size={14}/>Stop camera</Action></div>{visionError&&<p className="error-line">{visionError}</p>}{vision&&<><Eyebrow>LIVE BRIDGE RESPONSE</Eyebrow><Output value={vision}/></>}</Panel><Panel><Eyebrow>DIAGNOSTIC NOTES</Eyebrow><p className="subtle">A capability marked configured or enabled is not automatically proof that hardware is operational. Use the explicit service probes above and verify their returned state.</p></Panel></div>}
   {workspace==='Settings'&&<div className="view-stack"><PageHeading eyebrow="OPERATOR AUTHORITY" title="Settings" detail="Control FRIDAY's autonomy policy and verify changes against the live runtime."/><PcAutonomyPanel/><Panel><Eyebrow>POLICY BOUNDARY</Eyebrow><h2>Operational safeguards</h2><p className="subtle">Autonomy level does not remove approval requirements for sensitive, external or destructive actions. Emergency stop blocks future tool execution at the runtime boundary; it is not a process killer.</p></Panel></div>}
   <FridayOSD online={api.online}/>
   <footer className="footer-line"><span>FRIDAY LOCAL CONTROL PLANE</span><span>SESSION DIAGNOSTICS · {results.length} TESTS RECORDED</span></footer>
  </main>
 </div>
}
function PageHeading({eyebrow,title,detail}:{eyebrow:string;title:string;detail:string}){return <div className="page-heading"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{detail}</p></div>}
function ResultList({results}:{results:Result[]}){return <div className="result-list">{results.length?results.map(r=><div key={r.id}><span className={'result-icon '+r.state}>{r.state==='passed'?<CheckCircle2 size={14}/>:<CircleAlert size={14}/>}</span><span><b>{r.name}</b><small>{r.detail}</small></span><time>{r.time}</time></div>):<div className="empty-state compact">No tests executed in this session.</div>}</div>}
