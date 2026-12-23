import 'server-only'
import { cookies } from 'next/headers'
import { readCollection } from './store'
import { ROLES, access, can, hiddenModulesFor, overridesFrom, setAccessOverrides } from '@/lib/domain/roles'
import { shellCounts } from '@/lib/domain/counts'
import { combinedStatus, effectiveStatus } from '@/lib/domain/pause'
import { closingModulesOf, isActiveUser, openHomeCareVisits } from '@/lib/domain/settings'
import { nowFor } from './clock'
import { expireStaleRequests } from './bookings'
import { isDemo } from '@/lib/demo'

/**
 * The signed-in context (no login screens in this build: the seeded Sarah Al-Otaibi, brief §9).
 * Dev only: `?as=<role>` (set as the `pp_as` cookie by src/proxy.js) signs in as the seeded user of that role,
 * to test role-only actions and module visibility. No UI for it.
 *
 * «كل الفروع» (settings.currentBranchId = 'all', users on 2+ branches only): allBranches is true, data is scoped to every
 * branch in `branches`, `branch` stays the main one (status pill, defaults), and a module hides only when it is off
 * in every branch the user can open.
 *
 * Wave 6 review m1: a paused or still-invited user can't act — the session keeps the user (name in the shell) but its
 * role is null (fail closed: only the always-on modules, every action 403), and `blocked` says why; `?as=` skips them.
 * Wave 6 review M3: `closingModules` = switched-off modules that stay in «closing down» mode for the scope (open items
 * left, no branch in scope with the module on): visible in nav / pages, finishing actions work, creates are refused.
 * Each branch carries its own `closingModules`; `closingBranchIds` = { [module]: ids in scope still closing }.
 * v1.1 #10: `closingBranches` = { [module]: [{ id, name, openVisits }] } — the closing branches in scope with their open
 * visits (openHomeCareVisits; open plans also keep the mode on, so 0 is possible: the copy has an =0 case) for the Home care
 * «مقفلة بفرع …» alert. Present even when only some in-scope branches close («كل الفروع»), unlike closingModules.
 *
 * Returns { org, branches, branch, allBranches, scope, user, role, blocked, settings, hiddenModules, closingModules,
 *   closingBranchIds, closingBranches, counts, unread, bookingsStatus, prefs }.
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
  if (isDemo()) {
    const as = (await cookies()).get(AS_COOKIE)?.value
    if (as && ROLES.includes(as)) user = users.find((u) => u.role === as && isActiveUser(u)) ?? user
  }
  // A user with an unknown role gets null → only the always-on modules (fail closed).
  const blocked = user && !isActiveUser(user) ? (user.status === 'paused' ? 'paused' : 'invited') : null
  const role = ROLES.includes(user?.role) && !blocked ? user.role : null
  const allowed = (b) => !user || user.branchIds === 'all' || (Array.isArray(user.branchIds) && user.branchIds.includes(b.id))
  const now = nowFor(settings)
  // A timed pause that has run out reads as accepting (auto-resume without a job).
  // M3: a branch with Home care off but open visits / plans keeps it in «closing down» mode (read only when needed).
  const anyOff = branches.some((b) => allowed(b) && (b.modulesOff ?? []).includes('home-care'))
  const [visits, plans] = anyOff ? await Promise.all([readCollection('visits'), readCollection('carePlans')]) : [[], []]
  const mine = branches.filter(allowed).map((b) => ({ ...b, bookingsStatus: effectiveStatus(b.bookingsStatus, now), closingModules: closingModulesOf(b, visits, plans) }))
  // The working branch is per user (prefs), falling back to the org default.
  const wanted = user?.prefs?.currentBranchId ?? settings.currentBranchId
  const allBranches = wanted === ALL_BRANCHES && mine.length > 1
  const main = mine.find((b) => b.main) ?? mine[0] ?? null
  const branch = allBranches ? main : (mine.find((b) => b.id === wanted) ?? main)
  const hiddenModules = allBranches
    ? mine.map((b) => hiddenModulesFor({ branch: b, role })).reduce((acc, h) => acc.filter((m) => h.includes(m)))
    : hiddenModulesFor({ branch, role })
  const scope = allBranches ? ALL_BRANCHES : (branch?.id ?? null)
  const inScope = allBranches ? mine : [branch].filter(Boolean)
  const closingBranchIds = {}
  for (const b of inScope) for (const m of b.closingModules) (closingBranchIds[m] ??= []).push(b.id)
  // Closing for the scope: not hidden, and no branch in scope has the module fully on.
  const closingModules = Object.keys(closingBranchIds).filter((m) => !hiddenModules.includes(m) && inScope.every((b) => (b.modulesOff ?? []).includes(m)))
  const closingBranches = Object.fromEntries(
    Object.entries(closingBranchIds).map(([m, ids]) => [m, ids.map((id) => ({ id, name: inScope.find((b) => b.id === id)?.name ?? null, openVisits: openHomeCareVisits(id, visits) }))]),
  )
  // Requests past their 15-min window drop out of the Bookings badge (lazy expiry; never writes with the fixed clock).
  await expireStaleRequests(now)
  // v1.3: suggestions past their deadline → cancelled, money to the destination picked (lazy; never with the fixed clock).
  const { expireStaleOffers } = await import('./time-offer-actions')
  await expireStaleOffers(now)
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
    blocked,
    settings,
    hiddenModules,
    closingModules,
    closingBranchIds,
    closingBranches,
    counts,
    unread: (counts.notifications ?? 0) > 0,
    bookingsStatus: allBranches ? combinedStatus(mine, now) : (branch?.bookingsStatus ?? { status: 'accepting' }),
    prefs: user?.prefs ?? {},
  }
}
