// Wave 5 seed: Reviews (docs/WAVE5_MAP.md §5.7, §6.7; lead decisions D11–D14, D21 in docs/WAVE5_PLUMBING.md).
// Run after finance (`npm run seed`). Writes data/seed/reviews.json (the 8 drawn reviews, texts word for word) and
// data/seed/reviewStats.json (Nabdi's aggregate snapshot). Reviewer names are NOT stored: «سلمى ش.» is computed from the
// patient record (reviewerName). The distribution is re-weighted so the COMPUTED average is 4.6 from 1,284 (D11).
import { writeFileSync, readFileSync } from 'node:fs'

const out = (name, data) => writeFileSync(`data/seed/${name}.json`, JSON.stringify(data, null, 2) + '\n')
const read = (name) => JSON.parse(readFileSync(`data/seed/${name}.json`, 'utf8'))
const t = (ar, en) => ({ ar, en })
const at = (date, hhmm) => `${date}T${hhmm}:00+03:00`
// Hijri anchors (checked in finance.mjs): 20 JII = 30 Nov · 21 JII = 1 Dec · 25 JII = 5 Dec · 2/3/4 Rajab = 11/12/13 Dec.
const D = { j20: '2026-11-30', j21: '2026-12-01', j22: '2026-12-02', j25: '2026-12-05', j26: '2026-12-06', r2: '2026-12-11', r3: '2026-12-12', r4: '2026-12-13' }
const plus48 = (iso) => new Date(Date.parse(iso) + 48 * 3600000 + 3 * 3600000).toISOString().slice(0, 19) + '+03:00'

const refunds = read('refunds')
const fahdRefund = refunds.find((r) => r.requestId === 'RQ-0002')
const payments = read('payments')
const layla = payments.find((p) => p.patientId === 'p-215016' && p.status === 'paid')
const fahdPay = payments.find((p) => p.id === fahdRefund.paymentId)
const reemPay = payments.find((p) => p.patientId === 'p-215017' && p.status === 'paid')

const R = (o) => ({
  id: null, branchId: 'aziziyah', patientId: o.patientId, verified: o.verified ?? true, source: o.source ?? null,
  doctorId: o.doctorId ?? null, practitionerId: o.practitionerId ?? null, serviceId: o.serviceId ?? null, serviceLabel: o.serviceLabel ?? null,
  unitLabel: o.unitLabel ?? null, rating: o.rating, aspects: o.aspects, text: o.text, createdAt: o.createdAt, replyDueAt: plus48(o.createdAt),
  status: o.reply || o.report ? (o.reply ? 'replied' : 'reported') : 'awaiting-reply', hidden: Boolean(o.hidden), reply: o.reply ?? null, report: o.report ?? null,
  linkedRefundId: o.linkedRefundId ?? null, partialMask: Boolean(o.partialMask), filled: o.filled ?? undefined,
})
const reply = (text, date, hhmm) => ({ text, by: 'u-sarah', at: at(date, hhmm), editedAt: null, notify: true })

