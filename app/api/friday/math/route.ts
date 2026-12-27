import { NextResponse } from 'next/server'
import { runFridayMath, FridayApiError, type FridayMathOperation } from '@/lib/friday-api'

const operations = new Set<FridayMathOperation>([
  'differentiate', 'integrate', 'solve', 'simplify', 'graph', 'fit',
])

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const operation = body?.operation as FridayMathOperation
    if (!operations.has(operation)) {
      return NextResponse.json({ error: 'Unsupported maths operation.' }, { status: 400 })
    }
    const payload = body.payload
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return NextResponse.json({ error: 'A maths payload is required.' }, { status: 400 })
    }
    return NextResponse.json(await runFridayMath(operation, payload as Record<string, unknown>))
  } catch (error) {
    const status = error instanceof FridayApiError ? error.status : 502
    const message = error instanceof Error ? error.message : 'FRIDAY maths service unavailable.'
    return NextResponse.json({ error: message }, { status })
  }
}
