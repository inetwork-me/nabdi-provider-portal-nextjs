# v1.3 copy · Cancel with options (word for word from Figma)

Read-only dump of the visible text layers (plugin read, 2026-12-23) of every node in brief §7. **Figma wins** over the brief.
U+200E / U+200F marks stripped. Instance texts included (Choice Rows, Radio Cards, buttons, Select values, placeholders).

How to read the tables:
- Each cell = the frame text exactly. When a value is data, a second line `ICU:` gives the generalised message.
- Params: `{name}` full name · `{first}` first name («ريان») · `{doctor}` «د. ريم الشهري» · `{practitioner}` «نواف الزهراني» ·
  `{pracFirst}` «نواف» · `{vehicle}` «HC-02» · `{service}` «سحب عينة دم» · `{when}` «الاثنين 5 رجب · 10:00 ص» / "Monday 5 Rajab · 10:00 AM" ·
  `{whenShort}` «الاثنين 5 رجب · 4:30 م» / "Mon 5 Rajab · 4:30 PM" · `{time}` «12:30 م» / "12:30 PM" · `{amount}` «150.00 ر.س» / "SAR 150.00" ·
  `{method}` «مدى» / "mada" · `{channels}` the channel list as the existing `f.channelList()` builds it
  («برسالة نصية وواتساب وتطبيق نبضي» / "by SMS, WhatsApp and the Nabdi app") · `{n}` counts.
- Gender = the repo's convention `{sex, select, f {…} other {…}}` (`sexOf(patient)` → `'f' | 'm'`), not male/female.
- Keys follow the existing files: booking dialogs live in `messages/<l>/bookings/requests.json` (`bookings.dialogs.*`,
  `bookings.toasts.bookings.*`), visit dialogs in `messages/<l>/homeCare/visit.json` (`homeCare.dialogs.*`), finance in
  `messages/<l>/finance/payments.json` (`finance.refunds.*`, `finance.dialogs.refund.*`), notification rows in
  `messages/<l>/notifications/list.json` (`notifications.rows.<camelKind>.{title,meta,action}`), prefs in
  `messages/<l>/settings/prefs.json` (`settings.prefs.events.*`). Two new part files
  `messages/<l>/bookings/offers.json` and `messages/<l>/homeCare/offers.json` (main chat already added `'offers'` to `PARTS.bookings` /
  `PARTS.homeCare` in `src/i18n/request.js`) so builders A and B never edit the same JSON. Keys below assume that.

---

## 1. Booking dialog (file A, section 114:28126)

Frames: AR 1440 114:28532 · 114:28710 · 114:28894 · 114:29045 · 115:28730 · 115:29024 · 115:29202 · 115:29364 · 114:29159 · 115:29398;
EN 120:30470 · 30812 · 30929 · 31042 · 31149 · 31423 · 31734 · 31847 · 31125 · 31937. The 768 sheets (115:29609 … 115:31042,
120:31974 … 120:33407) carry **the same text**; only the button order changes (stacked, primary first).

### 1.1 Header (all variants except Cancel now / Withdraw)
| Key | AR | EN |
|---|---|---|
| `bookings.offers.dialog.title` | وش تبي تسوي بموعد ريان الشمري؟<br>ICU: `وش تبي تسوي بموعد {name}؟` | What do you want to do with Rayan Al-Shammari’s booking?<br>ICU: `What do you want to do with {name}’s booking?` |
| `bookings.offers.dialog.when` | موعده الاثنين 5 رجب · 10:00 ص مع د. ريم الشهري.<br>ICU: `{sex, select, f {موعدها} other {موعده}} {when} مع {doctor}.` | His booking is Monday 5 Rajab · 10:00 AM with Dr. Reem Al-Shehri.<br>ICU: `{sex, select, f {Her} other {His}} booking is {when} with {doctor}.` |
| `bookings.offers.dialog.whenSoon` (Ghada, too late) | موعدها اليوم 11:00 ص مع د. ريم الشهري، بعد 20 دقيقة.<br>ICU: `{sex, select, f {موعدها} other {موعده}} {when} مع {doctor}، بعد {minutes} دقيقة.` (`{when}` = «اليوم 11:00 ص») | Her booking is today 11:00 AM with Dr. Reem Al-Shehri, in 20 minutes.<br>ICU: `{sex, select, f {Her} other {His}} booking is {when} with {doctor}, in {minutes} minutes.` |

Omar's line: «موعده الأحد 4 رجب · 2:00 م مع د. ريم الشهري.» / "His booking is Sunday 4 Rajab · 2:00 PM with Dr. Reem Al-Shehri." (same key; note Figma writes «الأحد 4 رجب», not «اليوم», for today 2:00 PM, while Ghada's today is «اليوم 11:00 ص»).

### 1.2 «وش تبي تسوي؟» Choice Rows (Radio)
| Key | AR | EN |
|---|---|---|
| `bookings.offers.dialog.whatLabel` | وش تبي تسوي؟ | What do you want to do? |
| `bookings.offers.dialog.suggest.title` | اقترح موعد ثاني | Suggest another time |
| `bookings.offers.dialog.suggest.desc` | نرسل له أوقات يختار منها، أو يرفضها.<br>ICU: `{sex, select, f {نرسل لها أوقات تختار منها، أو ترفضها.} other {نرسل له أوقات يختار منها، أو يرفضها.}}` | We send him times to pick from, or he declines.<br>ICU: `{sex, select, f {We send her times to pick from, or she declines.} other {We send him times to pick from, or he declines.}}` |
| `bookings.offers.dialog.suggest.tooLate` (Ghada) | باقي أقل من ساعتين على موعدها، ما يمديها ترد.<br>ICU: `{sex, select, f {باقي أقل من ساعتين على موعدها، ما يمديها ترد.} other {باقي أقل من ساعتين على موعده، ما يمديه يرد.}}` | Less than 2 hours to her booking, so there’s no time to reply.<br>ICU: `Less than 2 hours to {sex, select, f {her} other {his}} booking, so there’s no time to reply.` |
| `bookings.offers.dialog.cancel.title` | ألغِ الموعد | Cancel booking |
| `bookings.offers.dialog.cancel.desc` | ينلغى على طول وينفتح الوقت لغيره.<br>ICU: `ينلغى على طول وينفتح الوقت {sex, select, f {لغيرها} other {لغيره}}.` | It’s cancelled now and the time opens for others. |

States: Suggest preselected (Suggest frames); Cancel checked in Cancel frames; Too late = Suggest unchecked (dimmed) + Cancel checked.