const reviews = [
  // Reported · Noura B. — report declined (D13: reason 'other', details «معلومات غير صحيحة»).
  R({ patientId: 'p-215020', serviceId: 'svc-lab-cbc', serviceLabel: t('تحاليل دم', 'Blood tests'), unitLabel: t('المختبر', 'Lab'), rating: 2,
    aspects: { manner: 3, cleanliness: 4, punctuality: 1, priceClarity: 3 }, createdAt: at(D.j20, '15:20'),
    text: t('النتائج تأخرت يومين عن الموعد اللي قالوه، واضطريت أتصل أكثر من مرة.', 'Results came two days later than promised, and I had to call more than once.'),
    report: { reason: 'other', details: t('معلومات غير صحيحة', 'incorrect information'), by: 'u-sarah', at: at(D.j21, '10:00'), dueAt: at('2026-12-03', '10:00'),
      status: 'declined', decidedAt: at(D.j22, '11:00'),
      note: t('التقييم يوصف تجربة المريضة ومافيه مخالفة لسياسة نبضي. تقدرون تردّون عليه وتوضحون.', 'The review describes the patient’s own experience and breaks no Nabdi policy. You can reply to clarify.') } }),
  // Reported · Nabdi user — removed (not a real visit), hidden from the public and from All.
  R({ patientId: null, verified: false, serviceLabel: null, rating: 1, aspects: { manner: 1, cleanliness: 1, punctuality: 1, priceClarity: 1 }, createdAt: at(D.j25, '09:10'),
    text: t('أسوأ مستشفى، لا أحد يروح له.', 'Worst hospital, nobody should go there.'), hidden: true,
    report: { reason: 'not-real', details: null, by: 'u-sarah', at: at(D.j25, '12:00'), dueAt: at('2026-12-08', '12:00'), status: 'removed', decidedAt: at(D.j26, '10:00'),
      note: t('تأكدنا إن ما فيه أي حجز أو زيارة لهالحساب عندكم، وشلنا التقييم.', 'We confirmed this account had no booking or visit with you, and removed the review.') } }),
  // Layla H. — Knee MRI (no practitioner), replied.
  R({ patientId: 'p-215016', source: { kind: 'payment', id: layla.id }, serviceId: 'svc-rad-knee-mri', rating: 4, aspects: { manner: 5, cleanliness: 5, punctuality: 3, priceClarity: 4 },
    createdAt: at(D.r2, '16:00'), text: t('المكان نظيف والفني محترف، بس الاستقبال كان زحمة.', 'Clean place and a professional technician, but reception was crowded.'),
    reply: reply(t('شكرًا يا ليلى، وصلت ملاحظتك عن الاستقبال وزدنا موظف وقت الذروة.', 'Thanks, Layla. We’ve added a receptionist at peak times.'), D.r2, '18:00') }),
  // Abdullah M. — report under review (offensive), text partly masked by Nabdi.
  R({ patientId: 'p-215019', doctorId: 'u-majed', serviceId: 'svc-int-visit', rating: 1, aspects: { manner: 1, cleanliness: 3, punctuality: 2, priceClarity: 3 },
    createdAt: at(D.r2, '20:15'), partialMask: true, text: t('... الدكتور ما يفهم شي.', '... the doctor knows nothing.'),
    report: { reason: 'offensive', details: t('فيه شتيمة مباشرة للدكتور', 'Direct insult to the doctor'), by: 'u-sarah', at: at(D.r3, '09:30'), dueAt: at('2026-12-14', '09:30'),
      status: 'under-review', decidedAt: null, note: null } }),
  // Reem A. — paediatrics (Dr. Faisal Al-Omari), replied (after the automatic refund of 3 Rajab 9:10).
  R({ patientId: 'p-215017', source: { kind: 'payment', id: reemPay.id }, doctorId: 'u-faisal-o', serviceId: 'svc-peds-visit', rating: 3,
    aspects: { manner: 4, cleanliness: 4, punctuality: 1, priceClarity: 4 }, createdAt: at(D.r3, '11:00'),
    text: t('انلغى الموعد من عندهم، بس رجعوا لي المبلغ بسرعة.', 'They cancelled the appointment, but refunded me quickly.'),
    reply: reply(t('نعتذر منك يا ريم، الدكتور اعتذر لظرف طارئ. حجزنا لك أولوية بالموعد الجاي.', 'We’re sorry, Reem; the doctor had an emergency. You have priority for the next slot.'), D.r3, '12:30') }),
  // Mohammed Q. — knee treatment plan (Dr. Khalid Al-Mutairi), replied.
  R({ patientId: 'p-211507', source: { kind: 'case', id: 'NB-C-2207' }, doctorId: 'u-khalid', serviceLabel: t('خطة علاج الركبة', 'Knee treatment plan'), rating: 5,
    aspects: { manner: 5, cleanliness: 5, punctuality: 5, priceClarity: 5 }, createdAt: at(D.r3, '13:00'),
    text: t('د. خالد شرح الخطة بوضوح، والأسعار كانت واضحة من البداية في التطبيق.', 'Dr. Khalid explained the plan clearly and prices were clear from the start in the app.'),
    reply: reply(t('نورتنا يا محمد، ونتمنى لك شفاء عاجل. الجلسات ماشية على الخطة إن شاء الله.', 'Thank you, Mohammed. We wish you a speedy recovery; your sessions are on track.'), D.r3, '17:00') }),
  // Fahd S. — teeth cleaning (Dr. Nouf Al-Dosari), awaiting; linked to his 100.00 refund (refunding).
  R({ patientId: 'p-215013', source: { kind: 'payment', id: fahdPay.id }, doctorId: 'u-nouf', serviceId: 'svc-dent-clean', rating: 2,
    aspects: { manner: 3, cleanliness: 4, punctuality: 1, priceClarity: 3 }, createdAt: at(D.r3, '14:40'), linkedRefundId: fahdRefund.id,
    text: t('الانتظار طويل، جلست 40 دقيقة بعد موعدي، والتلميع ما انعمل.', 'A long wait, 40 minutes after my time, and the polishing wasn’t done.') }),
  // Salma S. — wound dressing at home with Mona (NB-HV-4803), awaiting, 43 h left at 10:40.
  R({ patientId: 'p-215007', source: { kind: 'visit', id: 'NB-HV-4803' }, practitionerId: 'pr-mona', serviceId: 'svc-hhc-wound', rating: 5,
    aspects: { manner: 5, cleanliness: 5, punctuality: 5, priceClarity: 5 }, createdAt: at(D.r4, '05:40'),
    text: t('منى جات بوقتها وكانت مرتبة ومحترمة، وشرحت لي كل شي عن الجرح. الله يعطيكم العافية.', 'Mona came on time, was neat and respectful, and explained everything about the wound. Thank you.') }),
]
reviews.forEach((r, i) => { r.id = `RV-${String(1041 + i).padStart(4, '0')}` })
// Newest first.
reviews.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
out('reviews', reviews)

