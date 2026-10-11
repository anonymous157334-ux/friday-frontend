import { NextResponse } from 'next/server'
import { createFridayTask, listFridayTasks, FridayApiError } from '@/lib/friday-api'

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const requestedLimit = Number(url.searchParams.get('limit') ?? '100')
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(100, Math.max(1, Math.floor(requestedLimit)))
      : 100

    return NextResponse.json(await listFridayTasks(limit))
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to reach FRIDAY.'
    return NextResponse.json({ error: message }, { status })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const goal = typeof body.goal === 'string' ? body.goal.trim() : ''

    if (!goal) {
      return NextResponse.json({ error: 'A goal is required.' }, { status: 400 })
    }

    return NextResponse.json(await createFridayTask(goal))
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to reach FRIDAY.'
    return NextResponse.json({ error: message }, { status })
  }
}
