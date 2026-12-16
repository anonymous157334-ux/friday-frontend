import { NextResponse } from 'next/server'
import { FridayApiError, runFridayDesignSimulation } from '@/lib/friday-api'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        !body.specification || typeof body.specification !== 'object' ||
        Array.isArray(body.specification)) {
      return NextResponse.json({ error: 'specification must be a JSON object.' }, { status: 400 })
    }
    const encoded = JSON.stringify(body.specification)
    if (new TextEncoder().encode(encoded).length > 128 * 1024) {
      return NextResponse.json({ error: 'Design specification exceeds 128 KiB.' }, { status: 413 })
    }
    return NextResponse.json(await runFridayDesignSimulation(body.specification))
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Unable to run Forge simulation.'
    return NextResponse.json({ error: message }, { status })
  }
}
