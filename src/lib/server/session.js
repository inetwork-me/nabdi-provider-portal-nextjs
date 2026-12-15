import 'server-only'
import { cookies } from 'next/headers'
import { readCollection } from './store'
import { ROLES, access, can, hiddenModulesFor, overridesFrom, setAccessOverrides } from '@/lib/domain/roles'
import { shellCounts } from '@/lib/domain/counts'
import { combinedStatus, effectiveStatus } from '@/lib/domain/pause'
import { nowFor } from './clock'
import { expireStaleRequests } from './bookings'

/**
 * The signed-in context (no login screens in this build: the seeded Sarah Al-Otaibi, brief §9).
 * Dev only: `?as=<role>` (set as the `pp_as` cookie by src/proxy.js) signs in as the seeded user of that role,
 * to test role-only actions and module visibility. No UI for it.
 *
 * «كل الفروع» (settings.currentBranchId = 'all', users on 2+ branches only): allBranches is true, data is scoped to every
 * branch in `branches`, `branch` stays the main one (status pill, defaults), and a module hides only when it is off
 * in every branch the user can open.
 *
 * Returns { org, branches, branch, allBranches, scope, user, role, settings, hiddenModules, counts, unread, bookingsStatus, prefs }.
 */
export const AS_COOKIE = 'pp_as'
export const ALL_BRANCHES = 'all'

export async function getSession() {
  const [org, branches, users, settings, permissions] = await Promise.all([
    readCollection('org'),
    readCollection('branches'),
    readCollection('users'),
    readCollection('settings'),
    readCollection('permissions'),
  ])
  // Wave 6 Q4: the saved permissions matrix overrides roles.js (diff-based; the seed equals roles.js). One org → one
  // table for every request; set before any access() below.
  setAccessOverrides(overridesFrom(permissions))
  let user = users.find((u) => u.id === settings.currentUserId) ?? users[0]
  if (process.env.NODE_ENV !== 'production') {
    const as = (await cookies()).get(AS_COOKIE)?.value
    if (as && ROLES.includes(as)) user = users.find((u) => u.role === as) ?? user
  }
  // A user with an unknown role gets null → only the always-on modules (fail closed).
  const role = ROLES.includes(user?.role) ? user.role : null
  const allowed = (b) => !user || user.branchIds === 'all' || (Array.isArray(user.branchIds) && user.branchIds.includes(b.id))
  const now = nowFor(settings)
  // A timed pause that has run out reads as accepting (auto-resume without a job).
  const mine = branches.filter(allowed).map((b) => ({ ...b, bookingsStatus: effectiveStatus(b.bookingsStatus, now) }))
  // The working branch is per user (prefs), falling back to the org default.
  const wanted = user?.prefs?.currentBranchId ?? settings.currentBranchId
  const allBranches = wanted === ALL_BRANCHES && mine.length > 1
  const main = mine.find((b) => b.main) ?? mine[0] ?? null
  const branch = allBranches ? main : (mine.find((b) => b.id === wanted) ?? main)
  const hiddenModules = allBranches
    ? mine.map((b) => hiddenModulesFor({ branch: b, role })).reduce((acc, h) => acc.filter((m) => h.includes(m)))
    : hiddenModulesFor({ branch, role })
  const scope = allBranches ? ALL_BRANCHES : (branch?.id ?? null)
  // Requests past their 15-min window drop out of the Bookings badge (lazy expiry; never writes with the fixed clock).
  await expireStaleRequests(now)
  // Home care badge (awaiting today): dispatching roles only (N10), branches with Home care on (S5).
  const homeCare = { show: Boolean(role) && (can(role, 'dispatch') || access(role, 'track-visit') === 'full'), branchIds: mine.filter((b) => !(b.modulesOff ?? []).includes('home-care')).map((b) => b.id) }
  const reviewsOwnUserId = role && access(role, 'reply-review') === 'own' ? user?.id ?? null : null
  // Wave 6 Q40 / Q41: the notifications badge counts rows visible to THIS user (role flows, branches, hidden modules)
  // that they haven't read. Loaded lazily (notifications.js → finance / outbox would otherwise import back into here).
  const { unreadFilter } = await import('./notifications')
  const notificationUnread = await unreadFilter({ role, user, branches: mine })
  const counts = await shellCounts({ readCollection, hiddenModules, branchId: allBranches ? null : branch?.id, today: now.slice(0, 10), fallback: settings.demoCounts, homeCare, reviewsOwnUserId, notificationUnread })
  return {
    org,
    branches: mine,
    branch,
    allBranches,
    scope,
    user,
    role,
    settings,
    hiddenModules,
    counts,
    unread: (counts.notifications ?? 0) > 0,
    bookingsStatus: allBranches ? combinedStatus(mine, now) : (branch?.bookingsStatus ?? { status: 'accepting' }),
    prefs: user?.prefs ?? {},
  }
}
