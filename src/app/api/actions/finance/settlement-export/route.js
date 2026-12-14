import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { fail } from '@/lib/server/http'
import { canReadFinance } from '@/lib/server/finance'
import { can } from '@/lib/domain/roles'
import { riyadhDate, weekStart } from '@/lib/domain/settlement'
import { nowFor } from '@/lib/server/clock'
import { localeOf } from '@/lib/server/finance-actions'

/**
 * GET /api/actions/finance/settlement-export?week=YYYY-MM-DD&locale&format=pdf|csv (flow settlement) — the row PDF icon
 * on Settlements and «حمّل PDF» on Settlement detail (D16). pdf (default) → 302 to the A4 print view
 * /<locale>/print/finance/settlement/<week>; csv → 302 to the weekly statement CSV of that week.
 * 400 invalidBody (week not a Sunday) · 403 forbidden.
 */
export async function GET(request) {
  await connection()
  const s = await getSession()
  if (!canReadFinance(s) || !can(s.role, 'settlement')) return fail('forbidden', 403)
  const u = new URL(request.url)
  const week = u.searchParams.get('week') ?? ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || weekStart(week) !== week) return fail('invalidBody', 400)
  const locale = localeOf(request, u.searchParams.get('locale'))
  if (u.searchParams.get('format') === 'csv') {
    if (!can(s.role, 'reports')) return fail('forbidden', 403)
    const today = riyadhDate(nowFor(s.settings))
    const sat = new Date(Date.parse(`${week}T12:00:00Z`) + 6 * 86400000).toISOString().slice(0, 10)
    const end = sat > today ? today : sat // the collecting week runs up to today
    const sp = new URLSearchParams({ locale, type: 'weekly', from: week, to: end, format: 'csv', via: 'settlement' })
    return Response.redirect(new URL(`/api/actions/finance/statement?${sp}`, u.origin), 302)
  }
  return Response.redirect(new URL(`/${locale}/print/finance/settlement/${week}`, u.origin), 302)
}
