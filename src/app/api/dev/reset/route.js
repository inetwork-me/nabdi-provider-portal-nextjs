import { connection } from 'next/server'
import { resetStore } from '@/lib/server/store'

/**
 * POST /api/dev/reset → drops data/db so the next read copies data/seed again.
 * Refused in production. Needs the custom header `x-dev-reset: 1`, which forces a CORS preflight,
 * so another site open in the same browser can't wipe the data with a simple cross-origin POST.
 */
export async function POST(request) {
  await connection()
  if (process.env.NODE_ENV === 'production') return Response.json({ error: 'forbidden' }, { status: 403 })
  if (request.headers.get('x-dev-reset') !== '1') return Response.json({ error: 'missing x-dev-reset header' }, { status: 400 })
  await resetStore()
  return Response.json({ ok: true, reset: true })
}
