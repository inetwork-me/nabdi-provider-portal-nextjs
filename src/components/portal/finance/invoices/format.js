// Formatters of builder B's Finance screens (Invoices, Invoice detail, Payments & refunds). Server- and client-safe.
// Dates are Hijri first (day + month, as drawn) in Riyadh time; the Gregorian twin reads «12 Dec 2026» (Latin, LTR) in
// both languages, as drawn on the invoice meta. Ids / refs stay LTR via ltr(); Arabic times read «10:00 ص» (no isolate).
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatHijri, formatGregorian } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { riyadhIso } from '@/lib/domain/pause'
import { withBase } from '@/lib/demo'
import { time12 } from '@/components/portal/home-care/shared/session-row'

export const ltr = (s) => (s == null ? '' : `⁦${s}⁩`)
/** Riyadh calendar day / clock of an ISO timestamp. */
export const dayOf = (iso) => (iso ? riyadhIso(Date.parse(iso)).slice(0, 10) : null)
export const hmOf = (iso) => (iso ? riyadhIso(Date.parse(iso)).slice(11, 16) : null)
export const sexOf = (p) => (p?.sex === 'f' ? 'f' : 'm')
export const CHANNEL_ORDER = ['sms', 'whatsapp', 'app', 'email', 'print']
// Same labels as SEND_CHANNELS in portal/send-to-patient (a client module, so not importable from the print view).
const CHANNEL_LABEL = {
  sms: { ar: 'رسالة نصية', en: 'SMS' },
  whatsapp: { ar: 'واتساب', en: 'WhatsApp' },
  email: { ar: 'البريد', en: 'Email' },
  app: { ar: 'تطبيق نبضي', en: 'Nabdi app' },
  print: { ar: 'مطبوعة', en: 'Printed' },
}

// The Invoices list «أرسلت للمريض» column draws the short «بريد» (Figma); the Send rows keep «البريد».
const CHANNEL_SHORT = { email: { ar: 'بريد', en: 'Email' } }

/** Print view of an invoice (D16). auto=true asks the page to open the print window on load. */
export const printHref = (locale, id, auto = true) => `/${locale}/print/finance/invoice/${encodeURIComponent(id)}${auto ? '?print=1' : ''}`
export function openPrint(locale, id) {
  if (typeof window !== 'undefined') window.open(withBase(printHref(locale, id)), '_blank', 'noopener')
}

export function useFinanceFormat() {
  const locale = useLocale()
  const tm = useTranslations('finance.methods')
  const ti = useTranslations('finance.invoice.pay')
  const day = (iso) => (iso ? formatHijri(dayOf(iso), locale, { year: false }) : '—')
  const time = (iso) => (iso ? time12(hmOf(iso), locale) : '')
  return {
    locale,
    name: (n) => pick(n, locale),
    money: (h, opts) => formatMoney(h, locale, opts),
    /** «4 رجب» */
    day,
    time,
    /** «4 رجب · 10:00 ص» */
    when: (iso) => (iso ? `${day(iso)} · ${time(iso)}` : '—'),
    /** «3 رجب 1448» */
    hijri: (iso) => (iso ? formatHijri(dayOf(iso), locale) : '—'),
    /** «12 Dec 2026» */
    gregorian: (iso) => (iso ? formatGregorian(dayOf(iso), 'en') : '—'),
    /** «تمارا · 4 دفعات» / «مدى» */
    method: (method, instalments) => {
      if (!method) return '—'
      const m = method === 'applepay' ? 'applePay' : method
      return instalments > 1 ? ti('methodInstalments', { method: tm(m), n: instalments }) : tm(m)
    },
    /** «رسالة نصية · واتساب» */
    channels: (keys = [], { short = false } = {}) =>
      [...new Set(keys)]
        .sort((a, b) => CHANNEL_ORDER.indexOf(a) - CHANNEL_ORDER.indexOf(b))
        .map((k) => (short && CHANNEL_SHORT[k]?.[locale]) || CHANNEL_LABEL[k]?.[locale] || k)
        .join(' · '),
  }
}
