'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertOctagon, CheckCircle2, CirclePause, CirclePlay, RefreshCw, Shield, ShieldAlert } from 'lucide-react'
import type { PcControlState } from '@/lib/friday-api'

const modes: { id: PcControlState['mode']; label: string; detail: string }[] = [
  { id: 'assist', label: 'Assist', detail: 'Read and analyse; ask before local changes.' },
  { id: 'balanced', label: 'Balanced', detail: 'Allow reversible local work; ask before sensitive actions.' },
  { id: 'trusted', label: 'Trusted', detail: 'More local autonomy; sensitive actions still require approval.' },
]

export function PcAutonomyPanel() {
  const [control, setControl] = useState<PcControlState | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/friday/pc-control', { cache: 'no-store' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'Could not read PC control state.')
      setControl(data as PcControlState)
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'FRIDAY is unreachable.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 5000)
    return () => window.clearInterval(timer)
  }, [refresh])

  const update = async (change: {
    mode?: PcControlState['mode']
    paused?: boolean
    emergency_stop?: boolean
    reason?: string
  }) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/friday/pc-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(change),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'PC control update failed.')
      setControl(data.control as PcControlState)
      await refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'PC control update failed.')
    } finally {
      setBusy(false)
    }
  }

  const stopped = control?.emergency_stop ?? false
  const paused = control?.paused ?? false
  const unavailable = !control || loading

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#111722]/80 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-400">Central execution authority</p>
          <h2 className="mt-2 text-lg font-semibold text-white">PC autonomy control</h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500">The central PC coordinates FRIDAY tasks and governs local desktop, workspace and developer-tool execution.</p>
        </div>
        <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] ${unavailable ? 'border-white/10 text-slate-500' : stopped ? 'border-rose-400/30 bg-rose-400/10 text-rose-300' : paused ? 'border-amber-400/30 bg-amber-400/10 text-amber-300' : 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'}`}>
          <span className="size-1.5 rounded-full bg-current" />
          {loading ? 'Connecting' : !control ? 'Offline' : stopped ? 'Emergency stop' : paused ? 'Paused' : 'Autonomy active'}
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg border border-rose-400/20 bg-rose-400/5 p-3 text-xs text-rose-300">{error}</p>}

      <div className="mt-6">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Autonomy policy</p>
        <div className="grid gap-2 md:grid-cols-3">
          {modes.map((mode) => (
            <button key={mode.id} disabled={unavailable || busy || stopped} onClick={() => void update({ mode: mode.id, reason: `Autonomy mode changed to ${mode.id}.` })} className={`rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${control?.mode === mode.id ? 'border-sky-400/35 bg-sky-400/[0.08]' : 'border-white/[0.07] bg-white/[0.02] hover:border-white/20'}`}>
              <span className="flex items-center justify-between text-xs font-medium text-slate-200">{mode.label}{control?.mode === mode.id && <CheckCircle2 className="size-3.5 text-sky-300" />}</span>
              <span className="mt-2 block text-[10px] leading-relaxed text-slate-500">{mode.detail}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {!stopped && (paused
          ? <button disabled={unavailable || busy} onClick={() => void update({ paused: false, reason: 'PC autonomy resumed by the operator.' })} className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-xs font-semibold text-slate-950 disabled:opacity-40"><CirclePlay className="size-4" />Resume PC autonomy</button>
          : <button disabled={unavailable || busy} onClick={() => void update({ paused: true, reason: 'PC autonomy paused by the operator.' })} className="inline-flex items-center gap-2 rounded-lg border border-amber-400/25 bg-amber-400/10 px-4 py-2.5 text-xs font-semibold text-amber-200 disabled:opacity-40"><CirclePause className="size-4" />Pause PC autonomy</button>)}
        {!stopped
          ? <button disabled={unavailable || busy} onClick={() => { if (window.confirm('Emergency stop blocks FRIDAY tool execution immediately. Continue?')) void update({ emergency_stop: true, paused: true, reason: 'Emergency stop activated by the operator.' }) }} className="inline-flex items-center gap-2 rounded-lg border border-rose-400/25 bg-rose-400/10 px-4 py-2.5 text-xs font-semibold text-rose-200 disabled:opacity-40"><AlertOctagon className="size-4" />Emergency stop</button>
          : <button disabled={unavailable || busy} onClick={() => { if (window.confirm('Clear the emergency stop and resume task execution?')) void update({ emergency_stop: false, paused: false, reason: 'Emergency stop cleared by the operator.' }) }} className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-xs font-semibold text-slate-950 disabled:opacity-40"><Shield className="size-4" />Clear stop & resume</button>}
        <button disabled={busy} onClick={() => void refresh()} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2.5 text-xs text-slate-400 hover:text-slate-200 disabled:opacity-40"><RefreshCw className="size-3.5" />Refresh</button>
      </div>

      <div className="mt-5 flex items-start gap-2 rounded-lg border border-white/[0.06] bg-black/15 p-3 text-[10px] leading-relaxed text-slate-500">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-amber-300" />
        <span>Pause takes effect before the next tool action. Emergency stop blocks all FRIDAY tool execution; it does not shut down Windows or forcibly terminate a program already running. Trusted mode never bypasses approvals for sensitive actions.</span>
      </div>
      {control?.updated_at && <p className="mt-3 text-[10px] text-slate-600">Last control change · {new Date(control.updated_at).toLocaleString()}</p>}
    </section>
  )
}
