import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { fail } from '@/lib/server/http'
import { nowFor } from '@/lib/server/clock'
import { canReadFinance, statementData } from '@/lib/server/finance'
import { localeOf } from '@/lib/server/finance-actions'
import { can } from '@/lib/domain/roles'
import { STATEMENT_TYPE, rangeError, statementRange } from '@/lib/domain/finance'
import { csvDocument, csvResponse } from '@/lib/csv'
import { formatGregorian, formatHijri } from '@/lib/dates'
import { pick } from '@/lib/format'

/**
 * GET /api/actions/finance/statement?locale&type&from&to&branch&format=csv|pdf (flow reports, D16).
 *   format=csv (the «Excel» choice) → CSV: UTF-8 BOM, formula-safe (csvCell), Hijri + Gregorian (Latin) dates, ids as
 *   text, amounts in SAR with 2 decimals; format=pdf → 302 to the print view /<locale>/print/finance/statement?… (A4,
 *   opened in a new tab; the browser prints / saves it as PDF).
 * from / to default to the type's period (statementRange). 400 invalidBody (type) · formatNotOffered (the type has no
 * such format, e.g. Nabdi invoice → Excel) · rangeRequired / invalidRange / futureRange / tooLong; 403 forbidden.
 * v1.1 §6a.1: the 15 % VAT on the Nabdi commission and on the payment fee are their own columns, so every row adds up:
 * value − commission − its VAT − fee − its VAT − refunds − Nabdi invoice = net.
 */
const HEAD = {
  invoices: { ar: ['رقم الفاتورة', 'التاريخ (هجري)', 'التاريخ (ميلادي)', 'المريض', 'الإجمالي (ر.س)', 'الضريبة (ر.س)', 'المسترد (ر.س)', 'طريقة الدفع'], en: ['Invoice', 'Date (Hijri)', 'Date (Gregorian)', 'Patient', 'Total (SAR)', 'VAT (SAR)', 'Refunded (SAR)', 'Method'] },
  weeks: { ar: ['الأسبوع (هجري)', 'الأسبوع (ميلادي)', 'الجلسات', 'قيمة الجلسات (ر.س)', 'عمولة نبضي (ر.س)', 'ضريبة عمولة نبضي (ر.س)', 'رسوم الدفع (ر.س)', 'ضريبة رسوم الدفع (ر.س)', 'المرتجعات (ر.س)', 'فاتورة نبضي (ر.س)', 'الصافي (ر.س)', 'رقم التحويل'], en: ['Week (Hijri)', 'Week (Gregorian)', 'Sessions', 'Sessions value (SAR)', 'Nabdi commission (SAR)', 'VAT on Nabdi commission (SAR)', 'Payment fee (SAR)', 'VAT on payment fee (SAR)', 'Refunds (SAR)', 'Nabdi invoice (SAR)', 'Net (SAR)', 'Transfer'] },
  lines: { ar: ['الأسبوع', 'رقم الدفعة', 'التأكيد (ميلادي)', 'المريض', 'الخدمة', 'القيمة (ر.س)', 'عمولة نبضي (ر.س)', 'ضريبة عمولة نبضي (ر.س)', 'رسوم الدفع (ر.س)', 'ضريبة رسوم الدفع (ر.س)', 'لك (ر.س)', 'الفاتورة'], en: ['Week', 'Payment', 'Confirmed (Gregorian)', 'Patient', 'Service', 'Value (SAR)', 'Nabdi commission (SAR)', 'VAT on Nabdi commission (SAR)', 'Payment fee (SAR)', 'VAT on payment fee (SAR)', 'Yours (SAR)', 'Invoice'] },
  creditNotes: { ar: ['إشعار دائن', 'الفاتورة', 'التاريخ (ميلادي)', 'المبلغ (ر.س)', 'الضريبة (ر.س)'], en: ['Credit note', 'Invoice', 'Date (Gregorian)', 'Amount (SAR)', 'VAT (SAR)'] },
  months: { ar: ['الشهر', 'قيمة الجلسات (ر.س)', 'عمولة نبضي (ر.س)', 'ضريبة عمولة نبضي (ر.س)', 'رسوم الدفع (ر.س)', 'ضريبة رسوم الدفع (ر.س)', 'المرتجعات (ر.س)', 'فاتورة نبضي (ر.س)', 'الصافي (ر.س)'], en: ['Month', 'Sessions value (SAR)', 'Nabdi commission (SAR)', 'VAT on Nabdi commission (SAR)', 'Payment fee (SAR)', 'VAT on payment fee (SAR)', 'Refunds (SAR)', 'Nabdi invoice (SAR)', 'Net (SAR)'] },
  refunds: { ar: ['رقم الاسترداد', 'التاريخ (هجري)', 'التاريخ (ميلادي)', 'المريض', 'الفاتورة', 'المبلغ (ر.س)', 'السبب', 'تلقائي', 'ينقص من صافيك (ر.س)'], en: ['Refund', 'Date (Hijri)', 'Date (Gregorian)', 'Patient', 'Invoice', 'Amount (SAR)', 'Reason', 'Automatic', 'Off your net (SAR)'] },
}
const REASON = {
  ar: { 'not-done': 'الجلسة ما تمت', 'cancelled-by-us': 'انلغت من عندنا', 'partly-delivered': 'الخدمة ما اكتملت', other: 'سبب ثاني', 'patient-not-home': 'المريض ما كان موجود', 'patient-cancelled': 'المريض لغى' },
  en: { 'not-done': 'Session not done', 'cancelled-by-us': 'Cancelled by us', 'partly-delivered': 'Service not fully delivered', other: 'Other', 'patient-not-home': 'Patient not home', 'patient-cancelled': 'Patient cancelled' },
}
// Review S4: money cells are NUMBERS (csvCell writes them raw), so Excel sums them; negatives stay values, not text.
const sar = (h) => Number((h / 100).toFixed(2))
const YES = { ar: ['نعم', 'لا'], en: ['Yes', 'No'] }

