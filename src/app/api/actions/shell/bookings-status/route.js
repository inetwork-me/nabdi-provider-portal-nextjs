import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { updateCollection, withStoreLock } from '@/lib/server/store'
import { getSession } from '@/lib/server/session'
import { can } from '@/lib/domain/roles'

/**
 * POST { status: 'accepting' | 'paused', until?: 'resume' | 'hour' | 'day', resumeAt?: ISO } → pause / resume Nabdi
 * requests for the current branch (Shell 11:2781). Admin only (flow 1). While paused Nabdi stops sending new requests.
 */
const UNTIL = new Set(['resume', 'hour', 'day'])
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { status, until = 'resume', resumeAt = null } = body
  if (!['accepting', 'paused'].includes(status) || (status === 'paused' && !UNTIL.has(until))) throw new ActionError('invalidBody')
  const s = await getSession()
  if (!can(s.role, 'pause-bookings')) throw new ActionError('forbidden', 403)
  const next = status === 'paused' ? { status, until, resumeAt } : { status: 'accepting' }
  await withStoreLock(() =>
    updateCollection('branches', (rows) => {
      if (!rows.some((b) => b.id === s.branch?.id)) throw new ActionError('branchNotFound', 404)
      return rows.map((b) => (b.id === s.branch.id ? { ...b, bookingsStatus: next } : b))
    }),
  )
  return ok({ bookingsStatus: next })
})
