import { readCollection } from '@/lib/server/store'
import { bookingRoute, check, findScoped, patchRow, clientRow } from '@/lib/server/booking-actions'
import { activity, allowedChannels } from '@/lib/domain/bookings'

/**
 * POST { id, channels: ['sms','whatsapp','email','app'] } → «أرسل التفاصيل» on the Booking detail (flow new-booking).
 * Only channels the patient has a contact for are kept ('print' is the browser's job); none left → 422 noChannel.
 * → { booking, channels } (build the toast body from `channels`).
 */
export const POST = bookingRoute('new-booking', async ({ body, now, branchIds, user }) => {
  check(Array.isArray(body.channels) && body.channels.length <= 5)
  const b = await findScoped('bookings', body.id, branchIds)
  const patients = await readCollection('patients')
  const channels = allowedChannels(body.channels, patients.find((p) => p.id === b.patientId)?.channels)
  check(channels.length > 0, 'noChannel')
  const booking = await patchRow('bookings', b.id, (x) => ({ ...x, activity: [...x.activity, activity('details-sent', now, user.id, { channels })] }))
  return { booking: clientRow(booking), channels }
})
