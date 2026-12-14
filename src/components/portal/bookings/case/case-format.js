// Small client helpers shared by the case + pay views (Wave 2, builder C).
import { SEND_CHANNELS } from '@/components/portal/send-to-patient'

/** ['app','sms','whatsapp'] → «تطبيق نبضي ورسالة نصية وواتساب» / "Nabdi app, SMS and WhatsApp" (as drawn, no Oxford comma). */
export function joinChannels(keys = [], locale = 'ar') {
  // EN reads "via the Nabdi app…" (41:25740).
  const names = keys.map((k) => (locale === 'en' && k === 'app' ? 'the ' : '') + (SEND_CHANNELS[k]?.[locale] ?? k))
  if (names.length <= 1) return names.join('')
  if (locale === 'ar') return names.join(' و')
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** Riyals text for an input ("180", "2,590.00" → keeps decimals only when needed). */
export const riyalsText = (halalas) => {
  const r = halalas / 100
  return Number.isInteger(r) ? String(r) : r.toFixed(2)
}

/** Input text → halalas (integer) or NaN. Accepts Latin digits, commas and one decimal point. */
export function parseRiyals(text) {
  const s = String(text ?? '').replace(/[,\s]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN
  return Math.round(Number(s) * 100)
}

/** Input text → integer 1–99 or NaN. */
export function parseQty(text) {
  const s = String(text ?? '').trim()
  if (!/^\d{1,2}$/.test(s)) return NaN
  const n = Number(s)
  return n >= 1 && n <= 99 ? n : NaN
}

/** First name for the Send dialog title («نرسل الخطة لمحمد؟»). */
export const firstName = (name = '') => String(name).trim().split(/\s+/)[0] ?? ''

/** A service name inside an English sentence: "the knee MRI" (lower-case first letter; Arabic unchanged). */
export const inSentence = (name, locale) => (locale === 'en' && name ? name.charAt(0).toLowerCase() + name.slice(1) : name)
