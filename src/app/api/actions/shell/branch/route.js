import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { updateCollection } from '@/lib/server/store'
import { getSession, ALL_BRANCHES } from '@/lib/server/session'

/** POST { branchId } (stored in the user's prefs) → switch the working branch (Shell branch switcher 12:2528). Only branches the user may open, or 'all' with 2+. */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const s = await getSession()
  const isAll = body.branchId === ALL_BRANCHES && s.branches.length > 1
  if (!isAll && !s.branches.some((b) => b.id === body.branchId)) throw new ActionError('branchNotFound', 404)
  // Per user (like the sidebar choice): one person's switch never moves anyone else.
  await updateCollection('users', (rows) =>
    rows.map((u) => (u.id === s.user.id ? { ...u, prefs: { ...u.prefs, currentBranchId: body.branchId } } : u)),
  )
  return ok({ branchId: body.branchId })
})