### 1.3 Suggest part
| Key | AR | EN |
|---|---|---|
| `bookings.offers.dialog.pickLabel` | اختر لين 3 أوقات | Pick up to 3 times |
| picker title (existing Time-slot Picker) | د. ريم الشهري · رجب 1448هـ · الصباح · المساء | Dr. Reem Al-Shehri · Rajab 1448 AH · Morning · Evening |
| `bookings.offers.dialog.pickedSummary` | اخترت 3 من 3 · تقدر تختار من أكثر من يوم<br>ICU: `اخترت {n} من {max}{more, select, yes { · تقدر تختار من أكثر من يوم} other {}}` | 3 of 3 picked · you can pick across days<br>ICU: `{n} of {max} picked{more, select, yes { · you can pick across days} other {}}` |
| (slot taken variant) | اخترت 2 من 3 | 2 of 3 picked |
| `bookings.offers.dialog.chipsLabel` | الأوقات اللي بنرسلها له<br>ICU: `الأوقات اللي بنرسلها {sex, select, f {لها} other {له}}` | Times we’ll send him<br>ICU: `Times we’ll send {sex, select, f {her} other {him}}` |
| chip text | الاثنين 5 رجب · 4:30 م · الاثنين 5 رجب · 6:00 م · الثلاثاء 6 رجب · 12:30 م → `{whenShort}` | Mon 5 Rajab · 4:30 PM · Mon 5 Rajab · 6:00 PM · Tue 6 Rajab · 12:30 PM |
| `bookings.offers.dialog.noteLabel` | ملاحظة للمريض (اختياري)<br>(Ghada: «ملاحظة للمريضة (اختياري)») → ICU `ملاحظة {sex, select, f {للمريضة} other {للمريض}} (اختياري)` | Note to the patient (optional) |
| `bookings.offers.dialog.notePlaceholder` | اكتب له كلمة لو تبي…<br>ICU: `اكتب {sex, select, f {لها} other {له}} كلمة لو تبي…` | Add a few words if you like… |
| note value (seed, Rayan) | د. ريم عندها عملية الصبح، فاخترنا لك أوقات قريبة. | Dr. Reem has surgery in the morning, so we picked nearby times for you. |
| `bookings.offers.dialog.replyBy.title` (Alert Info) | يرد خلال 24 ساعة<br>ICU: `{sex, select, f {ترد} other {يرد}} خلال 24 ساعة` | He has 24 hours to reply<br>ICU: `{sex, select, f {She has} other {He has}} 24 hours to reply` |
| `bookings.offers.dialog.replyBy.body` | يعني لين الاثنين 5 رجب · 8:00 ص (قبل موعده بساعتين). لين يرد، موعده الحالي والأوقات المقترحة محجوزة له.<br>ICU: `يعني لين {deadline} (قبل {sex, select, f {موعدها} other {موعده}} بساعتين). لين {sex, select, f {ترد، موعدها الحالي والأوقات المقترحة محجوزة لها} other {يرد، موعده الحالي والأوقات المقترحة محجوزة له}}.` | That’s until Monday 5 Rajab · 8:00 AM (2 hours before his booking). Until then his booking and the suggested times stay held for him.<br>ICU: `That’s until {deadline} (2 hours before {his} booking). Until then {his} booking and the suggested times stay held for {him}.` |
| `bookings.offers.dialog.replyBy.titleBefore` (deadline = 2 h before, Omar) | يرد لين اليوم 12:00 م<br>ICU: `{sex, select, f {ترد} other {يرد}} لين {deadline}` | He has until 12:00 PM today<br>ICU: `{sex, select, f {She has} other {He has}} until {deadline}` (EN puts «today» after the time) |
| `bookings.offers.dialog.replyBy.bodyBefore` | قبل موعده بساعتين. لين يرد، موعده الحالي والأوقات المقترحة محجوزة له. | That’s 2 hours before his booking. Until then his booking and the suggested times stay held for him. |
| `bookings.offers.dialog.ifDeclineLabel` | لو رفض أو ما رد، وين يرجع المبلغ؟<br>ICU: `{sex, select, f {لو رفضت أو ما ردت} other {لو رفض أو ما رد}}، وين يرجع المبلغ؟` | If he declines or doesn’t reply, where does the money go?<br>ICU: `If {sex, select, f {she declines} other {he declines}} or doesn’t reply, where does the money go?` |
| `bookings.offers.dialog.paidHint` | دفع 150.00 ر.س أونلاين بمدى. نبلغه وين رجعت.<br>ICU: `{sex, select, f {دفعت} other {دفع}} {amount} أونلاين ب{method}. {sex, select, f {نبلغها} other {نبلغه}} وين رجعت.` | He paid SAR 150.00 online by mada. We tell him where it went.<br>ICU: `{He} paid {amount} online by {method}. We tell {him} where it went.` |
| `bookings.offers.dialog.channelsSuggest` | نرسل له الأوقات برسالة نصية وواتساب وتطبيق نبضي (ما عنده بريد في ملفه).<br>ICU: `نرسل {sex, select, f {لها} other {له}} الأوقات {channels}{noEmail, select, yes { (ما {sex, select, f {عندها} other {عنده}} بريد في ملفه)} other {}}.` | We send the times by SMS, WhatsApp and the Nabdi app (no email on file).<br>ICU: `We send the times {channels}{noEmail, select, yes { (no email on file)} other {}}.` |
| `bookings.offers.dialog.send` (Primary Default) | أرسل الاقتراح | Send suggestion |
| `bookings.offers.dialog.back` (Outline) | تراجع | Back |

Slot taken (115:29024 / 120:31423): Alert **Destructive**, above the picker; the taken slot shows the picker's **Booked** state (no «ما عاد متاح» text in the booking variant).
| Key | AR | EN |
|---|---|---|
| `bookings.offers.dialog.taken.title` | وقت الاثنين 4:30 م انحجز قبل شوي<br>ICU: `وقت {dayTime} انحجز قبل شوي` (`{dayTime}` = «الاثنين 4:30 م») | Mon 4:30 PM was just booked<br>ICU: `{dayTime} was just booked` |
| `bookings.offers.dialog.taken.body` | اختر وقت ثاني بداله. الوقتين الثانيين لسه محجوزة له.<br>ICU: `اختر وقت ثاني بداله. {left, plural, one {الوقت الثاني لسه محجوز} two {الوقتين الثانيين لسه محجوزة} other {الأوقات الثانية لسه محجوزة}} {sex, select, f {لها} other {له}}.` | Pick another time instead. The other two are still held for him.<br>ICU: `Pick another time instead. {left, plural, one {The other one is} two {The other two are} other {The others are}} still held for {him}.` |

Picker states in the frames: Fri 9 Rajab Disabled; Mon 5 selected; 10:00 AM + 5:30 PM Booked; 4:30 PM + 6:00 PM Selected.

### 1.4 Cancel part
| Key | AR | EN |
|---|---|---|
| `bookings.offers.dialog.reasonLabel` | سبب الإلغاء | Reason |
| `bookings.offers.dialog.reasonHint` | يوصل السبب للمريض مع رسالة الإلغاء. | The patient gets the reason with the cancel message. |
| `bookings.offers.reasons.doctor-away` (Select value) | الطبيب معتذر | The doctor can’t make it |
| `bookings.offers.reasons.clinic-closed` · `emergency` · `other` (brief Q7, not drawn) | العيادة مقفلة · ظرف طارئ · سبب ثاني | *not in Figma* (EN to write: The clinic is closed · An emergency · Another reason) |
| `bookings.offers.dialog.destLabel` | وين يرجع المبلغ؟ | Where does the money go? |
| `bookings.offers.dialog.dest.wallet.title` | محفظة نبضي | Nabdi wallet |
| `bookings.offers.dialog.dest.wallet.desc` | يوصله على طول · ننصح فيها<br>ICU: `{sex, select, f {يوصلها} other {يوصله}} على طول · ننصح فيها` | Arrives right away · recommended |
| `bookings.offers.dialog.dest.card.title` | البطاقة (مدى)<br>ICU: `البطاقة ({method})` | Card (mada)<br>ICU: `Card ({method})` |
| `bookings.offers.dialog.dest.card.desc` | يوصله خلال 5 إلى 14 يوم عمل<br>ICU: `{sex, select, f {يوصلها} other {يوصله}} خلال 5 إلى 14 يوم عمل` | Arrives in 5 to 14 working days |
| `bookings.offers.dialog.dest.tamara.title` | تمارا | Tamara |
| `bookings.offers.dialog.dest.tamara.desc` | ينلغى من أقساط تمارا | Cancelled from the Tamara instalments |
| `bookings.offers.dialog.tamaraHint` (115:29398) | دفع 150.00 ر.س بتمارا على 4 أقساط.<br>ICU: `{sex, select, f {دفعت} other {دفع}} {amount} بتمارا على {n} أقساط.` | He paid SAR 150.00 with Tamara in 4 instalments.<br>ICU: `{He} paid {amount} with Tamara in {n} instalments.` |
| `bookings.offers.dialog.summary.backToLabel` | يرجع لريان<br>ICU: `يرجع ل{first}` | Back to Rayan<br>ICU: `Back to {first}` |
| (value) | 150.00 ر.س → `{amount}` | SAR 150.00 |
| `bookings.offers.dialog.summary.arrivesLabel` | يوصله<br>ICU: `{sex, select, f {يوصلها} other {يوصله}}` | Arrives |
| `bookings.offers.dialog.summary.arrives.wallet` | على طول في محفظة نبضي | Right away in his Nabdi wallet<br>ICU: `Right away in {sex, select, f {her} other {his}} Nabdi wallet` |
| `bookings.offers.dialog.summary.arrives.card` | خلال 5 إلى 14 يوم عمل على بطاقته<br>ICU: `خلال 5 إلى 14 يوم عمل على {sex, select, f {بطاقتها} other {بطاقته}}` | In 5 to 14 working days on his card<br>ICU: `In 5 to 14 working days on {his} card` |
| `bookings.offers.dialog.summary.arrives.tamara` (not drawn) | *not in Figma* (gap: suggest «ينلغى من أقساط تمارا») | *not in Figma* |
| `bookings.offers.dialog.nothingPaid` (Alert **Default**, Omar) | ما دفع شي أونلاين، فما فيه مبلغ يرجع.<br>ICU: `{sex, select, f {ما دفعت} other {ما دفع}} شي أونلاين، فما فيه مبلغ يرجع.` | He hasn’t paid anything online, so there’s nothing to refund.<br>ICU: `{sex, select, f {She hasn’t} other {He hasn’t}} paid anything online, so there’s nothing to refund.` |
| `bookings.offers.dialog.channelsCancel` | نبلغه بالإلغاء ووين رجع المبلغ برسالة نصية وواتساب وتطبيق نبضي.<br>ICU: `{sex, select, f {نبلغها} other {نبلغه}} بالإلغاء ووين رجع المبلغ {channels}.` | We tell him about the cancel and where the money went by SMS, WhatsApp and the Nabdi app.<br>ICU: `We tell {him} about the cancel and where the money went {channels}.` |
| `bookings.offers.dialog.channelsCancelNone` (nothing paid) | نبلغه بالإلغاء برسالة نصية وواتساب وتطبيق نبضي.<br>ICU: `{sex, select, f {نبلغها} other {نبلغه}} بالإلغاء {channels}.` | We tell him about the cancel by SMS, WhatsApp and the Nabdi app. |
| `bookings.offers.dialog.confirmCancel` (Primary **Destructive**, also when nothing paid) | ألغِ الموعد | Cancel booking |

