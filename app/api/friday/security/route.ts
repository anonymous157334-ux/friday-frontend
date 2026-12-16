import { NextResponse } from 'next/server'
import { FridayApiError, getFridaySecurityReport, refreshFridaySecurityReport } from '@/lib/friday-api'

export async function GET() {
  try {
    return NextResponse.json(await getFridaySecurityReport())
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to reach FRIDAY security service.'
    return NextResponse.json({ error: message }, { status })
  }
}

export async function POST() {
  try {
    return NextResponse.json(await refreshFridaySecurityReport())
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to refresh FRIDAY security telemetry.'
    return NextResponse.json({ error: message }, { status })
  }
}
