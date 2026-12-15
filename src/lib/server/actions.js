import 'server-only'
import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from './http'
import { withStoreLock } from './store'
import { getSession } from './session'
import { nowFor } from './clock'
import { access } from '@/lib/domain/roles'
import { isDemo } from '@/lib/demo'

/**
 * Generalised action route (Wave 3; Wave 2's bookingRoute is the same pattern and stays as it is):
 *   actionRoute(flow, handler, { need = 'full', module })   (flow null → any signed-in role, Wave 6)
 *   - readJson (CSRF guard + JSON body) → getSession() → module visible for the session (else 403 forbidden) →
 *     role check on the roles.js flow:
 *       need 'full'  → full access only
 *       need 'write' → full or a write partial ('request-only', 'home-services', 'own'…), never 'read'
 *       need 'any'   → any access, 'read' included (read-only actions such as leave-impact)
 *   - handler({ body, s, now, branchIds, user, access }) runs inside withStoreLock (re-read, check, write as one unit)
 *   - ok({ ...result }) → { ok: true, … }; ActionError → { ok: false, error: '<key>', …extra } with its status.
 * Branch scope: `branchIds` = the session's branches in scope (the working branch, or all with «كل الفروع»).
 * Use check / findScoped / patchRow / insertRow from booking-actions.js inside the handler.
 */
export function actionRoute(flow, handler, { need = 'full', module = null, lock = true } = {}) {
  return action(async (request) => {
    await connection()
    const [body, bad] = await readJson(request)
    if (bad) return bad
    const s = await getSession()
    if (module && (s.hiddenModules ?? []).includes(module)) throw new ActionError('forbidden', 403)
    // flow null (Wave 6: notifications / help actions every signed-in role may run) → any known role.
    const a = flow ? access(s.role, flow) : s.role ? 'full' : 'none'
    const allowed = need === 'full' ? a === 'full' : need === 'write' ? a !== 'none' && a !== 'read' : a !== 'none'
    if (!allowed) throw new ActionError('forbidden', 403)
    const now = nowFor(s.settings)
    const branchIds = s.allBranches ? s.branches.map((b) => b.id) : [s.branch?.id].filter(Boolean)
    const run = () => handler({ body, s, now, branchIds, user: s.user, access: a })
    const result = lock ? await withStoreLock(run) : await run()
    return ok(result ?? {})
  })
}

/** Dev-only guard (nabdi-decide, like pay-simulate): 403 devOnly in production. */
export function devOnly() {
  if (!isDemo()) throw new ActionError('devOnly', 403)
}
