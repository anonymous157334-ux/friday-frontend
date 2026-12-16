import { NextResponse } from 'next/server'

export async function GET(_request: Request, context: { params: Promise<{ simulationId: string }> }) {
  const { simulationId } = await context.params
  if (!/^[0-9a-f-]{36}$/i.test(simulationId)) {
    return NextResponse.json({ error: 'Invalid simulation ID.' }, { status: 404 })
  }
  const baseUrl = process.env.FRIDAY_API_BASE_URL
  const token = process.env.FRIDAY_API_TOKEN
  if (!baseUrl || !token) {
    return NextResponse.json({ error: 'FRIDAY server credentials are not configured.' }, { status: 500 })
  }
  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/api/spatial/simulations/${encodeURIComponent(simulationId)}/artifact`, {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store',
    })
    if (!response.ok) {
      return NextResponse.json({ error: `FRIDAY returned ${response.status}.` }, { status: response.status })
    }
    return new Response(response.body, {
      status: 200,
      headers: {
        'Content-Type': 'model/gltf-binary',
        'Content-Disposition': `attachment; filename="friday-simulation-${simulationId}.glb"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Unable to retrieve the simulation artifact.' }, { status: 502 })
  }
}