// Nabdi's aggregate (Overall / Aspects / Replies cards). D11: 960 / 210 / 52 / 32 / 30 = 1,284 → 5,890 / 1,284 = 4.587 → «4.6».
const dist = { 5: 960, 4: 210, 3: 52, 2: 32, 1: 30 }
const count = Object.values(dist).reduce((s, n) => s + n, 0)
if (count !== 1284) throw new Error(`review count ${count}`)
out('reviewStats', {
  count, dist, aspects: { manner: 4.8, cleanliness: 4.7, punctuality: 4.2, priceClarity: 4.5 }, replyRatePct: 92, avgReplyHours: 5, asOf: at(D.r4, '06:00'),
  // Top 6 by count are listed (D12: seed names; Mona 4.9 · 126 = Wave 4 practitioners.rating).
  byPractitioner: [
    { kind: 'user', id: 'u-khalid', specialty: t('عظام', 'Ortho'), avg: 4.9, count: 214 },
    { kind: 'practitioner', id: 'pr-mona', specialty: t('تمريض', 'Nursing'), avg: 4.9, count: 126 },
    { kind: 'user', id: 'u-sultan', specialty: t('جلدية', 'Derm'), avg: 4.7, count: 188 },
    { kind: 'practitioner', id: 'pr-majed', specialty: t('علاج طبيعي', 'Physio'), avg: 4.6, count: 97 },
    { kind: 'user', id: 'u-faisal-o', specialty: t('أطفال', 'Paeds'), avg: 4.4, count: 161 },
    { kind: 'user', id: 'u-nouf', specialty: t('أسنان', 'Dental'), avg: 4.1, count: 143 },
  ],
})
console.log(`reviews seed written: ${reviews.length} reviews · stats ${count} (avg ${(Object.entries(dist).reduce((s, [k, n]) => s + k * n, 0) / count).toFixed(3)})`)
