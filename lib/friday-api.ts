export type FridayTask = {
  task_id: string
  status: string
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

export function createFridayTask(goal: string) {
  return request<FridayTask>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify({ goal }),
  })
}

export function getFridayTask(taskId: string) {
  return request<FridayTask>(`/api/tasks/${encodeURIComponent(taskId)}`)
}
