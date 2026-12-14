// Wave 2 seed: Bookings + Cases + Pay at clinic (docs/WAVE2_MAP.md §2, §6, §9.3). Run: node scripts/seed/bookings.mjs
// (or `npm run seed`: core → bookings → schedule). Writes data/seed/{patients,requests,bookings,cases,payments,services,
// serviceRequests,serviceLog}.json. Wave 3 (docs/WAVE3_MAP.md §6) is appended at the END so the PRNG sequence of every
// Wave 2 row (check-in codes, created times) is unchanged; breaks now come from the schedule (scripts/seed/schedule.mjs).
// Figma rows are word for word; rows marked `filled: true` were not drawn and only make the computed numbers match
// the frames (today = 24 bookings at Aziziyah, 14 checked in, 1 no-show, 15 via Nabdi; the Month view counts).
// Patients NEVER carry a phone or e-mail: only the channel mask and `phoneMasked` (brief §7.10).
// Deterministic: same output on every run (seeded PRNG).
import { writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { wave3Catalog } from './lib/services-wave3.mjs'

const out = (name, data) => writeFileSync(`data/seed/${name}.json`, JSON.stringify(data, null, 2) + '\n')
mkdirSync('data/seed', { recursive: true })
const t = (ar, en) => ({ ar, en })
const BRANCH = 'aziziyah'

// mulberry32 — fixed seed so the files never change between runs
let seed = 1448_07_04
const rand = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296
}
const code6 = () => String(100000 + Math.floor(rand() * 900000))

// Hijri Rajab 1448 → Gregorian (1 Rajab = Thu 10 Dec 2026; Fridays 2, 9, 16, 23, 30 Rajab are closed).
const RAJAB_1 = Date.UTC(2026, 11, 10, 12)
const rajab = (d) => new Date(RAJAB_1 + (d - 1) * 86400000).toISOString().slice(0, 10)
const TODAY = rajab(4) // 2026-12-13
const at = (date, hhmm) => `${date}T${hhmm.padStart(5, '0')}:00+03:00`
const plusMin = (iso, m) => {
  const d = new Date(new Date(iso).getTime() + m * 60000 + 3 * 3600000)
  return d.toISOString().slice(0, 19) + '+03:00'
}

// ── Services catalog (approved Nabdi list; Wave 4 Services will own it). min/max = the range the case plan allows.
const S = (id, clinicId, ar, en, durationMin, price, min, max, kind = 'session', group = null, sub = null) =>
  ({ id, branchId: BRANCH, clinicId, name: t(ar, en), durationMin, priceHalalas: price * 100, minHalalas: min * 100, maxHalalas: max * 100, kind, group, sub, approved: true })
const PT = t('علاج طبيعي', 'Physiotherapy')
const services = [
  S('svc-int-visit', 'cl-az-int', 'كشف باطنة', 'Internal medicine visit', 30, 150, 130, 170, 'session', t('الباطنة', 'Internal medicine')),
  S('svc-int-follow', 'cl-az-int', 'مراجعة باطنة', 'Internal med. follow-up', 30, 250, 220, 280, 'session', t('الباطنة', 'Internal medicine')),
  S('svc-ortho-visit', 'cl-az-ortho', 'كشف عظام', 'Orthopaedics visit', 45, 200, 180, 220, 'session', t('العظام', 'Orthopaedics')),
  S('svc-ortho-follow', 'cl-az-ortho', 'مراجعة عظام', 'Orthopaedic follow-up', 20, 150, 140, 170, 'session', t('العظام', 'Orthopaedics'),
    t('د. خالد المطيري · 20 دقيقة', 'Dr. Khalid Al-Mutairi · 20 min')),
  S('svc-peds-visit', 'cl-az-peds', 'كشف أطفال', 'Paediatrics visit', 30, 180, 160, 200, 'session', t('الأطفال', 'Paediatrics')),
  S('svc-peds-vacc', 'cl-az-peds', 'تطعيم أطفال', 'Child vaccination', 30, 120, 100, 130, 'once', t('الأطفال', 'Paediatrics')),
  S('svc-dent-check', 'cl-az-dent', 'كشف أسنان', 'Dental check-up', 45, 150, 130, 170, 'session', t('الأسنان', 'Dental')),
  S('svc-dent-clean', 'cl-az-dent', 'تنظيف أسنان', 'Teeth cleaning', 45, 250, 220, 280, 'session', t('الأسنان', 'Dental')),
  S('svc-dent-filling', 'cl-az-dent', 'حشو أسنان', 'Dental filling', 45, 400, 350, 450, 'session', t('الأسنان', 'Dental')),
  S('svc-dent-ortho', 'cl-az-dent', 'تقويم', 'Orthodontics', 60, 350, 300, 400, 'session', t('الأسنان', 'Dental')),
  S('svc-obgyn-visit', 'cl-az-obgyn', 'كشف نساء وولادة', "Women's health visit", 30, 220, 190, 250, 'session', t('النساء والولادة', "Women's health")),
  S('svc-obgyn-preg', 'cl-az-obgyn', 'متابعة حمل', 'Pregnancy follow-up', 30, 200, 180, 220, 'session', t('النساء والولادة', "Women's health")),
  // Add-service dialog (38:19747): «جلسة علاج طبيعي للركبة «45 دقيقة · 180 ر.س»» + back + post-surgery rehab
  S('svc-pt-knee', 'cl-az-pt', 'جلسة علاج طبيعي للركبة', 'Knee physiotherapy session', 45, 180, 160, 200, 'session', PT, t('علاج طبيعي · 45 دقيقة', 'Physiotherapy · 45 min')),
  S('svc-pt-back', 'cl-az-pt', 'جلسة علاج طبيعي للظهر', 'Back physiotherapy session', 45, 180, 160, 200, 'session', PT, t('علاج طبيعي · 45 دقيقة', 'Physiotherapy · 45 min')),
  S('svc-pt-rehab', 'cl-az-pt', 'تأهيل بعد العمليات', 'Post-surgery rehab', 60, 240, 210, 270, 'session', PT, t('علاج طبيعي · 60 دقيقة', 'Physiotherapy · 60 min')),
  S('svc-rad-knee-mri', 'cl-az-rad', 'رنين مغناطيسي للركبة', 'Knee MRI', 30, 850, 800, 900, 'once', t('أشعة', 'Imaging'), t('أشعة · مرة وحدة', 'Imaging · once')),
]
const SVC = Object.fromEntries(services.map((s) => [s.id, s]))
const filledSvc = new Set(['svc-int-follow', 'svc-dent-check', 'svc-dent-ortho', 'svc-obgyn-visit', 'svc-obgyn-preg', 'svc-peds-vacc'])
for (const s of services) if (filledSvc.has(s.id)) s.filled = true

