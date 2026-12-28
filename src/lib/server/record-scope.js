// A detail page whose scoped read came back empty (2026-12-28 404 fix): was the id unknown, or is the record only
// outside the working branch / the role's view? Unknown → notFound() as before. Hidden → <RecordElsewhere>: it opens
// the record's branch when the user works there too (the branch switcher's own action), or says «ما عندك صلاحية».
// Before, a booking of فرع العزيزية showed «ما لقينا هالصفحة» once the user picked فرع النسيم (Back, reload, links).
import { readCollection } from './store'
import { scopeIds } from './bookings'

/** kind → [collection, id field]. Staff = users (branchIds: ids or 'all'). */
const SOURCES = {
  booking: ['bookings', 'id'],
  case: ['cases', 'id'],
  invoice: ['invoices', 'id'],
  plan: ['carePlans', 'id'],
  vehicle: ['vehicles', 'code'],
  visit: ['visits', 'id'],
  service: ['services', 'id'],
  staff: ['users', 'id'],
}

/** A row's branches: 'all' (users), branchIds[], or [branchId]. */
export const branchesOf = (row) =>
  row?.branchIds === 'all' ? 'all' : Array.isArray(row?.branchIds) && row.branchIds.length ? row.branchIds : [row?.branchId].filter(Boolean)

/**
 * Pure. branches = the record's branches ('all' | ids). → { switchTo, branchName } — the first of the user's branches that holds
 * the record when none in scope does (switchTo null = no access: no branch of the user's, or in scope but the role
 * can't open it).
 */
export function hiddenState(s, branches) {
  const none = { switchTo: null, branchName: null }
  if (branches === 'all') return none
  const scope = scopeIds(s)
  if (branches.some((b) => scope.includes(b))) return none
  const target = (s.branches ?? []).find((b) => branches.includes(b.id))
  return { switchTo: target?.id ?? null, branchName: target?.name ?? null }
}

/** → null (no such record, or a deleted one: a real 404) or { switchTo, branchName }. */
export async function hiddenRecord(s, kind, id) {
  const [collection, key] = SOURCES[kind]
  const row = (await readCollection(collection)).find((r) => String(r[key]) === String(id))
  return row && !row.deletedAt ? hiddenState(s, branchesOf(row)) : null
}
