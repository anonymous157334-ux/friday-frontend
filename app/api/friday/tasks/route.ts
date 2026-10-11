import { NextResponse } from 'next/server'
import { createFridayTask, FridayApiError } from '@/lib/friday-api'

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
