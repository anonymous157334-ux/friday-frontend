import { NextResponse } from 'next/server'
import { FridayApiError, getFridayWorldCapabilities } from '@/lib/friday-api'

export async function GET() {
  try {
    return NextResponse.json(await getFridayWorldCapabilities())
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to reach FRIDAY.'
    return NextResponse.json({ error: message }, { status })
  }
}
