import { NextResponse } from 'next/server'
import {
  FridayApiError,
  getFridayPcControl,
  updateFridayPcControl,
  type PcControlState,
} from '@/lib/friday-api'

export async function GET() {
  try {
    return NextResponse.json(await getFridayPcControl())
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to reach FRIDAY.'
    return NextResponse.json({ error: message }, { status })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const update: {
      mode?: PcControlState['mode']
      paused?: boolean
      emergency_stop?: boolean
      reason?: string
    } = {}
    if (body.mode !== undefined) {
      if (!['assist', 'balanced', 'trusted'].includes(body.mode)) {
        return NextResponse.json({ error: 'Invalid autonomy mode.' }, { status: 400 })
      }
      update.mode = body.mode
    }
    if (body.paused !== undefined) {
      if (typeof body.paused !== 'boolean') return NextResponse.json({ error: 'paused must be boolean.' }, { status: 400 })
      update.paused = body.paused
    }
    if (body.emergency_stop !== undefined) {
      if (typeof body.emergency_stop !== 'boolean') return NextResponse.json({ error: 'emergency_stop must be boolean.' }, { status: 400 })
      update.emergency_stop = body.emergency_stop
    }
    if (typeof body.reason === 'string') update.reason = body.reason.slice(0, 500)
    if (!Object.keys(update).length) return NextResponse.json({ error: 'A control change is required.' }, { status: 400 })
    return NextResponse.json(await updateFridayPcControl(update))
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to update FRIDAY controls.'
    return NextResponse.json({ error: message }, { status })
  }
}
