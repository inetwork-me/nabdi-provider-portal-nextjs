// Wave 3 seed: Schedule & availability (docs/WAVE3_MAP.md §6.1, §9.4; decisions in docs/WAVE3_PLUMBING.md).
// Run after core + bookings (`npm run seed`). Writes data/seed/{schedules,specialHours,shifts,bookingRules,leaves,
// holidays,outbox}.json. Figma rows are word for word; Malaz → Al Naseem (D2). Deterministic (no PRNG).
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'

const out = (name, data) => writeFileSync(`data/seed/${name}.json`, JSON.stringify(data, null, 2) + '\n')
const read = (name) => JSON.parse(readFileSync(`data/seed/${name}.json`, 'utf8'))
mkdirSync('data/seed', { recursive: true })
const t = (ar, en) => ({ ar, en })
const at = (date, hhmm) => `${date}T${hhmm}:00+03:00`
const DAY = 86400000
const addDays = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10)
const weekday = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay()
const SETUP = at('2026-09-01', '09:00')

// ── Working days (Working days 2005:508): Aziziyah as drawn; Naseem / Sharaie not drawn → same pattern (map §6.1).
const WEEK = [
  { weekday: 0, open: true, from: '08:00', to: '22:00', breakAt: '13:00', breakMin: 30, capacityPerHour: 3 },
  { weekday: 1, open: true, from: '08:00', to: '22:00', breakAt: '13:00', breakMin: 30, capacityPerHour: 3 },
  { weekday: 2, open: true, from: '08:00', to: '22:00', breakAt: '13:00', breakMin: 30, capacityPerHour: 3 },
  { weekday: 3, open: true, from: '08:00', to: '22:00', breakAt: '13:00', breakMin: 30, capacityPerHour: 3 },
  { weekday: 4, open: true, from: '08:00', to: '16:00', breakAt: null, breakMin: 30, capacityPerHour: 2 },
  { weekday: 5, open: false, from: '08:00', to: '16:00', breakAt: null, breakMin: 30, capacityPerHour: 2 }, // closed; last values kept for «switch on»
  { weekday: 6, open: true, from: '16:00', to: '22:00', breakAt: null, breakMin: 30, capacityPerHour: 2 },
]
const BRANCHES = ['aziziyah', 'naseem', 'sharaie']
out('schedules', BRANCHES.map((b) => ({ id: `wd-${b}`, branchId: b, days: WEEK.map((d) => ({ ...d })), updatedAt: SETUP, updatedBy: 'u-sarah', ...(b === 'aziziyah' ? {} : { filled: true }) })))

// ── Special hours: Ramadan 1–29 Ramadan 1448 = 2027-02-08 → 2027-03-08 (Umm al-Qura, verified), 8:00 PM → 2:00 AM.
out('specialHours', [{
  id: 'SH-1', branchId: 'aziziyah', name: t('ساعات رمضان', 'Ramadan hours'), from: '2027-02-08', to: '2027-03-08',
  opens: '20:00', closes: '02:00', overnight: true, capacityPerHour: 2, sameEveryDay: true, createdBy: 'u-sarah', createdAt: at('2026-11-30', '10:00'),
}])

// ── Booking rules (Booking rules 2008:2756). Channels are NOT here: branches[].channelsOff (D11).
const RULES = {
  slotMin: 20, bufferMin: 5, clinicSlotMin: { 'cl-az-dent': 40, 'cl-az-derm': 15 }, windowDays: 30, minNoticeMin: 120,
  sameDay: true, waitlist: true, noShowAfterMin: 15, autoRelease: true, blockAfterNoShows: { on: false, count: 3 },
  freeCancelHours: 6, lateFeeHalalas: 5000,
  policy: t('تقدر تلغي أو تغيّر موعدك مجانًا لين 6 ساعات قبله. بعدها ناخذ 50 ريال رسوم.', 'You can cancel or change for free until 6 hours before. After that a SAR 50 fee applies.'),
  confirm: 'auto', reviewReplyMin: 30,
  reminders: [{ before: 'P1D', channel: 'sms' }, { before: 'PT2H', channel: 'whatsapp' }],
}
const NASEEM_SLOT = { 'cl-na-dent': 40, 'cl-na-derm': 15 }
const SHARAIE_SLOT = { 'cl-sh-dent': 40, 'cl-sh-derm': 15 }
out('bookingRules', BRANCHES.map((b) => ({
  id: `rules-${b}`, branchId: b, ...RULES,
  clinicSlotMin: b === 'aziziyah' ? RULES.clinicSlotMin : b === 'naseem' ? NASEEM_SLOT : SHARAIE_SLOT,
  updatedAt: SETUP, updatedBy: 'u-sarah', ...(b === 'aziziyah' ? {} : { filled: true }),
})))

