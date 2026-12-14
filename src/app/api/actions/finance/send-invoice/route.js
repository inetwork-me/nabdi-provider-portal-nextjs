import { actionRoute } from '@/lib/server/actions'
import { patchRow } from '@/lib/server/booking-actions'
import { readCollection } from '@/lib/server/store'
import { notifyPatient } from '@/lib/server/homecare-actions'
import { findInvoice, invoiceChannels, profileOnly } from '@/lib/server/finance-actions'

/**
 * POST { id, channels[] } (flow invoices) — Send invoice dialog / shared Send-to-patient block (map §7.3, D19).
 * Channels: sms · whatsapp · email · app · print; each must be on the patient's profile (422 noChannel { channel }),
 * at least one (422 nothingSelected), never the app alone (422 appOnly). Re-sending on a channel is allowed.
 * The patient is told on the picked profile channels (outbox invoice-sent; print = printed at the desk, no message).
 * → { invoice, sent: { at, channels } }
 */
export const POST = actionRoute('invoices', async ({ body, now, branchIds, user }) => {
  const { invoice } = await findInvoice(body.id, branchIds)
  const patients = await readCollection('patients')
  const patient = patients.find((p) => p.id === invoice.patientId) ?? { id: invoice.patientId, channels: {} }
  const channels = invoiceChannels(body.channels, patient)
  const send = profileOnly(channels)
  if (send.length) await notifyPatient('invoice-sent', patient, { at: now, ref: invoice.id, channels: send, invoiceId: invoice.id })
  const sent = { at: now, channels, by: user.id }
  const next = await patchRow('invoices', invoice.id, (i) => ({ ...i, sends: [...(i.sends ?? []), sent] }))
  return { invoice: { id: next.id, sends: next.sends }, sent: { at: now, channels } }
}, { module: 'finance' })