// ── Doctors (core.mjs users)
const DOC = {
  reem: { id: 'u-rim', clinicId: 'cl-az-int' },
  khalid: { id: 'u-khalid', clinicId: 'cl-az-ortho' },
  fahad: { id: 'u-fahad', clinicId: 'cl-az-peds' },
  nouf: { id: 'u-nouf', clinicId: 'cl-az-dent' },
  majed: { id: 'u-majed', clinicId: 'cl-az-int' },
  haifa: { id: 'u-haifa', clinicId: 'cl-az-obgyn' },
  faisal: { id: 'u-faisal-o', clinicId: 'cl-az-peds' },
}

// ── Patients
const strip = (w) => w.replace(/^ال/, '').replace(/^Al-/, '')
const initialsOf = (name) => {
  const w = name.split(' ')
  return (w[0][0] + strip(w[w.length - 1])[0]).toUpperCase()
}
const patients = []
const usedCodes = new Set(['482916'])
let fileSeq = 212000
const P = (key, ar, en, age, sex, opts = {}) => {
  const fileNo = opts.fileNo ?? String(fileSeq++)
  let nabdiCode = opts.nabdiCode
  if (!nabdiCode) {
    do nabdiCode = code6()
    while (usedCodes.has(nabdiCode))
    usedCodes.add(nabdiCode)
  }
  const last4 = opts.last4 ?? fileNo.slice(-4)
  const row = {
    id: `p-${fileNo}`, fileNo, name: t(ar, en), initials: t(initialsOf(ar), initialsOf(en)),
    age, sex, guardian: Boolean(opts.guardian),
    channels: { sms: true, whatsapp: true, email: Boolean(opts.email), app: opts.app ?? true },
    phoneMasked: `+966 5• ••• ${last4}`,
    nabdiCode, // the patient's Nabdi code (Open case «رمز المريض»); NOT a contact detail
    visits: opts.visits ?? { count: Math.floor(rand() * 4), lastHijri: null },
    insurance: opts.insurance ?? null,
    ...(opts.filled ? { filled: true } : {}),
  }
  patients.push(row)
  PT_BY[key] = row
  return row
}
const PT_BY = {}
// drawn (map §2, §6.2)
P('omar', 'عمر باوزير', 'Omar Bawazir', 34, 'm', { fileNo: '208114', last4: '4821', visits: { count: 3, lastHijri: '1448-05-12' }, insurance: { name: t('بوبا', 'Bupa'), coverPct: 80 } })
P('mohammed', 'محمد القحطاني', 'Mohammed Al-Qahtani', 41, 'm', { fileNo: '211507', nabdiCode: '482916', visits: { count: 2, lastHijri: '1448-06-03' } })
P('lama', 'لمى السبيعي', 'Lama Al-Subaie', 6, 'f', { guardian: true })
P('abdulrahman', 'عبدالرحمن الحربي', 'Abdulrahman Al-Harbi', 47, 'm')
P('hind', 'هند الغامدي', 'Hind Al-Ghamdi', 31, 'f')
P('yousef', 'يوسف الزهراني', 'Yousef Al-Zahrani', 28, 'm', { email: true })
P('noura', 'نورة المالكي', 'Noura Al-Malki', 7, 'f', { guardian: true })
P('turkiB', 'تركي البقمي', 'Turki Al-Buqami', 36, 'm')
P('rayan', 'ريان الشمري', 'Rayan Al-Shammari', 29, 'm')
P('amal', 'أمل الزهراني', 'Amal Al-Zahrani', 33, 'f', { email: true })
P('sultanO', 'سلطان العمري', 'Sultan Al-Omari', 52, 'm', { app: false })
P('joud', 'جود الحارثي', 'Joud Al-Harthi', 2, 'f', { guardian: true })
P('faisal', 'فيصل الدوسري', 'Faisal Al-Dosari', 45, 'm')
P('maha', 'مها العسيري', 'Maha Al-Asiri', 38, 'f')
P('rahaf', 'رهف السلمي', 'Rahaf Al-Sulami', 19, 'f', { email: true })
P('sultanH', 'سلطان الحربي', 'Sultan Al-Harbi', 9, 'm', { guardian: true })
P('ghada', 'غادة الشمري', 'Ghada Al-Shammari', 27, 'f', { email: true })
P('badr', 'بدر الشهراني', 'Badr Al-Shahrani', 58, 'm', { app: false })
P('layan', 'ليان الغامدي', 'Layan Al-Ghamdi', 4, 'f', { guardian: true })
P('sarahZ', 'سارة الزهراني', 'Sarah Al-Zahrani', 42, 'f', { app: false })
P('majedR', 'ماجد الرشيدي', 'Majed Al-Rashidi', 24, 'm')
P('salman', 'سلمان القرني', 'Salman Al-Qarni', 50, 'm', { email: true })
P('abdullah', 'عبدالله الصاعدي', 'Abdullah Al-Saedi', 10, 'm', { guardian: true })
P('dana', 'دانة الفيفي', 'Dana Al-Faifi', 22, 'f', { app: false })
// Week view · Dental clinic (21:8018)
P('turkiO', 'تركي العتيبي', 'Turki Al-Otaibi', 31, 'm')
P('khalidS', 'خالد السهلي', 'Khalid Al-Sahli', 40, 'm')
P('reemQ', 'ريم القرشي', 'Reem Al-Qurashi', 26, 'f', { email: true })
P('saud', 'سعود المري', 'Saud Al-Marri', 35, 'm')
P('haifaO', 'هيفاء العمري', 'Haifa Al-Omari', 16, 'f', { guardian: true })
P('naif', 'نايف الحربي', 'Naif Al-Harbi', 44, 'm')
P('shahad', 'شهد البلوي', 'Shahad Al-Balawi', 23, 'f')
P('waad', 'وعد الجهني', 'Waad Al-Juhani', 14, 'f', { guardian: true })
P('iyad', 'إياد الثبيتي', 'Iyad Al-Thubaiti', 30, 'm', { email: true })
// filled pool (not drawn): adults for internal medicine / women's health, children for paediatrics
const ADULTS = [
  ['عبدالعزيز الشهري', 'Abdulaziz Al-Shehri', 'm'], ['نوف القحطاني', 'Nouf Al-Qahtani', 'f'], ['فهد الدوسري', 'Fahad Al-Dosari', 'm'],
  ['منيرة العتيبي', 'Munira Al-Otaibi', 'f'], ['سعد الغامدي', 'Saad Al-Ghamdi', 'm'], ['أريج المطيري', 'Areej Al-Mutairi', 'f'],
  ['ناصر الشمري', 'Nasser Al-Shammari', 'm'], ['هيا الزهراني', 'Haya Al-Zahrani', 'f'], ['بندر العنزي', 'Bandar Al-Anazi', 'm'],
  ['لطيفة الحربي', 'Latifa Al-Harbi', 'f'], ['ماجد السبيعي', 'Majed Al-Subaie', 'm'], ['ريما القرني', 'Rima Al-Qarni', 'f'],
  ['تركي المالكي', 'Turki Al-Malki', 'm'], ['أسماء الشهراني', 'Asma Al-Shahrani', 'f'], ['خالد العسيري', 'Khalid Al-Asiri', 'm'],
  ['العنود الدوسري', 'Alanoud Al-Dosari', 'f'], ['عادل البقمي', 'Adel Al-Buqami', 'm'], ['جواهر السلمي', 'Jawaher Al-Sulami', 'f'],
  ['مشعل الرشيدي', 'Mishal Al-Rashidi', 'm'], ['بشاير الفيفي', 'Bashayer Al-Faifi', 'f'],
]
const CHILDREN = [
  ['ريان العتيبي', 'Rayan Al-Otaibi', 'm'], ['جنى الشمري', 'Jana Al-Shammari', 'f'], ['حمد القحطاني', 'Hamad Al-Qahtani', 'm'],
  ['لين الحربي', 'Leen Al-Harbi', 'f'], ['عمر الغامدي', 'Omar Al-Ghamdi', 'm'], ['سارة المطيري', 'Sarah Al-Mutairi', 'f'],
  ['يزن الدوسري', 'Yazan Al-Dosari', 'm'], ['تالا الزهراني', 'Tala Al-Zahrani', 'f'],
]
const adultPool = ADULTS.map(([ar, en, sex], i) => P(`a${i}`, ar, en, 20 + Math.floor(rand() * 50), sex, { email: rand() < 0.3, filled: true }))
const childPool = CHILDREN.map(([ar, en, sex], i) => P(`c${i}`, ar, en, 1 + Math.floor(rand() * 11), sex, { guardian: true, filled: true }))
const womenPool = adultPool.filter((p) => p.sex === 'f')

