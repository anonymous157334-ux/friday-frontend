import { NextResponse } from 'next/server'
import { FridayApiError, getFridayWorldTimeline } from '@/lib/friday-api'

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const raw = Number(url.searchParams.get('limit') ?? 30)
    if (!Number.isFinite(raw) || raw < 1 || raw > 100) {
      return NextResponse.json({ error: 'limit must be between 1 and 100.' }, { status: 400 })
    }
    return NextResponse.json(await getFridayWorldTimeline(raw))
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to reach FRIDAY.'
    return NextResponse.json({ error: message }, { status })
  }
}
