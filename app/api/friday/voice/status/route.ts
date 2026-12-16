import { NextResponse } from 'next/server'
import { FridayApiError, getFridayVoiceStatus } from '@/lib/friday-api'

export async function GET() {
  try {
    return NextResponse.json(await getFridayVoiceStatus())
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to reach FRIDAY voice service.'
    return NextResponse.json({ error: message }, { status })
  }
}
