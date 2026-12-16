'use client'

import { useCallback, useEffect, useState } from 'react'
import { Activity, AlertTriangle, CheckCircle2, RefreshCw, Shield, ShieldCheck } from 'lucide-react'
import { getFridaySecurityReport, refreshFridaySecurityReport, type FridaySecurityReport } from '@/lib/friday-api'

function stateLabel(value: unknown, enabledLabel = 'Enabled') {
  return value === true || value === 1 ? enabledLabel : value === false || value === 0 ? 'Disabled' : 'Unknown'
}

function statusTone(value: unknown) {
  return value === true ? 'security-state' : value === false ? 'security-state bad' : 'security-state warn'
}

export function SecurityOverviewPanel() {
  const [report, setReport] = useState<FridaySecurityReport | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async (refresh = false) => {
    setBusy(refresh)
    setError('')
    try {
      const next = refresh ? await refreshFridaySecurityReport() : await getFridaySecurityReport()
      setReport(next)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Security report unavailable')
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    void load()
    const id = window.setInterval(() => void load(), 15000)
    return () => window.clearInterval(id)
  }, [load])

  const checks = report?.checks ?? {}
  const defender = checks.defender ?? {}
  const firewall = checks.firewall?.profiles ?? []
  const enabledProfiles = firewall.filter(item => item.Enabled === true || item.Enabled === 1).length
  const antivirus = checks.registered_antivirus?.products ?? []
  const findings = report?.findings ?? []
  const collectionState = report?.collection?.state ?? 'waiting'
  const collectionText = collectionState === 'fresh' ? 'Current snapshot' : collectionState === 'collecting' || collectionState === 'refreshing' ? 'Collecting in background' : collectionState === 'stale' ? 'Showing cached snapshot' : collectionState
  const protection = defender.AntivirusEnabled === true && defender.RealTimeProtectionEnabled === true

  return <section className="glass-panel security-overview">
    <div className="section-head">
      <div><p className="eyebrow">ENDPOINT SECURITY · READ ONLY</p><h2>Security posture</h2><p>Windows protection and firewall telemetry. Collection runs separately so the dashboard stays responsive.</p></div>
      <div className="security-refresh"><span className={protection ? 'security-state' : 'security-state warn'}>{protection ? 'Defender reports active' : 'Review protection'}</span><button className="action" onClick={() => void load(true)} disabled={busy}><RefreshCw size={13} className={busy ? 'spin' : ''}/>Refresh</button></div>
    </div>
    <div className="security-grid">
      <div className="security-cell"><span><Shield size={13}/> Microsoft Defender</span><strong className={statusTone(defender.RealTimeProtectionEnabled)}>{stateLabel(defender.RealTimeProtectionEnabled,'Real-time on')}</strong><small>Antivirus: {stateLabel(defender.AntivirusEnabled)} · Behaviour: {stateLabel(defender.BehaviorMonitorEnabled)}</small></div>
      <div className="security-cell"><span><ShieldCheck size={13}/> Windows Firewall</span><strong>{firewall.length ? enabledProfiles + ' / ' + firewall.length + ' profiles on' : 'Unknown'}</strong><small>{firewall.length ? firewall.map(x => x.Name + ': ' + stateLabel(x.Enabled)).join(' · ') : 'No profile telemetry yet'}</small></div>
      <div className="security-cell"><span><Activity size={13}/> Registered providers</span><strong>{antivirus.length || '—'}</strong><small>{antivirus.length ? antivirus.map(x => x.displayName ?? 'Unnamed provider').join(' · ') : 'No registration data'}. Registration is not proof of active protection.</small></div>
    </div>
    {error && <p className="error-line"><AlertTriangle size={13}/>{error}</p>}
    {findings.length > 0 && <div className="security-findings">{findings.slice(0,5).map((finding,index)=><div className={'security-finding '+(finding.severity==='info'?'info':'')} key={index}><AlertTriangle size={13}/><span>{finding.message}</span></div>)}</div>}
    {!findings.length && collectionState === 'fresh' && <p className="subtle"><CheckCircle2 size={13}/> No findings were returned by the available checks. This is not a guarantee that the device is threat-free.</p>}
    <div className="security-meta"><span>{collectionText}</span><span>Last completed: {report?.collection?.refreshed_at ? new Date(report.collection.refreshed_at).toLocaleString() : 'Not yet collected'}</span><span>Read-only collector</span></div>
  </section>
}
