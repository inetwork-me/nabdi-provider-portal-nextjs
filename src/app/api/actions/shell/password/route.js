import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { updateCollection } from '@/lib/server/store'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { passwordProblem } from '@/lib/domain/password'

/**
 * POST { current, next, confirm } → change the signed-in user's own password (user menu «تغيير كلمة المرور», every
 * role; 2026-12-28 — before, the menu item opened Settings › Users, admins only). Demo: no password is stored, so the
 * current one is only required, not checked. Stamps users.passwordChangedAt and adds a securityEvents row.
 * 422 passwordCurrent | passwordWeak | passwordMismatch | passwordSame.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const problem = passwordProblem(body)
  if (problem) throw new ActionError(problem, 422)
  const s = await getSession()
  if (!s.user) throw new ActionError('forbidden', 403)
  const now = nowFor(s.settings)
  await updateCollection('users', (rows) => rows.map((u) => (u.id === s.user.id ? { ...u, passwordChangedAt: now } : u)))
  await updateCollection('securityEvents', (rows) => [
    ...rows,
    { id: `SE-${String(rows.length + 1).padStart(4, '0')}-${Date.parse(now) % 100000}`, userId: s.user.id, kind: 'password-changed', at: now, by: s.user.id, endedAt: null },
  ])
  return ok({ changedAt: now })
})