// ── Booking numbers: drawn ones are fixed; the rest come from a pool below them (next new = NB-B-4825).
const DRAWN_NOS = new Set([4772, 4790, 4795, 4801, 4806, 4810, 4813, 4818, 4821, 4822, 4823, 4824])
let poolNo = 4560
const nextNo = () => {
  while (DRAWN_NOS.has(poolNo)) poolNo++
  return `NB-B-${poolNo++}`
}

const bookings = []
/**
 * B({ no, p, doc, date, time, dur, svc, status, channel, payment, price, … }) → booking row (map §9.3).
 * `createdAt`/`requestedAt`: Nabdi bookings were requested 1–3 days before; walk-in / online ones booked then too.
 */
function B(o) {
  const svc = SVC[o.svc]
  const d = DOC[o.doc]
  const startsAt = at(o.date, o.time)
  const id = o.no ? `NB-B-${o.no}` : nextNo()
  const channel = o.channel ?? 'nabdi'
  const createdAt = o.createdAt ?? plusMin(at(o.date, '09:00'), -(24 * 60 * (1 + Math.floor(rand() * 3))) + Math.floor(rand() * 600))
  const by = channel === 'walkin' ? 'u-noura' : null
  const act = channel === 'nabdi'
    ? [{ at: createdAt, type: 'requested', by: null }, { at: plusMin(createdAt, 6), type: 'accepted', by: 'u-noura' }, { at: plusMin(createdAt, 6), type: 'confirmation-sent', by: null, channels: ['sms', 'whatsapp', 'app'] }]
    : [{ at: createdAt, type: 'created', by }]
  const row = {
    id, branchId: BRANCH, requestId: channel === 'nabdi' ? id : null,
    patientId: o.p.id, doctorId: d.id, clinicId: d.clinicId, serviceId: svc.id,
    service: o.service ?? svc.name, durationMin: o.dur ?? svc.durationMin,
    startsAt, priceHalalas: (o.price ?? svc.priceHalalas / 100) * 100, channel, payment: o.payment ?? (channel === 'nabdi' || channel === 'online' ? 'online' : 'clinic'),
    status: o.status ?? 'confirmed', unscheduled: Boolean(o.unscheduled),
    checkInCode: o.code ?? (() => { let c; do c = code6(); while (usedCodes.has(c)); usedCodes.add(c); return c })(),
    checkedInAt: o.checkedInAt ?? null, sessionStartedAt: o.sessionStartedAt ?? null, finishedAt: o.finishedAt ?? null, room: o.room ?? null,
    noShowAt: o.noShowAt ?? null, disputeUntil: o.disputeUntil ?? null, cancelledAt: o.cancelledAt ?? null, rescheduledFrom: o.rescheduledFrom ?? null,
    note: { patient: o.notePatient ?? null, doctor: o.noteDoctor ?? null }, caseId: o.caseId ?? null,
    createdAt, requestedAt: channel === 'nabdi' ? createdAt : null,
    activity: o.activity ?? [...act, ...(o.extraActivity ?? [])],
    ...(o.filled ? { filled: true } : {}),
  }
  bookings.push(row)
  return row
}
// a visit that already happened today / on a past day
const done = (date, time, early = 8, wait = 10, len = 25) => {
  const checkedInAt = plusMin(at(date, time), -early)
  const sessionStartedAt = plusMin(checkedInAt, wait)
  return { status: 'done', checkedInAt, sessionStartedAt, finishedAt: plusMin(sessionStartedAt, len) }
}
const doneActivity = (x, room) => [
  { at: x.checkedInAt, type: 'checked-in', by: 'u-noura' },
  { at: x.sessionStartedAt, type: 'sent-in', by: 'u-noura', room },
  { at: x.finishedAt, type: 'finished', by: 'u-noura' },
]
const withDone = (o, room) => {
  const x = done(o.date, o.time, o.early, o.wait, o.len)
  return { ...o, ...x, extraActivity: doneActivity(x, room) }
}

