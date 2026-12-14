import { connection } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { getSession } from '@/lib/server/session'
import { fail } from '@/lib/server/http'
import { canReadServices, logFor } from '@/lib/server/services'
import { csvDocument, csvResponse } from '@/lib/csv'
import { dayOf } from '@/lib/domain/bookings'
import { formatGregorian, formatHijri } from '@/lib/dates'
import { formatTime, pick } from '@/lib/format'

const money = (v) => (typeof v === 'number' ? (v / 100).toFixed(2) : '')
const HEAD = {
  ar: ['التاريخ (هجري)', 'التاريخ (ميلادي)', 'الوقت', 'الخدمة', 'التغيير', 'من', 'إلى', 'بواسطة', 'النتيجة'],
  en: ['Date (Hijri)', 'Date (Gregorian)', 'Time', 'Service', 'Change', 'From', 'To', 'By', 'Result'],
}
// The change kind (serviceLog.kind). Small label map: the UI's log.change strings are full sentences with values.
const KIND = {
  ar: { price: 'السعر', new: 'خدمة جديدة', hidden: 'إخفاء الخدمة', shown: 'إظهار الخدمة', duration: 'المدة', withdrawn: 'سحب الطلب', deleted: 'حذف الخدمة', approved: 'قرار نبضي', declined: 'قرار نبضي', edited: 'تعديل الخدمة' },
  en: { price: 'Price', new: 'New service', hidden: 'Service hidden', shown: 'Service shown', duration: 'Duration', withdrawn: 'Request withdrawn', deleted: 'Service deleted', approved: 'Nabdi decision', declined: 'Nabdi decision', edited: 'Service edited' },
}
const UNIT = { ar: { min: 'دقيقة', sar: 'ر.س' }, en: { min: 'min', sar: 'SAR' } }
const NABDI = { ar: 'نبضي', en: 'Nabdi' }

/** From / To cell of a log row: money for price-like kinds, minutes for duration, empty otherwise. */
function value(r, v, locale) {
  if (v == null) return ''
  if (r.kind === 'duration') return `${v} ${UNIT[locale].min}`
  if (typeof v === 'number') return `${money(v)} ${UNIT[locale].sar}`
  return String(v)
}

/**
 * GET ?locale=ar|en&days=30|all&service=<id>&result=<result> → the Change log as CSV («صدّر السجل», mock download).
 * Same rows and filters as logFor(s, …). UTF-8 with BOM (Excel reads Arabic). Review S14: localised — the Hijri
 * (Umm al-Qura) and Gregorian dates of the Riyadh day, the time, the change kind and the result label
 * (services.logResult) in the export's locale; amounts in SAR. Review B1: every cell goes through csvCell.
 */
export async function GET(request) {
  await connection()
  const s = await getSession()
  if (!canReadServices(s)) return fail('forbidden', 403)
  const u = new URL(request.url)
  const locale = u.searchParams.get('locale') === 'en' ? 'en' : 'ar'
  const days = u.searchParams.get('days') === 'all' ? 'all' : Number(u.searchParams.get('days')) || 30
  const { rows } = await logFor(s, { days, serviceId: u.searchParams.get('service') || null, result: u.searchParams.get('result') || 'all' })
  const t = await getTranslations({ locale, namespace: 'services' })
  const lines = rows.map((r) => {
    const day = dayOf(r.at)
    return [
      formatHijri(day, locale), formatGregorian(day, locale), formatTime(r.at, locale),
      pick(r.serviceName, locale) || r.serviceId, KIND[locale][r.kind] ?? r.kind,
      value(r, r.from, locale), value(r, r.to, locale),
      r.by === 'nabdi' ? NABDI[locale] : pick(r.byPerson?.name, locale) || r.by,
      t.has(`logResult.${r.result}`) ? t(`logResult.${r.result}`) : r.result,
    ]
  })
  return csvResponse(csvDocument([HEAD[locale], ...lines]), `services-log-${locale}.csv`)
}
