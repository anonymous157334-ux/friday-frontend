'use client'

import { useCallback, useEffect, useState } from 'react'
import { Bot, Mic, MicOff } from 'lucide-react'
import { getFridayPcControl, getFridayVoiceStatus, type PcControlState, type FridayVoiceStatus } from '@/lib/friday-api'

export function FridayOSD({ online }: { online: boolean }) {
  const [control, setControl] = useState<PcControlState | null>(null)
  const [voice, setVoice] = useState<FridayVoiceStatus | null>(null)
  const [expanded, setExpanded] = useState(true)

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

  return <aside className={'friday-osd '+(expanded?'':'osd-collapsed')} aria-label="FRIDAY on-screen status">
    <div className="osd-head">
      <span className="osd-mark"><Bot size={17}/></span>
      <span className="osd-title"><b>FRIDAY</b><small>LIVE PRESENCE</small></span>
      <i className={'osd-indicator '+(online?'':'offline')} />
      <button className="osd-collapse" onClick={() => setExpanded(value => !value)} aria-label={expanded?'Collapse status display':'Expand status display'}>{expanded?'−':'+'}</button>
    </div>
    {expanded && <>
      <div className="osd-divider"/>
      <div className="osd-row"><span>Runtime</span><strong>{online?'Connected':'Offline'}</strong></div>
      <div className="osd-row"><span>Autonomy</span><strong>{control?.emergency_stop?'Emergency stop':control?.paused?'Paused':control?.mode??'Checking'}</strong></div>
      <div className="osd-row"><span>Voice</span><strong>{voice ? (voice.enabled ? (voice.paused ? 'Paused' : voice.state ?? 'Enabled') : 'Disabled') : 'Unknown'}</strong></div>
      <div className="osd-row"><span>Microphone</span><strong>{voice ? (voice.microphone_active ? 'Active' : 'Inactive') : 'Unknown'}</strong></div>
      <div className="osd-actions"><span className="osd-privacy">{voice ? (voice.microphone_active ? 'Microphone currently active' : 'No active microphone capture reported') : 'Voice status unavailable'}</span>{voice?.microphone_active?<Mic size={13}/>:<MicOff size={13}/>}</div>
    </>}
  </aside>
}