// ── Today · Sun 4 Rajab (24 at Aziziyah; Day view 21:6900, Check-ins 23:8535, List 18:5994)
const D = TODAY
// Omar Bawazir — Booking detail 27:9252 (own id NB-B-4818, map §2.5)
B({
  no: 4818, p: PT_BY.omar, doc: 'reem', date: D, time: '14:00', svc: 'svc-int-follow', channel: 'nabdi', payment: 'clinic', price: 250,
  code: '482916', createdAt: '2026-12-11T21:12:00+03:00',
  notePatient: t('أبغى أراجع نتيجة تحليل السكر التراكمي، وعندي صداع خفيف من أسبوع.', "I want to go over my HbA1c result, and I've had a mild headache for a week."),
  activity: [
    { at: '2026-12-11T21:12:00+03:00', type: 'requested', by: null },
    { at: '2026-12-11T21:20:00+03:00', type: 'accepted', by: 'u-sarah' },
    { at: '2026-12-11T21:20:00+03:00', type: 'confirmation-sent', by: null, channels: ['sms', 'whatsapp', 'app'] },
    { at: '2026-12-12T14:00:00+03:00', type: 'reminder-sent', by: null, channels: ['sms', 'whatsapp', 'app'] },
  ],
})
// Mohammed Al-Qahtani — in session, room 4, case NB-C-2207 («من 8 دقائق» at 10:40)
B({
  no: 4790, p: PT_BY.mohammed, doc: 'khalid', date: D, time: '10:30', dur: 45, svc: 'svc-ortho-follow', channel: 'nabdi', price: 200,
  status: 'in-session', checkedInAt: at(D, '10:24'), sessionStartedAt: at(D, '10:32'), room: '4', caseId: 'NB-C-2207',
  extraActivity: [{ at: at(D, '10:24'), type: 'checked-in', by: 'u-noura' }, { at: at(D, '10:32'), type: 'sent-in', by: 'u-noura', room: '4' }],
})
B({ no: 4795, p: PT_BY.noura, doc: 'fahad', date: D, time: '11:00', svc: 'svc-peds-visit', channel: 'nabdi', status: 'waiting', checkedInAt: at(D, '10:32'),
  extraActivity: [{ at: at(D, '10:32'), type: 'checked-in', by: 'u-noura' }] })