Default destination selected in every frame: **wallet** (Card frames 114:28894 / 120:30929 select the card).

### 1.5 Cancel now (115:29364 / 120:31847) — no Choice Rows in this frame
| Key | AR | EN |
|---|---|---|
| `bookings.offers.cancelNow.title` | تلغي موعد ريان الحين؟<br>ICU: `تلغي موعد {first} الحين؟` | Cancel Rayan’s booking now?<br>ICU: `Cancel {first}’s booking now?` |
| `bookings.offers.cancelNow.desc` | نسحب الأوقات اللي اقترحتها ونلغي موعده الاثنين 5 رجب · 10:00 ص.<br>ICU: `نسحب الأوقات اللي اقترحتها ونلغي {sex, select, f {موعدها} other {موعده}} {when}.` | We withdraw the times you suggested and cancel his Monday 5 Rajab · 10:00 AM booking.<br>ICU: `We withdraw the times you suggested and cancel {his} {when} booking.` |
| `bookings.offers.cancelNow.destHint` | اخترت محفظة نبضي لما أرسلت الاقتراح، وتقدر تغيّرها.<br>ICU: `اخترت {dest, select, wallet {محفظة نبضي} other {البطاقة}} لما أرسلت الاقتراح، وتقدر تغيّرها.` | You picked the Nabdi wallet when you sent the suggestion. You can change it.<br>ICU: `You picked {dest, select, wallet {the Nabdi wallet} other {the card}} when you sent the suggestion. You can change it.` |
| `bookings.offers.cancelNow.confirm` (Destructive) | ألغِ الحين | Cancel now |
Rest = §1.4 (reason, note, destination, summary, channel line) + «تراجع» / "Back".

### 1.6 Withdraw alert (114:29159 / 120:31125; sheet 115:31042 / 120:33407)
| Key | AR | EN |
|---|---|---|
| `bookings.offers.withdraw.title` | تسحب الاقتراح؟ | Withdraw the suggestion? |
| `bookings.offers.withdraw.desc` | يرجع موعد ريان الاثنين 5 رجب · 10:00 ص مثل ما كان، ونبلغه إن الأوقات المقترحة انلغت.<br>ICU: `يرجع موعد {first} {when} مثل ما كان، و{sex, select, f {نبلغها} other {نبلغه}} إن الأوقات المقترحة انلغت.` | Rayan’s booking goes back to Monday 5 Rajab · 10:00 AM, and we tell him the suggested times are off.<br>ICU: `{first}’s booking goes back to {when}, and we tell {him} the suggested times are off.` |
| `bookings.offers.withdraw.keep` (Outline) | لا، خلّه | No, keep it |
| `bookings.offers.withdraw.confirm` (Primary **Default**, not destructive) | إيه، اسحبه | Yes, withdraw |

---

## 2. Booking detail: waiting + cancelled after decline (file A)

### 2.1 Waiting (116:29268 / 768 116:29774 · EN 122:31613 / 122:32492)
| Key | AR | EN |
|---|---|---|
| `bookings.status.patient-reply` (Badge Info soft + `timer-1`) | بانتظار رد المريض | Patient to reply |
| `bookings.offers.waiting.title` | الأوقات اللي اقترحتها | Times you suggested |
| `bookings.offers.waiting.chip` (Countdown chip Warning) | باقي 21 ساعة<br>ICU: `باقي {hours, plural, one {ساعة} two {ساعتين} few {# ساعات} other {# ساعة}}`; under 2 h: «باقي أقل من ساعتين» (brief §4) | 21 hours left<br>ICU: `{hours, plural, one {# hour} other {# hours}} left`; under 2 h "Under 2 hours left" |
| `bookings.offers.waiting.hint` | ريان يختار واحد منها أو يرفض. يرد لين الاثنين 5 رجب · 8:00 ص.<br>ICU: `{first} {sex, select, f {تختار واحد منها أو ترفض. ترد} other {يختار واحد منها أو يرفض. يرد}} لين {deadline}.` | Rayan picks one or declines. He has until Monday 5 Rajab · 8:00 AM.<br>ICU: `{first} picks one or declines. {He} has until {deadline}.` |
| slot time | الاثنين 5 رجب · 4:30 م (`{whenShort}`) | Mon 5 Rajab · 4:30 PM |
| `bookings.offers.waiting.slotMeta` | د. ريم الشهري · محجوز له لين يرد<br>ICU: `{doctor} · محجوز {sex, select, f {لها لين ترد} other {له لين يرد}}` | Dr. Reem Al-Shehri · held until he replies<br>ICU: `{doctor} · held until {he} replies` |
| `bookings.offers.waiting.heldLine` | موعده الحالي الاثنين 5 رجب · 10:00 ص محجوز له بعد، لين يرد.<br>ICU: `{sex, select, f {موعدها الحالي {when} محجوز لها بعد، لين ترد.} other {موعده الحالي {when} محجوز له بعد، لين يرد.}}` | His current booking, Monday 5 Rajab · 10:00 AM, stays held until he replies. |
| `bookings.offers.waiting.refundLine.wallet` | لو رفض أو ما رد، يرجع له 150.00 ر.س في محفظة نبضي.<br>ICU: `{sex, select, f {لو رفضت أو ما ردت، يرجع لها} other {لو رفض أو ما رد، يرجع له}} {amount} في محفظة نبضي.` | If he declines or doesn’t reply, SAR 150.00 goes back to his Nabdi wallet. |
| `bookings.offers.waiting.refundLine.card` (not drawn) | *not in Figma* | *not in Figma* |
| `bookings.offers.waiting.noteLine` | ملاحظتك: د. ريم عندها عملية الصبح، فاخترنا لك أوقات قريبة.<br>ICU: `ملاحظتك: {note}` | Your note: Dr. Reem has surgery in the morning, so we picked nearby times for you.<br>ICU: `Your note: {note}` |
| `bookings.offers.waiting.withdraw` (Outline) | اسحب الاقتراح | Withdraw suggestion |
| `bookings.offers.waiting.cancelNow` (Destructive) | ألغِ الحين | Cancel now |

Payment card in waiting state stays «مدفوع أونلاين» / "Paid online", total label «دفع أونلاين» / "Paid online".

### 2.2 Cancelled after decline (117:29837 / 768 117:30136 · EN 122:33175 / 122:33966)
| Key | AR | EN |
|---|---|---|
| status Badge | ملغي | Cancelled |
| payment head badge (existing `detail.payment.*`) | مسترجع | Refunded |
| `bookings.offers.cancelled.totalLabel.wallet` (payment total label) | رجع لمحفظة نبضي | Back to Nabdi wallet |
| `bookings.offers.cancelled.title` | انلغى الموعد بعد ما رفض ريان<br>ICU: `انلغى الموعد بعد ما {sex, select, f {رفضت} other {رفض}} {first}` | Cancelled after Rayan declined<br>ICU: `Cancelled after {first} declined` |
| `bookings.offers.cancelled.badge.wallet` (card head badge) | رجع لمحفظة نبضي | Back to Nabdi wallet |
| `bookings.offers.cancelled.line1` | ريان رفض الأوقات المقترحة، فانلغى موعده الاثنين 5 رجب · 10:00 ص.<br>ICU: `{first} {sex, select, f {رفضت الأوقات المقترحة، فانلغى موعدها} other {رفض الأوقات المقترحة، فانلغى موعده}} {when}.` | Rayan declined the suggested times, so his Monday 5 Rajab · 10:00 AM booking is cancelled. |
| `bookings.offers.cancelled.line2.wallet` | رجّعنا 150.00 ر.س لمحفظة نبضي حقته، ووصلته على طول.<br>ICU: `رجّعنا {amount} لمحفظة نبضي {sex, select, f {حقتها، ووصلتها} other {حقته، ووصلته}} على طول.` | We put SAR 150.00 back in his Nabdi wallet. It arrived right away. |
| `bookings.offers.cancelled.line3` | سجلنا الاسترجاع في المالية مع إشعار دائن. | We logged the refund in Finance with a credit note. |
| `bookings.offers.cancelled.line4` | بلغناه برسالة نصية وواتساب وتطبيق نبضي.<br>ICU: `{sex, select, f {بلغناها} other {بلغناه}} {channels}.` | We told him by SMS, WhatsApp and the Nabdi app. |
| `bookings.offers.cancelled.line5` | الأوقات اللي كانت محجوزة له انفتحت لغيره.<br>ICU: `الأوقات اللي كانت محجوزة {sex, select, f {لها انفتحت لغيرها} other {له انفتحت لغيره}}.` | The times held for him are open for others again. |
Card variant (refund to card, expired) is **not drawn** for the detail; build it from the activity / toast wording.

