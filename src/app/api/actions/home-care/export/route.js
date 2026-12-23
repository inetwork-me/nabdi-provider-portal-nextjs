import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { fail } from '@/lib/server/http'
import { canReadHomeCare, visitsPage } from '@/lib/server/homecare'
import { access } from '@/lib/domain/roles'
import { csvDocument, csvResponse } from '@/lib/csv'
import { formatGregorian, formatHijri } from '@/lib/dates'
import { pick } from '@/lib/format'

const HEAD = {
  ar: ['التاريخ (هجري)', 'التاريخ (ميلادي)', 'الوقت', 'رقم الزيارة', 'المريض', 'الحي', 'الخدمة', 'الممارس', 'الحالة', 'المبلغ (ر.س)'],
  en: ['Date (Hijri)', 'Date (Gregorian)', 'Time', 'Visit ID', 'Patient', 'District', 'Service', 'Practitioner', 'Status', 'Amount (SAR)'],
}
// Plain-text twins of homeCare.status / homeCare.services (the CSV has no ICU; keep in step with messages/<l>/homeCare.json).
const EXPORT_STATUS = {
  ar: { awaiting: 'بانتظار التوزيع', upcoming: 'جاية', 'patient-reply': 'بانتظار رد المريض', 'on-the-way': 'في الطريق', late: (n) => `متأخر ${n} دقايق`, 'in-session': 'في الجلسة', done: 'خلصت', cancelled: 'انلغت', 'not-home': (sex) => (sex === 'f' ? 'المريضة ما كانت موجودة' : 'المريض ما كان موجود') },
  en: { awaiting: 'Awaiting assignment', upcoming: 'Upcoming', 'patient-reply': 'Patient to reply', 'on-the-way': 'On the way', late: (n) => `${n} min late`, 'in-session': 'In session', done: 'Done', cancelled: 'Cancelled', 'not-home': () => 'Patient not home' },
}
const SERVICE = {
  ar: { nursing: 'زيارة تمريض منزلية', wound: 'تغيير ضماد جرح', sample: 'سحب عينة دم', physio: 'جلسة علاج طبيعي', iv: 'محلول وريدي' },
  en: { nursing: 'Home nursing visit', wound: 'Wound dressing', sample: 'Blood sample', physio: 'Physiotherapy session', iv: 'IV drip' },
}
const UNASSIGNED = { ar: 'ما تعيّن', en: 'Not assigned' }
const time12 = (hhmm, locale) => {
  const [h, m] = String(hhmm).split(':').map(Number)
  const suffix = h < 12 ? (locale === 'ar' ? 'ص' : 'AM') : locale === 'ar' ? 'م' : 'PM'
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`
}
const statusText = (r, locale) => {
  const st = EXPORT_STATUS[locale][r.display]
  if (r.display === 'late') return st(r.lateMin)
  if (r.display === 'not-home') return st(r.patient?.sex)
  return st ?? r.display
}

/**
 * GET /api/actions/home-care/export?locale=ar|en&range&status&practitioner&q → the Visits list as CSV («صدّر»). Lead:
 * the file downloads at once, so the drawn «نجهّز الملف · نرسله لك بالإشعارات» toast is replaced (homeCare.toasts.exported).
 * Same rows and filters as visitsPage, all pages, newest first. Flow track-visit FULL (field users and others: 403;
 * module hidden: 403). UTF-8 BOM; Hijri + Gregorian date, 12-h time, localised labels, amount in SAR (2 decimals);
 * every cell through csvCell (formula injection guard).
 */
export async function GET(request) {
  await connection()
  const s = await getSession()
  if (!canReadHomeCare(s) || access(s.role, 'track-visit') !== 'full') return fail('forbidden', 403)
  const u = new URL(request.url)
  const locale = u.searchParams.get('locale') === 'en' ? 'en' : 'ar'
  const { rows } = await visitsPage(s, {
    q: u.searchParams.get('q') ?? '', range: u.searchParams.get('range') ?? 'today-yesterday', status: u.searchParams.get('status') ?? 'all',
    practitionerId: u.searchParams.get('practitioner') ?? 'all', page: 1, perPage: 100000,
    // v1.2: the Visits vehicle + coverage filters apply to the file too.
    vehicle: u.searchParams.get('vehicle') ?? 'all', coverage: u.searchParams.get('coverage') ?? 'all',
  })
  const lines = rows.map((r) => [
    // §6a / N7: the Gregorian date is Latin-only, also in the Arabic file («13 Dec 2026»).
    formatHijri(r.date, locale), formatGregorian(r.date, 'en'), time12(r.time, locale), r.id,
    pick(r.patient?.name, locale), pick(r.district?.name, locale), SERVICE[locale][r.serviceKey] ?? pick(r.serviceName, locale),
    r.practitioner ? pick(r.practitioner.name, locale) : UNASSIGNED[locale], statusText(r, locale), (r.priceHalalas / 100).toFixed(2),
  ])
  return csvResponse(csvDocument([HEAD[locale], ...lines]), `home-care-visits-${locale}.csv`)
}
