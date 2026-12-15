import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { fail } from '@/lib/server/http'
import { bookingsPage, canReadBookings, nowOf } from '@/lib/server/bookings'
import { listRanges, parseListParams } from '@/components/portal/bookings/list/list-params'
import { csvDocument, csvResponse } from '@/lib/csv'
import { formatGregorian, formatHijri } from '@/lib/dates'
import { dayOf, listBadgeStatus } from '@/lib/domain/bookings'
import { formatTime, pick } from '@/lib/format'

const HEAD = {
  ar: ['التاريخ (هجري)', 'التاريخ (ميلادي)', 'الوقت', 'رقم الحجز', 'المريض', 'العيادة', 'الطبيب', 'الخدمة', 'طريقة الحجز', 'الدفع', 'الحالة', 'المبلغ (ر.س)'],
  en: ['Date (Hijri)', 'Date (Gregorian)', 'Time', 'Booking ID', 'Patient', 'Clinic', 'Doctor', 'Service', 'Booked through', 'Payment', 'Status', 'Amount (SAR)'],
}
// Plain-text twins of bookings.status / bookings.channel / bookings.channel.payment (keep in step with
// messages/<l>/bookings.json; the CSV has no ICU).
const STATUS = {
  ar: { confirmed: 'مؤكد', 'checked-in': 'حضر', waiting: 'بالانتظار', 'no-show': 'لم يحضر', cancelled: 'ملغي', rescheduled: 'تغيّر موعده', 'awaiting-reply': 'بانتظار ردك' },
  en: { confirmed: 'Confirmed', 'checked-in': 'Checked in', waiting: 'Waiting', 'no-show': 'No-show', cancelled: 'Cancelled', rescheduled: 'Rescheduled', 'awaiting-reply': 'Awaiting your reply' },
}
const CHANNEL = { ar: { nabdi: 'نبضي', online: 'أونلاين', walkin: 'حضوري' }, en: { nabdi: 'Nabdi', online: 'Online', walkin: 'Walk-in' } }
const PAYMENT = { ar: { online: 'مدفوعة عبر نبضي', clinic: 'الدفع في العيادة' }, en: { online: 'Paid through Nabdi', clinic: 'Pay at clinic' } }
const PER_PAGE = 50

/**
 * GET /api/actions/bookings/export?locale=ar|en&q&clinic&range&status&ch → the bookings of the list as CSV for Excel
 * (v1.1 #9, lead decision 10: «تصدير» on every Bookings tab; toast bookings.toasts.exported). The list filters are the
 * List tab's URL state (parseListParams: defaults = this week, every channel, every status), so the file holds exactly
 * the rows the list shows, all pages, in start order. Scope = the bookings list (role + module visibility, the session's
 * branch scope); module hidden → 403. Privacy (brief §7.10): patient NAME only — never a phone, e-mail or code.
 * UTF-8 BOM; Hijri + Gregorian date (Latin digits), Riyadh time, localised labels, amount in SAR (2 decimals); every
 * cell through csvCell (formula injection guard).
 */
export async function GET(request) {
  await connection()
  const s = await getSession()
  if (!canReadBookings(s)) return fail('forbidden', 403)
  const u = new URL(request.url)
  const locale = u.searchParams.get('locale') === 'en' ? 'en' : 'ar'
  const filters = parseListParams(Object.fromEntries(u.searchParams.entries()))
  const { from, to } = listRanges(nowOf(s))[filters.range]
  const query = { from, to, q: filters.q, status: filters.status, channel: filters.channels, clinicId: filters.clinic, perPage: PER_PAGE }
  const first = await bookingsPage(s, { ...query, page: 1 })
  const rows = [...first.rows]
  for (let page = 2; page <= first.pages; page++) rows.push(...(await bookingsPage(s, { ...query, page })).rows)
  const clinics = new Map(first.facets.clinics.map((c) => [c.id, c.name]))
  const lines = rows.map((r) => {
    const day = dayOf(r.startsAt)
    const st = listBadgeStatus(r) ?? r.status
    return [
      formatHijri(day, locale), formatGregorian(day, 'en'), formatTime(r.startsAt, locale), r.id, pick(r.patient?.name, locale),
      pick(clinics.get(r.clinicId), locale), pick(r.doctor?.name, locale), pick(r.service, locale), CHANNEL[locale][r.channel] ?? r.channel,
      PAYMENT[locale][r.payment] ?? r.payment ?? '', STATUS[locale][st] ?? st, ((r.priceHalalas ?? 0) / 100).toFixed(2),
    ]
  })
  return csvResponse(csvDocument([HEAD[locale], ...lines]), `bookings-${locale}.csv`)
}
