'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertOctagon, CheckCircle2, CirclePause, CirclePlay, RefreshCw, Shield, ShieldAlert } from 'lucide-react'
import type { PcControlState } from '@/lib/friday-api'

const modes:{id:PcControlState['mode'];label:string;detail:string}[]=[
 {id:'assist',label:'Assist',detail:'Observe and analyse; request approval before local changes.'},
 {id:'balanced',label:'Balanced',detail:'Perform reversible local work; gate sensitive operations.'},
 {id:'trusted',label:'Trusted',detail:'Broader local autonomy; sensitive actions still require approval.'},
]
export function PcAutonomyPanel(){
 const [control,setControl]=useState<PcControlState|null>(null)
 const [loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const refresh=useCallback(async()=>{
  try{const r=await fetch('/api/friday/pc-control',{cache:'no-store'});const d=await r.json();if(!r.ok)throw new Error(d.error??'Could not read PC control state');setControl(d as PcControlState);setError('')}
  catch(e){setError(e instanceof Error?e.message:'FRIDAY is unreachable')}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{void refresh();const timer=window.setInterval(()=>void refresh(),5000);return()=>window.clearInterval(timer)},[refresh])
 const update=async(change:{mode?:PcControlState['mode'];paused?:boolean;emergency_stop?:boolean;reason?:string})=>{
  if(busy)return;setBusy(true);setError('')
  try{const r=await fetch('/api/friday/pc-control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(change)});const d=await r.json();if(!r.ok)throw new Error(d.error??'Control update failed');setControl(d.control as PcControlState);await refresh()}
  catch(e){setError(e instanceof Error?e.message:'Control update failed')}
  finally{setBusy(false)}
 }
 const stopped=control?.emergency_stop??false
 const paused=control?.paused??false
 return <section className="glass-panel autonomy-panel">
  <div className="section-head"><div><p className="eyebrow">CENTRAL EXECUTION AUTHORITY</p><h2>PC autonomy control</h2><p>Changes are sent to the local runtime and verified by reading back its state.</p></div><span className={'state-pill '+(!control?'state-muted':stopped?'state-danger':paused?'state-warn':'state-good')}><i/>{loading?'CONNECTING':!control?'UNAVAILABLE':stopped?'EMERGENCY STOP':paused?'PAUSED':'AUTONOMY ACTIVE'}</span></div>
  {error&&<p role="alert" className="error-line">{error}</p>}
  <p className="eyebrow">AUTONOMY POLICY</p>
  <div className="mode-grid">{modes.map(mode=><button key={mode.id} disabled={!control||busy||stopped} onClick={()=>void update({mode:mode.id,reason:'Autonomy mode changed to '+mode.id})} className={'mode-card '+(control?.mode===mode.id?'mode-selected':'')}><span>{mode.label}{control?.mode===mode.id&&<CheckCircle2 size={15}/>}</span><small>{mode.detail}</small></button>)}</div>
  <div className="button-row autonomy-actions">{!stopped?(paused?<button className="action action-primary" disabled={!control||busy} onClick={()=>void update({paused:false,reason:'PC autonomy resumed by operator'})}><CirclePlay size={14}/>Resume autonomy</button>:<button className="action" disabled={!control||busy} onClick={()=>void update({paused:true,reason:'PC autonomy paused by operator'})}><CirclePause size={14}/>Pause autonomy</button>):<button className="action action-primary" disabled={!control||busy} onClick={()=>{if(window.confirm('Clear emergency stop and resume task execution?'))void update({emergency_stop:false,paused:false,reason:'Emergency stop cleared by operator'})}}><Shield size={14}/>Clear stop & resume</button>}
  {!stopped&&<button className="action action-danger" disabled={!control||busy} onClick={()=>{if(window.confirm('Activate emergency stop? This blocks future tool execution.'))void update({emergency_stop:true,paused:true,reason:'Emergency stop activated by operator'})}}><AlertOctagon size={14}/>Emergency stop</button>}
  <button className="action" disabled={busy} onClick={()=>void refresh()}><RefreshCw size={13}/>Refresh state</button></div>
  <div className="safety-note"><ShieldAlert size={15}/><span>Emergency stop blocks future tool execution at the runtime boundary. It does not terminate a program already running or shut down Windows. Trusted mode does not bypass sensitive-action approvals.</span></div>
  <div className="control-meta"><span>MODE · {control?.mode??'—'}</span><span>PAUSED · {control?String(control.paused).toUpperCase():'—'}</span><span>STOP · {control?String(control.emergency_stop).toUpperCase():'—'}</span><span>UPDATED · {control?.updated_at?new Date(control.updated_at).toLocaleString():'—'}</span></div>
 </section>
}
