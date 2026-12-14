import 'server-only'
import { cookies } from 'next/headers'
import { readCollection } from './store'
import { ROLES, hiddenModulesFor } from '@/lib/domain/roles'
import { shellCounts } from '@/lib/domain/counts'

/**
 * The signed-in context (no login screens in this build: the seeded Sarah Al-Otaibi, brief §9).
 * Dev only: `?as=<role>` (set as the `pp_as` cookie by src/proxy.js) signs in as the seeded user of that role,
 * to test role-only actions and module visibility. No UI for it.
 *
 * Returns { org, branches, branch, user, role, settings, hiddenModules, counts, unread, bookingsStatus, prefs }.
 */
export const AS_COOKIE = 'pp_as'

export async function getSession() {
  const [org, branches, users, settings] = await Promise.all([
    readCollection('org'),
    readCollection('branches'),
    readCollection('users'),
    readCollection('settings'),
  ])
  let user = users.find((u) => u.id === settings.currentUserId) ?? users[0]
  if (process.env.NODE_ENV !== 'production') {
    const as = (await cookies()).get(AS_COOKIE)?.value
    if (as && ROLES.includes(as)) user = users.find((u) => u.role === as) ?? user
  }
  // A user with an unknown role gets null → only the always-on modules (fail closed).
  const role = ROLES.includes(user?.role) ? user.role : null
  const allowed = (b) => !user || user.branchIds === 'all' || (Array.isArray(user.branchIds) && user.branchIds.includes(b.id))
  const mine = branches.filter(allowed)
  const branch = mine.find((b) => b.id === settings.currentBranchId) ?? mine.find((b) => b.main) ?? mine[0] ?? null
  const hiddenModules = hiddenModulesFor({ branch, role })
  const counts = await shellCounts({ readCollection, hiddenModules, branchId: branch?.id, fallback: settings.demoCounts })
  return {
    org,
    branches: mine,
    branch,
    user,
    role,
    settings,
    hiddenModules,
    counts,
    unread: (counts.notifications ?? 0) > 0,
    bookingsStatus: branch?.bookingsStatus ?? { status: 'accepting' },
    prefs: user?.prefs ?? {},
  }
}