### 2.3 Activity lines (118:30595 / 122:34789) + seed times in the detail frames
| Key (`bookings.detail.activity.*`) | AR | EN |
|---|---|---|
| `offerSent` | اقترحت سارة العتيبي 3 أوقات ثانية<br>ICU: `{fem, select, yes {اقترحت} other {اقترح}} {name} {n} أوقات ثانية` (existing `fem` = isFemUser) | Sarah Al-Otaibi suggested 3 other times |
| `offerAccepted` | ريان اختار الاثنين 5 رجب · 4:30 م، وصار موعده الجديد<br>ICU: `{first} {sex, select, f {اختارت {when}، وصار موعدها الجديد} other {اختار {when}، وصار موعده الجديد}}` | Rayan picked Monday 5 Rajab · 4:30 PM, now his new booking |
| `offerDeclined` | ريان رفض الأوقات المقترحة<br>ICU: `{first} {sex, select, f {رفضت} other {رفض}} الأوقات المقترحة` | Rayan declined the suggested times |
| `offerExpired` | ريان ما رد لين الاثنين 5 رجب · 8:00 ص<br>ICU: `{first} {sex, select, f {ما ردت} other {ما رد}} لين {deadline}` | Rayan didn’t reply by Monday 5 Rajab · 8:00 AM |
| `offerWithdrawn` | سحبت سارة العتيبي الاقتراح ورجع الموعد مثل ما كان<br>ICU: `{fem, select, yes {سحبت} other {سحب}} {name} الاقتراح ورجع الموعد مثل ما كان` | Sarah Al-Otaibi withdrew the suggestion; the booking is back as it was |
| `cancelledRefund.wallet` | انلغى الموعد ورجّعنا 150.00 ر.س لمحفظة نبضي | Booking cancelled and SAR 150.00 put back in the Nabdi wallet |
| `cancelledRefund.card` | انلغى الموعد ورجّعنا 150.00 ر.س للبطاقة (5 إلى 14 يوم عمل) | Booking cancelled and SAR 150.00 sent back to the card (5 to 14 working days) |
| `timesSent` | أرسلنا الأوقات برسالة نصية وواتساب وتطبيق نبضي<br>ICU: `أرسلنا الأوقات {channels}` | We sent the times by SMS, WhatsApp and the Nabdi app |
Frame timestamps: offer + times sent «4 رجب · 10:40 ص»; decline + cancel «4 رجب · 6:15 م» (cancelled frame only).

### 2.4 List, week, day (file A)
| Key | AR | EN |
|---|---|---|
| List row badge 18:6567 / 33:13119 | بانتظار رد المريض | Patient to reply |
| EN list meta (unchanged) | — | Internal medicine · via Nabdi |
| Week waiting block (dashed Info) | ريان الشمري | Rayan Al-Shammari |
| `bookings.calendar.held` (dashed Info) | محجوز لريان<br>ICU: `محجوز ل{first}` | Held for Rayan<br>ICU: `Held for {first}` |
| Legend `patient-reply` (after «بانتظار ردك» / "Awaiting reply") | بانتظار رد المريض | Patient to reply |
Legend labels live in `src/components/portal/booking-calendar/shared.js` `BOOKING_STATUS[*].label` (not messages).

---

