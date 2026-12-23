// Wave 5 seed: Finance & settlements (docs/WAVE5_MAP.md §5, §6; lead decisions in docs/WAVE5_PLUMBING.md §1).
// Run after core → bookings → schedule → homecare (`npm run seed`). Rewrites data/seed/payments.json (D1: one row per
// money movement IN, written when the money is taken) and writes invoices, creditNotes, refunds, refundRequests,
// transfers, nabdiInvoices, settlementIssues; appends the 5 Finance / Reviews patients (D21); points every prepaid
// visit's `money.paymentId` at its row. Deterministic (no PRNG). Rows marked `filled: true` were not drawn: they make
// the drawn weeks hold (D2: sessions + value of every paid week exactly as drawn) and the computed numbers realistic.
// Every total on the pages is COMPUTED from these rows (src/lib/domain/finance.js), never stored.
import { writeFileSync, readFileSync } from 'node:fs'

const out = (name, data) => writeFileSync(`data/seed/${name}.json`, JSON.stringify(data, null, 2) + '\n')
const read = (name) => JSON.parse(readFileSync(`data/seed/${name}.json`, 'utf8'))
const t = (ar, en) => ({ ar, en })
const DAY = 86400000
const NOW = '2026-12-13T10:40:00+03:00'
const ms = (iso) => Date.parse(iso)
const addDays = (iso, n) => new Date(Date.parse(`${iso.slice(0, 10)}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10)
const at = (date, hhmm) => `${date}T${hhmm}:00+03:00`
const riyadh = (iso) => new Date(ms(iso) + 3 * 3600000).toISOString().slice(0, 10)
const weekStart = (iso) => { const d = riyadh(iso.length > 10 ? iso : `${iso}T12:00:00+03:00`); return addDays(d, -new Date(`${d}T12:00:00Z`).getUTCDay()) }
const minus = (iso, minutes) => { const d = new Date(ms(iso) - minutes * 60000 + 3 * 3600000); return d.toISOString().slice(0, 19) + '+03:00' }
const hhmm = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
const weekday = (d) => new Date(`${d}T12:00:00Z`).getUTCDay()

// ── Hijri (Umm al-Qura) via Intl.
const hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' })
const toHijri = (iso) => {
  const p = hijriFmt.formatToParts(new Date(`${iso.slice(0, 10)}T12:00:00Z`))
  const g = (k) => Number(p.find((x) => x.type === k).value)
  return { year: g('year'), month: g('month'), day: g('day') }
}
const fromHijri = (y, m, d) => {
  for (let i = -400; i <= 400; i++) {
    const iso = addDays('2026-12-13', i)
    const h = toHijri(iso)
    if (h.year === y && h.month === m && h.day === d) return iso
  }
  throw new Error(`no date for ${y}-${m}-${d}`)
}
const J = (d) => fromHijri(1448, 6, d)
const R = (d) => fromHijri(1448, 7, d)
if (R(4) !== '2026-12-13' || J(26) !== '2026-12-06' || R(11) !== '2026-12-20') throw new Error('Hijri anchors moved')

// ── Money (mirror of src/lib/domain/commission.js; the seed can't import the @ aliases).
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
const gatewayOf = (method, payment) => (payment === 'clinic' || method === 'cash' ? 'clinic' : method === 'tamara' ? 'tamara' : 'myfatoorah')

const services = read('services')
const SVC = Object.fromEntries(services.map((s) => [s.id, s]))
const users = read('users')
const bookings = read('bookings')
const visits = read('visits')
const patients = read('patients')

// ── 0. Patients (D21): Finance / Reviews names not in the seed. Channels only (no contacts, brief §7.10).
const NEW_PATIENTS = [
  { id: 'p-215016', name: t('ليلى الحربي', 'Layla Al-Harbi'), initials: t('لح', 'LH'), age: 36, sex: 'f', channels: { sms: true, whatsapp: true, email: true, app: true }, nabdiCode: '615204' },
  { id: 'p-215017', name: t('ريم العنزي', 'Reem Al-Anazi'), initials: t('رع', 'RA'), age: 31, sex: 'f', channels: { sms: true, whatsapp: true, email: false, app: true }, nabdiCode: '615317' },
  { id: 'p-215018', name: t('سارة الدوسري', 'Sarah Al-Dosari'), initials: t('سد', 'SD'), age: 29, sex: 'f', channels: { sms: true, whatsapp: true, email: false, app: false }, nabdiCode: '615428' },
  { id: 'p-215019', name: t('عبدالله المالكي', 'Abdullah Al-Malki'), initials: t('عم', 'AM'), age: 44, sex: 'm', channels: { sms: true, whatsapp: true, email: false, app: true }, nabdiCode: '615539' },
  { id: 'p-215020', name: t('نورة البلوي', 'Noura Al-Balawi'), initials: t('نب', 'NB'), age: 27, sex: 'f', channels: { sms: true, whatsapp: true, email: false, app: true }, nabdiCode: '615640' },
]
const usedCodes = new Set(patients.map((p) => p.nabdiCode))
const keep = patients.filter((p) => !NEW_PATIENTS.some((n) => n.id === p.id))
for (const n of NEW_PATIENTS) {
  if (usedCodes.has(n.nabdiCode)) throw new Error(`nabdi code clash ${n.nabdiCode}`)
  const fileNo = n.id.slice(2)
  keep.push({ ...n, fileNo, guardian: false, phoneMasked: `+966 5• ••• ${fileNo.slice(-4)}`, visits: { count: 1, lastHijri: null }, insurance: null, filled: ['age', 'familyName'] })
}
out('patients', keep)
const LAYLA = 'p-215016', REEM = 'p-215017', SARAH = 'p-215018'
const FAHD = 'p-215013'

// ── 1. Payments (D1). Every row gets the full Wave 5 shape.
const row = (o) => {
  const channel = o.channel ?? 'nabdi'
  const payment = o.payment ?? 'online'
  const method = o.method ?? (payment === 'clinic' ? 'cash' : 'mada')
  const settles = payment === 'online'
  const confirmedAt = o.confirmedAt ?? null
  const settleWeek = settles && confirmedAt ? weekStart(confirmedAt) : null
  return {
    id: o.id ?? null, branchId: o.branchId ?? 'aziziyah', source: o.source ?? 'clinic',
    bookingId: o.bookingId ?? null, caseId: o.caseId ?? null, visitId: o.visitId ?? null, planId: o.planId ?? null, sessionNo: o.sessionNo ?? null,
    patientId: o.patientId, doctorId: o.doctorId ?? null, practitionerId: o.practitionerId ?? null, serviceId: o.serviceId ?? null, label: o.label ?? null,
    channel, payment, method, instalments: method === 'tamara' ? 4 : null, gateway: o.status === 'pending' ? null : gatewayOf(method, payment), gatewayRef: o.gatewayRef ?? null,
    amountHalalas: o.amountHalalas, status: o.status ?? 'paid', code: null, paidAt: o.status === 'failed' ? null : (o.paidAt ?? null), failedAt: o.failedAt ?? null,
    receivedBy: o.receivedBy ?? null, lines: null, confirmedAt, settleWeek, refundedHalalas: 0, heldRefundedHalalas: 0, refunds: [],
    breakdown: o.status === 'failed' ? null : breakdown(o.amountHalalas, channel, payment), invoiceId: null,
    createdAt: o.createdAt ?? o.paidAt ?? o.failedAt, filled: Boolean(o.filled),
    // Wave 4 aliases kept (weekStart = settleWeek; via = where the money goes).
    weekStart: settleWeek, via: payment === 'clinic' ? 'monthly-invoice' : 'settlement', prepaidByPlan: Boolean(o.prepaidByPlan),
  }
}

const wave = read('payments')
const casePay = wave.find((p) => p.id === 'NB-P-5531')
const payments = [{ ...casePay, source: 'case', bookingId: 'NB-B-4790', visitId: null, planId: null, sessionNo: null, doctorId: 'u-khalid', practitionerId: null, serviceId: null, label: null, instalments: null, gateway: null, gatewayRef: null, failedAt: null, lines: null, confirmedAt: null, settleWeek: null, refundedHalalas: 0, heldRefundedHalalas: 0, refunds: [], filled: false, weekStart: null, via: 'settlement', prepaidByPlan: false }]

// 1a. Home care (Wave 4 done rows keep their ids; every other prepaid visit gets its row at payment time).
const DRAWN_VISIT_PAY = {
  'NB-HV-4807': { paidAt: at(R(1), '11:00'), method: 'mada' }, // INV-1448-02408 Haya
  'NB-HV-4801': { paidAt: at(R(1), '12:00'), method: 'tamara' }, // 02409 Khalid
  'NB-HV-4806': { paidAt: at(R(2), '12:30'), method: 'mada' }, // 02410 Saud (D10: 12:30, not the drawn 5:30 PM)
  'NB-HV-4820': { paidAt: at(R(4), '09:31'), method: 'applePay', gatewayRef: 'MF-88411870' }, // 02416 Abdulrahman
  'NB-HV-4821': { paidAt: at(R(4), '10:02'), method: 'mada', gatewayRef: 'MF-88412093' }, // 02417 Noura
}
const visitRow = (v, id) => {
  const d = DRAWN_VISIT_PAY[v.id] ?? {}
  const clinic = v.payment === 'clinic'
  return row({
    id, source: 'home-care', branchId: v.branchId, visitId: v.id, planId: v.planId, sessionNo: v.sessionNo, patientId: v.patientId,
    practitionerId: v.practitionerId, serviceId: v.serviceId, channel: v.channel, payment: clinic ? 'clinic' : 'online',
    method: d.method ?? (clinic ? 'cash' : 'mada'), amountHalalas: v.priceHalalas, receivedBy: clinic ? v.practitionerId : null,
    paidAt: d.paidAt ?? (clinic ? v.doneAt : v.createdAt), confirmedAt: v.status === 'done' ? v.confirmedAt : null,
    gatewayRef: d.gatewayRef, prepaidByPlan: Boolean(v.planId && v.paid), createdAt: d.paidAt ?? (clinic ? v.doneAt : v.createdAt),
  })
}
for (const old of wave.filter((p) => p.source === 'home-care')) {
  const v = visits.find((x) => x.id === old.visitId)
  payments.push(visitRow(v, old.id))
}
// v1.3: Amal's NB-HV-4863 (the «didn't reply» notification) has no payment row: a new row would change the drawn
// Finance table, the 30-day refunds and the invoice numbering (Figma wins over the brief's «matching refunds»).
const V13_LATE = new Set(['NB-HV-4863'])
const prepaidOpen = visits.filter((v) => v.paid && v.payment !== 'clinic' && v.status !== 'done' && !V13_LATE.has(v.id))

// 1b. Bookings: online-paid bookings (taken at booking) + walk-in cash at the clinic (taken at check-out).
const docOf = (b) => b.doctorId
const methodFor = (n, amount) => {
  const k = n % 10
  if (k === 9 && amount >= 20000) return 'tamara'
  return k < 5 || k === 9 ? 'mada' : k < 7 ? 'card' : 'applePay'
}
let pastSlot = 0
const bookingRows = []
for (const b of bookings) {
  if (b.status === 'cancelled') continue
  const n = Number(b.id.slice(5))
  if (b.payment === 'online') {
    let paidAt = b.requestedAt ?? b.createdAt
    // Wave 2 filled future bookings carry a createdAt after the demo now: the money was taken before (prepaid).
    if (ms(paidAt) > ms(NOW)) paidAt = at(addDays('2026-12-12', -(pastSlot % 5)), hhmm(18 * 60 + ((pastSlot++ * 17) % 180)))
    bookingRows.push(row({
      source: 'clinic', branchId: b.branchId, bookingId: b.id, patientId: b.patientId, doctorId: docOf(b), serviceId: b.serviceId,
      channel: b.channel, payment: 'online', method: methodFor(n, b.priceHalalas), amountHalalas: b.priceHalalas, paidAt,
      // The check-in code is the patient's confirmation (map §7.1); a no-show is kept by the provider (due at the mark).
      confirmedAt: b.checkedInAt ?? (b.status === 'no-show' ? b.noShowAt : null),
    }))
  } else if (b.status === 'done') {
    bookingRows.push(row({
      source: 'clinic', branchId: b.branchId, bookingId: b.id, patientId: b.patientId, doctorId: docOf(b), serviceId: b.serviceId,
      channel: b.channel, payment: 'clinic', method: 'cash', amountHalalas: b.priceHalalas, paidAt: b.finishedAt, confirmedAt: b.checkedInAt,
      receivedBy: 'u-noura',
    }))
  }
}

// 1c. The drawn Finance rows that have no booking / visit row (filled; names from the seed, D21).
const named = [
  // 02411 Layla · knee MRI · Apple Pay after a failed card try (MF-88408221 1:09 PM, no invoice).
  row({ source: 'clinic', patientId: LAYLA, serviceId: 'svc-rad-knee-mri', method: 'card', amountHalalas: 85000, status: 'failed', failedAt: at(R(2), '13:09'), gatewayRef: 'MF-88408221', filled: true }),
  row({ source: 'clinic', patientId: LAYLA, serviceId: 'svc-rad-knee-mri', method: 'applePay', amountHalalas: 85000, paidAt: at(R(2), '13:15'), confirmedAt: at(R(2), '13:40'), gatewayRef: 'MF-88408240', filled: true }),
  // 02412 Reem · paediatrics (Dr. Faisal Al-Omari) · mada; the doctor cancelled on 3 Rajab → automatic full refund.
  row({ source: 'clinic', patientId: REEM, doctorId: 'u-faisal-o', serviceId: 'svc-peds-visit', method: 'mada', amountHalalas: 20000, paidAt: at(R(2), '18:40'), filled: true }),
  // 02413 Fahd · teeth cleaning (Dr. Nouf Al-Dosari) · card; code-confirmed 10:12; 100.00 refunded on request.
  row({ source: 'clinic', patientId: FAHD, doctorId: 'u-nouf', serviceId: 'svc-dent-clean', method: 'card', amountHalalas: 35000, paidAt: at(R(3), '10:00'), confirmedAt: at(R(3), '10:12'), filled: true }),
  // 02414 Sarah Al-Dosari · dermatology · walk-in, cash at the clinic (CASH-0912), never through the settlement.
  row({ source: 'clinic', patientId: SARAH, doctorId: 'u-sultan', serviceId: 'svc-derm-consult', channel: 'walkin', payment: 'clinic', method: 'cash', amountHalalas: 25000, paidAt: at(R(3), '11:20'), confirmedAt: at(R(3), '11:05'), receivedBy: 'u-noura', gatewayRef: 'CASH-0912', filled: true }),
]
const [layFail, layla, reem, fahd, sarah] = named

// 1d. Own-website lines of the 1 Nov week (not on the 6-week list) whose later partial refunds are the drawn refunds of
// 15–21 Nov (500.00) and 22–28 Nov (410.00), and 230.00 of the 320.00 of 6–12 Dec (D4: own-website commission 0%, so
// the refund costs its full amount; keeps the drawn paid weeks' commission exact).
const ownSrc = [
  row({ source: 'clinic', channel: 'online', patientId: 'p-212010', serviceId: 'svc-rad-knee-mri', method: 'card', amountHalalas: 85000, paidAt: at('2026-11-01', '19:10'), confirmedAt: at('2026-11-02', '10:20'), filled: true }),
  row({ source: 'clinic', channel: 'online', patientId: 'p-212014', serviceId: 'svc-rad-knee-mri', method: 'mada', amountHalalas: 85000, paidAt: at('2026-11-02', '20:05'), confirmedAt: at('2026-11-04', '11:40'), filled: true }),
  row({ source: 'clinic', channel: 'online', patientId: 'p-212021', doctorId: 'u-nouf', serviceId: 'svc-dent-filling', method: 'mada', amountHalalas: 40000, paidAt: at('2026-11-03', '18:30'), confirmedAt: at('2026-11-05', '16:15'), filled: true }),
]

// ── 2. Filled history (D2): settled Nabdi online lines so every drawn week holds; clinic money of Jumada II (D5, D6).
const fillPatients = patients.filter((p) => /^p-212\d{3}$/.test(p.id) && p.id !== 'p-211507').map((p) => p.id)
let pIdx = 0
const nextPatient = () => fillPatients[(pIdx++ * 7) % fillPatients.length]
const DOCS = {}
for (const u of users) if (u.role === 'doctor' && u.clinicId) (DOCS[u.clinicId] ??= []).push(u.id)
const docFor = (svcId, i) => { const l = DOCS[SVC[svcId]?.clinicId] ?? []; return l.length ? l[i % l.length] : null }
// Services the filled clinic rows use (no home care: those come from Wave 4 visits only).
const POOL = ['svc-int-visit', 'svc-dent-check', 'svc-ortho-follow', 'svc-pt-knee', 'svc-peds-visit', 'svc-lab-vitd', 'svc-ortho-visit', 'svc-lab-lipid',
  'svc-pt-back', 'svc-obgyn-visit', 'svc-lab-hba1c', 'svc-int-follow', 'svc-rad-xray-chest', 'svc-eye-consult', 'svc-peds-vacc', 'svc-ent-consult',
  'svc-derm-consult', 'svc-dent-clean', 'svc-lab-cbc', 'svc-dent-fluoride', 'svc-obgyn-preg', 'svc-pt-rehab', 'svc-dent-filling']
const price = (id) => SVC[id].priceHalalas
/** n service ids whose catalogue prices sum to exactly `total` halalas (exact DP over 10-riyal units, picks stay near the average). */
function fitServices(n, total, pool = POOL) {
  const U = 1000
  if (total % U) throw new Error(`fit: ${total} is not a multiple of ${U}`)
  const units = [...new Set(pool)].map((id) => ({ id, u: price(id) / U }))
  const T = total / U
  // reach[k] = Set of sums reachable with exactly k rows.
  const reach = [new Set([0])]
  for (let k = 1; k <= n; k++) {
    const next = new Set()
    for (const s of reach[k - 1]) for (const { u } of units) if (s + u <= T) next.add(s + u)
    reach.push(next)
  }
  if (!reach[n].has(T)) throw new Error(`fit: ${total} not reachable with ${n} rows`)
  const ids = []
  let rem = T
  for (let i = 0; i < n; i++) {
    const left = n - i - 1
    const avg = rem / (n - i)
    const order = [...units].sort((a, b) => Math.abs(a.u - avg) - Math.abs(b.u - avg) || ((units.indexOf(a) + i * 7) % units.length) - ((units.indexOf(b) + i * 7) % units.length))
    // rotate among the 4 closest so rows vary
    const ok = order.filter((c) => reach[left].has(rem - c.u))
    const pick = ok[(i * 3) % Math.min(4, ok.length)]
    ids.push(pick.id)
    rem -= pick.u
  }
  return ids
}
const METHOD_CYCLE = ['mada', 'mada', 'applePay', 'mada', 'card', 'mada', 'applePay', 'tamara', 'mada', 'card']
// Tamara only on 200.00 and up (instalments); mada otherwise.
const methodOf = (k, amount) => { const m = METHOD_CYCLE[k % METHOD_CYCLE.length]; return m === 'tamara' && amount < 20000 ? 'mada' : m }
const lineDays = (week, clinicOnly = true) => [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(week, i)).filter((d) => !clinicOnly || weekday(d) !== 5)

const filled = []
const settledIn = (rows, week) => rows.filter((p) => p.status === 'paid' && p.payment === 'online' && p.settleWeek === week)
// Drawn weeks (Figma 2003:54): sessions + sessions value.
const TARGETS = { '2026-11-08': [109, 1648000], '2026-11-15': [118, 1732000], '2026-11-22': [124, 1820000], '2026-11-29': [131, 1984000], '2026-12-06': [146, 2156000] }
const realSoFar = [...payments, ...bookingRows, ...named, ...ownSrc]
let fIdx = 0
for (const [week, [sessions, value]] of Object.entries(TARGETS)) {
  const real = settledIn(realSoFar, week)
  const n = sessions - real.length
  const v = value - real.reduce((s, p) => s + p.amountHalalas, 0)
  // Wave 7 (WAVE7_PLUMBING D2): once real bookings already reach the drawn week (6–12 Dec after the 7-day backfill),
  // live wins: no filled lines, the week's numbers are whatever the real rows give.
  if (n <= 0 || v <= 0) { console.log(`finance: week ${week} has ${real.length} real lines (drawn ${sessions}), no filled lines`); continue }
  const ids = fitServices(n, v)
  const days = lineDays(week)
  ids.forEach((sid, i) => {
    const day = days[i % days.length]
    const conf = at(day, hhmm(9 * 60 + ((i * 47 + fIdx) % 660)))
    let paidAt = minus(conf, (1 + (i % 3)) * 1440 + 90 + ((i * 13) % 120))
    // Prepaid before the session; never later than 1 Rajab 10:59 so the drawn ten stay the newest invoices (§6.3).
    if (ms(paidAt) > ms(at(R(1), '10:59'))) paidAt = minus(at(R(1), '10:59'), (i % 50) * 11)
    filled.push(row({
      source: 'clinic', patientId: nextPatient(), doctorId: docFor(sid, i), serviceId: sid, channel: 'nabdi', payment: 'online',
      method: methodOf(i + fIdx, price(sid)),
      amountHalalas: price(sid), paidAt, confirmedAt: conf, filled: true,
    }))
    fIdx++
  })
}
// Jumada II 1448 money taken at the clinic (cash): Nabdi bookings 12,650.00 (→ the 1,265.00 monthly Nabdi invoice, D5),
// own-website bookings paid at the clinic 12,080.00 and walk-ins 7,950.00 (Statements revenue by channel, D6).
const JII = { from: J(1), to: J(29) }
const jiiDays = []
for (let d = JII.from; d <= JII.to; d = addDays(d, 1)) if (weekday(d) !== 5) jiiDays.push(d)
const CLINIC_MIX = [['nabdi', 1265000, 58], ['online', 1208000, 60], ['walkin', 795000, 40]]
// Wave 7 (D2): real Jumada II clinic money (the 7–9 Dec backfill's walk-ins) counts towards the drawn totals first.
const jiiReal = [...bookingRows, ...named].filter((p) => p.status === 'paid' && p.payment === 'clinic' && riyadh(p.paidAt) >= JII.from && riyadh(p.paidAt) <= JII.to)
for (const [channel, drawnTotal, drawnN] of CLINIC_MIX) {
  const mine = jiiReal.filter((p) => p.channel === channel)
  const n = drawnN - mine.length
  const total = drawnTotal - mine.reduce((s, p) => s + p.amountHalalas, 0)
  if (n <= 0 || total <= 0) continue
  fitServices(n, total).forEach((sid, i) => {
    const day = jiiDays[(i * 3 + channel.length) % jiiDays.length]
    const paidAt = at(day, hhmm(9 * 60 + ((i * 53 + channel.length * 7) % 690)))
    filled.push(row({
      source: 'clinic', patientId: nextPatient(), doctorId: docFor(sid, i), serviceId: sid, channel, payment: 'clinic', method: 'cash',
      amountHalalas: price(sid), paidAt, confirmedAt: minus(paidAt, 20), receivedBy: i % 2 ? 'u-noura' : 'u-abdullah-h', filled: true,
    }))
  })
}

// ── 3. Ids, gateway refs (time order). NB-P-5531 stays first; Wave 4 rows keep NB-P-54xx; new rows NB-P-5532….
const fresh = [...prepaidOpen.map((v) => visitRow(v, null)), ...bookingRows, ...named, ...ownSrc, ...filled]
const timeOf = (p) => p.paidAt ?? p.failedAt
fresh.sort((a, b) => ms(timeOf(a)) - ms(timeOf(b)) || String(a.bookingId ?? a.visitId ?? a.patientId).localeCompare(String(b.bookingId ?? b.visitId ?? b.patientId)))
fresh.forEach((p, i) => { p.id = `NB-P-${5532 + i}` })
payments.push(...fresh)
for (const v of visits) {
  const p = payments.find((x) => x.visitId === v.id)
  if (p && v.money) v.money.paymentId = p.id
}
const byTime = [...payments].filter((p) => p.status !== 'pending').sort((a, b) => ms(timeOf(a)) - ms(timeOf(b)) || a.id.localeCompare(b.id))
let mf = 0, tm = 0
const cashRows = byTime.filter((p) => p.gateway === 'clinic')
const sarahAt = cashRows.indexOf(sarah)
cashRows.forEach((p, i) => { if (!p.gatewayRef) p.gatewayRef = `CASH-${String(912 - sarahAt + i).padStart(4, '0')}` })
for (const p of byTime) {
  if (p.gatewayRef) continue
  if (p.gateway === 'tamara') p.gatewayRef = `TM-${5510001 + tm++ * 13}`
  else p.gatewayRef = `MF-${88100003 + mf++ * 29}`
}
if (sarah.gatewayRef !== 'CASH-0912') throw new Error('CASH-0912 moved')

// ── 4. Refunds + credit notes + refund requests (D4: providerCost; held money costs nothing; sent week = deduction).
const lineOf = (p) => ({ confirmed: Boolean(p.confirmedAt) })
function effectOf(p, amount) {
  const b = p.breakdown
  if (p.payment === 'clinic') return { amount, heldPart: 0, settledPart: amount, commissionReturned: 0, commissionVatReturned: 0, feeKept: 0, feeVatKept: 0, providerCost: amount, settles: false }
  const held = !lineOf(p).confirmed
  const settledPart = held ? 0 : amount
  const share = (v) => (settledPart ? Math.round((v * settledPart) / b.gross) : 0)
  const commissionReturned = share(b.commission)
  const commissionVatReturned = share(b.commissionVat) // v1.1: the VAT on a returned commission comes back with it
  // Review B1: the fee is only ever taken on what settles; a held refund keeps no fee from the provider (its VAT stays with it).
  return {
    amount, heldPart: held ? amount : 0, settledPart, commissionReturned, commissionVatReturned, feeKept: share(b.paymentFee), feeVatKept: share(b.paymentFeeVat),
    providerCost: settledPart - commissionReturned - commissionVatReturned, settles: true,
  }
}
const visitPay = (id) => payments.find((p) => p.visitId === id)
const REFUNDS = [
  { p: ownSrc[0], amount: 50000, kind: 'partial', reason: 'partly-delivered', by: 'u-sarah', auto: false, causedBy: 'provider', createdAt: at('2026-11-18', '11:00'), doneAt: at('2026-11-25', '10:00') },
  { p: ownSrc[1], amount: 41000, kind: 'partial', reason: 'partly-delivered', by: 'u-abdulaziz', auto: false, causedBy: 'provider', createdAt: at('2026-11-24', '12:30'), doneAt: at('2026-11-26', '09:00') },
  { p: ownSrc[2], amount: 23000, kind: 'partial', reason: 'partly-delivered', by: 'u-sarah', auto: false, causedBy: 'provider', createdAt: at('2026-12-08', '12:00'), doneAt: at('2026-12-09', '12:00') },
  { p: visitPay('NB-HV-4806'), amount: 15000, kind: 'full', reason: 'patient-not-home', by: 'auto', auto: true, causedBy: 'patient', createdAt: at(R(2), '17:48'), doneAt: at(R(2), '17:48') },
  { p: reem, amount: 20000, kind: 'full', reason: 'cancelled-by-us', by: 'auto', auto: true, causedBy: 'provider', createdAt: at(R(3), '09:10'), doneAt: at(R(3), '09:10'), gatewayRef: 'MF-88409770', requestId: 'RQ-0003', destination: 'wallet' }, // v1.3: «رجعت لمحفظة نبضي · وصلتها على طول»
  { p: visitPay('NB-HV-4809'), amount: 30000, kind: 'full', reason: 'patient-cancelled', by: 'auto', auto: true, causedBy: 'patient', createdAt: at(R(3), '09:12'), doneAt: at(R(3), '09:12') },
  { p: fahd, amount: 10000, kind: 'partial', reason: 'partly-delivered', by: 'u-sarah', auto: false, causedBy: 'patient', createdAt: at(R(3), '15:05'), doneAt: null, gatewayRef: 'MF-88409915', requestId: 'RQ-0002' },
]
const refunds = []
const creditNotes = []
let rfRef = 0
REFUNDS.sort((a, b) => ms(a.createdAt) - ms(b.createdAt)).forEach((r, i) => {
  const id = `RF-${String(i + 1).padStart(4, '0')}`
  const cn = `CN-1448-${String(i + 1).padStart(5, '0')}`
  const effect = effectOf(r.p, r.amount)
  refunds.push({
    id, paymentId: r.p.id, invoiceId: null, creditNoteId: cn, branchId: r.p.branchId, patientId: r.p.patientId, amountHalalas: r.amount, kind: r.kind,
    reason: r.reason, note: null, by: r.by, requestId: r.requestId ?? null, auto: r.auto, causedBy: r.causedBy, effect,
    status: r.doneAt ? 'done' : 'refunding', createdAt: r.createdAt, sentAt: r.createdAt, doneAt: r.doneAt,
    method: r.p.method, gateway: r.p.gateway, gatewayRef: r.gatewayRef ?? (r.p.gateway === 'tamara' ? `TM-${5590001 + rfRef++ * 7}` : `MF-${88300007 + rfRef++ * 31}`),
    // v1.3: destination wallet | original (every older refund went back the way it was paid).
    etaKey: r.destination === 'wallet' ? 'wallet' : r.p.method === 'tamara' ? 'tamara' : r.p.method === 'cash' ? 'cash' : 'card', destination: r.destination ?? 'original', filled: r.p.filled || undefined,
  })
  r.p.refundedHalalas += r.amount
  r.p.heldRefundedHalalas += effect.heldPart // review B1: settles on the remainder if ever confirmed
  r.p.refunds.push(id)
  const net = netFromGross(r.amount)
  creditNotes.push({ id: cn, invoiceId: null, refundId: id, paymentId: r.p.id, amountHalalas: r.amount, vatHalalas: r.amount - net, issuedAt: r.createdAt })
})
const refundRequests = [
  { id: 'RQ-0001', paymentId: visitPay('NB-HV-4804').id, invoiceId: null, patientId: 'p-215003', branchId: 'aziziyah', amountHalalas: 15000,
    reason: 'not-done', reasonText: t('تأخرت الزيارة ساعتين وألغيتها', 'The visit was 2 hours late so I cancelled'), requestedAt: at(R(4), '08:40'), dueAt: at(R(6), '08:40'),
    status: 'awaiting', decidedAt: null, decidedBy: null, declineReason: null, declineMessage: null, refundId: null, dispute: null },
  { id: 'RQ-0002', paymentId: fahd.id, invoiceId: null, patientId: FAHD, branchId: 'aziziyah', amountHalalas: 10000,
    reason: 'partly-delivered', reasonText: t('ما سوّينا التلميع المتفق عليه', 'Polishing wasn’t done as agreed'), requestedAt: at(R(3), '14:20'), dueAt: at(R(5), '14:20'),
    status: 'approved', decidedAt: at(R(3), '15:05'), decidedBy: 'u-sarah', declineReason: null, declineMessage: null, refundId: refunds.find((r) => r.requestId === 'RQ-0002').id, dispute: null },
  { id: 'RQ-0003', paymentId: reem.id, invoiceId: null, patientId: REEM, branchId: 'aziziyah', amountHalalas: 20000,
    reason: 'cancelled-by-us', reasonText: t('الطبيب اعتذر عن الموعد', 'The doctor cancelled the appointment'), requestedAt: at(R(3), '09:10'), dueAt: at(R(5), '09:10'),
    status: 'auto', decidedAt: at(R(3), '09:10'), decidedBy: 'auto', declineReason: null, declineMessage: null, refundId: refunds.find((r) => r.requestId === 'RQ-0003').id, dispute: null },
]

// ── 5. Invoices (ZATCA simplified, one per successful payment, D10). Review S2: ONE sequential counter in issue order
// (issue time = the moment the money is taken = paidAt), no gaps; the newest seeded invoice is INV-1448-02417 (Noura,
// 4 Rajab 10:02) so the case NB-C-2207 paid at runtime still gets INV-1448-02418 (D9). The drawn rows keep their sends.
const DRAWN_SENDS = new Map([
  [visitPay('NB-HV-4807').id, ['sms', 'whatsapp']], [visitPay('NB-HV-4801').id, ['app']], [visitPay('NB-HV-4806').id, ['sms']], [layla.id, ['app', 'email']],
  [reem.id, ['whatsapp']], [fahd.id, ['sms']], [sarah.id, []], [visitPay('NB-HV-4820').id, ['app']], [visitPay('NB-HV-4821').id, ['sms', 'whatsapp']],
])
const LAST_INVOICE = 2417
const paid = byTime.filter((p) => p.status === 'paid')
const no = new Map(paid.map((p, i) => [p.id, LAST_INVOICE - (paid.length - 1 - i)]))
if (Math.min(...no.values()) < 1) throw new Error('invoice numbers below 1')
const invId = (n) => `INV-1448-${String(n).padStart(5, '0')}`
const invoices = paid.map((p) => {
  const n = no.get(p.id)
  const s = SVC[p.serviceId]
  const total = p.amountHalalas
  const refunded = p.refundedHalalas
  const sendList = DRAWN_SENDS.get(p.id) ?? (p.payment === 'clinic' ? [] : ['app'])
  p.invoiceId = invId(n)
  return {
    id: invId(n), type: 'simplified', branchId: p.branchId, paymentId: p.id, patientId: p.patientId, caseId: p.caseId, bookingId: p.bookingId, visitId: p.visitId,
    issuedAt: p.paidAt, lines: [{ serviceId: p.serviceId, label: s ? s.name : p.label, qty: 1, unitHalalas: total, totalHalalas: total }],
    totalHalalas: total, vatHalalas: total - netFromGross(total), refundedHalalas: refunded,
    status: refunded <= 0 ? 'paid' : refunded >= total ? 'refunded' : 'partly-refunded',
    sends: sendList.length ? [{ at: p.paidAt, channels: sendList, by: null }] : [], creditNoteIds: [], qrPlaceholder: true, filled: p.filled || undefined,
  }
}).sort((a, b) => a.id.localeCompare(b.id))
for (const r of refunds) {
  const p = payments.find((x) => x.id === r.paymentId)
  r.invoiceId = p.invoiceId
  const cn = creditNotes.find((c) => c.id === r.creditNoteId)
  cn.invoiceId = p.invoiceId
  if (p.invoiceId) invoices.find((i) => i.id === p.invoiceId).creditNoteIds.push(cn.id) // v1.3 rows have no invoice
}
for (const rq of refundRequests) rq.invoiceId = payments.find((p) => p.id === rq.paymentId).invoiceId
if (visitPay('NB-HV-4821').invoiceId !== 'INV-1448-02417') throw new Error(`newest invoice ${visitPay('NB-HV-4821').invoiceId}`)
for (let i = 1; i < invoices.length; i++) {
  if (Number(invoices[i].id.slice(-5)) !== Number(invoices[i - 1].id.slice(-5)) + 1 || ms(invoices[i].issuedAt) < ms(invoices[i - 1].issuedAt)) throw new Error(`invoice order ${invoices[i].id}`)
}

// ── 6. Transfers (one per closed week; sent Sunday 8:05 AM, the single source the Dashboard reads; TRF-1448-0704-7731).
const BANK = { name: t('مصرف الراجحي', 'Al Rajhi Bank'), last4: '4417' }
const trfRef = (week, seq) => {
  const h = toHijri(addDays(week, 7))
  return `TRF-${h.year}-${String(h.month).padStart(2, '0')}${String(h.day).padStart(2, '0')}-${String(seq).padStart(4, '0')}`
}
const transfers = []
const WEEKS = ['2026-11-01', '2026-11-08', '2026-11-15', '2026-11-22', '2026-11-29', '2026-12-06']
WEEKS.forEach((w, i) => {
  const payday = addDays(w, 7)
  const last = w === '2026-12-06'
  transfers.push({
    id: w, weekStart: w, closedAt: at(addDays(w, 6), '23:59'), checkedAt: at(payday, '06:00'), sentAt: at(payday, '08:05'),
    ref: trfRef(w, last ? 7731 : 7731 - (WEEKS.length - 1 - i) * 173), reachedAt: last ? null : at(addDays(payday, 1), '10:00'), bank: BANK, issues: [],
  })
})
if (transfers.at(-1).ref !== 'TRF-1448-0704-7731') throw new Error(`w0 transfer ref ${transfers.at(-1).ref}`)

// ── 7. Monthly Nabdi invoice (D5): 10% of Jumada II Nabdi pay-at-clinic money + 15% VAT on it (v1.1 lead decision 2,
// per payment); issued Sun 4 Rajab, comes off the settlement of 4–10 Rajab (paid Sun 11 Rajab).
const jiiNabdiClinic = payments.filter((p) => p.status === 'paid' && p.payment === 'clinic' && p.channel === 'nabdi' && riyadh(p.paidAt) >= JII.from && riyadh(p.paidAt) <= JII.to)
const nabdiCommission = jiiNabdiClinic.reduce((s, p) => s + Math.round(p.amountHalalas * 0.1), 0)
const nabdiVat = jiiNabdiClinic.reduce((s, p) => s + pct(Math.round(p.amountHalalas * 0.1), 0.15), 0)
const nabdiAmount = nabdiCommission + nabdiVat
if (nabdiCommission !== 126500 || nabdiAmount !== 145475) throw new Error(`Nabdi invoice ${nabdiCommission} + VAT ${nabdiVat}`)
const nabdiInvoices = [{ id: 'NB-INV-1448-06', month: { y: 1448, m: 6 }, from: JII.from, to: JII.to, amountHalalas: nabdiAmount, commissionHalalas: nabdiCommission, vatHalalas: nabdiVat, paymentsCount: jiiNabdiClinic.length,
  issuedAt: at(R(4), '06:00'), deductWeek: R(4), payday: R(11), status: 'due' }] // status by date (due until payday), review S9

// ── Write.
payments.sort((a, b) => (a.id === 'NB-P-5531' ? -1 : b.id === 'NB-P-5531' ? 1 : a.id.localeCompare(b.id)))
out('payments', payments)
out('visits', visits)
out('invoices', invoices)
out('creditNotes', creditNotes)
out('refunds', refunds)
out('refundRequests', refundRequests)
out('transfers', transfers)
out('nabdiInvoices', nabdiInvoices)
out('settlementIssues', [])

const sum = (rows) => rows.reduce((s, p) => s + p.amountHalalas, 0)
const wk = (w) => settledIn(payments, w)
console.log(`finance seed written: ${payments.length} payments (${filled.length} filled) · ${invoices.length} invoices · ${refunds.length} refunds · ` +
  `${refundRequests.length} requests · ${transfers.length} transfers · Nabdi invoice ${nabdiAmount / 100} · ` +
  WEEKS.slice(1).map((w) => `${w}: ${wk(w).length}/${sum(wk(w)) / 100}`).join(' · '))