B({ no: 4772, p: PT_BY.turkiB, doc: 'nouf', date: D, time: '09:00', dur: 45, svc: 'svc-dent-filling', channel: 'nabdi', status: 'no-show',
  noShowAt: at(D, '09:20'), disputeUntil: '2026-12-15T09:20:00+03:00', extraActivity: [{ at: at(D, '09:20'), type: 'no-show', by: 'u-noura' }] })
B(withDone({ p: PT_BY.faisal, doc: 'reem', date: D, time: '09:00', svc: 'svc-int-visit', channel: 'nabdi' }, '1'))
B({ p: PT_BY.maha, doc: 'reem', date: D, time: '10:00', svc: 'svc-int-visit', channel: 'nabdi', status: 'waiting', checkedInAt: at(D, '10:15'),
  extraActivity: [{ at: at(D, '10:15'), type: 'checked-in', by: 'u-noura' }] })
B({ p: PT_BY.rahaf, doc: 'nouf', date: D, time: '10:00', svc: 'svc-dent-ortho', channel: 'online', status: 'in-session',
  checkedInAt: at(D, '09:55'), sessionStartedAt: at(D, '10:05'), room: '2',
  extraActivity: [{ at: at(D, '09:55'), type: 'checked-in', by: 'u-noura' }, { at: at(D, '10:05'), type: 'sent-in', by: 'u-noura', room: '2' }] })
B({ p: PT_BY.sultanH, doc: 'fahad', date: D, time: '10:20', svc: 'svc-peds-visit', channel: 'nabdi' }) // late 20 min → No-show allowed
B({ p: PT_BY.ghada, doc: 'reem', date: D, time: '11:00', svc: 'svc-int-visit', channel: 'online' })
B({ p: PT_BY.badr, doc: 'khalid', date: D, time: '11:30', svc: 'svc-ortho-visit', channel: 'walkin' })
B({ p: PT_BY.layan, doc: 'fahad', date: D, time: '12:30', svc: 'svc-peds-vacc', channel: 'nabdi' })
B({ p: PT_BY.sarahZ, doc: 'reem', date: D, time: '10:35', svc: 'svc-int-visit', channel: 'walkin', unscheduled: true, status: 'waiting',
  checkedInAt: at(D, '10:35'), createdAt: at(D, '10:35'), extraActivity: [{ at: at(D, '10:35'), type: 'checked-in', by: 'u-noura' }] })
B({ p: PT_BY.majedR, doc: 'nouf', date: D, time: '13:00', svc: 'svc-dent-clean', channel: 'nabdi' })
B({ p: PT_BY.salman, doc: 'khalid', date: D, time: '15:00', svc: 'svc-ortho-visit', channel: 'online' })
B({ p: PT_BY.abdullah, doc: 'fahad', date: D, time: '16:30', svc: 'svc-peds-visit', channel: 'nabdi' })
B({ p: PT_BY.dana, doc: 'nouf', date: D, time: '17:00', svc: 'svc-dent-check', channel: 'walkin' })
// filled: 8 morning visits already done (→ 14 checked in, 15 via Nabdi)
;[
  ['reem', '08:00', 'svc-int-visit', 'nabdi', adultPool[0], '1', 12], ['reem', '08:30', 'svc-int-follow', 'online', adultPool[1], '1', 14],
  ['reem', '09:30', 'svc-int-visit', 'nabdi', adultPool[2], '1', 13], ['khalid', '08:00', 'svc-ortho-visit', 'nabdi', adultPool[3], '4', 15],
  ['khalid', '09:00', 'svc-ortho-follow', 'walkin', adultPool[4], '4', 11], ['fahad', '08:30', 'svc-peds-visit', 'nabdi', childPool[0], '3', 12],
  ['fahad', '09:00', 'svc-peds-vacc', 'online', childPool[1], '3', 14], ['nouf', '08:00', 'svc-dent-clean', 'nabdi', adultPool[5], '2', 13],
  // waits chosen so today's average wait (check-in → with the doctor) is the drawn 12 min
].forEach(([doc, time, svc, channel, p, room, wait]) => B(withDone({ p, doc, date: D, time, svc, channel, wait, filled: true }, room)))

