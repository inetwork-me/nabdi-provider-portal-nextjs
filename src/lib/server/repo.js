import 'server-only'
import { readCollection } from './store'

/**
 * Read-only access to the JSON store for GET /api/<collection>[/<id>]. Only whitelisted collections are served.
 * Object collections (org, settings) are returned as they are; the rest are arrays of records with an `id`.
 * Module waves add their collections here (and to data/seed).
 * Patient contact details are never stored in provider-facing records (brief §7.10): only masked channel info.
 */
export const COLLECTIONS = [
  'org', 'settings', 'branches', 'users', 'clinics', 'permissions',
  // Wave 2: Bookings + Cases + Pay at clinic (scripts/seed/bookings.mjs)
  'patients', 'requests', 'bookings', 'cases', 'payments', 'services', 'breaks',
]
const ALLOWED = new Set(COLLECTIONS)

export function isCollection(name) {
  return ALLOWED.has(name)
}

/** Value at a dot path ("ref.type"). */
function pick(row, field) {
  return field.split('.').reduce((v, k) => (v == null ? undefined : v[k]), row)
}

/** `?field=value`: strings compare as text, arrays match when they contain the value, "null" matches null. */
function matches(row, filter) {
  return Object.entries(filter).every(([field, want]) => {
    const v = pick(row, field)
    if (Array.isArray(v)) return v.map(String).includes(String(want))
    if (want === 'null') return v == null
    return String(v) === String(want)
  })
}

/** sort: "field" (ascending) or "-field" (descending); nulls last. */
function sorter(sort) {
  const desc = sort.startsWith('-')
  const field = desc ? sort.slice(1) : sort
  return (a, b) => {
    const x = pick(a, field)
    const y = pick(b, field)
    if (x == null && y == null) return 0
    if (x == null) return 1
    if (y == null) return -1
    const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
    return desc ? -c : c
  }
}

export async function list(name, { filter = {}, sort } = {}) {
  if (!isCollection(name)) throw new Error(`repo: unknown collection ${name}`)
  const data = await readCollection(name)
  if (!Array.isArray(data)) return data
  let rows = Object.keys(filter).length ? data.filter((r) => matches(r, filter)) : data
  if (sort) rows = [...rows].sort(sorter(sort))
  return rows
}

export async function getById(name, id) {
  if (!isCollection(name)) return null
  const data = await readCollection(name)
  if (!Array.isArray(data)) return null
  return data.find((r) => r.id === id) ?? null
}
