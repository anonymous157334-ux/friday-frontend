import { NextResponse } from 'next/server'
import { getFridayTask, FridayApiError } from '@/lib/friday-api'

export async function GET(
  _request: Request,
  context: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await context.params
    return NextResponse.json(await getFridayTask(taskId))
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to reach FRIDAY.'
    return NextResponse.json({ error: message }, { status })
  }
}
