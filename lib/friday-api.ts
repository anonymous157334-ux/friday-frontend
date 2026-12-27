export type FridayTask = {
  id: string
  task_id: string
  goal: string
  status: string
  created_at?: string
  progress?: number
  current_step?: string | null
  result?: string | null
  error?: string | null
  [key: string]: unknown
}

export class FridayApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message)
    this.name = 'FridayApiError'
  }
}

function getConfig() {
  const baseUrl = process.env.FRIDAY_API_BASE_URL
  const token = process.env.FRIDAY_API_TOKEN

  if (!baseUrl || !token) {
    throw new FridayApiError('FRIDAY server credentials are not configured.', 500)
  }

  return { baseUrl: baseUrl.replace(/\/$/, ''), token }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const { baseUrl, token } = getConfig()
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new FridayApiError(`FRIDAY returned ${response.status}.`, response.status)
  }

  return response.json() as Promise<T>
}

export function listFridayTasks(limit = 100) {
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)))
  return request<FridayTask[]>(`/api/tasks?limit=${safeLimit}`)
}

export function createFridayTask(goal: string) {
  return request<FridayTask>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify({ goal }),
  })
}

export function getFridayTask(taskId: string) {
  return request<FridayTask>(`/api/tasks/${encodeURIComponent(taskId)}`)
}


export type PcControlState = {
  mode: 'assist' | 'balanced' | 'trusted'
  paused: boolean
  emergency_stop: boolean
  reason: string
  updated_at: string | null
  updated_by: string
}

export function getFridayPcControl() {
  return request<PcControlState>('/api/pc/control')
}

export function updateFridayPcControl(update: {
  mode?: PcControlState['mode']
  paused?: boolean
  emergency_stop?: boolean
  reason?: string
}) {
  return request<{ success: boolean; control: PcControlState }>('/api/pc/control', {
    method: 'POST',
    body: JSON.stringify(update),
  })
}


export type FridayWorldCapabilities = {
  systems?: Record<string, Record<string, unknown>>
  excluded_capabilities?: Record<string, string>
}

export type FridayWorldTimeline = {
  event_count: number
  events: Array<{
    id: string
    source: string
    event_type: string
    occurred_at: string
    confidence: number
    summary: string
    subject_id?: string
  }>
}

export function getFridayWorldCapabilities() {
  return request<FridayWorldCapabilities>('/api/world/capabilities')
}

export function getFridayWorldTimeline(limit = 30) {
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)))
  return request<FridayWorldTimeline>(`/api/world/timeline?limit=${safeLimit}`)
}


export function runFridayDesignSimulation(specification: Record<string, unknown>) {
  return request<Record<string, unknown>>('/api/spatial/simulations', {
    method: 'POST',
    body: JSON.stringify({ specification }),
  })
}


export type FridayWorldCorrelations = {
  cluster_count: number
  window_minutes: number
  interpretation: string
  clusters: Array<{
    subject_id: string
    start: string
    end: string
    sources: string[]
    event_ids: string[]
    evidence: Array<{ source: string; event_type: string; occurred_at: string; confidence: number; summary: string }>
  }>
}

export function getFridayWorldCorrelations(windowMinutes = 15, limit = 100) {
  const window = Math.min(240, Math.max(1, Math.floor(windowMinutes)))
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)))
  return request<FridayWorldCorrelations>(`/api/world/correlations?window_minutes=${window}&limit=${safeLimit}`)
}


export type FridaySpatialScene = {
  scene_id: string
  name: string
  object_count: number
  has_glb: boolean
  updated_at: number
}

export function getFridaySpatialScenes() {
  return request<FridaySpatialScene[]>('/api/spatial/scenes')
}


export type FridaySecurityReport = {
  source?: string
  observed_at?: string | null
  mode?: string
  checks?: {
    defender?: Record<string, unknown>
    defender_detections?: Record<string, unknown>
    registered_antivirus?: { count?: number; products?: Array<{ displayName?: string; productState?: number }> }
    firewall?: { profiles?: Array<{ Name?: string; Enabled?: number | boolean }> }
  }
  findings?: Array<{ severity?: string; check?: string; message?: string }>
  collection?: {
    state?: 'collecting' | 'refreshing' | 'fresh' | 'stale' | 'unavailable' | string
    refreshed_at?: string | null
    refresh_started_at?: string | null
    age_seconds?: number | null
    cache_ttl_seconds?: number
    last_error?: string | null
    read_only?: boolean
  }
}

export function getFridaySecurityReport() {
  return request<FridaySecurityReport>('/api/security')
}

export function refreshFridaySecurityReport() {
  return request<FridaySecurityReport>('/api/security/refresh', { method: 'POST' })
}

export type FridayVoiceStatus = {
  enabled?: boolean
  paused?: boolean
  state?: string
  microphone_active?: boolean
  updated_at?: string | null
  detail?: string
}

export function getFridayVoiceStatus() {
  return request<FridayVoiceStatus>('/api/voice/status')
}


export type FridayMathOperation = 'differentiate' | 'integrate' | 'solve' | 'simplify' | 'graph' | 'fit'

export function runFridayMath(operation: FridayMathOperation, payload: Record<string, unknown>) {
  const paths: Record<FridayMathOperation, string> = {
    differentiate: '/api/math/differentiate',
    integrate: '/api/math/integrate',
    solve: '/api/math/solve',
    simplify: '/api/math/simplify',
    graph: '/api/math/graph',
    fit: '/api/math/fit',
  }
  return request<Record<string, unknown>>(paths[operation], {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
