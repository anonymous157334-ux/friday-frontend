'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Activity, Camera, CameraOff, Cpu, Home, Radar, ShieldCheck, Sparkles, Wrench, Play, FileBox } from 'lucide-react'

type SystemEntry = { status?: string; [key: string]: unknown }
type Capabilities = { systems?: Record<string, SystemEntry>; excluded_capabilities?: Record<string, string> }
type TimelineEvent = { id: string; source: string; event_type: string; occurred_at: string; confidence: number; summary: string; subject_id?: string }
type CameraFrame = { type?: string; state?: string; fps?: number; events?: Array<{ gesture?: string; hand?: string; conf?: number }> }

const SYSTEM_META = [
  { key: 'vision', label: 'Vision', detail: 'Local hand tracking and gesture input', icon: Camera },
  { key: 'forge', label: 'Forge', detail: 'Spatial scenes, CAD inspection and geometry', icon: Wrench },
  { key: 'home', label: 'Home', detail: 'Home Assistant discovery and approved controls', icon: Home },
  { key: 'sentinel', label: 'Sentinel', detail: 'Defensive endpoint and network visibility', icon: ShieldCheck },
  { key: 'health', label: 'Health', detail: 'Consent-controlled event metadata', icon: Activity },
  { key: 'intelligence', label: 'Intelligence', detail: 'Persistent evidence timelines and correlation', icon: Sparkles },
] as const

function statusTone(status = '') {
  if (status.includes('not_configured') || status.includes('disabled') || status === 'unavailable') return 'text-slate-500'
  if (status.includes('configured') || status.includes('foundation') || status.includes('available') || status.includes('enabled')) return 'text-emerald-300'
  return 'text-slate-400'
}

function prettyStatus(value = '') {
  return value.replaceAll('_', ' ')
}

