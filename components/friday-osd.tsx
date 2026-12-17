'use client'

import { useCallback, useEffect, useState } from 'react'
import { Bot, Mic, MicOff, Minus, Plus } from 'lucide-react'
import { getFridayPcControl, getFridayVoiceStatus, type PcControlState, type FridayVoiceStatus } from '@/lib/friday-api'

export function FridayOSD({ online }: { online: boolean }) {
  const [control, setControl] = useState<PcControlState | null>(null)
  const [voice, setVoice] = useState<FridayVoiceStatus | null>(null)
  // The desktop presence starts compact; the original status panel remains one click away.
  const [expanded, setExpanded] = useState(false)

  const refresh = useCallback(async () => {
    const [pc, audio] = await Promise.allSettled([getFridayPcControl(), getFridayVoiceStatus()])
    if (pc.status === 'fulfilled') setControl(pc.value)
    if (audio.status === 'fulfilled') setVoice(audio.value)
  }, [])

  useEffect(() => {
    void refresh()
    const id = window.setInterval(() => void refresh(), 12000)
    return () => window.clearInterval(id)
  }, [refresh])

  const autonomy = control?.emergency_stop ? 'Emergency stop' : control?.paused ? 'Paused' : control?.mode ?? 'Checking'
  const voiceLabel = voice ? (voice.enabled ? (voice.paused ? 'Paused' : voice.state ?? 'Enabled') : 'Disabled') : 'Unknown'
  const micActive = Boolean(voice?.microphone_active)
  const statusLabel = !online ? 'FRIDAY offline' : micActive ? 'FRIDAY listening' : 'FRIDAY available'

  return <aside className={'friday-osd ' + (expanded ? 'osd-expanded' : 'osd-compact')} aria-label="FRIDAY on-screen status">
    {expanded ? <>
      <div className="osd-head">
        <span className="osd-mark"><Bot size={17}/></span>
        <span className="osd-title"><b>FRIDAY</b><small>LIVE PRESENCE</small></span>
        <i className={'osd-indicator ' + (online ? '' : 'offline')} />
        <button className="osd-collapse" onClick={() => setExpanded(false)} aria-label="Minimise FRIDAY status display" title="Minimise"><Minus size={13}/></button>
      </div>
      <div className="osd-divider"/>
      <div className="osd-row"><span>Runtime</span><strong>{online ? 'Connected' : 'Offline'}</strong></div>
      <div className="osd-row"><span>Autonomy</span><strong>{autonomy}</strong></div>
      <div className="osd-row"><span>Voice</span><strong>{voiceLabel}</strong></div>
      <div className="osd-row"><span>Microphone</span><strong>{voice ? (micActive ? 'Active' : 'Inactive') : 'Unknown'}</strong></div>
      <div className="osd-actions">
        <span className="osd-privacy">{voice ? (micActive ? 'Microphone currently active' : 'No active microphone capture reported') : 'Voice status unavailable'}</span>
        {micActive ? <Mic size={13}/> : <MicOff size={13}/>}
      </div>
    </> : <button className={'osd-orb ' + (!online ? 'offline' : micActive ? 'listening' : '')}
      onClick={() => setExpanded(true)}
      aria-label={statusLabel + '. Expand FRIDAY controls'}
      aria-expanded={false}
      title={statusLabel + ' — click to expand'}>
      <span className="osd-orb-halo"/>
      <span className="osd-orb-core"><Bot size={22}/></span>
      <i className="osd-orb-status"/>
      <span className="osd-orb-expand"><Plus size={11}/></span>
    </button>}
  </aside>
}