// ── List rows for 5–6 Rajab (18:5994) + the Week view · Dental clinic, 5–10 Rajab (21:8018)
B({ no: 4810, p: PT_BY.rayan, doc: 'reem', date: rajab(5), time: '10:00', svc: 'svc-int-visit', channel: 'nabdi' })
B({ no: 4813, p: PT_BY.amal, doc: 'nouf', date: rajab(5), time: '13:00', svc: 'svc-dent-clean', channel: 'online' })
B({ no: 4801, p: PT_BY.sultanO, doc: 'khalid', date: rajab(6), time: '09:30', svc: 'svc-ortho-visit', channel: 'walkin', status: 'cancelled',
  cancelledAt: '2026-12-12T16:10:00+03:00', extraActivity: [{ at: '2026-12-12T16:10:00+03:00', type: 'cancelled', by: 'u-noura' }] })
B({ no: 4806, p: PT_BY.joud, doc: 'fahad', date: rajab(6), time: '17:00', svc: 'svc-peds-vacc', channel: 'nabdi', status: 'rescheduled',
  rescheduledFrom: at(rajab(6), '16:00'), extraActivity: [{ at: '2026-12-12T11:05:00+03:00', type: 'rescheduled', by: 'u-noura', from: at(rajab(6), '16:00') }] })
// New booking step 4 (29:9824): with Dr. Reem on Mon 5 Rajab, 10:00 (Rayan) and 5:30 PM are booked
B({ p: adultPool[6], doc: 'reem', date: rajab(5), time: '17:30', svc: 'svc-int-follow', channel: 'walkin', filled: true })
B({ p: PT_BY.turkiO, doc: 'nouf', date: rajab(5), time: '10:00', svc: 'svc-dent-check', channel: 'nabdi' })
B({ p: PT_BY.khalidS, doc: 'nouf', date: rajab(6), time: '09:00', svc: 'svc-dent-filling', channel: 'nabdi' })
B({ p: PT_BY.reemQ, doc: 'nouf', date: rajab(6), time: '11:00', svc: 'svc-dent-clean', channel: 'online' })
B({ p: PT_BY.saud, doc: 'nouf', date: rajab(6), time: '16:00', svc: 'svc-dent-check', channel: 'walkin' })
B({ p: PT_BY.haifaO, doc: 'nouf', date: rajab(7), time: '14:00', svc: 'svc-dent-ortho', channel: 'nabdi' })
B({ p: PT_BY.naif, doc: 'nouf', date: rajab(8), time: '09:00', svc: 'svc-dent-filling', channel: 'nabdi' })
B({ p: PT_BY.shahad, doc: 'nouf', date: rajab(8), time: '12:00', svc: 'svc-dent-clean', channel: 'online' })
B({ p: PT_BY.waad, doc: 'nouf', date: rajab(10), time: '10:00', svc: 'svc-dent-ortho', channel: 'nabdi' })
B({ p: PT_BY.iyad, doc: 'nouf', date: rajab(10), time: '15:00', svc: 'svc-dent-check', channel: 'walkin' })