## 3. Booking toasts (A 118:30422 … 30593 · EN 122:34631 … 34773)
Key root proposal: `bookings.toasts.timeOffer.<key>.{title,body}` (brief's `notify.timeOffer.*`; there is no `notify` namespace).

| Key | AR title · body | EN title · body |
|---|---|---|
| `sent` | أرسلنا الاقتراح لريان · يرد لين الاثنين 5 رجب · 8:00 ص.<br>ICU: `أرسلنا الاقتراح ل{first}` · `{sex, select, f {ترد} other {يرد}} لين {deadline}.` | Suggestion sent to Rayan · He has until Monday 5 Rajab · 8:00 AM to reply.<br>ICU: `Suggestion sent to {first}` · `{He} has until {deadline} to reply.` |
| `accepted` | ريان اختار الاثنين 5 رجب · 4:30 م · صار موعده الجديد، وأرسلنا له التأكيد.<br>ICU: `{first} {sex, select, f {اختارت} other {اختار}} {when}` · `صار {sex, select, f {موعدها الجديد، وأرسلنا لها} other {موعده الجديد، وأرسلنا له}} التأكيد.` | Rayan picked Monday 5 Rajab · 4:30 PM · That’s his new booking, and we sent him the confirmation. |
| `declined` | ريان رفض الأوقات المقترحة · انلغى موعده، ورجّعنا 150.00 ر.س لمحفظة نبضي حقته.<br>ICU body: `انلغى {sex, select, f {موعدها} other {موعده}}، ورجّعنا {amount} لمحفظة نبضي {sex, select, f {حقتها} other {حقته}}.` | Rayan declined the suggested times · His booking is cancelled and SAR 150.00 is back in his Nabdi wallet. |
| `declined` + card (not drawn; combine) | … انلغى موعده، ورجّعنا 150.00 ر.س لبطاقته. توصله خلال 5 إلى 14 يوم عمل. | … His booking is cancelled and SAR 150.00 is going back to his card, in 5 to 14 working days. |
| `expired` (frame «No reply», card) | ريان ما رد على الاقتراح · انلغى موعده، ورجّعنا 150.00 ر.س لبطاقته. توصله خلال 5 إلى 14 يوم عمل.<br>ICU body: `انلغى {موعده}، ورجّعنا {amount} {sex, select, f {لبطاقتها. توصلها} other {لبطاقته. توصله}} خلال 5 إلى 14 يوم عمل.` | Rayan didn’t reply to the suggestion · His booking is cancelled and SAR 150.00 is going back to his card, in 5 to 14 working days. |
| `withdrawn` | سحبنا الاقتراح · رجع موعد ريان الاثنين 5 رجب · 10:00 ص.<br>ICU body: `رجع موعد {first} {when}.` | Suggestion withdrawn · Rayan’s booking is back to Monday 5 Rajab · 10:00 AM. |
| `cancelled.wallet` | انلغى الموعد · رجّعنا 150.00 ر.س لمحفظة نبضي حقت ريان.<br>ICU body: `رجّعنا {amount} لمحفظة نبضي حقت {first}.` | Booking cancelled · SAR 150.00 is back in Rayan’s Nabdi wallet. |
| `cancelled.card` | انلغى الموعد · رجّعنا 150.00 ر.س لبطاقة ريان. توصله خلال 5 إلى 14 يوم عمل.<br>ICU body: `رجّعنا {amount} لبطاقة {first}. {sex, select, f {توصلها} other {توصله}} خلال 5 إلى 14 يوم عمل.` | Booking cancelled · SAR 150.00 is going back to Rayan’s card, in 5 to 14 working days. |
| `cancelled.tamara` (not drawn) | *not in Figma* (gap) | *not in Figma* |
| `cancelled.none` | انلغى الموعد · بلغنا عمر، وانفتح الوقت لغيره.<br>ICU body: `بلغنا {first}، وانفتح الوقت {sex, select, f {لغيرها} other {لغيره}}.` | Booking cancelled · We told Omar, and the time is open for others. |
Note: AR toast `expired` writes «توصله» (masc. verb for the money); keep per frame.

---

## 4. What the patient gets · bookings (A 118:30633 / EN 122:34824)
Header (spec card, not shipped UI): «وش يوصل المريض» / "What the patient gets"; «نفس الكلام يوصله على كل القنوات اللي في ملفه: رسالة نصية وواتساب والبريد (لو موجود) وتطبيق نبضي. ما نرسل له أي شي من التطبيق بس.» / "The same words go on every channel on file: SMS, WhatsApp, email (if on file) and the Nabdi app. Never through the app alone."

| Key (`bookings.offers.patient.*`, reference for the outbox) | AR | EN |
|---|---|---|
| `suggestion.sms` | مستشفى طيبة يقترح عليك موعد ثاني بدل موعدك مع د. ريم الشهري الاثنين 5 رجب 10:00 ص. اختر وقت أو اعتذر قبل الاثنين 8:00 ص: nabdi.sa/r/K7Q2<br>(link inline after the colon in this frame) | Taiba Hospital suggests another time instead of your booking with Dr. Reem Al-Shehri on Monday 5 Rajab, 10:00 AM. Pick a time or decline before Monday 8:00 AM: nabdi.sa/r/K7Q2 |
| `suggestion.rich` (WhatsApp + email) | الأوقات المقترحة: الاثنين 5 رجب 4:30 م · الاثنين 5 رجب 6:00 م · الثلاثاء 6 رجب 12:30 م. ملاحظة من العيادة: د. ريم عندها عملية الصبح، فاخترنا لك أوقات قريبة. لو ما يناسبك ولا وقت، نلغي الموعد ونرجّع لك 150.00 ر.س لمحفظة نبضي. | Suggested times: Mon 5 Rajab 4:30 PM · Mon 5 Rajab 6:00 PM · Tue 6 Rajab 12:30 PM. Note from the clinic: Dr. Reem has surgery in the morning, so we picked nearby times for you. If none suits you, we cancel and put SAR 150.00 back in your Nabdi wallet. |
| `suggestion.buttons` (WhatsApp) | اختر وقت · ما يناسبني | Pick a time · None suits me |
| `suggestion.app` | عندك اقتراح موعد ثاني · اختر من 3 أوقات قبل الاثنين 8:00 ص | You have another time to choose · pick one of 3 before Monday 8:00 AM |
| `picked` | انحجز موعدك الجديد مع د. ريم الشهري الاثنين 5 رجب 4:30 م في مستشفى طيبة، فرع العزيزية. نشوفك على خير. | Your new booking with Dr. Reem Al-Shehri is Monday 5 Rajab, 4:30 PM at Taiba Hospital, Aziziyah branch. See you then. |
| `withdrawn` | موعدك مع د. ريم الشهري باقي مثل ما هو، الاثنين 5 رجب 10:00 ص. الأوقات اللي اقترحناها عليك انلغت. | Your booking with Dr. Reem Al-Shehri stays as it was, Monday 5 Rajab, 10:00 AM. The times we suggested are off. |
| `noReply` (wallet) | ما وصلنا ردك على الأوقات اللي اقترحناها، فانلغى موعدك مع د. ريم الشهري الاثنين 5 رجب 10:00 ص. رجّعنا 150.00 ر.س لمحفظة نبضي حقتك. | We didn’t get your reply to the suggested times, so your booking with Dr. Reem Al-Shehri on Monday 5 Rajab, 10:00 AM is cancelled. We put SAR 150.00 back in your Nabdi wallet. |
| `cancelled.card` | انلغى موعدك مع د. ريم الشهري الاثنين 5 رجب 10:00 ص. السبب: الطبيب معتذر. رجّعنا 150.00 ر.س لبطاقتك (مدى)، وتوصلك خلال 5 إلى 14 يوم عمل. | Your booking with Dr. Reem Al-Shehri on Monday 5 Rajab, 10:00 AM is cancelled. Reason: the doctor can’t make it. SAR 150.00 is going back to your card (mada), in 5 to 14 working days. |
| `cancelled.tamaraTail` | …وألغينا المبلغ من أقساط تمارا. | …and we cancelled the amount from your Tamara instalments. |
| `cancelled.wallet` | انلغى موعدك مع د. ريم الشهري الاثنين 5 رجب 10:00 ص. السبب: الطبيب معتذر. رجّعنا 150.00 ر.س لمحفظة نبضي حقتك، وتقدر تستخدمها على طول. | Your booking with Dr. Reem Al-Shehri on Monday 5 Rajab, 10:00 AM is cancelled. Reason: the doctor can’t make it. We put SAR 150.00 back in your Nabdi wallet; you can use it right away. |
Params: `{provider}` «مستشفى طيبة», `{branch}` «فرع العزيزية», `{doctor}`, `{when}` (patient messages drop the «·»: «الاثنين 5 رجب 10:00 ص»; EN "Monday 5 Rajab, 10:00 AM"), `{deadline}` («الاثنين 8:00 ص» — weekday + time, no date), `{times}` joined with « · », `{note}`, `{reason}` (lower-case in EN: "the doctor can’t make it"), `{amount}`, `{method}`, `{link}`.
Not drawn: decline message to the patient (declined → cancelled message), cancelled-without-payment message.

---

## 5. Visit dialog (file B, section 2089:19424)
Frames: AR 2091:20195 · 2091:20451 · 2090:19869 · 2090:20057 · 2090:20204 · 2090:20390 · 2090:20553 · 2090:20667; EN 2098:20744 · 20953 · 21158 · 21279 · 21396 · 21475 · 21592 · 21685. 768 sheets = same text.

### 5.1 Header + choices
| Key (`homeCare.offers.dialog.*`) | AR | EN |
|---|---|---|
| `title` | وش تبي تسوي بزيارة سعود الشمري؟<br>ICU: `وش تبي تسوي بزيارة {name}؟` | What do you want to do with Saud Al-Shammari’s visit? |
| `when` | زيارته اليوم 2:30 م · سحب عينة دم · نواف الزهراني · HC-02<br>ICU: `{sex, select, f {زيارتها} other {زيارته}} {when} · {service} · {practitioner} · {vehicle}` (no final period) | His visit is today at 2:30 PM · blood sample · Nawaf Al-Zahrani · HC-02<br>ICU: `{His} visit is {when} · {service} · {practitioner} · {vehicle}` (EN service lower-case) |
| `whenOnWay` (Noura) | زيارتها اليوم 10:00 ص · سحب عينة دم · نواف الزهراني في الطريق لها<br>ICU: `… · {practitioner} في الطريق {sex, select, f {لها} other {له}}` | Her visit is today at 10:00 AM · blood sample · Nawaf Al-Zahrani is on his way |
| Abeer line | زيارتها اليوم 2:30 م · محلول وريدي بالبيت · تركي الدوسري · HC-04 | Her visit is today at 2:30 PM · IV drip at home · Turki Al-Dosari · HC-04 |
| `whatLabel` | وش تبي تسوي؟ | What do you want to do? |
| `suggest.title` | اقترح موعد ثاني | Suggest another time |
| `suggest.desc` | نرسل له أوقات يختار منها، أو يرفض.<br>(Abeer: «نرسل لها أوقات تختار منها، أو ترفض.») → `{sex, select, f {نرسل لها أوقات تختار منها، أو ترفض.} other {نرسل له أوقات يختار منها، أو يرفض.}}` | We send him times to pick from, or he declines. (Abeer: "We send her times to pick from, or she declines.") |
| `suggest.tooLate` (Noura) | ما يمديك تقترح: نواف في الطريق لها، وباقي أقل من ساعتين على الموعد.<br>ICU: `ما يمديك تقترح: {pracFirst} في الطريق {sex, select, f {لها} other {له}}، وباقي أقل من ساعتين على الموعد.` | Too late to suggest: Nawaf is on his way and the visit is less than 2 hours away. |
| `suggest.tooLateSoon` (start < 2 h, not on the way; not drawn) | *not in Figma* | *not in Figma* |
| `cancel.title` | ألغِ الموعد | Cancel it |
| `cancel.desc` | تنلغى الزيارة الحين ويرجع نواف والمركبة متاحين.<br>ICU: `تنلغى الزيارة الحين ويرجع {pracFirst} والمركبة متاحين.` | The visit is cancelled now and Nawaf and the vehicle are free again. |

### 5.2 Suggest part (times = Choice Rows Checkbox + coverage Badge)
| Key | AR | EN |
|---|---|---|
| `pickLabel` | اختر لين 3 أوقات | Pick up to 3 times |
| option title | اليوم · 4:30 م · الاثنين 5 رجب · 9:00 ص · الاثنين 5 رجب · 11:00 ص · الاثنين 5 رجب · 1:00 م | Today · 4:30 PM · Mon 5 Rajab · 9:00 AM · Mon 5 Rajab · 11:00 AM · Mon 5 Rajab · 1:00 PM |
| `optionMeta` | نواف الزهراني · HC-02 · توصل 4:25 م<br>ICU: `{practitioner} · {vehicle} · توصل {eta}` | Nawaf Al-Zahrani · HC-02 · arrives 4:25 PM<br>ICU: `{practitioner} · {vehicle} · arrives {eta}` |
| coverage Badge (existing `homeCare.coverage.*`) | مغطّاة (Success) · بتتأخر ~10 د (Warning) | Covered · Late by ~10 min |
| `taken` badge (Destructive soft) | ما عاد متاح | No longer free |
| `pickHint` | هذي الأوقات فيها ممارس ومركبة فيها عدة العينات، الأفضل أول.<br>ICU: `هذي الأوقات فيها ممارس ومركبة فيها {kit}، الأفضل أول.` (`{kit}` = kit short «عدة العينات») | These times have a practitioner and a vehicle with the sample kit, best first.<br>ICU: `… a vehicle with the {kit}, best first.` |
| `pickedSummary` | اخترت 3 من 3 · كل وقت معه الممارس والمركبة<br>(taken: «اخترت 2 من 3») | 3 of 3 picked · each time comes with its practitioner and vehicle (taken: "2 of 3 picked") |
| `noteLabel` | ملاحظة للمريض (اختياري) (also for Abeer / Noura) | Note to the patient (optional) |
| `notePlaceholder` | اكتب له كلمتين لو حاب…<br>ICU: `اكتب {sex, select, f {لها} other {له}} كلمتين لو حاب…` | Add a few words if you like… |
| note value (seed, Saud) | نواف متأخر في جولته اليوم، فاخترنا لك أوقات قريبة. | Nawaf is running late on his round today, so we picked nearby times for you. |
| `deadline.title` (Alert Info) | عنده لين 12:30 م يرد<br>ICU: `{sex, select, f {عندها لين {deadline} ترد} other {عنده لين {deadline} يرد}}` | He has until 12:30 PM to reply<br>ICU: `{He} has until {deadline} to reply` |
| `deadline.body` (2 h rule) | يعني ساعتين قبل زيارته. لين ذاك الوقت تبقى زيارته والأوقات المقترحة محجوزة له، مع الممارس والمركبة. | That’s 2 hours before his visit. Until then his visit and the suggested times stay held for him, with the practitioner and the vehicle. |
| `deadline.body24` (24 h rule; not drawn for visits) | *not in Figma* | *not in Figma* |
| `ifDeclineLabel` | لو رفض أو ما رد، وين يرجع المبلغ؟ | If he declines or doesn’t reply, where does the money go? |
| `dest.wallet.desc` | يوصله على طول · ننصح فيه (visit: «فيه», booking: «فيها») | Arrives right away · recommended |
| `dest.card.title/desc` | البطاقة (مدى) · يوصله خلال 5 إلى 14 يوم عمل (Noura: «يوصلها …») | Card (mada) · Arrives in 5 to 14 working days |
| `paidHint` | دفع 150.00 ر.س أونلاين بمدى. نبلغه وين راح.<br>(visit: «وين راح», booking: «وين رجعت») | He paid SAR 150.00 online by mada. We tell him where it went. |
| `channelsSuggest` | نرسل له الأوقات برسالة نصية وواتساب والبريد وتطبيق نبضي. | We send the times by SMS, WhatsApp, email and the Nabdi app. |
| `send` | أرسل الاقتراح | Send suggestion |
| `back` (Outline) | رجوع | Back |

Time taken (2091:20451 / 2098:20953): Alert **Destructive** above the list, option 3 unchecked + Badge «ما عاد متاح».
| Key | AR | EN |
|---|---|---|
| `taken.title` | وقت الاثنين 11:00 ص ما عاد ينفع<br>ICU: `وقت {dayTime} ما عاد ينفع` | Mon 11:00 AM no longer works |
| `taken.body` | تركي أخذ زيارة ثانية بهالوقت. اختر وقت بداله، والوقتين الباقيين محجوزين له.<br>ICU: `{pracFirst} {pracSex, select, f {أخذت} other {أخذ}} زيارة ثانية بهالوقت. اختر وقت بداله، والوقتين الباقيين محجوزين {sex, select, f {لها} other {له}}.` | Turki took another visit at that time. Pick another one instead; the other two are still held for him. |

### 5.3 Cancel part
| Key | AR | EN |
|---|---|---|
| `reasonLabel` | السبب (visit) — booking: «سبب الإلغاء» | Reason |
| `reasonHint` | يوصل السبب للمريض مع رسالة الإلغاء. | The patient gets the reason with the cancel message. |
| `homeCare.offers.reasons.practitioner-away` | الممارس معتذر | The practitioner can’t make it |
| other reasons (Q7, not drawn) | العيادة مقفلة · ظرف طارئ · سبب ثاني | *not in Figma* |
| `destLabel` | وين يرجع المبلغ؟ | Where does the money go? |
| `summary.backToLabel` | يرجع لسعود → `يرجع ل{first}` | Back to Saud |
| `summary.arrivesLabel` | يوصل (no pronoun in visits) | Arrives |
| `summary.arrives.wallet` | على طول في محفظته في نبضي<br>ICU: `على طول في {sex, select, f {محفظتها} other {محفظته}} في نبضي` | Right away in his Nabdi wallet |
| `summary.arrives.card` | خلال 5 إلى 14 يوم عمل على بطاقته (مدى)<br>ICU: `خلال 5 إلى 14 يوم عمل على {sex, select, f {بطاقتها} other {بطاقته}} ({method})` | In 5 to 14 working days on his card (mada) |
| `channelsCancel` | نبلغه بالإلغاء ووين راح المبلغ برسالة نصية وواتساب والبريد وتطبيق نبضي.<br>ICU: `{sex, select, f {نبلغها} other {نبلغه}} بالإلغاء ووين راح المبلغ {channels}.` | We tell him about the cancel and where the money went by SMS, WhatsApp, email and the Nabdi app. |
| `channelsCancelNone` (Abeer) | نبلغها بالإلغاء برسالة نصية وواتساب وتطبيق نبضي. | We tell her about the cancel by SMS, WhatsApp and the Nabdi app. |
| `freeAgain` | نواف والمركبة HC-02 يرجعون متاحين لزيارات ثانية.<br>ICU: `{pracFirst} والمركبة {vehicle} يرجعون متاحين لزيارات ثانية.` | Nawaf and vehicle HC-02 are free again for other visits. |
| `nothingPaid` (Abeer; a line, not an Alert) | دفعت في العيادة، فما فيه مبلغ يرجع.<br>ICU: `{sex, select, f {دفعت} other {دفع}} في العيادة، فما فيه مبلغ يرجع.` | She pays at the clinic, so there’s no money to send back.<br>ICU: `{She} pays at the clinic, so there’s no money to send back.` |
| `confirmCancel` (Destructive) | ألغِ الزيارة | Cancel visit |
Abeer note placeholder: «اكتب لها كلمتين لو حاب…».

### 5.4 Cancel now (2090:20553 / 2098:21592) — no Choice Rows; no "you picked …" hint (booking has one)
| Key | AR | EN |
|---|---|---|
| `homeCare.offers.cancelNow.title` | تلغي زيارة سعود الحين؟ | Cancel Saud’s visit now? |
| `homeCare.offers.cancelNow.desc` | للحين ما رد على الأوقات اللي اقترحتها. لو ألغيت، تنسحب الأوقات وتنلغى الزيارة.<br>ICU: `للحين {sex, select, f {ما ردت} other {ما رد}} على الأوقات اللي اقترحتها. لو ألغيت، تنسحب الأوقات وتنلغى الزيارة.` | He hasn’t replied to the times you suggested yet. If you cancel, the times are withdrawn and the visit is cancelled. |
| confirm (Destructive) | ألغِ الزيارة | Cancel visit |

### 5.5 Withdraw alert (2090:20667 / 2098:21685)
| Key | AR | EN |
|---|---|---|
| `homeCare.offers.withdraw.title` | تسحب الاقتراح؟ | Withdraw the suggestion? |
| `homeCare.offers.withdraw.desc` | تبقى زيارة سعود اليوم 2:30 م مع نواف زي ما هي، ونبلغه إن الأوقات المقترحة انلغت.<br>ICU: `تبقى زيارة {first} {when} مع {pracFirst} زي ما هي، و{sex, select, f {نبلغها} other {نبلغه}} إن الأوقات المقترحة انلغت.` | Saud’s visit stays as it was, today at 2:30 PM with Nawaf, and we tell him the suggested times are off. |
| keep (Outline) | رجوع | Back |
| confirm (Primary **Default**) | اسحب الاقتراح | Withdraw suggestion |

---

## 6. Visit waiting detail (B 2092:20070 / 768 2092:20648 · EN 2098:22702 / 2098:23615)
### 6.1 «الأوقات اللي اقترحتها» card (replaces the Map card)
| Key (`homeCare.offers.waiting.*`) | AR | EN |
|---|---|---|
| `title` | الأوقات اللي اقترحتها | Times you suggested |
| status Badge (`homeCare.status.patient-reply`) | بانتظار رد المريض | Patient to reply |
| chip | باقي أقل من ساعتين | Under 2 hours left |
| `desc` | سعود يختار واحد أو يرفض. عنده لين اليوم 12:30 م.<br>ICU: `{first} {sex, select, f {تختار واحد أو ترفض. عندها} other {يختار واحد أو يرفض. عنده}} لين {deadline}.` (`{deadline}` = «اليوم 12:30 م») | Saud picks one or declines. He has until 12:30 PM today. |
| row time | اليوم · 4:30 م | Today · 4:30 PM |
| `rowMeta` | نواف الزهراني · HC-02 · محجوز لين يرد<br>ICU: `{practitioner} · {vehicle} · محجوز لين {sex, select, f {ترد} other {يرد}}` | Nawaf Al-Zahrani · HC-02 · held until he replies |
| row badge | مغطّاة (all 3 rows) | Covered |
| `heldLine` | زيارته الحالية، اليوم 2:30 م مع نواف، محجوزة لين يرد.<br>ICU: `{sex, select, f {زيارتها} other {زيارته}} الحالية، {when} مع {pracFirst}، محجوزة لين {sex, select, f {ترد} other {يرد}}.` | His current visit, today at 2:30 PM with Nawaf, stays held until he replies. |
| `refundLine.wallet` | لو رفض أو ما رد، يرجع 150.00 ر.س لمحفظته في نبضي. | If he declines or doesn’t reply, SAR 150.00 goes back to his Nabdi wallet. |
| `noteLine` | ملاحظتك: نواف متأخر في جولته اليوم، فاخترنا لك أوقات قريبة. | Your note: Nawaf is running late on his round today, so we picked nearby times for you. |
| `cancelNow` (Destructive) / `withdraw` (Outline) | ألغِ الحين · اسحب الاقتراح | Cancel now · Withdraw suggestion |

### 6.2 Timeline «مراحل الزيارة» / "Visit timeline"
| Step | AR (title · meta) | EN |
|---|---|---|
| requested | انطلبت من نبضي · 3 رجب · 7:30 م | Booked on Nabdi · 3 Rajab · 7:30 PM |
| assigned | توزّعت على نواف الزهراني · 4 رجب · 8:05 ص · فيصل الحربي | Assigned to Nawaf Al-Zahrani · 4 Rajab · 8:05 AM · Faisal Al-Harbi |
| `homeCare.timeline.offerSent` (new) | اقترحنا عليه 3 أوقات ثانية · 4 رجب · 10:40 ص · سارة العتيبي<br>ICU: `اقترحنا {sex, select, f {عليها} other {عليه}} {n} أوقات ثانية` · meta `{date} · {by}` | We suggested 3 other times · 4 Rajab · 10:40 AM · Sarah Al-Otaibi |
| `homeCare.timeline.awaitingPatient` (new, current) | بانتظار رد سعود · لين اليوم 12:30 م<br>ICU: `بانتظار رد {first}` · `لين {deadline}` | Waiting for Saud’s reply · Until 12:30 PM today<br>ICU: `Waiting for {first}’s reply` · `Until {deadline}` |
| pending steps (existing) | وصل وسجّل دخول · بالموقع / المريض أكد الجلسة برمزه · 6 أرقام من تطبيق نبضي أو رسالة / خلصت وسجّل خروج · المبلغ يدخل تسوية الأسبوع | Arrived and checked in · By location / Patient confirmed with his code · 6 digits from the Nabdi app or SMS / Done and checked out · Amount joins the weekly settlement |
Other cards unchanged (Patient, Practitioner, Send link, Vehicle). Vehicle card badge in this frame: «بتتأخر ~12 د» / "Late by ~12 min" (list row shows ~10; computed).

### 6.3 Visits list row 4814 + dispatch row (B 2094:20671 / 2094:20704 / 2094:20726 / 2094:20740 · EN 2099:22195 / 22228 / 22250 / 22264)
- Status «بانتظار رد المريض» / "Patient to reply"; vehicle cell «HC-02» + «بتتأخر ~10 د» / "Late by ~10 min".
- 768 meta «سحب عينة دم · اليوم · 2:30 م · HC-02» / "Blood sample · Today · 2:30 PM · HC-02".
- Dispatch row: «سعود الشمري · الشفا» · «سحب عينة دم · نواف الزهراني» · «2:30 م» + badge «بانتظار رد المريض».

---

## 7. Visit toasts (AR 2095:20736 … 20930 · EN 2098:24456 … 24614)
Key root proposal: `homeCare.toasts.visitOffer.<key>.{title,body}`.

| Key | AR title · body | EN title · body |
|---|---|---|
| `sent` | أرسلنا الأوقات لسعود · عنده لين 12:30 م يرد. الأوقات محجوزة له مع الممارس والمركبة.<br>ICU: `أرسلنا الأوقات ل{first}` · `{sex, select, f {عندها لين {deadline} ترد. الأوقات محجوزة لها} other {عنده لين {deadline} يرد. الأوقات محجوزة له}} مع الممارس والمركبة.` | We sent Saud the times · He has until 12:30 PM to reply. The times are held for him with the practitioner and vehicle. |
| `accepted` | سعود اختار اليوم 4:30 م · نقلنا الزيارة لهالوقت مع نواف، وأرسلنا له التأكيد.<br>ICU: `{first} {اختار/اختارت} {when}` · `نقلنا الزيارة لهالوقت مع {pracFirst}، وأرسلنا {له/لها} التأكيد.` | Saud picked today 4:30 PM · We moved the visit to that time with Nawaf and sent him the confirmation. |
| `declined` | سعود رفض الأوقات · انلغت الزيارة ورجع 150.00 ر.س لمحفظته في نبضي. | Saud declined the times · The visit is cancelled and SAR 150.00 went back to his Nabdi wallet. |
| `expired` (frame «No reply») | سعود ما رد على الأوقات · خلص الوقت 12:30 م، فانلغت الزيارة ورجع 150.00 ر.س لمحفظته في نبضي.<br>ICU body: `خلص الوقت {deadline}، فانلغت الزيارة ورجع {amount} ل{محفظته/محفظتها} في نبضي.` | Saud didn’t reply to the times · Time ran out at 12:30 PM, so the visit is cancelled and SAR 150.00 went back to his Nabdi wallet. |
| `withdrawn` | سحبنا الاقتراح · زيارة سعود باقية اليوم 2:30 م مع نواف. | Suggestion withdrawn · Saud’s visit stays today at 2:30 PM with Nawaf. |
| `cancelled.wallet` | انلغت زيارة سعود · رجع 150.00 ر.س لمحفظته في نبضي، وبلغناه. | Saud’s visit is cancelled · SAR 150.00 went back to his Nabdi wallet, and we told him. |
| `cancelled.card` | انلغت زيارة سعود · يرجع له 150.00 ر.س على بطاقته (مدى) خلال 5 إلى 14 يوم عمل، وبلغناه. | Saud’s visit is cancelled · SAR 150.00 goes back to his card (mada) in 5 to 14 working days, and we told him. |
| `cancelled.none` | انلغت زيارة عبير · بلغناها، وتركي والمركبة HC-04 رجعوا متاحين. | Abeer’s visit is cancelled · We told her, and Turki and vehicle HC-04 are free again. |
| `cancelled.tooLate` | انلغت زيارة نورة · رجع 150.00 ر.س لمحفظتها في نبضي، وبلغناها. نواف رجع متاح. | Noura’s visit is cancelled · SAR 150.00 went back to her Nabdi wallet, and we told her. Nawaf is free again. |
Declined/expired to the card are not drawn (combine with `cancelled.card` wording).

---

## 8. What the patient gets · visit (B 2096:20765 / EN 2098:24342)
Header: «وش يوصل المريض» · «نفس الكلام يروح على كل قناة في ملفه: SMS وواتساب والبريد (لو موجود) وتطبيق نبضي. أبدًا مو بالتطبيق بس.» / "The same words go on every channel on file: SMS, WhatsApp, email (if on file) and the Nabdi app. Never through the app alone." (this AR frame still says «SMS»).

| Key (`homeCare.offers.patient.*`) | AR | EN |
|---|---|---|
| `suggestion.sms` | مستشفى طيبة يقترح عليك وقت ثاني بدل زيارتك المنزلية اليوم 2:30 م (سحب عينة دم). اختر وقت أو ارفض قبل 12:30 م:⏎nabdi.sa/r/H3M8 (**link on its own line**) | Taiba Hospital suggests another time instead of your home visit today at 2:30 PM (blood sample). Pick a time or decline before 12:30 PM:⏎nabdi.sa/r/H3M8 |
| `suggestion.rich` | الأوقات: اليوم 4:30 م مع نواف الزهراني · الاثنين 5 رجب 9:00 ص مع نواف الزهراني · الاثنين 5 رجب 11:00 ص مع تركي الدوسري. ملاحظة من المستشفى: نواف متأخر في جولته اليوم، فاخترنا لك أوقات قريبة. لو ما ناسبك ولا وقت، نلغي الزيارة ونرجّع 150.00 ر.س لمحفظتك في نبضي. | Times: today 4:30 PM with Nawaf Al-Zahrani · Mon 5 Rajab 9:00 AM with Nawaf Al-Zahrani · Mon 5 Rajab 11:00 AM with Turki Al-Dosari. Note from the hospital: Nawaf is running late on his round today, so we picked nearby times for you. If none suits you, we cancel the visit and put SAR 150.00 back in your Nabdi wallet. |
| `suggestion.app` | عندك وقت ثاني تختاره لزيارتك المنزلية · اختر واحد من 3 قبل 12:30 م | You have another time to choose for your home visit · pick one of 3 before 12:30 PM |
| `picked` | زيارتك المنزلية صارت اليوم 4:30 م مع نواف الزهراني. بنرسل لك رابط التتبع لما يطلع لك. | Your home visit is now today at 4:30 PM with Nawaf Al-Zahrani. We’ll send you the tracking link when he heads out. |
| `cancelled.wallet` | انلغت زيارتك المنزلية اليوم 2:30 م. السبب: الممارس معتذر. رجّعنا 150.00 ر.س لمحفظتك في نبضي وتقدر تستخدمها على طول. | Your home visit today at 2:30 PM is cancelled. Reason: the practitioner can’t make it. We put SAR 150.00 back in your Nabdi wallet; you can use it right away. |
| `cancelled.cardTail` | …ويرجع لك 150.00 ر.س على بطاقتك (مدى) خلال 5 إلى 14 يوم عمل. | …and SAR 150.00 goes back to your card (mada) in 5 to 14 working days. |
| withdrawn / no reply | Figma note: «سحب الاقتراح وما رد نفس رسائل الحجوزات، بس باسم الزيارة.» | "Withdrawn and no-reply use the booking messages, with the visit wording." |
Note texts in both spec frames («ملاحظة لمحادثة تصميم تطبيق نبضي» …) are for the app chat, not shipped.

---

## 9. Finance (file C, page 2002:2)
### 9.1 Refund requests cards (AR 2005:1765 card 2005:2208 / 768 2005:2813 · EN 2011:9201 / 2011:10092)
| Key (`finance.refunds.*`) | AR | EN |
|---|---|---|
| `destination.wallet.done` (Reem, new line) | رجعت لمحفظة نبضي · وصلتها على طول<br>ICU: `رجعت لمحفظة نبضي · {sex, select, f {وصلتها} other {وصلته}} على طول` | Went to the Nabdi wallet · arrived right away |
| `destination.card.refunding` (Fahd) | ترجع للبطاقة · توصله خلال 5 إلى 14 يوم عمل<br>ICU: `ترجع للبطاقة · {sex, select, f {توصلها} other {توصله}} خلال 5 إلى 14 يوم عمل` | Back to the card · arrives in 5 to 14 working days |
| `destination.pending` (Munira) | تختار وين يرجع المبلغ لما توافق: محفظة نبضي أو البطاقة | You pick where the money goes when you approve: Nabdi wallet or card |
| `when.refunded` (Reem, **changed**: no destination) | رجعت 3 رجب · تلقائي لأن الإلغاء منكم (was «رجعت {dest} {date}» + auto) → ICU `رجعت {date}` + existing `when.auto` | Refunded 3 Rajab · automatic because you cancelled |
| `when.refunding` (Fahd, **changed**: no dest / eta) | وافقت 3 رجب → ICU `وافقت {date}` | You approved on 3 Rajab |
| `when.awaiting` (unchanged) | طلبته 4 رجب · 8:40 ص · ردّ خلال 48 ساعة | Requested 4 Rajab · 8:40 AM · reply within 48 h |
Not drawn: destination line for a Tamara refund, a wallet refund still in progress, a card refund done.

### 9.2 Payments table refund rows (AR 2005:2466 / 2005:2444 · 768 2005:3002 / 2005:2987 · EN 2011:9348 / 9331 · 10184 / 10175)
| Key (`finance.methods.to.*` proposal) | AR | EN |
|---|---|---|
| `wallet` (MF-88409770, Reem) | إلى محفظة نبضي | To Nabdi wallet |
| `original` (MF-88409915, Fahd) | إلى البطاقة | To the card |
| `original` Tamara (not drawn) | *not in Figma* (gap: «إلى تمارا») | *not in Figma* |
768 meta: `{method} · {time}` → «إلى محفظة نبضي · 3 رجب · 9:10 ص» / "To Nabdi wallet · 3 Rajab · 9:10 AM"; «إلى البطاقة · 3 رجب · 3:05 م» / "To the card · 3 Rajab · 3:05 PM".

### 9.3 Refund dialog (AR 2010:4519 / EN 2011:17451), new field between Reason and the money rows
| Key (`finance.dialogs.refund.*`) | AR | EN |
|---|---|---|
| `destLabel` | وين يرجع المبلغ؟ | Where does the money go? |
| `dest.wallet.title` / `.desc` | محفظة نبضي · يوصله على طول (no «ننصح فيها» here) | Nabdi wallet · Arrives right away |
| `dest.tamara.title` / `.desc` (selected in the frame) | تمارا · ينلغى من أقساط تمارا | Tamara · Taken off the Tamara instalments (≠ booking "Cancelled from the Tamara instalments") |
| `dest.card.*` (per method, not drawn here) | use §1.4 «البطاقة (مدى)» · «يوصله خلال 5 إلى 14 يوم عمل» | Card (mada) · Arrives in 5 to 14 working days |
| `destHint` | نبلغ المريض وين راح المبلغ برسالة SMS وواتساب والبريد وتطبيق نبضي.<br>ICU: `نبلغ المريض وين راح المبلغ {channels}.` (frame says «برسالة SMS»; elsewhere «برسالة نصية») | We tell the patient where the money went by SMS, WhatsApp, email and the Nabdi app. |
Rest of the dialog unchanged (title «استرداد», «وش تسترد؟», «جزء من المبلغ» / «المبلغ كامل», «السبب», «المبلغ (ر.س)», money rows, Info alert, «إلغاء» / «أكّد الاسترداد»). In the AR frame the Radio order is Tamara (right/first in the tree) then wallet; brief §4 says wallet first in AR — read the screenshot before building.

Approve refund alert (AR 2010:4696 / EN 2011:17545) is **unchanged** in Figma: «توافق على استرداد 150.00 ر.س لمنيرة الغامدي؟» · «يرجع لمدى خلال 5 إلى 10 أيام عمل، وينقص صافيك 135.00 ر.س. نبلغها بالقنوات اللي في ملفها.» (still 5 to 10, no destination field).

---

## 10. Notifications (file C, page 2002:4; All AR 2026:5575 / 768 2026:6204 · EN 2031:22097 / 2031:22899)
All three seeded **read** (unread stays «غير المقروءة · 5» / "Unread · 5"). Order in Today: after «زيارة منزلية متأخرة» → **Hind** → review → **Majed** → **Amal** → settlement.

| Key (`notifications.rows.*`) | AR | EN |
|---|---|---|
| `offerAccepted.title` | مريضة اختارت وقت جديد<br>ICU: `{sex, select, f {مريضة اختارت} other {مريض اختار}} وقت جديد` | A patient picked a new time |
| `offerAccepted.meta` | هند العمري · كشف أسنان · اختارت الثلاثاء 6 رجب 11:00 ص<br>ICU: `{patient} · {service} · {sex, select, f {اختارت} other {اختار}} {when}` | Hind Al-Omari · dental visit · picked Tue 6 Rajab 11:00 AM |
| time line | قبل 45 دقيقة · الحجوزات | 45 min ago · Bookings |
| `offerAccepted.action` | افتح الحجز | Open booking |
| `offerDeclined.title` | مريض رفض الأوقات اللي اقترحتها<br>ICU: `{sex, select, f {مريضة رفضت} other {مريض رفض}} الأوقات اللي اقترحتها` | A patient declined the times you suggested |
| `offerDeclined.meta` | ماجد القرني · كشف عظام · انلغى الحجز ورجع 200.00 ر.س لمحفظته في نبضي<br>ICU: `{patient} · {service} · انلغى الحجز ورجع {amount} {dest, select, wallet {ل{sex, select, f {محفظتها} other {محفظته}} في نبضي} other {ل{sex, select, f {بطاقتها} other {بطاقته}} ({method}) خلال 5 إلى 14 يوم عمل}}` | Majed Al-Qarni · orthopaedic visit · booking cancelled, SAR 200.00 back to his Nabdi wallet |
| time line | 9:20 ص · الحجوزات | 9:20 AM · Bookings |
| `offerDeclined.action` | افتح الحجز | Open booking |
| `offerExpired.title` (visit) | المريضة ما ردت وانلغت الزيارة<br>ICU: `{sex, select, f {المريضة ما ردت} other {المريض ما رد}} وانلغت الزيارة` | The patient didn’t reply, so the visit was cancelled |
| `offerExpired.meta` | أمل الحربي · زيارة تمريض منزلية · رجع 300.00 ر.س لبطاقتها (مدى) خلال 5 إلى 14 يوم عمل | Amal Al-Harbi · home nursing visit · SAR 300.00 back to her card (mada) in 5 to 14 working days |
| time line | 8:30 ص · الرعاية المنزلية | 8:30 AM · Home care |
| `offerExpired.action` | افتح الزيارة | Open visit |
Not drawn: offer.accepted / declined for a visit, offer.expired for a booking (the kinds are generic; write titles «…وانلغى الحجز» / «…وانلغت الزيارة» per module).

Notification settings (`settings.prefs.events.*`, not drawn): use the titles — `offerAccepted` «المريض اختار وقت جديد» / "A patient picked a new time", `offerDeclined` «المريض رفض الأوقات اللي اقترحتها» / "A patient declined the times you suggested", `offerExpired` «المريض ما رد على الأوقات» / "The patient didn’t reply to the times" (gap fill; the prefs rows are event × channel, not per gender).