export async function GET(request) {
  await connection()
  const s = await getSession()
  if (!canReadFinance(s) || !can(s.role, 'reports')) return fail('forbidden', 403)
  const u = new URL(request.url)
  const q = (k) => u.searchParams.get(k)
  const locale = localeOf(request, q('locale'))
  const type = q('type')
  const spec = STATEMENT_TYPE[type]
  if (!spec) return fail('invalidBody', 400)
  const format = q('format') === 'pdf' ? 'pdf' : 'csv'
  // The settlement detail's «Excel» (settlement-export, via=settlement) is the weekly CSV, though the Statements card
  // offers the weekly statement as PDF only.
  const viaSettlement = type === 'weekly' && format === 'csv' && q('via') === 'settlement'
  if (!viaSettlement && !spec.formats.includes(format === 'csv' ? 'excel' : 'pdf')) return fail('formatNotOffered', 400)
  const today = nowFor(s.settings).slice(0, 10)
  const def = statementRange(type, today)
  const from = q('from') ?? def.from
  const to = q('to') ?? def.to
  const bad = rangeError(from, to, today)
  if (bad) return fail(bad, 400)
  const branch = q('branch') ?? 'all'
  if (format === 'pdf') {
    const sp = new URLSearchParams({ type, from, to, branch })
    return Response.redirect(new URL(`/${locale}/print/finance/statement?${sp}`, u.origin), 302)
  }
  const data = await statementData(s, { type, from, to, branch })
  const rows = []
  const dates = (iso) => [formatHijri(iso.slice(0, 10), locale), formatGregorian(iso.slice(0, 10), 'en')]
  if (data.weeks) {
    rows.push(HEAD.weeks[locale])
    for (const w of data.weeks) rows.push([`${formatHijri(w.week, locale)} – ${formatHijri(w.end, locale)}`, `${formatGregorian(w.week, 'en')} – ${formatGregorian(w.end, 'en')}`, w.sessions, sar(w.gross), sar(w.commission), sar(w.commissionVat ?? 0), sar(w.paymentFee), sar(w.paymentFeeVat ?? 0), sar(w.refunds), sar(w.nabdiInvoice), sar(w.net), w.transfer?.ref ?? ''])
  }
  if (data.lines) {
    rows.push([], HEAD.lines[locale])
    for (const l of data.lines) rows.push([l.week, l.paymentId, formatGregorian(l.confirmedAt.slice(0, 10), 'en'), pick(l.patient?.name, locale), pick(l.service, locale), sar(l.amountHalalas), sar(l.commission), sar(l.commissionVat ?? 0), sar(l.paymentFee), sar(l.paymentFeeVat ?? 0), sar(l.earn), l.invoiceId ?? ''])
  }
  if (data.invoices) {
    if (rows.length) rows.push([])
    rows.push(HEAD.invoices[locale])
    for (const i of data.invoices) rows.push([i.id, ...dates(i.issuedAt), pick(i.patient?.name, locale), sar(i.totalHalalas), sar(i.vatHalalas), sar(i.refundedHalalas), i.method ?? ''])
  }
  if (data.creditNotes) {
    rows.push([], HEAD.creditNotes[locale])
    for (const c of data.creditNotes) rows.push([c.id, c.invoiceId ?? '', formatGregorian(c.issuedAt.slice(0, 10), 'en'), sar(-c.amountHalalas), sar(-c.vatHalalas)])
  }
  if (data.months) {
    rows.push(HEAD.months[locale])
    for (const m of data.months) rows.push([m.month, sar(m.gross), sar(m.commission), sar(m.commissionVat ?? 0), sar(m.paymentFee), sar(m.paymentFeeVat ?? 0), sar(m.refunds), sar(m.nabdiInvoice ?? 0), sar(m.net)])
  }
  if (data.refunds) {
    rows.push(HEAD.refunds[locale])
    for (const r of data.refunds) rows.push([r.id, ...dates(r.at), pick(r.patient?.name, locale), r.invoiceId ?? '', sar(r.amountHalalas), REASON[locale][r.reason] ?? r.reason, YES[locale][r.auto ? 0 : 1], sar(r.providerCost)])
  }
  return csvResponse(csvDocument(rows), `nabdi-${type}-${from}-${to}-${locale}.csv`)
}
