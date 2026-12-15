// Wave 6 seed (docs/WAVE6_MAP.md §6.7–§6.10): notifications, support tickets, help topics + articles, security events.
// Runs last in `npm run seed` (after reviews.mjs). Q15: every notification points at a real seeded item and its text is
// built at read time from that item; only the drawn 10 rows are seeded. Run: node scripts/seed/settings.mjs
import { writeFileSync, readFileSync } from 'node:fs'
const out = (name, data) => writeFileSync(`data/seed/${name}.json`, JSON.stringify(data, null, 2) + '\n')
const read = (name) => JSON.parse(readFileSync(`data/seed/${name}.json`, 'utf8'))
const t = (ar, en) => ({ ar, en })
const must = (cond, msg) => {
  if (!cond) throw new Error(`settings seed: ${msg}`)
}

// The referenced items must exist (seed items win, Q15).
must(read('requests').some((r) => r.id === 'NB-B-4821' && r.status === 'awaiting-reply'), 'NB-B-4821 awaiting')
must(read('visits').some((v) => v.id === 'NB-HV-4821'), 'NB-HV-4821')
must(read('reviews').some((r) => r.id === 'RV-1047'), 'RV-1047')
must(read('refundRequests').some((r) => r.id === 'RQ-0001' && r.status === 'awaiting'), 'RQ-0001 awaiting')
must(read('transfers').some((x) => x.weekStart === '2026-12-06' && x.sentAt), 'transfer 2026-12-06 sent')
must(read('serviceLog').some((x) => x.id === 'SL-2' && x.result === 'approved'), 'SL-2 approved')
must(read('users').some((u) => u.id === 'u-hind' && u.status === 'invited'), 'u-hind invited')

// Security events (§6.10): the new-device sign-in of row 8.
out('securityEvents', [
  { id: 'SE-0001', userId: 'u-sarah', kind: 'new-device', deviceId: 'dev-2', device: t('Chrome على Windows', 'Chrome on Windows'), place: t('الرياض', 'Riyadh'), at: '2026-12-12T11:02:00+03:00', by: 'u-sarah', endedAt: null },
])

// Notifications (§6.7). readBy: per user (Q41). Unread for Sarah = rows 1–5 (Today 4 + Yesterday 1, Q15 / Q42).
const N = (n, kind, ref, at, extra = {}) => ({ id: `NT-${String(n).padStart(4, '0')}`, kind, ref, flow: null, branchId: null, userId: null, at, readBy: [], data: {}, ...extra })
const SARAH = ['u-sarah']
out('notifications', [
  N(1, 'booking-request', 'NB-B-4821', '2026-12-13T10:37:40+03:00', { flow: 'reply-request', branchId: 'aziziyah' }),
  N(2, 'visit-late', 'NB-HV-4821', '2026-12-13T10:20:00+03:00', { flow: 'track-visit', branchId: 'aziziyah' }),
  N(3, 'review-new', 'RV-1047', '2026-12-12T14:40:00+03:00', { flow: 'reply-review', branchId: 'aziziyah' }),
  N(4, 'settlement-sent', '2026-12-06', '2026-12-13T08:05:00+03:00', { flow: 'settlement' }),
  N(5, 'refund-request', 'RQ-0001', '2026-12-13T08:40:00+03:00', { flow: 'refund', branchId: 'aziziyah' }),
  // Wave 3 D2: the conflict is Aziziyah + Al Naseem (Figma «الملز»).
  N(6, 'schedule-conflict', 'u-khalid', '2026-12-12T21:15:00+03:00', { flow: 'schedule-conflict', branchId: 'aziziyah', readBy: SARAH, data: { staffId: 'u-khalid', date: '2026-12-15', branchIds: ['aziziyah', 'naseem'], week: '2026-12-13' } }),
  // Q15 (lead): the service row is SL-2 knee MRI approved (5 Dec → Earlier); SR-1 stays pending in Services.
  N(7, 'service-decision', 'SL-2', '2026-12-05T09:30:00+03:00', { flow: 'edit-service', branchId: 'aziziyah', readBy: SARAH, data: { outcome: 'approved' } }),
  N(8, 'sign-in-new-device', 'SE-0001', '2026-12-12T11:02:00+03:00', { userId: 'u-sarah', readBy: SARAH }),
  N(9, 'invite-pending', 'u-hind', '2026-12-11T09:00:00+03:00', { flow: 'users-permissions', branchId: 'naseem', readBy: SARAH }),
  N(10, 'news', 'whats-new-modules', '2026-12-09T10:00:00+03:00', { readBy: SARAH }),
])

