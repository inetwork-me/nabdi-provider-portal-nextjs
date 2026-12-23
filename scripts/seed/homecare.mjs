// Wave 4 seed: Home care (docs/WAVE4_MAP.md §5, §6; lead decisions D1–D17 in docs/WAVE4_PLUMBING.md).
// Run after core → bookings → schedule (`npm run seed`). Writes data/seed/{districts,practitioners,visits,carePlans}.json,
// appends the 15 home-care patients to patients.json (and a district on the 8 Wave 2 patients the filled visits use),
// and appends the 4821 tracking-link row to outbox.json. Deterministic (no PRNG; codes from a fixed LCG).
// Figma B rows are word for word; rows marked `filled: true` were not drawn. Patients never carry contacts: only the
// channel availability (brief §7.10). Every count on the pages is computed from these rows (D3), never hard-coded.
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'

const out = (name, data) => writeFileSync(`data/seed/${name}.json`, JSON.stringify(data, null, 2) + '\n')
const read = (name) => JSON.parse(readFileSync(`data/seed/${name}.json`, 'utf8'))
mkdirSync('data/seed', { recursive: true })
const t = (ar, en) => ({ ar, en })
const BRANCH = 'aziziyah'
const DAY = 86400000
const addDays = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10)
const at = (date, hhmm) => `${date}T${hhmm}:00+03:00`
const toMin = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))
const fromMin = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`

// ── Hijri (Umm al-Qura) via Intl, so the Jumada II dates follow the real month length (map §6.4: generate them).
const hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' })
const toHijri = (iso) => {
  const p = hijriFmt.formatToParts(new Date(`${iso}T12:00:00Z`))
  const g = (k) => Number(p.find((x) => x.type === k).value)
  return { year: g('year'), month: g('month'), day: g('day') }
}
const fromHijri = (year, month, day) => {
  for (let i = -400; i <= 400; i++) {
    const iso = addDays('2026-12-13', i)
    const h = toHijri(iso)
    if (h.year === year && h.month === month && h.day === day) return iso
  }
  throw new Error(`no date for ${year}-${month}-${day}`)
}
const J = (d) => fromHijri(1448, 6, d) // Jumada II 1448
const R = (d) => fromHijri(1448, 7, d) // Rajab 1448
const TODAY = R(4)
if (TODAY !== '2026-12-13') throw new Error(`4 Rajab 1448 should be 2026-12-13, got ${TODAY}`)

// ── Money (mirror of src/lib/domain/commission.js breakdown; the seed can't import the @ aliases).
const pct = (h, rate) => Math.sign(h) * Math.round(Math.abs(h) * rate)
const netFromGross = (g) => Math.sign(g) * Math.round((Math.abs(g) * 10000) / 11500) || 0
const breakdown = (gross, channel, payment) => {
  const commission = pct(gross, { nabdi: 0.1, online: 0, walkin: 0 }[channel])
  const commissionVat = pct(commission, 0.15) // v1.1 §6a.1: 15% VAT on the commission and on the fee, per line
  const paymentFee = payment === 'online' ? pct(gross, 0.025) : 0
  const paymentFeeVat = pct(paymentFee, 0.15)
  const net = netFromGross(gross)
  return {
    gross, net, vat: gross - net, commission, commissionVat, commissionWithVat: commission + commissionVat, paymentFee, paymentFeeVat,
    paymentFeeWithVat: paymentFee + paymentFeeVat, billedMonthly: payment === 'clinic' && commission !== 0,
    earn: gross - commission - commissionVat - paymentFee - paymentFeeVat,
  }
}
const sundayOf = (iso) => addDays(iso, -new Date(`${iso}T12:00:00Z`).getUTCDay())

// Deterministic 6-digit codes (visit confirmation codes are secrets; patients' Nabdi codes must not collide).
let lcg = 4821
const used = new Set()
const code6 = () => {
  let c
  do {
    lcg = (lcg * 1103515245 + 12345) % 2147483648
    c = String(100000 + (lcg % 900000))
  } while (used.has(c))
  used.add(c)
  return c
}

// ── Districts (map §5.4). pin = % on the map placeholder (Figma B dispatch map 2025:1014, 330×240, pin centres);
// grid = km on a flat grid around the branch, for computed distances (kmBetween). Undrawn pins are filled.
const D = (id, ar, en, pin, grid, filled = false) => ({ id, name: t(ar, en), pin, grid, ...(filled ? { filled } : {}) })
const districts = [
  D('aziziyah', 'العزيزية', 'Aziziyah', { x: 48.5, y: 50 }, { x: 0, y: 0 }), // the branch pin
  D('shifa', 'الشفا', 'Al Shifa', { x: 58.2, y: 85 }, { x: 2, y: -5 }), // Munira's pin
  D('badr', 'بدر', 'Badr', { x: 72.7, y: 25 }, { x: 5, y: -3 }), // Majed's pin (at Abdulrahman's)
  D('namar', 'نمار', 'Namar', { x: 79.5, y: 72 }, { x: -5, y: 1 }), // Haya's pin
  D('mansuriyah', 'المنصورية', 'Al Mansuriyah', { x: 33, y: 62 }, { x: -2, y: -6 }, true),
  D('dar-baida', 'الدار البيضاء', 'Ad Dar Al Baida', { x: 8, y: 90 }, { x: 6, y: 2 }, true),
  D('naseem', 'النسيم', 'Al Naseem', { x: 92, y: 12 }, { x: 9, y: 7 }, true),
  D('rawdah', 'الروضة', 'Al Rawdah', { x: 88, y: 40 }, { x: 8, y: 9 }, true),
  D('manar', 'المنار', 'Al Manar', { x: 95, y: 55 }, { x: 10, y: 5 }, true),
]

// ── Practitioners (map §6.1; D1, D2, D17). branchId = the home-care branch (Aziziyah) for everyone; Turki and Hind
// keep homeBranchId naseem. Areas = district ids (Mona = the districts of her visits, D2). Rating 4.9 · 126 for Mona.
// location = the mocked practitioner-app feed (D4): grid (km) for distances, pin (%) for the map.
const SETUP = at('2026-09-01', '09:00')
const verified = { status: 'verified', sentAt: SETUP, dueBy: '2026-09-02', verifiedAt: at('2026-09-02', '11:00') }
const PR = (id, o) => ({
  id, userId: o.userId ?? null, type: 'practitioner', branchId: BRANCH, ...(o.homeBranchId ? { homeBranchId: o.homeBranchId } : {}),
  name: o.name, initials: o.initials, sex: o.sex, profession: o.profession,
  scfhs: o.scfhs, licence: { ...verified }, mobile: o.mobile, mobileMasked: `+966 ${o.mobile.replace(/\D/g, '').slice(3)[0]}• ••• ${o.mobile.replace(/\D/g, '').slice(-4)}`,
  areas: o.areas, serviceIds: o.serviceIds, dailyLimit: o.dailyLimit, shiftStart: o.shiftStart ?? '07:00',
  rating: o.rating, paused: null, leave: o.leave ?? null, location: o.location,
  appLinkSentAt: SETUP, createdAt: SETUP, createdBy: 'u-sarah', order: o.order, ...(o.filled ? { filled: o.filled } : {}),
})
const practitioners = [
  PR('pr-mona', { userId: 'u-mona', order: 1, name: t('منى القحطاني', 'Mona Al-Qahtani'), initials: t('مق', 'MQ'), sex: 'f', profession: 'nurse', scfhs: '12-RN-45821', mobile: '+966 50 238 6614',
    areas: ['shifa', 'badr', 'namar'], serviceIds: ['svc-hhc-nursing', 'svc-hhc-wound', 'svc-hhc-iv'], dailyLimit: 5, shiftStart: '07:00', rating: { value: 4.9, count: 126 },
    location: { grid: { x: -3, y: 3 }, pin: { x: 88, y: 58 }, at: at(TODAY, '10:30') } }),
  PR('pr-majed', { userId: 'u-majed-s', order: 2, name: t('ماجد السبيعي', 'Majed Al-Subaie'), initials: t('مس', 'MS'), sex: 'm', profession: 'physio', scfhs: '13-PT-20514', mobile: '+966 54 771 3302',
    areas: ['badr', 'aziziyah'], serviceIds: ['svc-hhc-physio'], dailyLimit: 4, rating: { value: 4.8, count: 94 },
    location: { grid: { x: 5, y: -3 }, pin: { x: 72.7, y: 25 }, at: at(TODAY, '10:35') }, filled: ['scfhs', 'mobile', 'rating.count'] }),
  PR('pr-nawaf', { userId: 'u-nawaf', order: 3, name: t('نواف الزهراني', 'Nawaf Al-Zahrani'), initials: t('نز', 'NZ'), sex: 'm', profession: 'phlebotomist', scfhs: '15-LT-33702', mobile: '+966 56 140 2219',
    areas: ['aziziyah', 'shifa'], serviceIds: ['svc-hhc-sample'], dailyLimit: 6, rating: { value: 4.7, count: 81 },
    location: { grid: { x: -1.45, y: -4.37 }, pin: { x: 29.1, y: 30 }, at: at(TODAY, '10:00') }, filled: ['scfhs', 'mobile', 'rating.count'] }),
  // Turki also takes blood samples (nurses do): the drawn Substitute dialog offers him for blood sample 4821.
// v1.2: the nurses (Mona, Hind, Turki) also do IV drips at home (vehicles log «Nurses can do IV drips»).
  PR('pr-turki', { order: 4, homeBranchId: 'naseem', name: t('تركي الدوسري', 'Turki Al-Dosari'), initials: t('تد', 'TD'), sex: 'm', profession: 'nurse', scfhs: '11-RN-58213', mobile: '+966 55 903 4410',
    areas: ['dar-baida', 'mansuriyah'], serviceIds: ['svc-hhc-nursing', 'svc-hhc-wound', 'svc-hhc-sample', 'svc-hhc-iv'], dailyLimit: 5, rating: { value: 4.6, count: 57 },
    location: { grid: { x: 1, y: 2.6 }, pin: { x: 19.4, y: 78 }, at: at(TODAY, '10:16') }, filled: ['scfhs', 'mobile', 'rating.count'] }),
  PR('pr-rima', { userId: 'u-rima', order: 5, name: t('ريما الحارثي', 'Rima Al-Harthi'), initials: t('رح', 'RH'), sex: 'f', profession: 'physio', scfhs: '14-PT-41190', mobile: '+966 53 227 8051',
    areas: ['mansuriyah', 'aziziyah'], serviceIds: ['svc-hhc-physio'], dailyLimit: 4, rating: { value: 4.9, count: 63 },
    location: { grid: { x: 0.5, y: -2.75 }, pin: { x: 40, y: 45 }, at: at(TODAY, '10:30') }, filled: ['scfhs', 'mobile', 'rating.count'] }),
  // Hind: «إجازة لين 6 رجب» (on leave 4–6 Rajab); app-only like Turki.
  PR('pr-hind', { order: 6, homeBranchId: 'naseem', name: t('هند العمري', 'Hind Al-Omari'), initials: t('هع', 'HO'), sex: 'f', profession: 'nurse', scfhs: '12-RN-67045', mobile: '+966 50 618 9923',
    areas: ['namar'], serviceIds: ['svc-hhc-nursing', 'svc-hhc-wound', 'svc-hhc-iv'], dailyLimit: 5, rating: { value: 4.8, count: 72 }, leave: { from: R(4), to: R(6) },
    location: { grid: { x: 9, y: 7 }, pin: null, at: at(R(3), '18:00') }, filled: ['scfhs', 'mobile', 'rating.count'] }),
]

// ── Patients (map §6.2): 15 new home-care patients. Same row shape as scripts/seed/bookings.mjs P(); email true
// except Noura Al-Khalidi («ما عندنا بريدها», D-map §5.5). Ages not drawn are filled.
// Idempotent: a re-run (without bookings.mjs) drops the rows this script added before adding them again.
const patients = read('patients').filter((p) => !p.homeCare)
for (const p of patients) used.add(p.nabdiCode)
const strip = (w) => w.replace(/^ال/, '').replace(/^Al-/, '')
const initialsOf = (name) => {
  const w = name.split(' ')
  return (w[0][0] + strip(w[w.length - 1])[0]).toUpperCase()
}
let fileSeq = 215001
const PB = {}
const HP = (key, ar, en, sex, age, districtId, o = {}) => {
  const fileNo = o.fileNo ?? String(fileSeq++)
  const row = {
    id: `p-${fileNo}`, fileNo, name: t(ar, en), initials: t(initialsOf(ar), initialsOf(en)), age, sex, guardian: false,
    channels: { sms: true, whatsapp: true, email: o.email ?? true, app: true }, phoneMasked: `+966 5• ••• ${fileNo.slice(-4)}`,
    nabdiCode: o.nabdiCode ?? code6(), visits: { count: 0, lastHijri: null }, insurance: null, districtId, homeCare: true,
    ...(o.filled ? { filled: o.filled } : {}),
  }
  patients.push(row)
  PB[key] = row
}
HP('hayaM', 'هيا المطيري', 'Haya Al-Mutairi', 'f', 67, 'namar', { filled: ['age'] })
HP('khalidB', 'خالد البقمي', 'Khalid Al-Buqami', 'm', 58, 'mansuriyah', { filled: ['age'] })
HP('muniraG', 'منيرة الغامدي', 'Munira Al-Ghamdi', 'f', 61, 'shifa', { filled: ['age'] })
HP('faisalQ', 'فيصل القرني', 'Faisal Al-Qarni', 'm', 72, 'dar-baida', { filled: ['age'] })
HP('nouraK', 'نورة الخالدي', 'Noura Al-Khalidi', 'f', 34, 'aziziyah', { email: false })
HP('abdulrahmanO', 'عبدالرحمن العتيبي', 'Abdulrahman Al-Otaibi', 'm', 52, 'badr')
HP('salmaS', 'سلمى الشهري', 'Salma Al-Shehri', 'f', 63, 'shifa', { filled: ['age'] })
HP('badrH', 'بدر الحربي', 'Badr Al-Harbi', 'm', 45, 'aziziyah', { filled: ['age'] })
HP('latifaS', 'لطيفة السهلي', 'Latifa Al-Sahli', 'f', 70, 'namar', { filled: ['age'] })
HP('saudS', 'سعود الشمري', 'Saud Al-Shammari', 'm', 55, 'shifa', { filled: ['age'] })
HP('faisalH', 'فيصل الحربي', 'Faisal Al-Harbi', 'm', 66, 'badr', { filled: ['age'] }) // D7: kept (same name as coordinator u-faisal-h)
HP('hessaD', 'حصة الدوسري', 'Hessa Al-Dosari', 'f', 71, 'aziziyah', { filled: ['age', 'districtId'] })
HP('fahdS', 'فهد السلمي', 'Fahd Al-Salmi', 'm', 64, 'dar-baida', { filled: ['age', 'districtId'] })
HP('ibrahimS', 'إبراهيم الشهراني', 'Ibrahim Al-Shahrani', 'm', 59, 'mansuriyah', { filled: ['age', 'districtId'] })
HP('nawalA', 'نوال العنزي', 'Nawal Al-Anazi', 'f', 48, 'badr', { filled: ['age', 'districtId'] })
// v1.2 vehicles: Abeer (IV drip on HC-04, missing the IV kit → NB-HV-4826) and Nouf (IV drip on HC-01's route, 4:00 PM).
// 215016–215020 are Wave 2 patients, so these two take 215021–215022.
HP('abeerQ', 'عبير القرني', 'Abeer Al-Qarni', 'f', 57, 'rawdah', { fileNo: '215021', nabdiCode: '730418', filled: ['age'] })
HP('noufO', 'نوف العتيبي', 'Nouf Al-Otaibi', 'f', 49, 'naseem', { fileNo: '215022', nabdiCode: '730426', filled: ['age'] })
// v1.3: Rakan (tour 37 visit) and Amal Al-Harbi (the «didn't reply» notification), 215031–215032.
HP('rakanT', 'راكان التميمي', 'Rakan Al-Tamimi', 'm', 38, 'aziziyah', { fileNo: '215031', nabdiCode: '730434', filled: ['age'] })
HP('amalH', 'أمل الحربي', 'Amal Al-Harbi', 'f', 46, 'aziziyah', { fileNo: '215032', nabdiCode: '730443', filled: ['age'] })
// Filled visits of today reuse 7 Wave 2 patients (they get a district; no other field changes).
const W2 = { naifH: ['Naif Al-Harbi', 'badr'], mahaA: ['Maha Al-Asiri', 'aziziyah'], sarahZ: ['Sarah Al-Zahrani', 'aziziyah'], badrSh: ['Badr Al-Shahrani', 'dar-baida'], sultanO: ['Sultan Al-Omari', 'mansuriyah'], faisalD: ['Faisal Al-Dosari', 'aziziyah'], rahafS: ['Rahaf Al-Sulami', 'shifa'] }
for (const [key, [en, districtId]] of Object.entries(W2)) {
  const p = patients.find((x) => x.name.en === en)
  if (!p) throw new Error(`patient ${en} missing`)
  p.districtId = districtId
  PB[key] = p
}
out('patients', patients)

// ── Services (catalog rows from scripts/seed/lib/services-wave3.mjs; D6 wound dressing added there).
const SVC = {
  nursing: { id: 'svc-hhc-nursing', min: 60, price: 30000 },
  wound: { id: 'svc-hhc-wound', min: 45, price: 12000 },
  sample: { id: 'svc-hhc-sample', min: 30, price: 15000 },
  physio: { id: 'svc-hhc-physio', min: 60, price: 35000 },
  iv: { id: 'svc-hhc-iv', min: 45, price: 22000 },
}
const PIN = Object.fromEntries(practitioners.map((p) => [p.id, p.location.pin]))

// ── Visits (map §6.3, D4 changed by the lead, D8). field = the mocked practitioner-app snapshot; lateness is read from
// field.lateMin only, never from the demo clock.
const visits = []
const V = (o) => {
  const svc = SVC[o.svc]
  const price = o.price ?? svc.price
  const channel = o.channel ?? 'nabdi'
  const payment = o.payment ?? 'online'
  const createdAt = o.createdAt ?? at(addDays(o.date, -1), '19:30')
  const activity = [{ at: createdAt, type: 'requested', by: null, channel: o.source === 'plan' ? 'plan' : channel }]
  if (o.pr) activity.push({ at: o.assignedAt ?? at(o.date, fromMin(Math.max(toMin('06:30'), toMin(o.time) - 150))), type: 'assigned', by: 'u-faisal-h', auto: Boolean(o.auto), practitionerId: o.pr })
  for (const a of o.extra ?? []) activity.push(a)
  const status = o.status
  const confirmedAt = o.confirmedAt ?? null
  const b = breakdown(price, channel, payment)
  const via = payment === 'clinic' ? 'monthly-invoice' : 'settlement'
  const money =
    status === 'cancelled' || status === 'not-home'
      ? { status: o.paid === false ? 'none' : 'refunded', breakdown: b, weekStart: null, via }
      : confirmedAt
        ? { status: 'due', breakdown: b, weekStart: sundayOf(confirmedAt.slice(0, 10)), via }
        : { status: 'held', breakdown: b, weekStart: null, via }
  const row = {
    id: o.id, branchId: BRANCH, patientId: PB[o.patient].id, serviceId: svc.id, districtId: PB[o.patient].districtId,
    date: o.date, time: o.time, durationMin: svc.min,
    channel, payment, paid: o.paid ?? payment === 'online', priceHalalas: price,
    planId: o.planId ?? null, sessionNo: o.sessionNo ?? null,
    practitionerId: o.pr ?? null, status, field: o.field ?? null, suggest: o.suggest ?? null, substitution: null,
    code: o.code ?? code6(), confirmedAt, doneAt: o.doneAt ?? null,
    cancelledAt: o.cancelledAt ?? null, cancelReason: o.cancelReason ?? null, cancelledBy: o.cancelledBy ?? null, refund: o.refund ?? null,
    money, note: o.note ?? null, trackingSentAt: o.trackingSentAt ?? null, activity,
    createdAt, source: o.source ?? (channel === 'nabdi' ? 'nabdi' : 'portal'),
    ...(o.filled ? { filled: true } : {}),
  }
  visits.push(row)
  return row
}
// Field snapshot of a finished visit (left → arrived → confirmed → done).
const doneField = (date, time, pr, min) => {
  const s = toMin(time)
  return { leftAt: at(date, fromMin(s - 25)), etaAt: at(date, time), etaMin: null, km: null, lateMin: 0, pin: PIN[pr], at: at(date, fromMin(s + min)), arrivedAt: at(date, fromMin(s - 3)), checkInBy: 'location' }
}
const finished = (date, time, pr, svcKey) => {
  const min = SVC[svcKey].min
  const s = toMin(time)
  const confirmedAt = at(date, fromMin(s + Math.round(min * 0.85)))
  const doneAt = at(date, fromMin(s + min - 2))
  return {
    status: 'done', field: doneField(date, time, pr, min), confirmedAt, doneAt,
    extra: [
      { at: at(date, fromMin(s - 25)), type: 'left', by: pr },
      { at: at(date, fromMin(s - 3)), type: 'arrived', by: pr, checkInBy: 'location' },
      { at: confirmedAt, type: 'confirmed', by: pr },
      { at: doneAt, type: 'done', by: pr },
    ],
  }
}
const D4 = TODAY
// Today · drawn (7 rows of the Visits table + Mona's sheet row 4818)
V({ id: 'NB-HV-4825', date: D4, time: '13:30', patient: 'muniraG', svc: 'sample', status: 'awaiting-assignment', createdAt: at(D4, '08:05'),
  suggest: [{ practitionerId: 'pr-nawaf', km: 3.5, freeFrom: '12:00' }] })
V({ id: 'NB-HV-4824', date: D4, time: '12:00', patient: 'khalidB', svc: 'physio', status: 'awaiting-assignment', createdAt: at(D4, '07:52'),
  suggest: [{ practitionerId: 'pr-rima', km: 4.1, freeFrom: '11:30' }] })
V({ id: 'NB-HV-4823', date: D4, time: '11:00', patient: 'hayaM', svc: 'nursing', status: 'awaiting-assignment', createdAt: at(D4, '07:31'),
  suggest: [{ practitionerId: 'pr-mona', km: 2.8, freeFrom: '10:30' }] })
// D4 (lead): Turki is on the way, NOT late (snapshot at 10:16: ETA 10:30, 14 min, 5.2 km).
V({ id: 'NB-HV-4822', date: D4, time: '10:30', patient: 'faisalQ', svc: 'wound', pr: 'pr-turki', status: 'on-the-way', assignedAt: at(D4, '07:40'), auto: true,
  // v1.2: the app's ETA moved to 10:40 (vehicles log: HC-04 «بتتأخر ~10 د»); lateMin stays 0, so the visit status and
  // the Late stat (only 4821) don't change — the delay shows as coverage on the vehicle.
  field: { leftAt: at(D4, '10:02'), etaAt: at(D4, '10:40'), etaMin: 24, km: 5.2, lateMin: 0, pin: PIN['pr-turki'], at: at(D4, '10:16'), arrivedAt: null, checkInBy: null },
  extra: [{ at: at(D4, '10:02'), type: 'left', by: 'pr-turki' }] })
// D4 (lead): Nawaf is late 12 min on 4821 (visit detail frame, file A late strip, Auto-assign note), still on the way;
// ETA as drawn (left 9:48, ETA 10:12, 4.6 km, «يوصل بعد 12 دقيقة»). The late strip says the tracking link was sent.
V({ id: 'NB-HV-4821', date: D4, time: '10:00', patient: 'nouraK', svc: 'sample', pr: 'pr-nawaf', status: 'on-the-way', createdAt: at(R(3), '20:12'), assignedAt: at(D4, '07:40'), auto: true,
  field: { leftAt: at(D4, '09:48'), etaAt: at(D4, '10:12'), etaMin: 12, km: 4.6, lateMin: 12, pin: PIN['pr-nawaf'], at: at(D4, '10:00'), arrivedAt: null, checkInBy: null },
  note: t('صايمة من 10 ساعات للتحليل.', 'Fasting for 10 hours for the test.'), trackingSentAt: at(D4, '10:05'),
  extra: [
    { at: at(D4, '09:48'), type: 'left', by: 'pr-nawaf' },
    { at: at(D4, '10:05'), type: 'tracking-sent', by: 'u-faisal-h', channels: ['sms', 'whatsapp', 'app'] },
  ] })
V({ id: 'NB-HV-4820', date: D4, time: '09:30', patient: 'abdulrahmanO', svc: 'physio', price: 18000, planId: 'CP-0112', sessionNo: 5, source: 'plan', pr: 'pr-majed', status: 'in-session',
  createdAt: at(J(18), '12:00'), assignedAt: at(J(18), '12:00'),
  field: { leftAt: at(D4, '09:05'), etaAt: at(D4, '09:30'), etaMin: null, km: null, lateMin: 0, pin: PIN['pr-majed'], at: at(D4, '10:35'), arrivedAt: at(D4, '09:28'), checkInBy: 'location' },
  extra: [{ at: at(D4, '09:05'), type: 'left', by: 'pr-majed' }, { at: at(D4, '09:28'), type: 'arrived', by: 'pr-majed', checkInBy: 'location' }] })
V({ id: 'NB-HV-4819', date: D4, time: '08:00', patient: 'salmaS', svc: 'nursing', pr: 'pr-mona', createdAt: at(R(3), '17:20'), assignedAt: at(R(3), '18:10'),
  ...finished(D4, '08:00', 'pr-mona', 'nursing') })
// Mona's sheet row «فيصل الحربي · بدر · جاية». Moved 10:30 → 12:30 so Haya at 11:00 fits Mona («فاضية من 10:30»).
V({ id: 'NB-HV-4818', date: D4, time: '12:30', patient: 'faisalH', svc: 'nursing', pr: 'pr-mona', status: 'assigned', createdAt: at(R(3), '21:05'), assignedAt: at(D4, '07:40'), auto: true })
// v1.2 vehicles (log «Seed»): Abeer's IV drip 2:30 PM on Turki / HC-04, whose IV kit Turki flagged missing at 7:05 →
// «ناقصها: عدة المحلول»; the fix is HC-01. Nouf's IV drip 4:00 PM closes Mona's HC-01 route.
V({ id: 'NB-HV-4826', date: D4, time: '14:30', patient: 'abeerQ', svc: 'iv', pr: 'pr-turki', status: 'assigned', code: '582614', createdAt: at(R(3), '19:40'), assignedAt: at(R(3), '20:10'), auto: true, payment: 'clinic', paid: false })
V({ id: 'NB-HV-4827', date: D4, time: '16:00', patient: 'noufO', svc: 'iv', pr: 'pr-mona', status: 'assigned', code: '582639', createdAt: at(R(3), '18:25'), assignedAt: at(D4, '07:40'), auto: true, payment: 'clinic', paid: false })
// Today · filled (D8)
V({ id: 'NB-HV-4817', date: D4, time: '07:45', patient: 'naifH', svc: 'physio', pr: 'pr-majed', ...finished(D4, '07:45', 'pr-majed', 'physio'), filled: true })
V({ id: 'NB-HV-4816', date: D4, time: '12:30', patient: 'badrH', svc: 'physio', pr: 'pr-majed', status: 'assigned', filled: true })
V({ id: 'NB-HV-4815', date: D4, time: '08:30', patient: 'mahaA', svc: 'sample', pr: 'pr-nawaf', ...finished(D4, '08:30', 'pr-nawaf', 'sample'), filled: true })
// v1.3 Cancel with options (B 2092:20070): assigned 8:05 AM by Faisal; Sarah suggested 3 other times at 10:40, Saud has
// until 12:30 PM (2 h before) to answer. Times = practitioner + vehicle with the sample kit, best first.
{
  const r = V({ id: 'NB-HV-4814', date: D4, time: '14:30', patient: 'saudS', svc: 'sample', pr: 'pr-nawaf', status: 'awaiting-patient', assignedAt: at(D4, '08:05'), note: t('صايم من 8 ساعات للتحليل.', 'Fasting for 8 hours for the test.'), filled: true })
  const sent = at(D4, '10:40')
  const D5 = addDays(D4, 1)
  r.timeOffer = {
    id: 'TO-0002', createdAt: sent, createdBy: 'u-sarah', deadline: at(D4, '12:30'),
    times: [
      { date: D4, time: '16:30', practitionerId: 'pr-nawaf', vehicleCode: 'HC-02', eta: '16:25' },
      { date: D5, time: '09:00', practitionerId: 'pr-nawaf', vehicleCode: 'HC-02', eta: '08:55' },
      { date: D5, time: '11:00', practitionerId: 'pr-turki', vehicleCode: 'HC-04', eta: '10:50' },
    ],
    note: { text: 'نواف متأخر في جولته اليوم، فاخترنا لك أوقات قريبة.', lang: 'ar' }, reason: 'practitioner-away', reasonNote: null,
    refundDestination: 'wallet', link: 'nabdi.sa/r/H3M8',
    holds: ['TO-0002:original', 'TO-0002:t0', 'TO-0002:t1', 'TO-0002:t2'], prevStatus: 'assigned', status: 'open', answeredAt: null, answer: null,
  }
  r.activity.push({ at: sent, type: 'offer-sent', by: 'u-sarah', count: 3, channels: ['sms', 'whatsapp', 'email', 'app'] })
}
V({ id: 'NB-HV-4813', date: D4, time: '15:30', patient: 'sarahZ', svc: 'sample', pr: 'pr-nawaf', status: 'assigned', channel: 'walkin', payment: 'clinic', paid: false, filled: true })
V({ id: 'NB-HV-4812', date: D4, time: '08:00', patient: 'badrSh', svc: 'nursing', pr: 'pr-turki', ...finished(D4, '08:00', 'pr-turki', 'nursing'), filled: true })
V({ id: 'NB-HV-4810', date: D4, time: '12:30', patient: 'sultanO', svc: 'wound', pr: 'pr-turki', status: 'assigned', channel: 'online', filled: true })
V({ id: 'NB-HV-4808', date: D4, time: '09:00', patient: 'faisalD', svc: 'physio', pr: 'pr-rima', ...finished(D4, '09:00', 'pr-rima', 'physio'), filled: true })

// Past · drawn (Visits table rows 8–10)
V({ id: 'NB-HV-4811', date: R(3), time: '16:00', patient: 'badrH', svc: 'physio', pr: 'pr-rima', ...finished(R(3), '16:00', 'pr-rima', 'physio') })
V({ id: 'NB-HV-4809', date: R(3), time: '11:00', patient: 'latifaS', svc: 'nursing', pr: 'pr-mona', status: 'cancelled', cancelledAt: at(R(3), '09:12'), cancelReason: 'patient-request', cancelledBy: 'patient',
  refund: { auto: true, reason: 'patient-cancelled', amountHalalas: 30000, status: 'done', at: at(R(3), '09:12') },
  extra: [{ at: at(R(3), '09:12'), type: 'cancelled', by: 'patient' }] })
// Patient not home: no charge (prepaid → full refund), the practitioner's time is logged (lead rule).
V({ id: 'NB-HV-4806', date: R(2), time: '17:30', patient: 'saudS', svc: 'sample', pr: 'pr-nawaf', status: 'not-home',
  field: { leftAt: at(R(2), '17:05'), etaAt: at(R(2), '17:30'), etaMin: null, km: null, lateMin: 0, pin: PIN['pr-nawaf'], at: at(R(2), '17:48'), arrivedAt: at(R(2), '17:28'), checkInBy: 'location', notHomeAt: at(R(2), '17:48'), timeLoggedMin: 43 },
  refund: { auto: true, reason: 'patient-not-home', amountHalalas: 15000, status: 'done', at: at(R(2), '17:48') },
  extra: [
    { at: at(R(2), '17:05'), type: 'left', by: 'pr-nawaf' },
    { at: at(R(2), '17:28'), type: 'arrived', by: 'pr-nawaf', checkInBy: 'location' },
    { at: at(R(2), '17:48'), type: 'not-home', by: 'pr-nawaf', timeLoggedMin: 43 },
  ] })

// ── Care plans (map §6.4). Sessions carry their own date, time and practitioner; sessions in the last settlement
// week (26 Jumada II – 3 Rajab) and today are linked to visits (NB-HV-4790…4807); older ones keep visitId null.
// createdOn (filled) keeps the drawn card order under the list sort (active → paused → done, newest created first).
const PLAN_SERVICE = { 'post-surgery-physio': 'physio', 'wound-care': 'wound', 'stroke-rehab': 'physio', 'chronic-follow-up': 'nursing', 'iv-therapy': 'nursing', 'back-physio': 'physio' }
const plans = []
const WINDOW_FROM = addDays(TODAY, -7) // Sun 2026-12-06 (the settlement week paid today) → 3 Rajab
const histIds = ['NB-HV-4790', 'NB-HV-4791', 'NB-HV-4792', 'NB-HV-4793', 'NB-HV-4794', 'NB-HV-4795', 'NB-HV-4796', 'NB-HV-4797', 'NB-HV-4798', 'NB-HV-4799', 'NB-HV-4800', 'NB-HV-4801', 'NB-HV-4802', 'NB-HV-4803', 'NB-HV-4804', 'NB-HV-4805', 'NB-HV-4807']
const pending = [] // history visits, numbered chronologically once all are known
const P = (o) => {
  const sessions = o.dates.map((date, i) => {
    const no = i + 1
    const done = no <= o.doneCount
    const s = { no, date, time: o.time, practitionerId: o.pr, status: done ? 'done' : 'scheduled', confirmedAt: null, caption: o.captions?.[i] ?? null, visitId: null, priceHalalas: o.price }
    if (o.status === 'paused' && !done) s.status = 'on-hold'
    if (done) s.confirmedAt = at(date, fromMin(toMin(o.time) + 45))
    if (done && date >= WINDOW_FROM && date < TODAY) pending.push({ plan: o, session: s })
    return s
  })
  const row = {
    id: o.id, branchId: BRANCH, patientId: PB[o.patient].id, practitionerId: o.pr, type: o.type, serviceId: SVC[PLAN_SERVICE[o.type]].id,
    title: o.title, frequency: o.frequency, sessionsTotal: o.dates.length, priceHalalas: o.price, startDate: o.dates[0], time: o.time,
    status: o.status, pausedAt: o.pausedAt ?? null, pauseNote: o.pauseNote ?? null, finishedAt: o.finishedAt ?? null,
    goals: o.goals ?? [], referrer: o.referrer ?? null, surgery: o.surgery ?? null,
    payment: { paid: true, channel: 'nabdi', payment: 'online', releasedPerSession: true, paidHalalas: o.dates.length * o.price },
    sessions, createdAt: at(o.createdOn, '11:00'), createdBy: 'u-faisal-h', updatedAt: at(o.createdOn, '11:00'), log: [],
    ...(o.filled ? { filled: o.filled } : {}),
  }
  plans.push(row)
  return row
}
const G = (id, nameAr, nameEn, nowAr, nowEn, ratio, reached = false) => ({ id, name: t(nameAr, nameEn), now: t(nowAr, nowEn), ratio, reached })
// CP-0112 · drawn in full (plan detail): 12 × 180.00 = 2,160.00; sessions 1–4 done, 5 in session today (4820), 6–12 scheduled.
const cp112 = P({ id: 'CP-0112', createdOn: '2026-11-26', patient: 'abdulrahmanO', pr: 'pr-majed', type: 'post-surgery-physio', title: t('علاج طبيعي بعد عملية الركبة', 'Physio after knee surgery'),
  frequency: 'twice-week', price: 18000, time: '09:30', status: 'active', doneCount: 4,
  dates: [J(18), J(21), J(25), J(28), R(4), R(6), R(11), R(13), R(18), R(20), R(25), R(27)],
  captions: [t('ثني الركبة 70°', 'Knee flexion 70°'), t('ثني 78° · ألم 6 من 10', 'Flexion 78° · pain 6/10'), t('ثني 85° · بدأ تمارين التوازن', 'Flexion 85° · balance work started'), t('ثني 95° · يمشي بدون عكاز', 'Flexion 95° · walking without crutch')],
  goals: [
    G('g1', 'ثني الركبة لين 120°', 'Knee flexion to 120°', 'الحين 95°', 'Now 95°', 0.79),
    G('g2', 'المشي بدون عكاز', 'Walk without a crutch', 'تحقق بالجلسة 4', 'Reached in session 4', 1, true),
    G('g3', 'الألم من 7 إلى 3', 'Pain from 7 to 3', 'الحين 4 من 10', 'Now 4 of 10', 0.75),
  ],
  referrer: { doctorId: 'u-khalid' }, surgery: { name: t('تبديل مفصل الركبة', 'Knee replacement'), date: J(10) } })
cp112.sessions[4].status = 'in-session'
cp112.sessions[4].visitId = 'NB-HV-4820'
// CP-0108 · Salma, every other day, 8 of 20 done (last 3 Rajab), next tomorrow 5 Rajab 8:00 AM. Price filled 150.00.
const every = (end, step, n) => Array.from({ length: n }, (_, i) => addDays(end, -step * (n - 1 - i)))
P({ id: 'CP-0108', createdOn: '2026-11-25', patient: 'salmaS', pr: 'pr-mona', type: 'wound-care', title: t('رعاية جرح سكري', 'Diabetic wound care'), frequency: 'every-other-day', price: 15000, time: '08:00', status: 'active', doneCount: 8,
  dates: [...every(R(3), 2, 8), ...Array.from({ length: 12 }, (_, i) => addDays(R(5), 2 * i))],
  goals: [G('g1', 'يقفل الجرح', 'Wound closes', 'الحين 60%', 'Now 60%', 0.6), G('g2', 'السكر الصايم تحت 130', 'Fasting sugar under 130', 'الحين 142', 'Now 142', 0.5)], filled: ['priceHalalas', 'goals', 'dates'] })
// CP-0104 · Hessa, 3 times a week (Mon · Wed · Fri), 14 of 24 done, next Mon 5 Rajab 4:00 PM. Price filled 180.00.
const mwf = (end, n, dir) => {
  const outDates = []
  let d = end
  while (outDates.length < n) {
    if ([1, 3, 5].includes(new Date(`${d}T12:00:00Z`).getUTCDay())) outDates.push(d)
    d = addDays(d, dir)
  }
  return dir < 0 ? outDates.reverse() : outDates
}
P({ id: 'CP-0104', createdOn: '2026-11-09', patient: 'hessaD', pr: 'pr-rima', type: 'stroke-rehab', title: t('تأهيل بعد جلطة', 'Stroke rehabilitation'), frequency: 'three-week', price: 18000, time: '16:00', status: 'active', doneCount: 14,
  dates: [...mwf(R(2), 14, -1), ...mwf(R(5), 10, 1)],
  goals: [G('g1', 'تمشي 50 متر بمساعدة', 'Walk 50 m with help', 'الحين 30 متر', 'Now 30 m', 0.6), G('g2', 'تمسك الكوب باليد اليمين', 'Hold a cup in the right hand', 'تحقق بالجلسة 11', 'Reached in session 11', 1, true)], filled: ['priceHalalas', 'goals', 'dates'] })
// CP-0115 · Fahd, weekly (Thursdays 10:00), 3 of 8 done, next Thu 8 Rajab. Price filled 200.00.
P({ id: 'CP-0115', createdOn: '2026-11-08', patient: 'fahdS', pr: 'pr-turki', type: 'chronic-follow-up', title: t('متابعة ضغط وسكر', 'BP and diabetes follow-up'), frequency: 'weekly', price: 20000, time: '10:00', status: 'active', doneCount: 3,
  dates: Array.from({ length: 8 }, (_, i) => addDays(R(1), 7 * (i - 2))),
  goals: [G('g1', 'الضغط تحت 130/80', 'BP under 130/80', 'الحين 138/85', 'Now 138/85', 0.55)], filled: ['priceHalalas', 'goals', 'dates'] })
// CP-0117 · Ibrahim, daily IV antibiotics, 2 of 7 done, paused «موقفة لين يطلع من المستشفى». Price filled 220.00.
P({ id: 'CP-0117', createdOn: '2026-12-05', patient: 'ibrahimS', pr: 'pr-turki', type: 'iv-therapy', title: t('مضاد حيوي وريدي', 'IV antibiotics'), frequency: 'daily', price: 22000, time: '09:00', status: 'paused', doneCount: 2,
  dates: Array.from({ length: 7 }, (_, i) => addDays(addDays(TODAY, -7), i)),
  pausedAt: at(addDays(TODAY, -5), '08:10'), pauseNote: t('موقفة لين يطلع من المستشفى', 'Paused until discharged'),
  goals: [G('g1', 'تخلص جرعات المضاد', 'Finish the antibiotic course', 'الحين 2 من 7', 'Now 2 of 7', 0.29)], filled: ['priceHalalas', 'goals', 'dates'] })
// CP-0097 · Nawal, twice a week, done 10 of 10, finished 28 Jumada II. Price filled 180.00.
const satTue = (end, n) => {
  const outDates = []
  let d = end
  while (outDates.length < n) {
    if ([6, 2].includes(new Date(`${d}T12:00:00Z`).getUTCDay())) outDates.push(d)
    d = addDays(d, -1)
  }
  return outDates.reverse()
}
const cp97 = P({ id: 'CP-0097', createdOn: '2026-11-05', patient: 'nawalA', pr: 'pr-majed', type: 'back-physio', title: t('علاج طبيعي للظهر', 'Back physiotherapy'), frequency: 'twice-week', price: 18000, time: '16:00', status: 'done', doneCount: 10,
  dates: satTue(J(28), 10), finishedAt: at(J(28), '16:45'),
  goals: [G('g1', 'ينزل الألم تحت 3', 'Pain under 3', 'تحقق بالجلسة 9', 'Reached in session 9', 1, true)], filled: ['priceHalalas', 'goals', 'dates'] })
void cp97

// History singles (filled) in the same week.
const singles = [
  { date: addDays(TODAY, -4), time: '10:00', patient: 'latifaS', svc: 'nursing', pr: 'pr-mona' },
  { date: addDays(TODAY, -3), time: '11:00', patient: 'khalidB', svc: 'physio', pr: 'pr-rima' },
  { date: R(3), time: '09:00', patient: 'muniraG', svc: 'sample', pr: 'pr-nawaf' },
  { date: R(3), time: '10:00', patient: 'nouraK', svc: 'sample', pr: 'pr-nawaf' },
  { date: R(3), time: '13:00', patient: 'hayaM', svc: 'nursing', pr: 'pr-hind' },
]
const hist = [
  ...pending.map(({ plan, session }) => ({ date: session.date, time: session.time, patient: plan.patient, svc: PLAN_SERVICE[plan.type], pr: plan.pr, price: plan.price, planId: plan.id, session })),
  ...singles,
].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
if (hist.length !== histIds.length) throw new Error(`history visits ${hist.length} ≠ ${histIds.length} ids`)
hist.forEach((h, i) => {
  const id = histIds[i]
  const f = finished(h.date, h.time, h.pr, h.svc)
  if (h.session) h.session.confirmedAt = f.confirmedAt
  V({ id, date: h.date, time: h.time, patient: h.patient, svc: h.svc, pr: h.pr, price: h.price, planId: h.planId ?? null, sessionNo: h.session?.no ?? null,
    source: h.planId ? 'plan' : undefined, ...f, filled: true })
  if (h.session) h.session.visitId = id
})

// S6 (lead Q2): every plan session is a visit, so each one runs visit → done → payment → settlement. Sessions without a
// visit yet: done ones older than the settlement week get history visits NB-HV-47xx (chronological, ending at 4789);
// scheduled ones (all after today) get assigned visits NB-HV-4828+ (4826–4827 are v1.2's IV drips) with the plan's practitioner. On-hold sessions
// (paused CP-0117) have none: pause cancels them, resume re-creates them. Today's dispatch counts don't change.
const olderDone = []
const upcoming = []
for (const p of plans) {
  for (const s of p.sessions) {
    if (s.visitId) continue
    if (s.status === 'done') olderDone.push({ p, s })
    else if (s.status === 'scheduled') upcoming.push({ p, s })
  }
}
const chrono = (a, b) => (a.s.date + a.s.time).localeCompare(b.s.date + b.s.time) || a.p.id.localeCompare(b.p.id)
olderDone.sort(chrono)
upcoming.sort(chrono)
const keyOfPatient = (patientId) => Object.keys(PB).find((k) => PB[k].id === patientId)
olderDone.forEach(({ p, s }, i) => {
  const id = `NB-HV-${4790 - olderDone.length + i}`
  const svcKey = PLAN_SERVICE[p.type]
  const f = finished(s.date, s.time, s.practitionerId, svcKey)
  s.confirmedAt = f.confirmedAt
  V({ id, date: s.date, time: s.time, patient: keyOfPatient(p.patientId), svc: svcKey, pr: s.practitionerId, price: s.priceHalalas, planId: p.id, sessionNo: s.no,
    source: 'plan', createdAt: p.createdAt, assignedAt: p.createdAt, ...f, filled: true })
  s.visitId = id
})
upcoming.forEach(({ p, s }, i) => {
  const id = `NB-HV-${4828 + i}`
  V({ id, date: s.date, time: s.time, patient: keyOfPatient(p.patientId), svc: PLAN_SERVICE[p.type], pr: s.practitionerId, price: s.priceHalalas, planId: p.id, sessionNo: s.no,
    source: 'plan', status: 'assigned', createdAt: p.createdAt, assignedAt: p.createdAt, filled: true })
  s.visitId = id
})

// ── v1.3 Cancel with options (appended last: no earlier id / code moves).
// NB-HV-4862 = tour 37 «اقترح موعد ثاني للزيارة» target: a single blood sample tomorrow 12:00 (Nawaf · HC-02), paid at
// home (a prepaid one would move the drawn Finance / Dashboard «prepaid» total).
// NB-HV-4863 = Amal Al-Harbi's notification story: she didn't answer a suggestion by 8:30 AM → cancelled, SAR 300.00
// going back to her card (mada) in 5 to 14 working days (no payment / refund row: see finance.mjs V13_LATE).
{
  const D5 = addDays(D4, 1)
  V({ id: 'NB-HV-4862', date: D5, time: '12:00', patient: 'rakanT', svc: 'sample', pr: 'pr-nawaf', status: 'assigned', payment: 'clinic', paid: false, code: '730452', createdAt: at(D4, '10:10'), assignedAt: at(D4, '10:15'), filled: true })
  const sent = at(R(3), '08:30')
  const a = V({ id: 'NB-HV-4863', date: D5, time: '09:00', patient: 'amalH', svc: 'nursing', pr: 'pr-mona', status: 'cancelled', code: '730460', createdAt: at(R(2), '20:40'), assignedAt: at(R(2), '21:00'),
    cancelledAt: at(D4, '08:30'), cancelReason: 'practitioner-away', cancelledBy: null,
    refund: { auto: true, reason: 'provider-caused', amountHalalas: 30000, status: 'refunding', at: at(D4, '08:30'), destination: 'original', method: 'mada' }, filled: true })
  a.timeOffer = {
    id: 'TO-0005', createdAt: sent, createdBy: 'u-sarah', deadline: at(D4, '08:30'),
    times: [{ date: D5, time: '15:00', practitionerId: 'pr-mona', vehicleCode: 'HC-01', eta: '14:55' }, { date: addDays(D4, 2), time: '09:00', practitionerId: 'pr-yasser', vehicleCode: 'HC-06', eta: '08:55' }],
    note: null, reason: 'practitioner-away', reasonNote: null, refundDestination: 'original', link: 'nabdi.sa/r/A6HD',
    holds: ['TO-0005:original', 'TO-0005:t0', 'TO-0005:t1'], prevStatus: 'assigned', status: 'expired', answeredAt: at(D4, '08:30'), answer: null,
  }
  a.activity.push({ at: sent, type: 'offer-sent', by: 'u-sarah', count: 2, channels: ['sms', 'whatsapp', 'email', 'app'] },
    { at: at(D4, '08:30'), type: 'offer-expired', by: 'patient', deadline: at(D4, '08:30') },
    { at: at(D4, '08:30'), type: 'cancelled', by: null, refundHalalas: 30000, reason: 'practitioner-away', destination: 'original', etaKey: 'card', after: 'expired' })
}

// S6: one `payments` row per done visit, same collection and shape as Wave 2 (mirror of visitPayment in
// src/lib/domain/homecare.js). NB-P-5401… by confirmation time (below Wave 2's NB-P-5531, so its numbering is untouched).
const payments = read('payments').filter((r) => r.source !== 'home-care')
const doneVisits = visits.filter((v) => v.status === 'done').sort((a, b) => a.confirmedAt.localeCompare(b.confirmedAt) || a.id.localeCompare(b.id))
if (doneVisits.length > 130) throw new Error('home-care payment ids would reach NB-P-5531')
doneVisits.forEach((v, i) => {
  const id = `NB-P-${5401 + i}`
  const clinic = v.payment === 'clinic'
  const paid = clinic || v.paid
  payments.push({
    id, branchId: v.branchId, caseId: null, patientId: v.patientId, amountHalalas: v.priceHalalas, channel: v.channel,
    payment: clinic ? 'clinic' : 'online', method: clinic ? 'cash' : paid ? 'mada' : null, code: null, status: paid ? 'paid' : 'pending',
    receivedBy: clinic ? v.practitionerId : null, paidAt: paid ? (clinic ? v.doneAt : v.createdAt) : null, invoiceId: null,
    breakdown: v.money.breakdown, createdAt: v.doneAt,
    source: 'home-care', visitId: v.id, planId: v.planId, sessionNo: v.sessionNo, weekStart: v.money.weekStart, via: v.money.via,
    prepaidByPlan: Boolean(v.planId && v.paid),
  })
  v.money.paymentId = id
})
out('payments', payments)

// Newest first (D8): date + time descending, then id.
visits.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || b.id.localeCompare(a.id))
out('visits', visits)
out('carePlans', plans)
out('districts', districts)
out('practitioners', practitioners)

// Outbox: the tracking link of 4821 (file A late strip «وصّلنا للمريض رابط التتبع»).
const outbox = read('outbox').filter((r) => !(r.kind === 'tracking-link' && r.ref === 'NB-HV-4821'))
const nextOb = outbox.reduce((m, r) => Math.max(m, Number(String(r.id).slice(3)) || 0), 0) + 1
outbox.push({ id: `OB-${String(nextOb).padStart(4, '0')}`, at: at(TODAY, '10:05'), kind: 'tracking-link', ref: 'NB-HV-4821', to: { patientId: PB.nouraK.id }, channels: ['sms', 'whatsapp', 'app'] })
out('outbox', outbox)

const today = visits.filter((v) => v.date === TODAY)
const by = (s) => today.filter((v) => v.status === s).length
console.log(`homecare seed written: ${practitioners.length} practitioners · ${visits.length} visits (today ${today.length}: ` +
  `${by('done')} done, ${by('in-session')} in session, ${by('on-the-way')} on the way, ${by('assigned')} assigned, ${by('awaiting-assignment')} awaiting) · ` +
  `${plans.length} plans · ${districts.length} districts · ${patients.filter((p) => p.homeCare).length} home-care patients · ` +
  `${doneVisits.length} home-care payments`)
