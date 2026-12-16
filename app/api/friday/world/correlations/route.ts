import { NextResponse } from 'next/server'
import { FridayApiError, getFridayWorldCorrelations } from '@/lib/friday-api'

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const windowMinutes = Number(url.searchParams.get('window_minutes') ?? 15)
    const limit = Number(url.searchParams.get('limit') ?? 100)
    if (!Number.isInteger(windowMinutes) || windowMinutes < 1 || windowMinutes > 240 ||
        !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return NextResponse.json({ error: 'Invalid correlation window or limit.' }, { status: 400 })
    }
    return NextResponse.json(await getFridayWorldCorrelations(windowMinutes, limit))
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to read evidence correlations.'
    return NextResponse.json({ error: message }, { status })
  }
}
