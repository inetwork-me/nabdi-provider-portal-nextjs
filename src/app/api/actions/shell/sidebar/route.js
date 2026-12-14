import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { updateCollection } from '@/lib/server/store'
import { getSession } from '@/lib/server/session'

/** POST { collapsed: boolean } → remember the sidebar / rail choice per user (brief §5d). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  if (typeof body.collapsed !== 'boolean') throw new ActionError('invalidBody')
  const s = await getSession()
  await updateCollection('users', (rows) => rows.map((u) => (u.id === s.user.id ? { ...u, prefs: { ...u.prefs, sidebarCollapsed: body.collapsed } } : u)))
  return ok({ collapsed: body.collapsed })
})