export function SystemIntelligencePanel() {
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null)
  const [events, setEvents] = useState<TimelineEvent[]>([])
  const [scenes, setScenes] = useState<Array<{ scene_id: string; name: string; object_count: number; has_glb: boolean; updated_at: number }>>([])
  const [correlations, setCorrelations] = useState<{ cluster_count: number; clusters: Array<{ subject_id: string; start: string; end: string; sources: string[]; evidence: Array<{ summary: string; source: string }> }> } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cameraState, setCameraState] = useState('unknown')
  const [cameraBusy, setCameraBusy] = useState(false)
  const [streamConnected, setStreamConnected] = useState(false)
  const [cameraFrame, setCameraFrame] = useState<CameraFrame | null>(null)
  const [cameraError, setCameraError] = useState('')
  const [simulationSpec, setSimulationSpec] = useState(JSON.stringify({ final_id: 'body', components: [{ id: 'body', kind: 'box', parameters: { dimensions: [1, 2, 3] } }], constraints: [{ type: 'watertight', target: 'body', required: true }] }, null, 2))
  const [simulation, setSimulation] = useState<Record<string, unknown> | null>(null)
  const [simulationBusy, setSimulationBusy] = useState(false)
  const [simulationError, setSimulationError] = useState('')
  const streamRef = useRef<EventSource | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [capabilityResponse, timelineResponse, correlationResponse, sceneResponse] = await Promise.all([
        fetch('/api/friday/world/capabilities', { cache: 'no-store' }),
        fetch('/api/friday/world/timeline?limit=30', { cache: 'no-store' }),
        fetch('/api/friday/world/correlations?window_minutes=15&limit=100', { cache: 'no-store' }),
        fetch('/api/friday/spatial/scenes', { cache: 'no-store' }),
      ])
      const capabilityData = await capabilityResponse.json()
      const timelineData = await timelineResponse.json()
      const correlationData = await correlationResponse.json()
      const sceneData = await sceneResponse.json()
      if (!capabilityResponse.ok) throw new Error(capabilityData.error ?? 'Unable to read system capabilities.')
      if (!timelineResponse.ok) throw new Error(timelineData.error ?? 'Unable to read the event timeline.')
      if (!correlationResponse.ok) throw new Error(correlationData.error ?? 'Unable to read evidence correlations.')
      if (!sceneResponse.ok) throw new Error(sceneData.error ?? 'Unable to list Forge scenes.')
      setCapabilities(capabilityData)
      setEvents(Array.isArray(timelineData.events) ? timelineData.events : [])
      setCorrelations(correlationData)
      setScenes(Array.isArray(sceneData) ? sceneData : [])
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'FRIDAY is unreachable.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 10000)
    return () => window.clearInterval(timer)
  }, [refresh])

  useEffect(() => {
    let alive = true
    const refreshCameraStatus = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8765/gesture/status', { cache: 'no-store' })
        if (!response.ok) throw new Error('Vision status unavailable')
        const data = await response.json()
        if (alive) setCameraState(data.running ? data.state ?? 'starting' : 'stopped')
      } catch {
        if (alive) setCameraState('unavailable')
      }
    }
    void refreshCameraStatus()
    const timer = window.setInterval(() => void refreshCameraStatus(), 2000)
    return () => {
      alive = false
      window.clearInterval(timer)
      // Disconnecting the UI must not stop the private always-on camera service.
      streamRef.current?.close()
      streamRef.current = null
    }
  }, [])

  const toggleCamera = async () => {
    setCameraBusy(true)
    setCameraError('')
    try {
      if (streamRef.current) {
        streamRef.current.close()
        streamRef.current = null
        setStreamConnected(false)
        setCameraFrame(null)
      } else {
        const response = await fetch('http://127.0.0.1:8765/gesture/start', { method: 'POST' })
        if (!response.ok) throw new Error('The local vision bridge rejected the connection request.')
        const stream = new EventSource('http://127.0.0.1:8765/gesture/stream')
        stream.onmessage = (message) => {
          try {
            const frame = JSON.parse(message.data) as CameraFrame
            setCameraFrame(frame)
            if (frame.type === 'status') setCameraState(frame.state ?? 'starting')
            else if (frame.type === 'frame') setCameraState(frame.state ?? 'searching')
          } catch {
            setCameraError('The vision bridge returned an unreadable event.')
          }
        }
        stream.onerror = () => setCameraError('Vision stream disconnected. Check the local bridge and camera permissions.')
        streamRef.current = stream
        setStreamConnected(true)
      }
    } catch (cause) {
      setCameraError(cause instanceof Error ? cause.message : 'Unable to connect to the local camera bridge.')
      setCameraState('unavailable')
    } finally {
      setCameraBusy(false)
    }
  }

  const stopCamera = async () => {
    setCameraBusy(true)
    setCameraError('')
    try {
      streamRef.current?.close()
      streamRef.current = null
      setStreamConnected(false)
      const response = await fetch('http://127.0.0.1:8765/gesture/stop', { method: 'POST' })
      if (!response.ok) throw new Error('The local vision bridge rejected the stop request.')
      setCameraState('stopped')
      setCameraFrame(null)
    } catch (cause) {
      setCameraError(cause instanceof Error ? cause.message : 'Unable to stop the local camera.')
      setCameraState('unavailable')
    } finally {
      setCameraBusy(false)
    }
  }


  const runSimulation = async () => {
    setSimulationBusy(true)
    setSimulationError('')
    setSimulation(null)
    try {
      const specification = JSON.parse(simulationSpec)
      if (!specification || typeof specification !== 'object' || Array.isArray(specification)) {
        throw new Error('The design specification must be a JSON object.')
      }
      const response = await fetch('/api/friday/spatial/simulations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ specification }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'Forge simulation failed.')
      setSimulation(data)
      await refresh()
    } catch (cause) {
      setSimulationError(cause instanceof Error ? cause.message : 'Unable to run Forge simulation.')
    } finally {
      setSimulationBusy(false)
    }
  }

  const systems = capabilities?.systems ?? {}
  const vision = systems.vision ?? {}
  const cameraActive = ['tracking', 'searching', 'starting', 'lost'].includes(cameraState)

  return <div className="flex flex-col gap-7">
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">Physical intelligence</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">Systems</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-500">Live readiness, local perception and the shared evidence timeline. Hardware is shown as connected only when FRIDAY can verify it.</p>
    </div>
    {error && <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-3 text-xs text-rose-300">{error}</div>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {SYSTEM_META.map((item) => {
        const data = systems[item.key] ?? {}
        const Icon = item.icon
        const status = String(data.status ?? (loading ? 'checking' : 'not reported'))
        return <section key={item.key} className="rounded-xl border border-white/[0.08] bg-[#111722]/75 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="grid size-9 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.035] text-slate-300"><Icon className="size-4" /></div>
            <span className={`text-[10px] font-medium capitalize ${statusTone(status)}`}>{prettyStatus(status)}</span>
          </div>
          <h2 className="mt-4 text-sm font-medium text-slate-100">{item.label}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.detail}</p>
        </section>
      })}
    </div>
    <section className="rounded-xl border border-white/[0.08] bg-[#111722]/75 p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2"><Camera className="size-4 text-slate-300" /><h2 className="text-sm font-medium text-white">Vision · local camera</h2></div>
          <p className="mt-1 text-xs text-slate-500">Persistent local perception for the Spatial Workspace. The camera service starts with FRIDAY and remains local; connect a diagnostic stream without interrupting capture.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => void toggleCamera()} disabled={cameraBusy} className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-50">
            {cameraBusy ? 'Working…' : streamConnected ? 'Disconnect stream' : 'Connect stream'}
          </button>
          <button onClick={() => void stopCamera()} disabled={cameraBusy || !cameraActive} className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-400/20 bg-rose-400/[0.06] px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-400/[0.12] disabled:opacity-40">
            <CameraOff className="size-3.5" /> Stop camera
          </button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-[11px] text-slate-500">
        <span>Stream · <strong className="font-medium capitalize text-slate-300">{prettyStatus(cameraState)}</strong></span>
        {cameraFrame?.fps !== undefined && <span>{cameraFrame.fps} FPS</span>}
        {cameraFrame?.events?.length ? <span>Last event · {cameraFrame.events.map((event) => event.gesture).filter(Boolean).join(', ')}</span> : null}
      </div>
      {cameraError && <p role="alert" className="mt-3 text-xs text-rose-300">{cameraError}</p>}
      {cameraActive && <div className="mt-4 rounded-lg border border-white/[0.08] bg-black/20 p-4">
        <p className="text-xs text-slate-400">Local gesture stream is active. FRIDAY is receiving gesture labels and tracking telemetry; camera frames are not sent to the cloud or stored in the event ledger.</p>
      </div>}
      {!vision.bridge_enabled && <p className="mt-3 text-[10px] text-slate-600">The bridge server must be enabled in the local FRIDAY configuration before this control can connect.</p>}
    </section>

    <section className="rounded-xl border border-white/[0.08] bg-[#111722]/75 p-5">
      <div className="flex items-center justify-between gap-3"><div><div className="flex items-center gap-2"><FileBox className="size-4 text-slate-300" /><h2 className="text-sm font-medium text-white">Spatial scene library</h2></div><p className="mt-1 text-xs text-slate-500">Scenes available to the Babylon Spatial Workspace.</p></div><span className="text-xs text-slate-400">{scenes.length} scenes</span></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {scenes.slice(0, 8).map((scene) => <div key={scene.scene_id} className="rounded-lg border border-white/[0.07] bg-black/20 p-3"><div className="flex items-center justify-between gap-2"><p className="truncate text-xs font-medium text-slate-200">{scene.name}</p><span className={scene.has_glb ? 'text-[10px] text-emerald-300' : 'text-[10px] text-slate-600'}>{scene.has_glb ? 'GLB ready' : 'Manifest only'}</span></div><p className="mt-1 text-[10px] text-slate-600">{scene.object_count} objects · {scene.scene_id}</p></div>)}
        {!scenes.length && <p className="py-4 text-xs text-slate-600">No saved spatial scenes yet. Run a Forge simulation to create one.</p>}
      </div>
    </section>
    <section className="rounded-xl border border-white/[0.08] bg-[#111722]/75 p-5">
      <div className="flex items-center gap-2"><FileBox className="size-4 text-slate-300" /><h2 className="text-sm font-medium text-white">Forge · design validation</h2></div>
      <p className="mt-1 text-xs text-slate-500">Submit a bounded parametric design to the local geometry pipeline. The starter specification builds a simple test body.</p>
      <label htmlFor="forge-spec" className="mt-4 block text-[10px] font-medium uppercase tracking-wider text-slate-500">Design specification · JSON</label>
      <textarea id="forge-spec" value={simulationSpec} onChange={(event) => setSimulationSpec(event.target.value)} spellCheck={false} className="mt-2 min-h-44 w-full rounded-lg border border-white/[0.08] bg-black/30 p-3 font-mono text-[11px] leading-relaxed text-slate-300 outline-none focus:border-white/20" />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[10px] text-slate-600">80 nodes · 30 operations per node · 100 constraints</p>
        <button onClick={() => void runSimulation()} disabled={simulationBusy} className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.09] disabled:opacity-50"><Play className="size-3" />{simulationBusy ? 'Building…' : 'Run geometry checks'}</button>
      </div>
      {simulationError && <p role="alert" className="mt-3 text-xs text-rose-300">{simulationError}</p>}
      {simulation && <div className="mt-4 rounded-lg border border-white/[0.08] bg-black/20 p-4">
        <div className="flex items-center justify-between gap-3"><span className="text-xs font-medium text-slate-200">Simulation {String(simulation.status ?? 'completed')}</span><span className="text-[10px] text-slate-600">{String(simulation.simulation_id ?? '')}</span></div>
        {typeof simulation.geometry === 'object' && simulation.geometry !== null && <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div><p className="text-[10px] text-slate-600">Watertight</p><p className="mt-1 text-slate-200">{String((simulation.geometry as Record<string, unknown>).watertight)}</p></div>
          <div><p className="text-[10px] text-slate-600">Volume</p><p className="mt-1 text-slate-200">{Number((simulation.geometry as Record<string, unknown>).volume).toFixed(4)}</p></div>
          <div><p className="text-[10px] text-slate-600">Vertices</p><p className="mt-1 text-slate-200">{String((simulation.geometry as Record<string, unknown>).vertex_count)}</p></div>
          <div><p className="text-[10px] text-slate-600">Faces</p><p className="mt-1 text-slate-200">{String((simulation.geometry as Record<string, unknown>).face_count)}</p></div>
        </div>}
        <a href={`/api/friday/spatial/simulations/${String(simulation.simulation_id)}/artifact`} className="mt-3 inline-flex text-[10px] text-slate-300 underline underline-offset-4 hover:text-white">Download GLB · Engineering sign-off not performed</a>
      </div>}
      <p className="mt-3 text-[10px] text-slate-600">Geometry/topology and declared constraints only. No FEA, CFD, thermal analysis or material certification.</p>
    </section>
    <section className="rounded-xl border border-white/[0.08] bg-[#111722]/75 p-5">
      <div className="flex items-center justify-between gap-3">
        <div><div className="flex items-center gap-2"><Radar className="size-4 text-slate-300" /><h2 className="text-sm font-medium text-white">Cross-system correlations</h2></div><p className="mt-1 text-xs text-slate-500">Events grouped by configured subject and a 15-minute window.</p></div>
        <span className="text-xs text-slate-300">{correlations?.cluster_count ?? 0} clusters</span>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {(correlations?.clusters ?? []).slice(-6).reverse().map((cluster, index) => <div key={cluster.subject_id + cluster.start + index} className="rounded-lg border border-white/[0.07] bg-black/20 p-3">
          <div className="flex items-center justify-between gap-2"><span className="text-xs font-medium text-slate-200">{cluster.subject_id || 'Unassigned subject'}</span><span className="text-[10px] text-slate-600">{cluster.evidence.length} events</span></div>
          <p className="mt-1 text-[10px] text-slate-500">{cluster.sources.join(' · ')}</p>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-400">{cluster.evidence.map((event) => event.summary).join(' · ')}</p>
        </div>)}
        {!correlations?.cluster_count && <p className="py-4 text-xs text-slate-600">No cross-system clusters yet. Configure room subject mappings to correlate sensors in the same area.</p>}
      </div>
      <p className="mt-3 text-[10px] text-slate-600">{correlations?.interpretation ?? 'Temporal correlation only.'}</p>
    </section>
    <section className="rounded-xl border border-white/[0.08] bg-[#111722]/75 p-5">
      <div className="flex items-center justify-between gap-3">
        <div><div className="flex items-center gap-2"><Radar className="size-4 text-slate-300" /><h2 className="text-sm font-medium text-white">Evidence timeline</h2></div><p className="mt-1 text-xs text-slate-500">Recent minimised observations from connected systems.</p></div>
        <button onClick={() => void refresh()} className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px] text-slate-400 hover:bg-white/[0.04]">Refresh</button>
      </div>
      <div className="mt-4 divide-y divide-white/[0.06]">
        {events.length ? events.map((event) => <div key={event.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0"><div className="flex items-center gap-2"><span className="text-[10px] uppercase tracking-wider text-slate-400">{event.source}</span><span className="text-[10px] text-slate-600">{prettyStatus(event.event_type)}</span></div><p className="mt-1 text-xs text-slate-300">{event.summary}</p></div>
          <time className="shrink-0 text-[10px] text-slate-600">{new Date(event.occurred_at).toLocaleString()}</time>
        </div>) : <p className="py-6 text-xs text-slate-600">{loading ? 'Loading evidence…' : 'No observations have been recorded yet.'}</p>}
      </div>
    </section>
    <p className="flex items-center gap-2 text-[10px] text-slate-600"><Cpu className="size-3" />Suit integration and multi-robot coordination remain intentionally excluded.</p>
  </div>
}