// ── Month view (22:7990, All clinics): fill the other days up to the drawn counts with the doctors not drawn
// (Dr. Majed · internal, Dr. Haifa · women's health, Dr. Faisal · paediatrics), so the Day / Week frames stay as drawn.
// Today is computed (24, not the drawn 18). Count = bookings that hold a slot (cancelled excluded).
const MONTH = { 1: 14, 3: 11, 5: 9, 6: 12, 7: 15, 8: 11, 10: 6, 11: 16, 12: 13, 13: 14, 14: 10, 15: 12, 17: 4, 18: 9, 19: 7, 20: 5, 21: 6, 22: 3, 24: 2, 25: 4, 26: 3, 27: 1 }
const FILL_DOCS = [
  ['majed', ['svc-int-visit', 'svc-int-follow'], adultPool],
  ['haifa', ['svc-obgyn-visit', 'svc-obgyn-preg'], womenPool],
  ['faisal', ['svc-peds-visit', 'svc-peds-vacc'], childPool],
]
const CHANNEL_CYCLE = ['nabdi', 'nabdi', 'online', 'nabdi', 'walkin', 'nabdi', 'online', 'nabdi', 'nabdi', 'online', 'walkin', 'nabdi']
const holds = (b) => b.status !== 'cancelled'
let fillIdx = 0
for (const [dayStr, target] of Object.entries(MONTH)) {
  const day = Number(dayStr)
  const date = rajab(day)
  const have = bookings.filter((b) => holds(b) && b.startsAt.startsWith(date)).length
  const past = date < TODAY
  for (let i = 0; i < target - have; i++) {
    const [doc, svcs, pool] = FILL_DOCS[i % 3]
    const slot = Math.floor(i / 3) // 0.. → 9:00, 9:30, …
    const mins = 9 * 60 + slot * 30 + (slot >= 6 ? 60 : 0) // skip 12:00–13:00
    const time = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
    const p = pool[fillIdx % pool.length]
    const channel = CHANNEL_CYCLE[fillIdx % CHANNEL_CYCLE.length]
    fillIdx++
    const o = { p, doc, date, time, svc: svcs[i % 2], channel, filled: true }
    if (past && i === 0 && day === 1) {
      const t0 = at(date, time)
      B({ ...o, status: 'no-show', noShowAt: plusMin(t0, 20), disputeUntil: plusMin(t0, 20 + 48 * 60), extraActivity: [{ at: plusMin(t0, 20), type: 'no-show', by: 'u-noura' }] })
    } else if (past) B(withDone({ ...o, wait: 15 }, null)) // yesterday's average wait 15 min («أقل من أمس بـ 3 دقائق»)
    else B(o)
  }
}
bookings.sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.doctorId.localeCompare(b.doctorId))

// ── New requests (17:5975): exactly 4 awaiting a reply, createdAt so the drawn countdowns show at 10:40:00 (map §5.1)
const R = (no, p, doc, svc, date, time, price, payment, createdAt) => {
  const d = DOC[doc]
  let checkInCode
  do checkInCode = code6(); while (usedCodes.has(checkInCode))
  usedCodes.add(checkInCode)
  return {
    id: `NB-B-${no}`, branchId: BRANCH, patientId: p.id, doctorId: d.id, clinicId: d.clinicId, serviceId: svc,
    service: SVC[svc].name, durationMin: SVC[svc].durationMin, startsAt: at(date, time), priceHalalas: price * 100,
    channel: 'nabdi', payment, createdAt, status: 'awaiting-reply', decline: null, repliedBy: null, repliedAt: null,
    checkInCode, // becomes the booking's code on accept
    note: null,
  }
}
const requests = [
  R(4823, PT_BY.lama, 'fahad', 'svc-peds-visit', D, '18:30', 180, 'online', at(D, '10:28').replace(':00+', ':05+')),
  R(4822, PT_BY.abdulrahman, 'khalid', 'svc-ortho-visit', rajab(5), '09:30', 200, 'online', at(D, '10:33').replace(':00+', ':15+')),
  R(4821, PT_BY.hind, 'reem', 'svc-int-visit', D, '16:00', 150, 'online', at(D, '10:37').replace(':00+', ':40+')),
  R(4824, PT_BY.yousef, 'nouf', 'svc-dent-clean', rajab(7), '11:00', 250, 'clinic', at(D, '10:39').replace(':00+', ':20+')),
]

// ── Case NB-C-2207 (37:18044) — Mohammed, Dr. Khalid, draft, 3 lines with the approved ranges
const line = (id, svc, qty, price) => ({
  id, serviceId: svc, name: SVC[svc].name, sub: SVC[svc].sub, qty, priceHalalas: price * 100, minHalalas: SVC[svc].minHalalas, maxHalalas: SVC[svc].maxHalalas,
})
const cases = [{
  id: 'NB-C-2207', branchId: BRANCH, bookingId: 'NB-B-4790', patientId: PT_BY.mohammed.id, doctorId: 'u-khalid', clinicId: 'cl-az-ortho',
  openedAt: at(D, '10:34'), openedBy: 'u-khalid', consultationPaidVia: 'nabdi', status: 'draft', version: 1,
  notes: {
    complaint: t('ألم في الركبة اليمين من 3 أسابيع، يزيد مع الدرج والجلوس الطويل.', 'Right knee pain for 3 weeks, worse on stairs and after long sitting.'),
    diagnosis: t('التهاب خفيف في وتر الرضفة، ونحتاج رنين نتأكد ما فيه تمزق.', 'Mild patellar tendinitis; MRI to rule out a tear.'),
  },
  lines: [line('l1', 'svc-pt-knee', 8, 180), line('l2', 'svc-rad-knee-mri', 1, 850), line('l3', 'svc-ortho-follow', 2, 150)],
  channels: { app: true, sms: true, whatsapp: true, email: false },
  timeline: [], sentAt: null, paidAt: null, paymentId: 'NB-P-5531', updatedAt: at(D, '10:38'), updatedBy: 'u-khalid',
}]

