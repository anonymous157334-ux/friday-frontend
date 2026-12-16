import { NextResponse } from 'next/server'
import { FridayApiError, getFridaySpatialScenes } from '@/lib/friday-api'

export async function GET() {
  try {
    return NextResponse.json(await getFridaySpatialScenes())
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to list spatial scenes.'
    return NextResponse.json({ error: message }, { status })
  }
}
