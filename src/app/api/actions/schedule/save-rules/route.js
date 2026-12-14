import { actionRoute } from '@/lib/server/actions'
import { check, patchRow, insertRow } from '@/lib/server/booking-actions'
import { branchOf, isText, cleanText } from '@/lib/server/schedule-actions'
import { readCollection, updateCollection } from '@/lib/server/store'
import { RULE_OPTIONS } from '@/lib/domain/availability'

const CHANNELS = ['nabdi', 'online', 'walkin']
const REMINDER_BEFORE = ['P1D', 'PT2H', 'PT1H', 'P2D']
const REMINDER_CHANNELS = ['sms', 'whatsapp', 'app', 'email']
const bool = (v) => typeof v === 'boolean'
const opt = (key, v) => RULE_OPTIONS[key].includes(v)

/**
 * POST { branchId?, rules: { slotMin, bufferMin, windowDays, minNoticeMin, sameDay, waitlist, noShowAfterMin,
 *        autoRelease, blockAfterNoShows: { on, count }, freeCancelHours, lateFeeHalalas, policy: string|{ar,en},
 *        confirm: 'auto'|'review', reminders?: [{ before, channel }] }, channels: { nabdi, online, walkin } }
 * → save the Booking rules tab (flow slot-rules, admin). Values must be from RULE_OPTIONS (domain/availability).
 * Channels write branches[].channelsOff (D11: one source with Settings › Booking channels); at least one stays on
 * (422 noChannel). Clinic overrides are saved by save-clinic-slot. → { rules, channels } (toast T3).
 */
export const POST = actionRoute('slot-rules', async ({ body, s, now, user }) => {
  const branchId = branchOf(s, body.branchId)
  const r = body.rules ?? {}
  check(opt('slotMin', r.slotMin) && opt('bufferMin', r.bufferMin) && opt('windowDays', r.windowDays) && opt('minNoticeMin', r.minNoticeMin))
  check(opt('noShowAfterMin', r.noShowAfterMin) && opt('freeCancelHours', r.freeCancelHours) && opt('confirm', r.confirm))
  check(bool(r.sameDay) && bool(r.waitlist) && bool(r.autoRelease))
  check(r.blockAfterNoShows && bool(r.blockAfterNoShows.on) && opt('blockAfterNoShows', r.blockAfterNoShows.count))
  check(Number.isInteger(r.lateFeeHalalas) && r.lateFeeHalalas >= 0 && r.lateFeeHalalas <= 100000)
  check(isText(r.policy, { max: 500 }))
  const reminders = r.reminders ?? null
  if (reminders) check(Array.isArray(reminders) && reminders.length <= 4 && reminders.every((x) => REMINDER_BEFORE.includes(x?.before) && REMINDER_CHANNELS.includes(x?.channel)))
  const ch = body.channels ?? {}
  check(CHANNELS.every((k) => bool(ch[k])))
  check(CHANNELS.some((k) => ch[k]), 'noChannel')
  const fields = {
    slotMin: r.slotMin, bufferMin: r.bufferMin, windowDays: r.windowDays, minNoticeMin: r.minNoticeMin, sameDay: r.sameDay, waitlist: r.waitlist,
    noShowAfterMin: r.noShowAfterMin, autoRelease: r.autoRelease, blockAfterNoShows: { on: r.blockAfterNoShows.on, count: r.blockAfterNoShows.count },
    freeCancelHours: r.freeCancelHours, lateFeeHalalas: r.lateFeeHalalas, policy: cleanText(r.policy), confirm: r.confirm,
    ...(reminders ? { reminders } : {}), updatedAt: now, updatedBy: user.id,
  }
  const all = await readCollection('bookingRules')
  const old = all.find((x) => x.branchId === branchId)
  const rules = old
    ? await patchRow('bookingRules', old.id, (x) => ({ ...x, ...fields }))
    : await insertRow('bookingRules', { id: `rules-${branchId}`, branchId, clinicSlotMin: {}, reviewReplyMin: 30, reminders: [], ...fields })
  const channelsOff = CHANNELS.filter((k) => !ch[k])
  await updateCollection('branches', (rows) => rows.map((b) => (b.id === branchId ? { ...b, channelsOff } : b)))
  return { rules, channels: { nabdi: ch.nabdi, online: ch.online, walkin: ch.walkin } }
}, { module: 'schedule' })