// ── Payment code NB-P-5531 (37:21237): live, issued 10:39:42 → «ينتهي بعد 9:42» at 10:40:00
const payments = [{
  id: 'NB-P-5531', branchId: BRANCH, caseId: 'NB-C-2207', patientId: PT_BY.mohammed.id, amountHalalas: 259000, channel: 'nabdi',
  payment: 'online', method: null, code: { token: 'nbp-5531-7f3k2q', issuedAt: '2026-12-13T10:39:42+03:00' }, status: 'pending',
  receivedBy: null, paidAt: null, invoiceId: null, breakdown: null, createdAt: '2026-12-13T10:39:42+03:00',
}]

// ── Wave 3 (docs/WAVE3_MAP.md §6.1, §6.4; WAVE3_PLUMBING.md). Everything below runs after the Wave 2 rows.
// LV-1 · Dr. Nouf's annual leave 11–13 Rajab (20–22 Dec) affects 6 bookings: 3 drawn patients (new rows) + 3 filled.
// The 6 rows REPLACE filled bookings of Dr. Faisal / Dr. Haifa on those days (same ids, codes, channels), so the
// Month view counts (map Wave 2 §6) stay as drawn. Every time sits inside the cover dentist's shift (Dr. Ahmed
// Al-Shahrani: Sun morning, Mon evening, Tue morning), so «ننقلها» can move all 6.
P('rayanG', 'ريان الغامدي', 'Rayan Al-Ghamdi', 30, 'm')
P('lamaZ', 'لمى الزهراني', 'Lama Al-Zahrani', 27, 'f', { email: true })
P('yazanS', 'يزن الشمري', 'Yazan Al-Shammari', 35, 'm')
const LV1 = [
  ['2026-12-20', '09:00', PT_BY.rayanG, 'svc-dent-clean'],
  ['2026-12-20', '10:30', PT_BY.lamaZ, 'svc-dent-check'],
  ['2026-12-20', '11:30', adultPool[7], 'svc-dent-filling'],
  ['2026-12-21', '15:00', adultPool[9], 'svc-dent-check'],
  ['2026-12-21', '16:00', PT_BY.yazanS, 'svc-dent-clean'],
  ['2026-12-22', '09:30', adultPool[11], 'svc-dent-filling'],
]
const taken = new Set()
for (const [date, time, p, svcId] of LV1) {
  const b = bookings.find((x) => x.filled && !taken.has(x.id) && x.startsAt.startsWith(date) && ['u-faisal-o', 'u-haifa'].includes(x.doctorId) && x.status === 'confirmed')
  if (!b) throw new Error(`LV-1: no filled booking to reuse on ${date}`)
  taken.add(b.id)
  const svc = SVC[svcId]
  Object.assign(b, { patientId: p.id, doctorId: 'u-nouf', clinicId: 'cl-az-dent', serviceId: svc.id, service: svc.name, durationMin: svc.durationMin, priceHalalas: svc.priceHalalas, startsAt: at(date, time) })
}
// LV-3 · Dr. Reem's approved annual leave 18–22 Rajab (27–31 Dec): 9 bookings moved to Dr. Majed Al-Otaibi (same
// clinic, D1; Figma says Dr. Nouf). They are the first 9 of Dr. Majed's filled bookings on those days, with a `moved`
// activity row (from u-rim) + the channels the patients were told on.
const LV3_AT = '2026-12-09T12:30:00+03:00'
const lv3 = bookings.filter((b) => b.doctorId === 'u-majed' && b.startsAt >= '2026-12-27' && b.startsAt < '2027-01-01' && b.status === 'confirmed').slice(0, 9)
if (lv3.length !== 9) throw new Error('LV-3: expected 9 bookings of Dr. Majed on 27–31 Dec')
const ptById = Object.fromEntries(patients.map((p) => [p.id, p]))
for (const b of lv3) {
  const channels = ['sms', 'whatsapp', 'app'].filter((k) => ptById[b.patientId].channels[k])
  b.activity = [...b.activity, { at: LV3_AT, type: 'moved', by: 'u-sarah', from: 'u-rim', to: 'u-majed', leaveId: 'LV-3', channels }]
}
bookings.sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.doctorId.localeCompare(b.doctorId))

// Services & prices catalog (D7, D8): file B owns list prices / durations; stored booking prices are untouched.
const catalog = wave3Catalog(services)

out('services', catalog.services)
out('serviceRequests', catalog.serviceRequests)
out('serviceLog', catalog.serviceLog)
out('patients', patients)
out('bookings', bookings)
out('requests', requests)
out('cases', cases)
out('payments', payments)
rmSync('data/seed/breaks.json', { force: true }) // Wave 3: breaks come from the schedule (working-day break)
const today = bookings.filter((b) => b.startsAt.startsWith(TODAY))
console.log(`bookings seed written: ${patients.length} patients · ${bookings.length} bookings (today ${today.length}, ` +
  `checked in ${today.filter((b) => b.checkedInAt).length}, no-show ${today.filter((b) => b.status === 'no-show').length}, ` +
  `nabdi ${today.filter((b) => b.channel === 'nabdi').length}) · ${requests.length} requests · ${catalog.services.length} services`)