// ── Shifts (Staff schedules 2007:1324). Presets: morning 08:00–16:00 · evening 14:00–22:00 · Saturday evening 16:00–22:00.
// Seeded every week from Sun 6 Dec (previous week, for «انسخ الأسبوع اللي قبل») to Sat 16 Jan (covers the 30-day
// booking window); the week of 17 Jan is empty (Staff schedules Empty state demo). Fri closed for everyone.
const M = 'M'
const E = 'E'
const OFF = null
const PATTERN = {
  //            Sun  Mon  Tue  Wed  Thu  Fri  Sat
  'u-rim': [M, M, M, M, M, OFF, OFF], // drawn: Sat «راحة»
  'u-fahad': [M, E, E, E, M, OFF, E], // drawn Sun = sick leave (D4 moves it to Mon 14 Dec); Sun filled as morning (his Wave 2 day)
  'u-nouf': [M, M, M, M, M, OFF, E],
  'u-khalid': [E, E, E, E, M, OFF, E],
  'u-mona': [M, M, M, M, M, OFF, E],
  'u-abdullah-h': [M, M, M, M, M, OFF, E],
  // filled (not drawn): every doctor who takes bookings at Aziziyah needs shifts, or New booking offers nothing
  'u-majed': [M, M, M, M, M, OFF, E],
  'u-faisal-o': [M, M, M, M, M, OFF, E],
  'u-haifa': [M, M, M, M, M, OFF, OFF],
  'u-ahmed': [M, E, M, E, M, OFF, E],
  'u-sultan': [OFF, OFF, OFF, OFF, OFF, OFF, E], // Service detail: «السبت · 4:00 م إلى 10:00 م»
}
const FILLED_STAFF = new Set(['u-majed', 'u-faisal-o', 'u-haifa', 'u-ahmed', 'u-sultan'])
const users = read('users')
const room = Object.fromEntries(users.map((u) => [u.id, u.room ?? null]))
const shifts = []
let seq = 1
const shiftRow = (staffId, branchId, date, kind, from, to, extra = {}) => ({
  id: `SF-${String(seq++).padStart(4, '0')}`, branchId, staffId, date, kind, from, to, room: room[staffId] ?? null,
  repeatId: extra.repeatId ?? null, createdBy: 'u-sarah', createdAt: extra.createdAt ?? at('2026-12-03', '09:00'),
  ...(FILLED_STAFF.has(staffId) ? { filled: true } : {}),
})
const FIRST = '2026-12-06'
const LAST = '2027-01-16'
for (let d = FIRST; d <= LAST; d = addDays(d, 1)) {
  const wd = weekday(d)
  for (const [staffId, week] of Object.entries(PATTERN)) {
    const k = week[wd]
    if (!k) continue
    if (k === M) shifts.push(shiftRow(staffId, 'aziziyah', d, 'morning', '08:00', '16:00', { repeatId: `RP-${staffId}` }))
    else shifts.push(shiftRow(staffId, 'aziziyah', d, 'evening', wd === 6 ? '16:00' : '14:00', '22:00', { repeatId: `RP-${staffId}` }))
  }
}
// The drawn conflict: Dr. Khalid also works Al Naseem (Figma «فرع الملز», D2) Tue 6 Rajab 16:00–22:00 (Aziziyah evening 14:00–22:00).
shifts.push(shiftRow('u-khalid', 'naseem', '2026-12-15', 'custom', '16:00', '22:00', { createdAt: at('2026-12-12', '18:20') }))
out('shifts', shifts)

