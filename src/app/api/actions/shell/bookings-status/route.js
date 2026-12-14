import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { updateCollection, withStoreLock } from '@/lib/server/store'
import { getSession } from '@/lib/server/session'
import { can } from '@/lib/domain/roles'
import { PAUSE_UNTIL, pauseResumeAt } from '@/lib/domain/pause'

/**
 * POST { status: 'accepting' | 'paused', until?: 'resume' | 'hour' | 'day' } → pause / resume Nabdi requests for the
 * current branch, or every branch in scope with «كل الفروع» (Shell 11:2781). Admin only (flow 1). The resume time is
 * computed here from the demo clock (settings.now); any client-sent resumeAt is ignored.
 */
const UNTIL = new Set(PAUSE_UNTIL)
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { status, until = 'resume' } = body
  if (!['accepting', 'paused'].includes(status) || (status === 'paused' && !UNTIL.has(until))) throw new ActionError('invalidBody')
  const s = await getSession()
  if (!can(s.role, 'pause-bookings')) throw new ActionError('forbidden', 403)
  const now = s.settings.now ?? new Date().toISOString()
  const next = status === 'paused' ? { status, until, resumeAt: pauseResumeAt(until, now) } : { status: 'accepting' }
  const targets = new Set(s.allBranches ? s.branches.map((b) => b.id) : [s.branch?.id])
  await withStoreLock(() =>
    updateCollection('branches', (rows) => {
      if (!rows.some((b) => targets.has(b.id))) throw new ActionError('branchNotFound', 404)
      return rows.map((b) => (targets.has(b.id) ? { ...b, bookingsStatus: next } : b))
    }),
  )
  return ok({ bookingsStatus: next })
})