// Support tickets (§6.8). The counter (settings.ticketSeq = 30454, core.mjs) gives NB-T-30455 next.
out('tickets', [
  { id: 'NB-T-30418', subject: t('جلسة ناقصة من تسوية 26 جمادى الآخرة', 'A session missing from the 26 Jumada II settlement'), text: null, topic: 'finance', branchId: 'aziziyah', by: 'u-sarah', openedAt: '2026-12-13T08:30:00+03:00', status: 'in-review', attachment: null },
  { id: 'NB-T-30377', subject: t('تغيير شعار المستشفى في الفواتير', 'Changing the hospital logo on invoices'), text: null, topic: 'settings', branchId: 'aziziyah', by: 'u-sarah', openedAt: '2026-12-02T11:15:00+03:00', status: 'solved', attachment: null },
])

// Help topics (drawn catalogue counts, stored: only the seeded articles are listed) + articles (Q18).
out('helpTopics', [
  { id: 'bookings', count: 14 }, { id: 'schedule', count: 9 }, { id: 'services', count: 7 },
  { id: 'homeCare', count: 11 }, { id: 'finance', count: 10 }, { id: 'settings', count: 8 },
])
const A = (id, topic, readMin, title, lead, steps, note, related = [], keywords = []) => ({ id, topic, readMin, title, lead, steps, note, related, keywords })
out('helpArticles', [
  // Drawn (C 2029:8681), word for word.
  A('settlement', 'finance', 2,
    t('متى تنزل التسوية في حسابنا؟', 'When does the settlement reach our account?'),
    t('التسوية أسبوعية: الأسبوع يبدأ الأحد ويقفل السبت 11:59 م، ويتحول المبلغ يوم الأحد اللي بعده.', 'Settlements are weekly: the week runs Sunday to Saturday 11:59 PM, and the money is sent the following Sunday.'),
    [t('نقفل الأسبوع ونجمع الجلسات اللي أكدها المرضى برموزهم', 'We close the week and add up sessions patients confirmed with their code'),
      t('نخصم عمولة نبضي ورسوم الدفع والمرتجعات', 'We take off the Nabdi commission, payment fees and refunds'),
      t('نحوّل الصافي لحسابكم ويوصل خلال يوم عمل', 'We transfer the net; it arrives within 1 working day')],
    t('الجلسات اللي ما تأكدت تظل محجوزة وتنضاف للتسوية اللي بعدها.', 'Unconfirmed sessions stay held and join the next settlement.'),
    ['refunds'], ['تسوية', 'تحويل', 'settlement', 'payout']),
  // Builder copy (Q18; listed in WAVE6_PLUMBING.md for the user to check).
  A('no-reply', 'bookings', 2,
    t('وش يصير لو ما رديت على حجز نبضي خلال 15 دقيقة؟', 'What if we don’t reply to a Nabdi booking in 15 minutes?'),
    t('حجز نبضي ينتظر ردكم 15 دقيقة من وقت ما يوصل. لو خلصت المدة بدون رد، يسقط الطلب ويرجع المبلغ للمريض كامل.', 'A Nabdi booking waits 15 minutes for your reply from the moment it arrives. If the time runs out with no reply, the request drops and the patient gets the full amount back.'),
    [t('يوصلك الطلب في الحجوزات › الطلبات الجديدة وفي الجرس فوق', 'The request shows in Bookings › New requests and on the bell'),
      t('اقبله أو ارفضه مع السبب قبل ما يخلص العداد', 'Accept it, or decline it with a reason, before the timer runs out'),
      t('لو انشغلتوا، وقّفوا الحجوزات مؤقتًا من زر الحالة فوق', 'If you’re swamped, pause bookings from the status button at the top')],
    t('الطلبات اللي تسقط تأثر على نسبة قبولكم وترتيبكم في بحث نبضي.', 'Requests that drop lower your acceptance rate and your place in Nabdi search.'),
    ['accept-booking'], ['رد', 'طلب', '15 دقيقة', 'reply']),
  A('accept-booking', 'bookings', 2,
    t('كيف أقبل حجز نبضي؟', 'How do I accept a Nabdi booking?'),
    t('طلبات نبضي الجديدة تطلع في الحجوزات › الطلبات الجديدة، وكل طلب عليه عداد 15 دقيقة لين تردون.', 'New Nabdi requests show in Bookings › New requests, each with a 15-minute timer until you reply.'),
    [t('افتح الطلب وشيّك على الموعد والطبيب', 'Open the request and check the time and the doctor'),
      t('اضغط «اقبل» عشان يتأكد الموعد ويوصل المريض إشعار', 'Tap Accept to confirm the time; the patient gets a notice'),
      t('لو ما يناسب، اضغط «ارفض» واختر السبب أو اقترح وقت ثاني', 'If it doesn’t work, tap Decline and pick a reason or suggest another time')],
    t('المريض دافع مقدم، فلو رفضتوا يرجع له المبلغ كامل على طول.', 'The patient has paid upfront, so a decline refunds them in full straight away.'),
    ['no-reply'], ['قبول', 'اقبل', 'حجز نبضي', 'accept']),
  A('check-in', 'bookings', 2,
    t('كيف أسجل حضور مريض برمزه؟', 'How do I check in a patient with their code?'),
    t('كل مريض حاجز عن طريق نبضي عنده رمز من 6 أرقام في التطبيق. الرمز يؤكّد إنه حضر ويفك المبلغ المحجوز للتسوية.', 'Every patient who books through Nabdi has a 6-digit code in the app. The code proves they came and releases the held amount to the settlement.'),
    [t('افتح الحجز من الحجوزات أو من جدول اليوم', 'Open the booking from Bookings or today’s schedule'),
      t('اضغط «سجّل الحضور» واكتب الرمز اللي يعطيك إياه المريض', 'Tap Check in and type the code the patient gives you'),
      t('لو الرمز صح، يصير الحجز «حضر» وينضاف للتسوية', 'If the code is right, the booking turns to Checked in and joins the settlement')],
    t('لو انكتب الرمز غلط 5 مرات، يتقفل التسجيل 10 دقايق. لا تسجل حضور بدون رمز.', 'Five wrong codes lock check-in for 10 minutes. Never check in without the code.'),
    ['settlement'], ['حضور', 'رمز', 'تسجيل حضور برمز المريض', 'check in', 'code']),
  A('price-review', 'services', 2,
    t('ليش سعري الجديد بانتظار مراجعة نبضي؟', 'Why is my new price waiting for Nabdi review?'),
    t('تقدرون تغيّرون سعر أي خدمة بحدود 15% من آخر سعر وافق عليه نبضي، ويطبق على طول. أي تغيير أكبر يروح لنبضي يراجعه.', 'You can change a service price by up to 15% of the last Nabdi-approved price and it applies at once. A bigger change goes to Nabdi for review.'),
    [t('افتح الخدمة من الخدمات والأسعار واضغط «عدّل السعر»', 'Open the service in Services & prices and tap Edit price'),
      t('لو السعر برا الحدود، اكتب سبب التغيير', 'If the price is outside the range, write the reason'),
      t('نبضي يرد خلال يوم عمل، والسعر القديم يظل لين يوافق', 'Nabdi replies within 1 working day; the old price stays until it approves')],
    t('تقدر تسحب الطلب قبل ما يرد نبضي من «بانتظار نبضي».', 'You can withdraw the request before Nabdi replies, from Waiting for Nabdi.'),
    [], ['كيف أغير سعر خدمة', 'تعديل السعر', 'سعر', 'خدمة', 'change service price']),
  A('negative-review', 'bookings', 2,
    t('كيف أرد على تقييم سلبي؟', 'How do I reply to a negative review?'),
    t('الرد الهادي يفرق مع المريض ومع اللي يقرون التقييم بعده. عندكم 48 ساعة تردون فيها، والرد يطلع للكل في ملفكم بنبضي.', 'A calm reply matters to the patient and to everyone who reads the review later. You have 48 hours to reply, and the reply shows to everyone on your Nabdi profile.'),
    [t('افتح التقييم من التقييمات › بانتظار ردك', 'Open the review from Reviews › Awaiting reply'),
      t('اشكر المريض، واعترف بالمشكلة، وقل وش بتسوون عشان ما تتكرر', 'Thank the patient, own the problem, and say what you’ll do so it doesn’t happen again'),
      t('لا تكتب رقم جوال أو أي بيانات طبية، الرد يطلع للكل', 'Don’t write a mobile number or any medical details; the reply is public')],
    t('لو التقييم فيه إساءة أو مو حقيقي، بلّغ عنه ونبضي يراجعه بدل ما ترد.', 'If the review is abusive or not genuine, report it and Nabdi reviews it instead of you replying.'),
    [], ['تقييم', 'رد', 'review']),
  A('refunds', 'finance', 3,
    t('كيف أرجّع المبلغ لمريض؟', 'How do I refund a patient?'),
    t('تقدرون ترجعون المبلغ كامل أو جزء منه من الفاتورة نفسها، وطلبات الاسترداد اللي يرسلها المرضى توصلكم في المدفوعات والمرتجعات.', 'You can refund all or part of an amount from the invoice itself; refund requests from patients reach you in Payments & refunds.'),
    [t('افتح الفاتورة من المالية › الفواتير واضغط «استرداد»', 'Open the invoice in Finance › Invoices and tap Refund'),
      t('اختر كامل أو جزئي، والمبلغ، والسبب', 'Choose full or partial, the amount and the reason'),
      t('يرجع المبلغ للمريض بنفس طريقة دفعه، ويطلع إشعار دائن تلقائي', 'The money goes back the way the patient paid, with a credit note issued automatically')],
    t('طلب المريض اللي ما ترد عليه خلال 48 ساعة يروح لنبضي يقرر فيه.', 'A patient request you don’t answer within 48 hours goes to Nabdi to decide.'),
    ['settlement'], ['استرداد', 'مرتجع', 'refund']),
  A('add-user', 'settings', 2,
    t('كيف أضيف مستخدم للبوابة؟', 'How do I add a user to the portal?'),
    t('مدير النظام يدعو الموظفين من المستخدمين والصلاحيات، وكل واحد يشوف بس اللي يحتاجه دوره.', 'The admin invites staff from Users & permissions, and each person sees only what their role needs.'),
    [t('اضغط «ادعُ مستخدم» واكتب الاسم والجوال والبريد', 'Tap Invite a user and enter the name, mobile and email'),
      t('اختر الدور والفروع اللي يشتغل فيها', 'Choose the role and the branches they work in'),
      t('توصله الدعوة بالجوال والبريد، وتظل صالحة 7 أيام', 'The invite reaches them by SMS and email and stays valid for 7 days')],
    t('التحقق بخطوتين إجباري للكل، فلازم يكون الجوال صحيح.', 'Two-step sign-in is required for everyone, so the mobile must be right.'),
    [], ['مستخدم', 'دعوة', 'إضافة مستخدم', 'invite', 'user']),
  // Wave 7 (Q28, WAVE7_PLUMBING D14): the Dashboard Empty FAQ «كيف تنحسب عمولة نبضي؟». Rates from the org contract.
  commissionArticle(read('org').commission),
])
function commissionArticle(c) {
  const pc = (r) => `${Math.round(r * 1000) / 10}%`
  const gross = 25000
  // v1.1 §6a.1: 15% VAT on the commission and on the fee, per line, round half up (250.00 → 214.06).
  const comm = Math.round(gross * c.nabdi)
  const fee = Math.round(gross * c.paymentFee)
  const earn = gross - comm - Math.round(comm * 0.15) - fee - Math.round(fee * 0.15)
  const sar = (h) => (h / 100).toFixed(2)
  return A('commission', 'finance', 2,
    t('كيف تنحسب عمولة نبضي؟', 'How is the Nabdi commission worked out?'),
    t('العمولة نسبة من سعر الخدمة، وتختلف حسب القناة اللي جا منها الحجز. النسب مكتوبة في عقدكم مع نبضي.', 'The commission is a share of the service price, and it depends on the channel the booking came from. The rates are in your contract with Nabdi.'),
    [t(`حجوزات نبضي: ${pc(c.nabdi)} من السعر، سواء دفع المريض أونلاين أو في العيادة`, `Nabdi bookings: ${pc(c.nabdi)} of the price, whether the patient pays online or at the clinic`),
      t(`حجوزات موقعكم والحضور المباشر: ${c.online || c.walkin ? `${pc(c.online)} و${pc(c.walkin)}` : 'بدون عمولة'}`, `Your own website and walk-ins: ${c.online || c.walkin ? `${pc(c.online)} and ${pc(c.walkin)}` : 'no commission'}`),
      t(`الدفع أونلاين عليه رسوم بوابة ${pc(c.paymentFee)}، وتنخصم مع العمولة من التسوية الأسبوعية`, `Online payments carry a ${pc(c.paymentFee)} gateway fee, taken off the weekly settlement with the commission`)],
    t(`عمولة اللي دفعوا في العيادة تجيكم في فاتورة نبضي الشهرية وتنخصم من تسوية الأحد اللي بعدها. مثال: كشف بـ ${sar(gross)} ريال من نبضي مدفوع أونلاين يوصلكم منه ${sar(earn)} ريال.`,
      `Commission on clinic payments comes on the monthly Nabdi invoice and is taken off the following Sunday's settlement. Example: a SAR ${sar(gross)} Nabdi visit paid online leaves you SAR ${sar(earn)}.`),
    ['settlement'], ['عمولة', 'نسبة', 'رسوم', 'نبضي', 'commission', 'fee'])
}
out('helpFeedback', [])

console.log('settings seed written: 10 notifications (5 unread for Sarah) · 2 tickets (next NB-T-30455) · 6 topics · 9 articles · 1 security event')
