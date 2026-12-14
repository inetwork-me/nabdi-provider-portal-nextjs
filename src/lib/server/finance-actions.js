import 'server-only'
import { readCollection } from './store'
import { ActionError } from './http'
import { check, findScoped } from './booking-actions'
import { notifyPatient } from './homecare-actions'
import { refundPayment } from './money'
import { DECLINE_REASONS, REFUND_REASONS, isPaid, refundable } from '@/lib/domain/finance'

/**
 * Shared plumbing of POST /api/actions/finance/<name> (Wave 5). Call inside an actionRoute handler (store lock held).
 * Patient messages go through notifyPatient (outbox: patient id + channels only, never contacts; never app-only).
 */

export const INVOICE_CHANNELS = ['sms', 'whatsapp', 'email', 'app', 'print']
const PROFILE = ['sms', 'whatsapp', 'email', 'app']

/**
 * Channels of «أرسل للمريض» (map §7.3, D19): at least one (422 nothingSelected), each one the patient has
 * (422 noChannel { channel }: «ما عندنا بريده»; print is always there), never the app alone (422 appOnly).
 * → ordered keys (sms · whatsapp · email · app · print).
 */
export function invoiceChannels(wanted, patient) {
  check(Array.isArray(wanted) && wanted.every((k) => typeof k === 'string'), 'invalidBody')
  const uniq = [...new Set(wanted)]
  check(uniq.length > 0, 'nothingSelected')
  const bad = uniq.find((k) => !INVOICE_CHANNELS.includes(k) || (k !== 'print' && !patient?.channels?.[k]))
  if (bad) throw new ActionError('noChannel', 422, { channel: bad })
  check(uniq.some((k) => k !== 'app'), 'appOnly')
  return INVOICE_CHANNELS.filter((k) => uniq.includes(k))
}

/** The invoice + its payment, scoped (404 out of scope). */
export async function findInvoice(id, branchIds) {
  const invoice = await findScoped('invoices', id, branchIds)
  const payments = await readCollection('payments')
  const payment = payments.find((p) => p.id === invoice.paymentId)
  check(payment, 'notFound')
  return { invoice, payment }
}

/** Refund guard: the payment can still be refunded → the refundable rest. 409 paymentFailed / fullyRefunded. */
export function assertRefundable(payment) {
  check(isPaid(payment), 'paymentFailed')
  const rest = refundable(payment)
  check(rest > 0, 'fullyRefunded')
  return rest
}

export const isRefundReason = (v) => REFUND_REASONS.includes(v)
export const isDeclineReason = (v) => DECLINE_REASONS.includes(v)

/** Refund + tell the patient (outbox refund-sent on the profile channels). → refundPayment result + channels */
export async function refundAndTell(payment, amount, o) {
  const out = await refundPayment(payment, amount, o)
  const patients = await readCollection('patients')
  const patient = patients.find((p) => p.id === payment.patientId) ?? { id: payment.patientId }
  const channels = await notifyPatient(o.auto ? 'refund-auto' : 'refund-sent', patient, { at: o.now, ref: out.refund.id, amountHalalas: amount, invoiceId: payment.invoiceId ?? null })
  return { ...out, channels }
}
export const profileOnly = (list) => list.filter((k) => PROFILE.includes(k))

/** Review N13: ?locale wins; without it, the locale of the page the link came from (Referer /en/…), else Arabic. */
export function localeOf(request, given) {
  if (given === 'en' || given === 'ar') return given
  const ref = request.headers.get('referer') ?? ''
  try { return new URL(ref).pathname.split('/')[1] === 'en' ? 'en' : 'ar' } catch { return 'ar' }
}
