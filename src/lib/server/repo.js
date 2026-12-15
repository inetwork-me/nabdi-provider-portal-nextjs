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
  'patients', 'requests', 'bookings', 'cases', 'payments', 'services',
  // Wave 3: Schedule & availability (scripts/seed/schedule.mjs) + Services & prices (scripts/seed/bookings.mjs).
  // breaks.json is gone (breaks come from the schedule). 'outbox' (mock sent messages) is never served.
  'schedules', 'specialHours', 'shifts', 'bookingRules', 'leaves', 'holidays', 'serviceRequests', 'serviceLog',
  // Wave 4: Home care (scripts/seed/homecare.mjs). Visit confirmation codes are secret (below).
  'visits', 'carePlans', 'practitioners', 'districts',
  // Wave 5: Finance & settlements (scripts/seed/finance.mjs) + Reviews (scripts/seed/reviews.mjs).
  'invoices', 'creditNotes', 'refunds', 'refundRequests', 'transfers', 'nabdiInvoices', 'settlementIssues', 'reviews', 'reviewStats',
  // Wave 6: Settings + Notifications + Help (scripts/seed/settings.mjs). Users' mobiles, the full IBANs and the bank OTP are secret.
  'notifications', 'tickets', 'helpArticles', 'helpTopics', 'helpFeedback', 'securityEvents',
]
const ALLOWED = new Set(COLLECTIONS)

/**
 * Secrets never served raw, even to admins (Wave 2 review): the patient's own Nabdi code (opens a case) and the
 * booking / request check-in codes. The UI reads them only through the bookings helpers (demoCode in dev).
 */
const SECRET_FIELDS = ['nabdiCode', 'checkInCode']
/** Per-collection secrets (Wave 4): a visit's 6-digit confirmation code (`code`) is checked by the practitioner app only. */
const SECRET_BY_COLLECTION = { visits: ['code'], practitioners: ['mobile'], users: ['mobile'] }
/**
 * Wave 6 (map §6.10): org secrets never served raw — the bank OTP, the full IBAN of the current / previous account and of a
 * pending change (only the masked form + last 4 leave the server).
 */
function scrubOrg(org) {
  if (!org || typeof org !== 'object') return org
  const out = { ...org }
  delete out.bankOtp
  for (const k of ['bank', 'bankPrevious', 'bankChange']) {
    if (out[k] && typeof out[k] === 'object' && 'iban' in out[k]) {
      const { iban, ...rest } = out[k]
      void iban
      out[k] = rest
    }
  }
  return out
}
const secretsOf = (name) => [...SECRET_FIELDS, ...(SECRET_BY_COLLECTION[name] ?? [])]
const scrub = (row, name) => {
  const keys = secretsOf(name)
  if (!row || typeof row !== 'object' || !keys.some((k) => k in row)) return row
  const out = { ...row }
  for (const k of keys) delete out[k]
  return out
}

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
  if (!Array.isArray(data)) return name === 'org' ? scrubOrg(data) : data
  // No filtering on a secret either (it would make /api/<collection>?checkInCode=… a code oracle).
  const safe = Object.fromEntries(Object.entries(filter).filter(([k]) => !secretsOf(name).includes(k.split('.')[0])))
  let rows = Object.keys(safe).length ? data.filter((r) => matches(r, safe)) : data
  if (sort) rows = [...rows].sort(sorter(sort))
  return rows.map((r) => scrub(r, name))
}

export async function getById(name, id) {
  if (!isCollection(name)) return null
  const data = await readCollection(name)
  if (!Array.isArray(data)) return null
  return scrub(data.find((r) => r.id === id) ?? null, name)
}