// ── Leave (Leave & holidays 2011:2549). LV-4 = D4 Option B: Fahad's sick leave on Mon 5 Rajab (14 Dec), «ما فيه مواعيد».
const bookings = read('bookings')
const lv3 = bookings.filter((b) => (b.activity ?? []).some((a) => a.type === 'moved' && a.leaveId === 'LV-3')).map((b) => b.id)
const fahadMon = bookings.filter((b) => b.doctorId === 'u-fahad' && b.startsAt.startsWith('2026-12-14'))
if (fahadMon.length) throw new Error('D4: Dr. Fahad must have no bookings on 14 Dec')
const leave = (o) => ({
  id: o.id, branchId: 'aziziyah', staffId: o.staffId, type: o.type, from: o.from, to: o.to, fromTime: null,
  reason: o.reason ?? null, note: o.note ?? null, submittedAt: o.submittedAt, via: o.via ?? 'portal', requestedBy: o.requestedBy ?? o.staffId,
  status: o.status, decidedBy: o.decidedBy ?? null, decidedAt: o.decidedAt ?? null, declineReason: null,
  handling: o.handling ?? null, coverId: o.coverId ?? null, affectedIds: o.affectedIds ?? [], movedCount: o.movedCount ?? 0,
})
out('leaves', [
  leave({ id: 'LV-1', staffId: 'u-nouf', type: 'annual', from: '2026-12-20', to: '2026-12-22', reason: t('ظرف عائلي', 'Family matter'),
    submittedAt: at('2026-12-11', '20:15'), via: 'app', status: 'pending' }),
  leave({ id: 'LV-2', staffId: 'u-mona', type: 'emergency', from: '2027-01-03', to: '2027-01-03', note: t('موعد بالمستشفى الصبح', 'Hospital appointment in the morning'),
    submittedAt: at('2026-12-13', '09:10'), status: 'pending' }),
  leave({ id: 'LV-3', staffId: 'u-rim', type: 'annual', from: '2026-12-27', to: '2026-12-31', submittedAt: at('2026-12-07', '11:00'), via: 'app',
    status: 'approved', decidedBy: 'u-sarah', decidedAt: at('2026-12-09', '12:30'), handling: 'move', coverId: 'u-majed', affectedIds: lv3, movedCount: lv3.length }),
  leave({ id: 'LV-4', staffId: 'u-fahad', type: 'sick', from: '2026-12-14', to: '2026-12-14', submittedAt: at('2026-12-13', '07:40'), via: 'app',
    status: 'approved', decidedBy: 'u-sarah', decidedAt: at('2026-12-13', '08:05') }),
  // 2 Jumada II 1448 = 2026-11-12 (Umm al-Qura; the map's «≈ 13 Nov» was an estimate)
  leave({ id: 'LV-5', staffId: 'u-rim', type: 'sick', from: '2026-11-12', to: '2026-11-12', submittedAt: at('2026-11-12', '07:30'), via: 'app',
    status: 'approved', decidedBy: 'u-sarah', decidedAt: at('2026-11-12', '08:00') }),
])

// ── Public holidays 1448 (2011:2549 cards), all branches. Umm al-Qura: 1 Shawwal = 2027-03-09, 9 Dhu al-Hijjah = 2027-05-15.
// Founding Day is a Gregorian anniversary (22 Feb) = 15 Ramadan 1448 ✓.
out('holidays', [
  { id: 'HD-1', name: t('يوم التأسيس', 'Founding Day'), from: '2027-02-22', to: '2027-02-22', branchIds: 'all', mode: 'closed', shortHours: null, erOpen: false, createdBy: 'u-sarah', createdAt: SETUP },
  { id: 'HD-2', name: t('عيد الفطر', 'Eid al-Fitr'), from: '2027-03-09', to: '2027-03-12', branchIds: 'all', mode: 'closed', shortHours: null, erOpen: true, createdBy: 'u-sarah', createdAt: SETUP },
  // Short hours are not drawn (map §3.4 UNSURE): 8:00 AM – 2:00 PM filled.
  { id: 'HD-3', name: t('عيد الأضحى', 'Eid al-Adha'), from: '2027-05-15', to: '2027-05-19', branchIds: 'all', mode: 'short', shortHours: { from: '08:00', to: '14:00' }, erOpen: false, createdBy: 'u-sarah', createdAt: SETUP },
])

// ── Outbox: mock messages the server "sent" (patients told about moved bookings, managers told about a cancelled
// shift, requesters told about a declined leave). Never served by /api/<collection>; holds ids only, no contacts.
out('outbox', lv3.map((id, i) => ({
  id: `OB-${String(i + 1).padStart(4, '0')}`, at: at('2026-12-09', '12:30'), kind: 'booking-moved', ref: id, leaveId: 'LV-3',
  to: { patientId: bookings.find((b) => b.id === id).patientId }, channels: bookings.find((b) => b.id === id).activity.at(-1).channels,
})))

console.log(`schedule seed written: ${shifts.length} shifts (${FIRST} → ${LAST}) · 5 leaves (LV-3 moved ${lv3.length}) · 3 holidays · rules + working days × ${BRANCHES.length} branches`)
